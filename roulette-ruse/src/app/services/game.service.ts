import { Injectable, signal } from '@angular/core';
import { botItemAttempts, botPickItem, botPickTarget } from '../game/bot';
import { GameEngine } from '../game/game-engine';
import { GameState, ItemOptions, ItemResult, Seat, ShotResult } from '../models/game.models';
import { HapticsService } from './haptics.service';
import { RecordsService } from './records.service';
import { SettingsService } from './settings.service';
import { SoundService } from './sound.service';
import { StorageService } from './storage.service';

const SAVED_GAME_KEY = 'rr-saved-game';

// Waits for the given number of milliseconds (used to pace bot turns and animations)
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/*
  Runs the current game. Pages call this service; this service calls the GameEngine (the rules),
  plays sounds and vibration, runs the bots, and saves the game to device storage after every
  action so it can be resumed after closing the app or refreshing the page.
*/
@Injectable({
  providedIn: 'root',
})
export class GameService {
  readonly state = signal<GameState | null>(null); // the game being played (null = none)
  readonly busy = signal(false); // true while an animation or bot turn is running (locks the buttons)
  readonly lastShot = signal<{ result: ShotResult; key: number } | null>(null); // used to trigger animations
  readonly hasSavedGame = signal(false); // shows the "Resume" button on the Play tab

  private engine = new GameEngine();
  private botRunId = 0; // changes when a game is replaced, so an old bot loop knows to stop

  constructor(
    private storage: StorageService,
    private settings: SettingsService,
    private records: RecordsService,
    private haptics: HapticsService,
    private sound: SoundService,
  ) {}

  // Called when the app starts: loads an unfinished game, if there is one
  async load(): Promise<void> {
    const saved = await this.storage.load<GameState | null>(SAVED_GAME_KEY, null);
    if (saved && saved.phase === 'playing' && Array.isArray(saved.players)) {
      this.state.set(saved);
      this.hasSavedGame.set(true);
    }
  }

  // Starts a new game with the chosen seats and the current settings
  async newGame(seats: Seat[], mode: 'single' | 'multi'): Promise<void> {
    this.botRunId++;
    this.busy.set(false);
    this.lastShot.set(null);
    const game = this.engine.createGame(this.settings.gameConfig(), seats, mode);
    await this.commit(game);
    this.sound.spin();
  }

  // Same players, fresh game
  async rematch(): Promise<void> {
    const old = this.state();
    if (!old) {
      return;
    }
    await this.newGame(old.players.map((p) => ({ name: p.name, isBot: p.isBot })), old.mode);
  }

  // Called by the game page when it opens: starts the bot if it is a bot's turn
  resume(): void {
    this.busy.set(false);
    void this.runBots();
  }

  // Leaves the game for good (the saved game is deleted)
  async quit(): Promise<void> {
    this.botRunId++;
    this.state.set(null);
    this.hasSavedGame.set(false);
    this.busy.set(false);
    await this.storage.remove(SAVED_GAME_KEY);
  }

  // The current (human) player uses an item
  async useItem(index: number, options: ItemOptions = {}): Promise<ItemResult> {
    const current = this.state();
    if (!current || this.busy()) {
      return { ok: false, message: 'Please wait.' };
    }
    const game = this.copy(current);
    const result = this.engine.useItem(game, index, options);
    if (result.ok) {
      this.itemEffects(game, result);
      await this.commit(game);
      if (result.roundOver) {
        void this.runBots(); // Pliers can end the round; the next round might start with a bot
      }
    }
    return result;
  }

  // The current (human) player shoots
  async shoot(targetId: number): Promise<void> {
    const current = this.state();
    if (!current || this.busy() || current.phase !== 'playing') {
      return;
    }
    this.busy.set(true); // lock buttons so a double tap can't fire twice
    await this.fire(targetId);
    await delay(this.reducedMotion() ? 300 : 900);
    this.busy.set(false);
    void this.runBots();
  }

  // Helper for pages: can the current player use this item, and if not, why?
  whyCannotUse(itemIndex: number): string | null {
    const game = this.state();
    if (!game) {
      return 'No game';
    }
    const player = game.players[game.currentIndex];
    return this.engine.whyCannotUse(game, player, player.items[itemIndex]);
  }

