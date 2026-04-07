import { Injectable } from '@angular/core';
import { MatSnackBar, MatSnackBarConfig } from '@angular/material/snack-bar';
import Swal from 'sweetalert2';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  constructor(private snackBar: MatSnackBar) {}

  // Snackbar notifications
  success(message: string, duration: number = 3000): void {
    this.snackBar.open(message, 'Close', {
      duration,
      horizontalPosition: 'end',
      verticalPosition: 'bottom',
      panelClass: ['success-snackbar']
    });
  }

  error(message: string, duration: number = 5000): void {
    this.snackBar.open(message, 'Close', {
      duration,
      horizontalPosition: 'end',
      verticalPosition: 'bottom',
      panelClass: ['error-snackbar']
    });
  }

  info(message: string, duration: number = 3000): void {
    this.snackBar.open(message, 'Close', {
      duration,
      horizontalPosition: 'end',
      verticalPosition: 'bottom',
      panelClass: ['info-snackbar']
    });
  }

  warning(message: string, duration: number = 4000): void {
    this.snackBar.open(message, 'Close', {
      duration,
      horizontalPosition: 'end',
      verticalPosition: 'bottom',
      panelClass: ['warning-snackbar']
    });
  }

  // SweetAlert2 notifications
  async confirmDelete(title: string = 'Are you sure?', text: string = 'This action cannot be undone!'): Promise<boolean> {
    const result = await Swal.fire({
      title,
      text,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#FF6B6B',
      cancelButtonColor: '#6C757D',
      confirmButtonText: 'Yes, delete it!',
      cancelButtonText: 'Cancel'
    });
    return result.isConfirmed;
  }

  async showAlert(title: string, text: string, icon: 'success' | 'error' | 'info' | 'warning' = 'info'): Promise<void> {
    await Swal.fire({
      title,
      text,
      icon,
      confirmButtonColor: '#4ECDC4'
    });
  }

  // Action notifications
  taskAdded(): void {
    this.success('✅ Task added successfully');
  }

  taskUpdated(): void {
    this.success('✏️ Task updated successfully');
  }

  taskDeleted(): void {
    this.success('🗑️ Task deleted successfully');
  }

  taskMoved(status: string): void {
    this.success(`📋 Task moved to ${status}`);
  }

  taskReordered(): void {
    this.info('📌 Tasks reordered');
  }

  loginSuccess(): void {
    this.success('🚀 Login successful! Welcome back');
  }

  logoutSuccess(): void {
    this.success('👋 Logged out successfully');
  }

  profileUpdated(): void {
    this.success('👤 Profile updated successfully');
  }

  registrationSuccess(): void {
    this.success('✨ Registration successful! Welcome to Kanban Manager');
  }

  invalidForm(): void {
    this.error('⚠️ Please fill all required fields correctly');
  }

  fileUploadSuccess(): void {
    this.success('📸 Avatar uploaded successfully');
  }

  fileUploadError(): void {
    this.error('❌ Error uploading file. Please try again');
  }
}
