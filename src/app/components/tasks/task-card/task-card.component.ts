import { Component, EventEmitter, HostListener, Input, Output } from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import { MdbRippleModule } from 'mdb-angular-ui-kit/ripple';
import { MoveOption, Task, TaskStatus } from '../../../models/task';


@Component({
  selector: 'app-task-card',
  imports: [MdbRippleModule, TitleCasePipe],
  templateUrl: './task-card.component.html',
  styleUrl: './task-card.component.scss'
})
export class TaskCardComponent {

  @Input() task!: Task;

  @Input() projectName = '';

  @Input() assigneeInitials = '';

  @Input() concludedByName = '';

  @Input() moveOptions: MoveOption[] = [];

  @Input() canConclude = false;

  @Output() open = new EventEmitter<void>();

  @Output() move = new EventEmitter<TaskStatus>();

  @Output() conclude = new EventEmitter<void>();

  @Output() reopen = new EventEmitter<void>();

  @HostListener('click')
  onHostClick(): void {
    this.open.emit();
  }
}
