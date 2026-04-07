import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { Router } from '@angular/router';
import { Navbar } from '../../components/navbar/navbar';
import { AuthService } from '../../services/auth';
import { NotificationService } from '../../services/notification';
import { User } from '../../models/user.model';

@Component({
  selector: 'app-update-profile',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatDividerModule,
    Navbar
  ],
  templateUrl: './update-profile.html',
  styleUrl: './update-profile.css'
})
export class UpdateProfile implements OnInit {
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  profileForm!: FormGroup;
  currentUser: User | null = null;
  previewImage: string | null = null;

  isLoading = false;
  justSaved = false;
  hidePassword = true;
  hideConfirmPassword = true;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private notificationService: NotificationService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();

    if (!this.currentUser) {
      this.router.navigate(['/login']);
      return;
    }

    this.previewImage = this.currentUser.avatar || null;

    this.profileForm = this.fb.group({
      name: [this.currentUser.name || '', [Validators.required, Validators.minLength(2)]],
      email: [this.currentUser.email || '', [Validators.required, Validators.email]],
      password: ['', [Validators.minLength(6)]],
      confirmPassword: ['']
    });
  }

  onUploadAvatar(): void {
    this.fileInput.nativeElement.click();
  }

  onFileSelected(event: Event): void {
    const target = event.target as HTMLInputElement;
    const files = target.files;

    if (!files || !files.length) {
      return;
    }

    const file = files[0];

    if (file.size > 5 * 1024 * 1024) {
      this.notificationService.error('File size must be less than 5MB');
      return;
    }

    if (!file.type.startsWith('image/')) {
      this.notificationService.error('Please select an image file');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e: ProgressEvent<FileReader>) => {
      if (e.target?.result) {
        this.previewImage = e.target.result as string;
      }
    };
    reader.readAsDataURL(file);

    target.value = '';
  }

  onSave(): void {
    if (this.profileForm.invalid) {
      this.notificationService.invalidForm();
      return;
    }

    const password = this.profileForm.get('password')?.value;
    const confirmPassword = this.profileForm.get('confirmPassword')?.value;

    if (password && password !== confirmPassword) {
      this.notificationService.error('Passwords do not match');
      return;
    }

    this.isLoading = true;

    const updates: Partial<User> = {
      name: this.profileForm.get('name')?.value,
      email: this.profileForm.get('email')?.value,
      avatar: this.previewImage || this.currentUser?.avatar
    };

    if (password) {
      updates.password = password;
    }

    const response = this.authService.updateProfile(updates);
    this.isLoading = false;

    if (response.success) {
      this.currentUser = response.user || null;
      this.justSaved = true;
      this.notificationService.success?.('Profile updated successfully');
    } else {
      this.notificationService.error(response.message);
    }
  }

  goBack(): void {
    this.router.navigate(['/dashboard']);
  }

  onCancel(): void {
    this.router.navigate(['/profile']);
  }

  togglePasswordVisibility(): void {
    this.hidePassword = !this.hidePassword;
  }

  toggleConfirmPasswordVisibility(): void {
    this.hideConfirmPassword = !this.hideConfirmPassword;
  }
}