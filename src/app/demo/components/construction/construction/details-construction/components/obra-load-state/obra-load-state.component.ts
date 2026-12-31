import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-obra-load-state',
  templateUrl: './obra-load-state.component.html',
  styleUrls: ['./obra-load-state.component.scss']
})
export class ObraLoadStateComponent {

  @Input() error = '';
  @Output() retry = new EventEmitter<void>();
  @Output() goBack = new EventEmitter<void>();
}
