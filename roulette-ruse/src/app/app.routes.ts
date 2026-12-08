import { Routes } from '@angular/router';
import { TabsPage } from './tabs/tabs.page';

/*
  Every page (address) in the app. The 4 main pages live inside the tab bar;
  Setup and the Game table are full-screen pages without the tab bar.
  loadComponent loads a page's code only when it is first opened (lazy loading).
*/
export const routes: Routes = [
  {
    path: 'tabs',
    component: TabsPage,
    children: [
      { path: 'play', loadComponent: () => import('./pages/play/play.page').then((m) => m.PlayPage) },
      { path: 'rules', loadComponent: () => import('./pages/rules/rules.page').then((m) => m.RulesPage) },
      { path: 'records', loadComponent: () => import('./pages/records/records.page').then((m) => m.RecordsPage) },
      { path: 'settings', loadComponent: () => import('./pages/settings/settings.page').then((m) => m.SettingsPage) },
      { path: '', redirectTo: '/tabs/play', pathMatch: 'full' },
    ],
  },
  {
    // :mode is a route parameter: "single" or "multi"
    path: 'setup/:mode',
    loadComponent: () => import('./pages/setup/setup.page').then((m) => m.SetupPage),
  },
  {
    path: 'game',
    loadComponent: () => import('./pages/game/game.page').then((m) => m.GamePage),
  },
  { path: '', redirectTo: '/tabs/play', pathMatch: 'full' },
  // Any unknown address goes to the Play tab instead of a blank page
  { path: '**', redirectTo: '/tabs/play' },
];
