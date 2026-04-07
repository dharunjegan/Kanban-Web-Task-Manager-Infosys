import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatChipsModule } from '@angular/material/chips';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { Task } from '../../models/task.model';
import { TaskService } from '../../services/task';

@Component({
  selector: 'app-task-card',
  standalone: true,
  imports: [
    CommonModule,
    DragDropModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatChipsModule,
    MatDatepickerModule,
    MatNativeDateModule
  ],
  templateUrl: './task-card.html',
  styleUrl: './task-card.css'
})
export class TaskCard {
  @Input() task!: Task;
  @Output() delete = new EventEmitter<string>();
  @Output() edit = new EventEmitter<Task>();

  constructor(private taskService: TaskService) {}

  getPriorityColor(): string {
    switch (this.task?.priority) {
      case 'high':
        return '#FF6B6B';
      case 'medium':
        return '#FFD93D';
      case 'low':
        return '#6BCB77';
      default:
        return '#999999';
    }
  }

  getPriorityIcon(): string {
    switch (this.task?.priority) {
      case 'high':
        return 'bi-exclamation-circle-fill';
      case 'medium':
        return 'bi-dash-circle-fill';
      case 'low':
        return 'bi-check-circle-fill';
      default:
        return 'bi-circle';
    }
  }

  isOverdue(): boolean {
    if (!this.task?.deadline) {
      return false;
    }

    const deadline = new Date(this.task.deadline);
    const today = new Date();

    deadline.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);

    return deadline < today && this.task.status !== 'delivered';
  }

  getDaysRemaining(): number {
    if (!this.task?.deadline) {
      return 0;
    }

    const deadline = new Date(this.task.deadline);
    const today = new Date();

    deadline.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);

    const diffTime = deadline.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  formatStatus(status: string): string {
    const column = this.taskService.getColumns().find((col) => col.id === status);

    if (column?.title) {
      return column.title.toUpperCase();
    }

    return (status || 'unknown').replace(/-/g, ' ').toUpperCase();
  }

  onDelete(): void {
    if (this.task?.id) {
      this.delete.emit(this.task.id);
    }
  }

  onEdit(): void {
    if (this.task) {
      this.edit.emit(this.task);
    }
  }
}