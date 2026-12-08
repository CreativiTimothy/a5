import { DatePipe } from '@angular/common';
import { Component, computed } from '@angular/core';
import { AlertController, IonButton, IonContent, IonIcon } from '@ionic/angular';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';
import { ITEMS } from '../../models/items.data';
import { RecordsService } from '../../services/records.service';

// Records tab: match history and stats, all loaded from device storage
@Component({
  selector: 'app-records',
  templateUrl: './records.page.html',
  styleUrls: ['./records.page.scss'],
  imports: [IonContent, IonButton, IonIcon, PageHeaderComponent, DatePipe], // DatePipe formats dates in the template
})
export class RecordsPage {
  readonly items = ITEMS;

  // The most-used item count, so the bars can be sized relative to it
  readonly topItemCount = computed(() => Math.max(1, ...this.records.itemTotals().map((t) => t.count)));

  constructor(
    public records: RecordsService,
    private alerts: AlertController,
  ) {}

  barWidth(count: number): string {
    return `${Math.round((count / this.topItemCount()) * 100)}%`;
  }

  async deleteOne(id: string, winner: string): Promise<void> {
    const alert = await this.alerts.create({
      header: 'Delete this match?',
      message: `The game won by ${winner} will be removed from your history.`,
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        { text: 'Delete', role: 'destructive', handler: () => this.records.deleteRecord(id) },
      ],
    });
    await alert.present();
  }

  async clearAll(): Promise<void> {
    const alert = await this.alerts.create({
      header: 'Clear all records?',
      message: 'Every saved match and stat will be deleted. This cannot be undone.',
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        { text: 'Clear all', role: 'destructive', handler: () => this.records.clear() },
      ],
    });
    await alert.present();
  }
}
