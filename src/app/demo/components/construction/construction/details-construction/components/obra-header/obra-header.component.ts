import { Component, Input } from '@angular/core';
import { ConstructionDetails } from 'src/app/demo/api/constructionDetails';
import { fmtEUR } from '../../obra-format';

@Component({
  selector: 'app-obra-header',
  templateUrl: './obra-header.component.html',
  styleUrls: ['./obra-header.component.scss']
})
export class ObraHeaderComponent {

  @Input() details!: ConstructionDetails;

  readonly fmtEUR = fmtEUR;

  get timeOverrun(): number {
    const d = this.details;
    return d.totalDays > 0 ? Math.max(0, d.daysElapsed - d.totalDays) : 0;
  }

  get progressFill(): number {
    return Math.min(100, Math.max(0, this.details.timeProgress ?? 0));
  }
}
