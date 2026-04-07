import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatButtonModule } from '@angular/material/button';
import { Task, TaskPriority, TaskColumn } from '../../models/task.model';
import { TaskService } from '../../services/task';

@Component({
  selector: 'app-task-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatButtonModule
  ],
  templateUrl: './task-form.html',
  styleUrl: './task-form.css'
})
export class TaskForm {
  taskForm: FormGroup;
  isEdit = false;
  priorities: TaskPriority[] = ['low', 'medium', 'high'];
  statuses: TaskColumn[] = [];

  constructor(
    private fb: FormBuilder,
    private taskService: TaskService,
    public dialogRef: MatDialogRef<TaskForm>,
    @Inject(MAT_DIALOG_DATA) public data: Partial<Task> | null
  ) {
    this.statuses = this.taskService.getColumns();
    this.isEdit = !!data?.id;

    const defaultStatus = this.statuses.length ? this.statuses[0].id : 'new-task';

    this.taskForm = this.fb.group({
      title: [data?.title ?? '', [Validators.required, Validators.minLength(3)]],
      projectName: [data?.projectName ?? '', [Validators.required]],
      description: [data?.description ?? '', [Validators.maxLength(500)]],
      priority: [data?.priority ?? 'medium', [Validators.required]],
      deadline: [data?.deadline ? new Date(data.deadline) : new Date(), [Validators.required]],
      status: [data?.status ?? defaultStatus, [Validators.required]]
    });
  }

  onSubmit(): void {
    if (this.taskForm.invalid) {
      Object.keys(this.taskForm.controls).forEach((key) => {
        this.taskForm.get(key)?.markAsTouched();
      });
      return;
    }

    const formValue = this.taskForm.value;
    const result = this.isEdit ? { ...this.data, ...formValue } : formValue;
    this.dialogRef.close(result);
  }

  onCancel(): void {
    this.dialogRef.close();
  }

  getErrorMessage(field: string): string {
    const control = this.taskForm.get(field);

    if (control?.hasError('required')) {
      return `${field.charAt(0).toUpperCase() + field.slice(1)} is required`;
    }

    if (control?.hasError('minlength')) {
      return `${field} must be at least ${control.getError('minlength').requiredLength} characters`;
    }

    if (control?.hasError('maxlength')) {
      return `${field} cannot exceed ${control.getError('maxlength').requiredLength} characters`;
    }

    return '';
  }
}