import { Component, computed } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController, IonButton, IonContent, IonIcon } from '@ionic/angular';
import { BulletChipComponent } from '../../components/bullet-chip/bullet-chip.component';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';
import { GameService } from '../../services/game.service';
import { SettingsService } from '../../services/settings.service';

// Play tab: start a Singleplayer or Multiplayer game, or resume the saved game
@Component({
  selector: 'app-play',
  templateUrl: './play.page.html',
  styleUrls: ['./play.page.scss'],
  imports: [IonContent, IonButton, IonIcon, PageHeaderComponent, BulletChipComponent],
})
export class PlayPage {
  // A short description of the saved game for the Resume card
  readonly saved = computed(() => {
    const game = this.game.state();
    if (!this.game.hasSavedGame() || !game || game.phase !== 'playing') {
      return null;
    }
    return {
      round: game.round,
      sudden: game.suddenDeath,
      names: game.players.map((p) => p.name).join(', '),
    };
  });

  constructor(
    public game: GameService, // public so the template can read it
    public settings: SettingsService,
    private router: Router,
    private alerts: AlertController,
  ) {}

  resume(): void {
    void this.router.navigateByUrl('/game');
  }

  // Starting a new game replaces the saved one, so ask first (error prevention)
  async start(mode: 'single' | 'multi'): Promise<void> {
    if (this.saved()) {
      const alert = await this.alerts.create({
        header: 'Start a new game?',
        message: 'Your unfinished game will be replaced once the new game starts.',
        buttons: [
          { text: 'Cancel', role: 'cancel' },
          { text: 'New game', handler: () => this.router.navigateByUrl(`/setup/${mode}`) },
        ],
      });
      await alert.present();
      return;
    }
    void this.router.navigateByUrl(`/setup/${mode}`);
  }
}
