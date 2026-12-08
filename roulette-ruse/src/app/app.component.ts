import { Component, OnInit } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular';
import { registerIcons } from './icons';
import { GameService } from './services/game.service';
import { RecordsService } from './services/records.service';
import { SettingsService } from './services/settings.service';

// The root component. <ion-router-outlet> is where the router shows the current page.
@Component({
  selector: 'app-root',
  template: `
    <ion-app>
      <ion-router-outlet></ion-router-outlet>
    </ion-app>
  `,
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent implements OnInit {
  // Angular's dependency injection passes in the shared services
  constructor(
    private settings: SettingsService,
    private records: RecordsService,
    private game: GameService,
  ) {
    registerIcons();
  }

  // Load everything saved on the device once, when the app starts
  async ngOnInit(): Promise<void> {
    await this.settings.load(); // first, so the theme is applied right away
    await Promise.all([this.records.load(), this.game.load()]);
  }
}
