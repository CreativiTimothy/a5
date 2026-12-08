import { Component } from '@angular/core';
import { IonIcon, IonLabel, IonTabBar, IonTabButton, IonTabs } from '@ionic/angular';

// The bottom tab bar (Apple/Google guidelines: a tab bar is for moving between the main sections)
@Component({
  selector: 'app-tabs',
  template: `
    <ion-tabs>
      <ion-tab-bar slot="bottom">
        <ion-tab-button tab="play" href="/tabs/play">
          <ion-icon name="game-controller" aria-hidden="true"></ion-icon>
          <ion-label>Play</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="rules" href="/tabs/rules">
          <ion-icon name="book" aria-hidden="true"></ion-icon>
          <ion-label>Rules</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="records" href="/tabs/records">
          <ion-icon name="stats-chart" aria-hidden="true"></ion-icon>
          <ion-label>Records</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="settings" href="/tabs/settings">
          <ion-icon name="settings" aria-hidden="true"></ion-icon>
          <ion-label>Settings</ion-label>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  `,
  imports: [IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel],
})
export class TabsPage {}
