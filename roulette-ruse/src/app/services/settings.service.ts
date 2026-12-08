import { Injectable, signal } from '@angular/core';
import { GameConfig, ItemType, Settings } from '../models/game.models';
import { DEFAULT_SETTINGS, ITEM_TYPES, LIMITS } from '../models/items.data';
import { StorageService } from './storage.service';

const SETTINGS_KEY = 'rr-settings';

// Keeps a number inside a range (and turns bad values like NaN into the minimum)
function clamp(value: number, min: number, max: number): number {
  const n = Math.round(Number(value));
  if (Number.isNaN(n)) {
    return min;
  }
  return Math.min(max, Math.max(min, n));
}

/*
  Holds the player's settings, checks them, saves them to device storage, and applies the
  display settings (theme and color-blind mode) by putting CSS classes on the <html> element.
*/
@Injectable({
  providedIn: 'root',
})
export class SettingsService {
  // A signal holds a value and tells Angular to redraw anything that uses it when it changes
  readonly settings = signal<Settings>(this.copyDefaults());

  constructor(private storage: StorageService) {} // Angular injects the StorageService here

  // Called once when the app starts
  async load(): Promise<void> {
    const saved = await this.storage.load<Partial<Settings>>(SETTINGS_KEY, {});
    // Merge with the defaults so settings added in a newer version still get a value
    const merged: Settings = {
      ...this.copyDefaults(),
      ...saved,
      enabledItems: { ...DEFAULT_SETTINGS.enabledItems, ...(saved.enabledItems ?? {}) },
    };
    this.settings.set(this.validate(merged));
    this.apply();
  }

  // Changes one or more settings, then checks, applies and saves them
  async update(changes: Partial<Settings>): Promise<void> {
    this.settings.set(this.validate({ ...this.settings(), ...changes }));
    this.apply();
    await this.storage.save(SETTINGS_KEY, this.settings());
  }

  async toggleItem(type: ItemType, enabled: boolean): Promise<void> {
    await this.update({ enabledItems: { ...this.settings().enabledItems, [type]: enabled } });
  }

  async restoreDefaults(): Promise<void> {
    await this.update(this.copyDefaults());
  }

  // The rule settings that get copied into a new game
  gameConfig(): GameConfig {
    const s = this.settings();
    return {
      maxHp: s.maxHp,
      minBullets: s.minBullets,
      maxBullets: s.maxBullets,
      minItems: s.minItems,
      maxItems: s.maxItems,
      holdLimit: s.holdLimit,
      roundLimit: s.roundLimit,
      enabledItems: ITEM_TYPES.filter((t) => s.enabledItems[t]),
    };
  }

  /*
    Error checking: keeps every number in its allowed range and makes sure min <= max.
    If the user raises a minimum above the maximum, the maximum moves up with it (and vice versa
    is handled by the page, which changes the min when the max goes below it).
  */
  validate(s: Settings): Settings {
    const result = { ...s };
    result.maxHp = clamp(s.maxHp, LIMITS.maxHp.min, LIMITS.maxHp.max);
    result.minBullets = clamp(s.minBullets, LIMITS.bullets.min, LIMITS.bullets.max);
    result.maxBullets = clamp(s.maxBullets, LIMITS.bullets.min, LIMITS.bullets.max);
    result.minItems = clamp(s.minItems, LIMITS.items.min, LIMITS.items.max);
    result.maxItems = clamp(s.maxItems, LIMITS.items.min, LIMITS.items.max);
    result.holdLimit = clamp(s.holdLimit, LIMITS.holdLimit.min, LIMITS.holdLimit.max);
    result.roundLimit = clamp(s.roundLimit, LIMITS.roundLimit.min, LIMITS.roundLimit.max);
    if (result.minBullets > result.maxBullets) {
      result.maxBullets = result.minBullets;
    }
    if (result.minItems > result.maxItems) {
      result.maxItems = result.minItems;
    }
    // Names: always 4, never empty, at most 16 characters
    result.playerNames = [0, 1, 2, 3].map((i) => {
      const name = (s.playerNames?.[i] ?? '').trim().slice(0, 16);
      return name || DEFAULT_SETTINGS.playerNames[i];
    });
    if (!['dark', 'light', 'contrast'].includes(result.theme)) {
      result.theme = 'dark';
    }
    return result;
  }

  // Applies the display settings by adding/removing CSS classes (see theme/variables.scss)
  private apply(): void {
    const s = this.settings();
    const root = document.documentElement; // the <html> element
    root.classList.toggle('theme-light', s.theme === 'light');
    root.classList.toggle('theme-contrast', s.theme === 'contrast');
    root.classList.toggle('colorblind', s.colorBlind);
  }

  // A fresh copy so the defaults object itself is never changed by accident
  private copyDefaults(): Settings {
    return JSON.parse(JSON.stringify(DEFAULT_SETTINGS)) as Settings;
  }
}
