import { Component, Input } from '@angular/core';
import { IonIcon } from '@ionic/angular';

/*
  Re-used component: one bullet. Used in the gun display, the "fired this round" row,
  the Rules page and pop-ups.
  Accessibility: the bullet never relies on color alone. It always shows the words
  LIVE / BLANK / ? and has an aria-label for screen readers.
*/
@Component({
  selector: 'app-bullet-chip',
  templateUrl: './bullet-chip.component.html',
  styleUrls: ['./bullet-chip.component.scss'],
  imports: [IonIcon],
})
export class BulletChipComponent {
  @Input() kind: 'live' | 'blank' | 'unknown' = 'unknown';
  @Input() lit = false;
  @Input() inverted = false; // an Inverter flipped this bullet; "kind" is how it was originally loaded
  @Input() size: 'sm' | 'md' | 'lg' = 'md';

  // A getter is calculated every time the template reads it
  get label(): string {
    return this.kind === 'live' ? 'LIVE' : this.kind === 'blank' ? 'BLANK' : '?';
  }

  get spokenLabel(): string {
    const name = this.kind === 'unknown' ? 'Unknown bullet' : `${this.label.toLowerCase()} bullet`;
    const flipped = this.inverted ? `, inverted to ${this.kind === 'live' ? 'blank' : 'live'}` : '';
    return this.lit ? `${name}${flipped}, lit` : `${name}${flipped}`;
  }
}
