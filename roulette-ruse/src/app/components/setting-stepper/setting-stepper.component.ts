import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IonIcon } from '@ionic/angular';

/*
  Re-used component: a "− value +" control for number settings (used 7 times on the Settings page).
  Big buttons are easier to hit on a phone than a slider, and the value can never go out of range.
*/
@Component({
  selector: 'app-setting-stepper',
  templateUrl: './setting-stepper.component.html',
  styleUrls: ['./setting-stepper.component.scss'],
  imports: [IonIcon],
})
export class SettingStepperComponent {
  @Input() label = '';
  @Input() hint = '';
  @Input() value = 0;
  @Input() min = 0;
  @Input() max = 10;
  @Output() valueChange = new EventEmitter<number>(); // sends the new number to the parent page

  change(step: number): void {
    const next = Math.min(this.max, Math.max(this.min, this.value + step));
    if (next !== this.value) {
      this.valueChange.emit(next);
    }
  }
}
