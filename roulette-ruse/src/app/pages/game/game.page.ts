import { Component, computed, effect, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController, IonButton, IonContent, IonIcon, IonSpinner, ToastController } from '@ionic/angular';
import { BulletChipComponent } from '../../components/bullet-chip/bullet-chip.component';
import { DealerLogComponent } from '../../components/dealer-log/dealer-log.component';
import { ItemCardComponent } from '../../components/item-card/item-card.component';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';
import { PlayerCardComponent } from '../../components/player-card/player-card.component';
import { Banner, ItemOptions, Player } from '../../models/game.models';
import { ITEMS } from '../../models/items.data';
import { GameService } from '../../services/game.service';

/*
  The game table. It only displays the game and passes the player's choices to the GameService;
  all rules live in the GameEngine. Signals + computed() keep the screen in sync with the game.
*/
@Component({
  selector: 'app-game',
  templateUrl: './game.page.html',
  styleUrls: ['./game.page.scss'],
  imports: [
    IonContent,
    IonButton,
    IonIcon,
    IonSpinner,
    PageHeaderComponent,
    PlayerCardComponent,
    ItemCardComponent,
    BulletChipComponent,
    DealerLogComponent,
  ],
})
export class GamePage {
  // computed() values update automatically whenever the game state signal changes
  readonly current = computed(() => {
    const game = this.game.state();
    return game ? game.players[game.currentIndex] : null;
  });

  // True when a human may act right now (it's their turn and nothing is animating)
  readonly humanTurn = computed(() => {
    const game = this.game.state();
    const player = this.current();
    return !!game && game.phase === 'playing' && !!player && !player.isBot;
  });

  readonly humanCount = computed(() => this.game.state()?.players.filter((p) => !p.isBot).length ?? 0);

  readonly targets = computed(() => {
    const game = this.game.state();
    const me = this.current();
    return game && me ? game.players.filter((p) => p.alive && p.id !== me.id) : [];
  });

  readonly winner = computed(() => {
    const game = this.game.state();
    return game?.phase === 'over' ? game.players.find((p) => p.id === game.winnerId) ?? null : null;
  });

  // Animation state
  readonly shakeId = signal<number | null>(null); // which player card shakes
  readonly flash = signal<'live' | 'blank' | null>(null); // full-screen flash color
  readonly banner = signal<Banner | null>(null);

  private openedAt = Date.now();
  private lastBannerId = -1;
  private bannerTimer?: ReturnType<typeof setTimeout>;

  constructor(
    public game: GameService,
    private router: Router,
    private alerts: AlertController,
    private toasts: ToastController,
  ) {
    // effect() runs again whenever a signal it reads changes.
    // Here: when a new shot happens, play the shake and muzzle-flash animations.
    effect(() => {
      const shot = this.game.lastShot();
      if (!shot || shot.key < this.openedAt) {
        return;
      }
      this.flash.set(shot.result.live ? 'live' : 'blank');
      this.shakeId.set(shot.result.live ? shot.result.targetId : null);
      setTimeout(() => {
        this.flash.set(null);
        this.shakeId.set(null);
      }, 650);
    });

    // When the game sets a new banner (extra turn, next round...), show it for 2.4 seconds
    effect(() => {
      const next = this.game.state()?.banner;
      if (next && next.id !== this.lastBannerId) {
        this.lastBannerId = next.id;
        this.banner.set(next);
        clearTimeout(this.bannerTimer);
        this.bannerTimer = setTimeout(() => this.banner.set(null), 2400);
      }
    });
  }

  // Ionic page lifecycle: runs every time this page is about to be shown
  ionViewWillEnter(): void {
    this.openedAt = Date.now();
    this.game.resume(); // if it's a bot's turn (for example after a refresh), the bot continues
  }

  // Text for the gun area
  bulletsLeft(): number {
    return this.game.state()?.gun.length ?? 0;
  }

  // Hides the remaining bullets as "?" chips (one per bullet)
  hiddenBullets(): number[] {
    return Array.from({ length: this.bulletsLeft() }, (_, i) => i);
  }

  whyCannotUse(index: number): string | null {
    return this.game.whyCannotUse(index);
  }

  async shoot(target: Player): Promise<void> {
    if (!this.humanTurn() || this.game.busy()) {
      return;
    }
    await this.game.shoot(target.id);
  }