  handcuffTargets(): { id: number; name: string }[] {
    const game = this.state();
    return game ? this.engine.handcuffTargets(game, game.players[game.currentIndex]) : [];
  }

  lassoTargets(): { id: number; name: string }[] {
    const game = this.state();
    return game ? this.engine.lassoTargets(game, game.players[game.currentIndex]) : [];
  }

  // Shared by humans and bots: fires the gun and plays the effects
  private async fire(targetId: number): Promise<ShotResult> {
    const game = this.copy(this.state() as GameState);
    const result = this.engine.shoot(game, targetId);
    this.lastShot.set({ result, key: Date.now() });
    this.shotEffects(result);
    await this.commit(game);
    return result;
  }

  /*
    Plays every bot turn in a row until it is a human's turn (or the game ends).
    Each step waits a moment so people can follow what the bot is doing.
  */
  private async runBots(): Promise<void> {
    const runId = ++this.botRunId;
    const stillRunning = () => runId === this.botRunId && this.state()?.phase === 'playing';

    while (stillRunning()) {
      const game = this.state() as GameState;
      const bot = game.players[game.currentIndex];
      if (!bot.isBot) {
        break;
      }
      this.busy.set(true);
      await delay(1000);

      // Item attempts: (hold limit / 2) rolls, each with chance (usable items / hold limit)
      const attempts = botItemAttempts(game.config.holdLimit);
      for (let i = 0; i < attempts && stillRunning(); i++) {
        const copy = this.copy(this.state() as GameState);
        const choice = botPickItem(this.engine, copy, copy.players[copy.currentIndex]);
        if (choice) {
          const result = this.engine.useItem(copy, choice.index, choice.options);
          if (result.ok) {
            this.itemEffects(copy, result);
            await this.commit(copy);
            await delay(900);
          }
        }
      }
      if (!stillRunning()) {
        break;
      }

      const before = this.state() as GameState;
      const target = botPickTarget(this.engine, before, before.players[before.currentIndex]);
      await this.fire(target);
      await delay(this.reducedMotion() ? 500 : 1100);
    }

    if (runId === this.botRunId) {
      this.busy.set(false);
    }
  }

  // Saves the new state: shows it on screen, then writes it to device storage
  private async commit(game: GameState): Promise<void> {
    this.state.set(game);
    if (game.phase === 'over') {
      this.hasSavedGame.set(false);
      await this.storage.remove(SAVED_GAME_KEY);
      await this.records.addFromGame(game);
    } else {
      this.hasSavedGame.set(true);
      await this.storage.save(SAVED_GAME_KEY, game);
    }
  }

  // Sound and vibration for a shot
  private shotEffects(result: ShotResult): void {
    if (!result.live) {
      this.sound.click();
      void this.haptics.blankShot();
    } else {
      this.sound.bang(result.lit);
      void this.haptics.liveShot(result.lit);
      if (result.blocked) {
        setTimeout(() => this.sound.clang(), 250);
        void this.haptics.saved();
      }
      if (result.absorbed) {
        setTimeout(() => this.sound.heal(), 250); // the Absorber turned the hit into healing
        void this.haptics.saved();
      }
      if (result.revived) {
        setTimeout(() => this.sound.heal(), 350);
        void this.haptics.saved();
      }
      if (result.eliminated && !result.gameOver) {
        void this.haptics.knockedOut();
      }
    }
    if (result.gameOver) {
      setTimeout(() => this.sound.win(), 600);
      void this.haptics.win();
    } else if (result.roundOver) {
      setTimeout(() => this.sound.spin(), 700);
    }
  }

  private itemEffects(game: GameState, result: ItemResult): void {
    if (result.message.includes('Bandage')) {
      this.sound.heal();
    } else {
      this.sound.item();
    }
    void this.haptics.itemUsed();
    if (result.roundOver) {
      setTimeout(() => this.sound.spin(), 500);
    }
  }

  // A deep copy, so the old state is never changed (Angular signals need a new object to notice a change)
  private copy(game: GameState): GameState {
    return structuredClone(game);
  }

  private reducedMotion(): boolean {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }
}
