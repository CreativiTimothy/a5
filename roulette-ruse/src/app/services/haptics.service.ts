import { Injectable } from '@angular/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'; // Capacitor plugin: the phone's vibration motor
import { SettingsService } from './settings.service';

/*
  Native device resource: vibration feedback at the table.
  Players pass one phone around, so a strong buzz when a live bullet fires lets everyone
  physically feel the shot, and a tiny tick on a blank tells the shooter they survived.
  On a phone/emulator this uses the real vibration motor; in a desktop browser
  Capacitor falls back to navigator.vibrate(), which most computers ignore.
*/
@Injectable({
  providedIn: 'root',
})
export class HapticsService {
  constructor(private settings: SettingsService) {}

  // Live bullet: a long heavy buzz (even longer when the bullet was lit)
  async liveShot(lit: boolean): Promise<void> {
    await this.run(async () => {
      await Haptics.impact({ style: ImpactStyle.Heavy });
      await Haptics.vibrate({ duration: lit ? 600 : 350 });
    });
  }

  // Blank: a light tick
  async blankShot(): Promise<void> {
    await this.run(() => Haptics.impact({ style: ImpactStyle.Light }));
  }

  // Shield block or revive: a "success" pattern
  async saved(): Promise<void> {
    await this.run(() => Haptics.notification({ type: NotificationType.Success }));
  }

  // A player is knocked out
  async knockedOut(): Promise<void> {
    await this.run(() => Haptics.notification({ type: NotificationType.Error }));
  }

  async win(): Promise<void> {
    await this.run(() => Haptics.notification({ type: NotificationType.Success }));
  }

  // A tiny tap when an item is used
  async itemUsed(): Promise<void> {
    await this.run(() => Haptics.impact({ style: ImpactStyle.Light }));
  }

  // "Test vibration" button in Settings (ignores the on/off setting so it can be tried first)
  async test(): Promise<void> {
    await this.run(() => Haptics.vibrate({ duration: 300 }), true);
  }

  // Only vibrates when the setting is on, and never lets a plugin error break the game
  private async run(action: () => Promise<void>, force = false): Promise<void> {
    if (!force && !this.settings.settings().vibration) {
      return;
    }
    try {
      await action();
    } catch (error) {
      console.warn('Vibration is not available on this device.', error);
    }
  }
}
