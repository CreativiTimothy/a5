import { Component, Input } from '@angular/core';
import { IonBackButton, IonButtons, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';

/*
  Re-used component: the header at the top of every page.
  @Input() lets each page pass in its own heading (data flows from parent to child).
  <ng-content> lets a page put extra buttons on the right side of the header.
*/
@Component({
  selector: 'app-page-header',
  templateUrl: './page-header.component.html',
  styleUrls: ['./page-header.component.scss'],
  imports: [IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton],
})
export class PageHeaderComponent {
  @Input() heading = '';
  @Input() backHref = ''; // when set, a back button is shown that goes to this address
}
