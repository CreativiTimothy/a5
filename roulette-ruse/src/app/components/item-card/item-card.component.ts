import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IonIcon } from '@ionic/angular';
import { ItemType } from '../../models/game.models';
import { ITEMS, ItemInfo } from '../../models/items.data';

/*
  Re-used component: one item, shown three different ways.
  - "chip":   small read-only tag (items in every player's hand, visible to everyone)
  - "action": a big button the current player taps to use the item
  - "info":   a card with the full rule (Rules page)
  @Output() + EventEmitter sends an event up to the parent page when the item is used.
*/
@Component({
  selector: 'app-item-card',
  templateUrl: './item-card.component.html',
  styleUrls: ['./item-card.component.scss'],
  imports: [IonIcon],
})
export class ItemCardComponent {
  @Input() type: ItemType = 'bandage';
  @Input() mode: 'chip' | 'action' | 'info' = 'chip';
  @Input() disabledReason: string | null = null; // why the item can't be used right now
  @Input() locked = false; // true while the game is busy (bot turn / animation)
  @Output() use = new EventEmitter<void>();

  get info(): ItemInfo {
    return ITEMS[this.type];
  }

  onUse(): void {
    if (!this.disabledReason && !this.locked) {
      this.use.emit(); // the parent page's (use)="..." handler runs
    }
  }
}
