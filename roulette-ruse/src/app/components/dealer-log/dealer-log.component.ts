import { AfterViewChecked, Component, ElementRef, Input, ViewChild } from '@angular/core';
import { LogEntry } from '../../models/game.models';

/*
  Re-used component: the dealer's running commentary.
  Accessibility: the list has role="log" and aria-live="polite". An ARIA live region tells
  screen readers to read new lines out loud as they are added, so a blind player hears
  "P1 shoots at Bot Ace... BANG!" without having to move focus.
  (aria-live docs: https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Attributes/aria-live)
*/
@Component({
  selector: 'app-dealer-log',
  templateUrl: './dealer-log.component.html',
  styleUrls: ['./dealer-log.component.scss'],
})
export class DealerLogComponent implements AfterViewChecked {
  @Input() entries: LogEntry[] = [];
  @Input() heading = 'Dealer';

  // @ViewChild gives the class access to the #scrollBox element in the template
  @ViewChild('scrollBox') scrollBox?: ElementRef<HTMLElement>;
  private lastCount = 0;

  // After Angular updates the view, scroll to the newest line if new lines were added
  ngAfterViewChecked(): void {
    const box = this.scrollBox?.nativeElement;
    if (box && this.entries.length !== this.lastCount) {
      this.lastCount = this.entries.length;
      box.scrollTop = box.scrollHeight;
    }
  }
}
