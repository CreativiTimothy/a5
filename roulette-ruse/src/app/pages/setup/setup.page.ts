import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { IonButton, IonContent, IonIcon, IonInput, IonItem } from '@ionic/angular';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';
import { Seat } from '../../models/game.models';
import { ITEMS } from '../../models/items.data';
import { GameService } from '../../services/game.service';
import { SettingsService } from '../../services/settings.service';

const BOT_NAMES = ['Bot Ace', 'Bot Duke', 'Bot Lucky', 'Bot Jinx'];

// Setup page: choose 2-4 seats, each a human or a bot, and their names
@Component({
  selector: 'app-setup',
  templateUrl: './setup.page.html',
  styleUrls: ['./setup.page.scss'],
  imports: [FormsModule, IonContent, IonButton, IonIcon, IonInput, IonItem, PageHeaderComponent],
})
export class SetupPage implements OnInit {
  mode: 'single' | 'multi' = 'single';
  seats: Seat[] = [];
  errors: string[] = [];

  constructor(
    private route: ActivatedRoute, // gives access to the :mode part of the address
    private router: Router,
    private game: GameService,
    private settings: SettingsService,
  ) {}

  ngOnInit(): void {
    this.mode = this.route.snapshot.paramMap.get('mode') === 'multi' ? 'multi' : 'single';
    const names = this.settings.settings().playerNames;
    // Singleplayer starts as 1 human + 1 bot, Multiplayer as 2 humans. Both can be changed.
    this.seats =
      this.mode === 'single'
        ? [
            { name: names[0], isBot: false },
            { name: BOT_NAMES[0], isBot: true },
          ]
        : [
            { name: names[0], isBot: false },
            { name: names[1], isBot: false },
          ];
  }

  get heading(): string {
    return this.mode === 'single' ? 'Singleplayer' : 'Multiplayer';
  }

  get humanCount(): number {
    return this.seats.filter((s) => !s.isBot).length;
  }

  // Warnings about the current item settings, so nobody is surprised mid-game
  get itemWarning(): string {
    const config = this.settings.gameConfig();
    if (config.maxItems === 0 || config.holdLimit === 0) {
      return 'Items are turned off in Settings (0 items per round or a hold limit of 0).';
    }
    if (config.enabledItems.length === 0) {
      return 'No items are enabled in Settings, so nobody will get items.';
    }
    if (this.seats.some((s) => s.isBot) && !config.enabledItems.some((t) => ITEMS[t].botAllowed)) {
      return 'None of the enabled items can be used by bots, so bots will not get items.';
    }
    return '';
  }

  addSeat(): void {
    if (this.seats.length < 4) {
      // In singleplayer new seats are bots; in multiplayer they are humans
      const isBot = this.mode === 'single';
      this.seats.push({ name: isBot ? this.freeBotName() : this.freeHumanName(), isBot });
      this.errors = [];
    }
  }

  removeSeat(index: number): void {
    if (this.seats.length > 2) {
      this.seats.splice(index, 1);
      this.errors = [];
    }
  }

  setBot(index: number, isBot: boolean): void {
    const seat = this.seats[index];
    if (seat.isBot === isBot) {
      return;
    }
    seat.isBot = isBot;
    // Swap in a fitting default name if the old one was a default
    if (isBot && !BOT_NAMES.includes(seat.name)) {
      seat.name = this.freeBotName();
    } else if (!isBot && BOT_NAMES.includes(seat.name)) {
      seat.name = this.freeHumanName();
    }
    this.errors = [];
  }

  // Error checking before the game starts
  validate(): string[] {
    const errors: string[] = [];
    const names = this.seats.map((s) => s.name.trim());
    if (names.some((n) => n.length === 0)) {
      errors.push('Every seat needs a name.');
    }
    const lower = names.map((n) => n.toLowerCase());
    if (new Set(lower).size !== lower.length) {
      errors.push('Each player needs a different name so turns are not confused.');
    }
    if (this.humanCount === 0) {
      errors.push('At least one seat must be a human player.');
    }
    if (this.seats.length < 2 || this.seats.length > 4) {
      errors.push('A game needs 2 to 4 players.');
    }
    return errors;
  }

  async start(): Promise<void> {
    this.errors = this.validate();
    if (this.errors.length > 0) {
      return;
    }
    const seats = this.seats.map((s) => ({ name: s.name.trim().slice(0, 16), isBot: s.isBot }));
    // Records call a game "single" when exactly one human plays
    await this.game.newGame(seats, this.humanCount === 1 ? 'single' : 'multi');
    void this.router.navigateByUrl('/game', { replaceUrl: true });
  }

  private freeBotName(): string {
    return BOT_NAMES.find((n) => !this.seats.some((s) => s.name === n)) ?? 'Bot';
  }

  private freeHumanName(): string {
    const names = this.settings.settings().playerNames;
    return names.find((n) => !this.seats.some((s) => s.name === n)) ?? `Player ${this.seats.length + 1}`;
  }
}
