import { Component } from '@angular/core';
import { IonContent } from '@ionic/angular';
import { BulletChipComponent } from '../../components/bullet-chip/bullet-chip.component';
import { ItemCardComponent } from '../../components/item-card/item-card.component';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';
import { ITEM_TYPES } from '../../models/items.data';
import { SettingsService } from '../../services/settings.service';

// Rules / How to Play tab. The item list re-uses the same ItemCard component as the game table.
@Component({
  selector: 'app-rules',
  templateUrl: './rules.page.html',
  styleUrls: ['./rules.page.scss'],
  imports: [IonContent, PageHeaderComponent, ItemCardComponent, BulletChipComponent],
})
export class RulesPage {
  readonly itemTypes = ITEM_TYPES;
  readonly sections = [
    { id: 'goal', label: 'Goal' },
    { id: 'bullets', label: 'Bullets' },
    { id: 'turns', label: 'Turns' },
    { id: 'rounds', label: 'Rounds' },
    { id: 'items', label: 'Items' },
    { id: 'bots', label: 'Bots' },
  ];

  constructor(public settings: SettingsService) {}

  // Scrolls to a section and moves keyboard/screen-reader focus to its heading
  jump(id: string): void {
    const section = document.getElementById(id);
    if (!section) {
      return;
    }
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const heading = section.querySelector('h2');
    heading?.setAttribute('tabindex', '-1'); // lets a heading receive focus
    heading?.focus({ preventScroll: true });
  }
}