  /*
    Using an item. Some items need extra steps first:
    - secret items ask the other players to look away (only when 2+ humans share the device)
    - Handcuffs ask who to arrest; Lasso asks who to rob and which item
  */
  async useItem(index: number): Promise<void> {
    const me = this.current();
    if (!me || !this.humanTurn() || this.game.busy()) {
      return;
    }
    const type = me.items[index];
    const info = ITEMS[type];
    const options: ItemOptions = {};

    if (info.privateReveal && this.humanCount() >= 2) {
      const ok = await this.confirm(
        'Eyes off the screen!',
        `The ${info.name} shows a secret only ${me.name} should see. Hide the device from the other players, then continue.`,
        'Only I am looking',
      );
      if (!ok) {
        return;
      }
    }

    if (type === 'handcuffs') {
      const targetId = await this.choosePlayer('Handcuff who?', this.game.handcuffTargets());
      if (targetId === null) {
        return;
      }
      options.targetId = targetId;
    }

    if (type === 'lasso') {
      const targetId = await this.choosePlayer('Lasso whose item?', this.game.lassoTargets());
      if (targetId === null) {
        return;
      }
      const victim = this.game.state()!.players[targetId];
      const stealIndex = await this.choose(
        `Steal which of ${victim.name}'s items?`,
        victim.items
          .map((item, i) => ({ label: ITEMS[item].name, value: i, item }))
          .filter((choice) => choice.item !== 'lasso'),
      );
      if (stealIndex === null) {
        return;
      }
      options.targetId = targetId;
      options.stealIndex = stealIndex;
    }

    const result = await this.game.useItem(index, options);
    if (!result.ok) {
      await this.toast(result.message);
      return;
    }
    if (result.privateMessage) {
      const alert = await this.alerts.create({
        header: `Secret for ${me.name}`,
        subHeader: ITEMS[type].name,
        message: result.privateMessage,
        buttons: ['Got it'],
      });
      await alert.present();
    }
  }

  // Leaving asks first: the game can be kept for later or quit for good
  async leave(): Promise<void> {
    const game = this.game.state();
    if (!game || game.phase === 'over') {
      void this.router.navigateByUrl('/tabs/play');
      return;
    }
    const alert = await this.alerts.create({
      header: 'Leave the table?',
      message: 'Your game is saved on this device. You can resume it from the Play tab.',
      buttons: [
        { text: 'Stay', role: 'cancel' },
        { text: 'Quit game', role: 'destructive', handler: () => this.quitAndExit() },
        { text: 'Save & leave', handler: () => this.router.navigateByUrl('/tabs/play') },
      ],
    });
    await alert.present();
  }

  async rematch(): Promise<void> {
    await this.game.rematch();
    this.openedAt = Date.now() - 1;
    this.game.resume();
  }

  newSetup(): void {
    const mode = this.game.state()?.mode ?? 'single';
    void this.router.navigateByUrl(`/setup/${mode}`);
  }

  home(): void {
    void this.router.navigateByUrl('/tabs/play');
  }

  private async quitAndExit(): Promise<void> {
    await this.game.quit();
    void this.router.navigateByUrl('/tabs/play');
  }

  // Shows a yes/no pop-up and resolves to true if the user confirms
  private async confirm(header: string, message: string, okText: string): Promise<boolean> {
    const alert = await this.alerts.create({
      header,
      message,
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        { text: okText, role: 'confirm' },
      ],
    });
    await alert.present();
    const { role } = await alert.onDidDismiss(); // waits until the pop-up is closed
    return role === 'confirm';
  }

  /*
    Asks which player to target. When only 2 players are left (you and one opponent),
    there is no real choice, so the opponent is picked automatically and no pop-up is shown
    (fewer unnecessary taps; the dealer log still says who was targeted).
  */
  private async choosePlayer(header: string, players: { id: number; name: string }[]): Promise<number | null> {
    if (this.targets().length === 1 && players.length === 1) {
      return players[0].id;
    }
    return this.choose(
      header,
      players.map((p) => ({ label: p.name, value: p.id })),
    );
  }

  // Shows a pop-up with radio buttons and resolves to the chosen value (or null if cancelled)
  private async choose(header: string, choices: { label: string; value: number }[]): Promise<number | null> {
    if (choices.length === 0) {
      await this.toast('There is nothing to choose.');
      return null;
    }
    const alert = await this.alerts.create({
      header,
      inputs: choices.map((c, i) => ({ type: 'radio', label: c.label, value: c.value, checked: i === 0 })),
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        { text: 'OK', role: 'confirm' },
      ],
    });
    await alert.present();
    const { role, data } = await alert.onDidDismiss();
    return role === 'confirm' && data?.values !== undefined ? (data.values as number) : null;
  }

  private async toast(message: string): Promise<void> {
    const toast = await this.toasts.create({ message, duration: 2200, position: 'top' });
    await toast.present();
  }
}
