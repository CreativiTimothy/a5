import { Component, computed } from '@angular/core';
import {
  AlertController,
  IonButton,
  IonContent,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonSegment,
  IonSegmentButton,
  IonToggle,
  ToastController,
} from '@ionic/angular';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';
import { SettingStepperComponent } from '../../components/setting-stepper/setting-stepper.component';
import { ItemType, Settings } from '../../models/game.models';
import { ITEM_TYPES, ITEMS, LIMITS } from '../../models/items.data';
import { GameService } from '../../services/game.service';
import { HapticsService } from '../../services/haptics.service';
import { RecordsService } from '../../services/records.service';
import { SettingsService } from '../../services/settings.service';
import { SoundService } from '../../services/sound.service';
import { StorageService } from '../../services/storage.service';

// Settings tab. Every change is checked and saved to device storage right away.
@Component({
  selector: 'app-settings',
  templateUrl: './settings.page.html',
  styleUrls: ['./settings.page.scss'],
  imports: [
    IonContent,
    IonList,
    IonItem,
    IonLabel,
    IonToggle,
    IonInput,
    IonButton,
    IonIcon,
    IonSegment,
    IonSegmentButton,
    PageHeaderComponent,
    SettingStepperComponent,
  ],
})
export class SettingsPage {
  readonly limits = LIMITS;
  readonly itemTypes = ITEM_TYPES;
  readonly items = ITEMS;

  // Shortcut so the template can write s().maxHp instead of settings.settings().maxHp
  readonly s = computed(() => this.settings.settings());

  readonly noItemsEnabled = computed(() => ITEM_TYPES.every((t) => !this.s().enabledItems[t]));

  constructor(
    public settings: SettingsService,
    private haptics: HapticsService,
    private sound: SoundService,
    private storage: StorageService,
    private records: RecordsService,
    private game: GameService,
    private alerts: AlertController,
    private toasts: ToastController,
  ) {}

  set(changes: Partial<Settings>): void {
    void this.settings.update(changes);
  }

  // Min/max pairs: moving one past the other drags the other along, so min <= max always holds
  setMinBullets(v: number): void {
    this.set({ minBullets: v, maxBullets: Math.max(v, this.s().maxBullets) });
  }

  setMaxBullets(v: number): void {
    this.set({ maxBullets: v, minBullets: Math.min(v, this.s().minBullets) });
  }

  setMinItems(v: number): void {
    this.set({ minItems: v, maxItems: Math.max(v, this.s().maxItems) });
  }

  setMaxItems(v: number): void {
    this.set({ maxItems: v, minItems: Math.min(v, this.s().minItems) });
  }

  toggleItem(type: ItemType, event: CustomEvent): void {
    void this.settings.toggleItem(type, event.detail.checked as boolean);
  }

  setAllItems(enabled: boolean): void {
    const all = Object.fromEntries(ITEM_TYPES.map((t) => [t, enabled])) as Record<ItemType, boolean>;
    this.set({ enabledItems: all });
  }

  setName(index: number, value: string | null | undefined): void {
    const names = [...this.s().playerNames];
    names[index] = value ?? '';
    this.set({ playerNames: names }); // empty names are replaced by the default in validate()
  }

  setTheme(value: unknown): void {
    if (value === 'dark' || value === 'light' || value === 'contrast') {
      this.set({ theme: value });
    }
  }

  testVibration(): void {
    void this.haptics.test();
  }

  testSound(): void {
    this.sound.test();
  }

  async restoreDefaults(): Promise<void> {
    const alert = await this.alerts.create({
      header: 'Restore default settings?',
      message: 'All settings go back to how they were when the app was installed. Your records and saved game are kept.',
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        {
          text: 'Restore',
          handler: async () => {
            await this.settings.restoreDefaults();
            await this.toast('Default settings restored.');
          },
        },
      ],
    });
    await alert.present();
  }

  async clearAllData(): Promise<void> {
    const alert = await this.alerts.create({
      header: 'Delete all saved data?',
      message: 'This deletes your settings, match records and unfinished game from this device. This cannot be undone.',
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        {
          text: 'Delete everything',
          role: 'destructive',
          handler: async () => {
            await this.game.quit();
            await this.records.clear();
            await this.storage.clearAll();
            await this.settings.restoreDefaults();
            await this.toast('All saved data was deleted.');
          },
        },
      ],
    });
    await alert.present();
  }

  private async toast(message: string): Promise<void> {
    const toast = await this.toasts.create({ message, duration: 2000, position: 'top' });
    await toast.present();
  }
}
