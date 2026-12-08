import { Component, Input } from '@angular/core';
import { IonIcon } from '@ionic/angular';
import { Player } from '../../models/game.models';
import { ItemCardComponent } from '../item-card/item-card.component';

/*
  Re-used component: one player's spot at the table (shown 2-4 times in a game).
  Shows HP, status effects (Shield, Revive, Handcuffed) and the items they hold,
  which every player is allowed to see.
*/
@Component({
  selector: 'app-player-card',
  templateUrl: './player-card.component.html',
  styleUrls: ['./player-card.component.scss'],
  imports: [IonIcon, ItemCardComponent],
})
export class PlayerCardComponent {
  @Input({ required: true }) player!: Player; // "!" tells TypeScript the parent always provides it
  @Input() maxHp = 5;
  @Input() isCurrent = false;
  @Input() isWinner = false;
  @Input() hit = false; // true for a moment after being shot (plays the shake animation)

  // One entry per heart to draw: true = full, false = empty
  get hearts(): boolean[] {
    return Array.from({ length: this.maxHp }, (_, i) => i < this.player.hp);
  }

  // Everything about this player in one sentence for screen readers
  get summary(): string {
    const p = this.player;
    const parts = [`${p.name}${p.isBot ? ' (bot)' : ''}`];
    parts.push(p.alive ? `${p.hp} of ${this.maxHp} HP` : 'knocked out');
    if (this.isCurrent) parts.push('their turn');
    if (p.shield) parts.push('shield up');
    if (p.absorber) parts.push('absorber active');
    if (p.reviveArmed) parts.push('revive potion active');
    if (p.skipNext) parts.push('handcuffed');
    parts.push(p.items.length ? `${p.items.length} items` : 'no items');
    return parts.join(', ');
  }
}
