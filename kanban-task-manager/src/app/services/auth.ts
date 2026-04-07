import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { User, AuthRequest, AuthResponse } from '../models/user.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly STORAGE_KEY = 'kanban_user';
  private readonly USERS_STORAGE_KEY = 'kanban_users';

  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  private isAuthenticatedSubject = new BehaviorSubject<boolean>(false);
  public isAuthenticated$ = this.isAuthenticatedSubject.asObservable();

  constructor() {
    this.loadCurrentUser();
  }

  loadCurrentUser(): void {
    const storedUser = localStorage.getItem(this.STORAGE_KEY);

    if (storedUser) {
      const user: User = JSON.parse(storedUser);
      this.currentUserSubject.next(user);
      this.isAuthenticatedSubject.next(true);
    }
  }

  login(request: AuthRequest): AuthResponse {
    const users = this.getAllUsers();
    const user = users.find(
      (u) => u.email === request.email && u.password === request.password
    );

    if (user) {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(user));
      this.currentUserSubject.next(user);
      this.isAuthenticatedSubject.next(true);

      return {
        success: true,
        user,
        message: 'Login successful'
      };
    }

    return {
      success: false,
      message: 'Invalid email or password'
    };
  }

  register(user: Omit<User, 'id' | 'createdAt'>): AuthResponse {
    const users = this.getAllUsers();

    if (users.some((u) => u.email === user.email)) {
      return {
        success: false,
        message: 'Email already registered'
      };
    }

    const newUser: User = {
      ...user,
      id: 'user_' + Date.now(),
      createdAt: new Date(),
      updatedAt: new Date()
    };

    users.push(newUser);
    localStorage.setItem(this.USERS_STORAGE_KEY, JSON.stringify(users));
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(newUser));
    this.currentUserSubject.next(newUser);
    this.isAuthenticatedSubject.next(true);

    return {
      success: true,
      user: newUser,
      message: 'Registration successful'
    };
  }

  logout(): void {
    localStorage.removeItem(this.STORAGE_KEY);
    this.currentUserSubject.next(null);
    this.isAuthenticatedSubject.next(false);
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.getValue();
  }

  isAuthenticated(): boolean {
    return this.isAuthenticatedSubject.getValue();
  }

  updateProfile(updates: Partial<User>): AuthResponse {
    const currentUser = this.getCurrentUser();

    if (!currentUser) {
      return {
        success: false,
        message: 'No user logged in'
      };
    }

    const updatedUser: User = {
      ...currentUser,
      ...updates,
      updatedAt: new Date()
    };

    const users = this.getAllUsers();
    const userIndex = users.findIndex((u) => u.id === currentUser.id);

    if (userIndex !== -1) {
      users[userIndex] = updatedUser;
      localStorage.setItem(this.USERS_STORAGE_KEY, JSON.stringify(users));
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(updatedUser));
      this.currentUserSubject.next(updatedUser);

      return {
        success: true,
        user: updatedUser,
        message: 'Profile updated successfully'
      };
    }

    return {
      success: false,
      message: 'User not found'
    };
  }

  private getAllUsers(): User[] {
    const storedUsers = localStorage.getItem(this.USERS_STORAGE_KEY);

    if (storedUsers) {
      return JSON.parse(storedUsers);
    }

    const defaultUsers = this.getDefaultUsers();
    localStorage.setItem(this.USERS_STORAGE_KEY, JSON.stringify(defaultUsers));
    return defaultUsers;
  }

  private getDefaultUsers(): User[] {
    return [
      {
        id: 'user_1',
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=john',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'user_2',
        name: 'Jane Smith',
        email: 'jane@example.com',
        password: 'password123',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=jane',
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];
  }
}