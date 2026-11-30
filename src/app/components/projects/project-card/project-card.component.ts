import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MdbRippleModule } from 'mdb-angular-ui-kit/ripple';
/*import { ProjectResponse } from '../../../models/project/project-response';*/
import { ProjectCardData } from '../../../models/project';
@Component({
  selector: 'app-project-card',
  imports: [RouterLink, MdbRippleModule],
  templateUrl: './project-card.component.html',
  styleUrl: './project-card.component.scss'
})
export class ProjectCardComponent {

  @Input() project!: ProjectCardData;


  @Input() podeGerenciar = false;

  @Output() edit = new EventEmitter<ProjectCardData>();
}

