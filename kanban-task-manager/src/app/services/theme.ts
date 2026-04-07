import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private readonly THEME_STORAGE_KEY = 'kanban_theme';
  private darkModeSubject = new BehaviorSubject<boolean>(this.getStoredTheme());
  public darkMode$ = this.darkModeSubject.asObservable();

  constructor() {
    this.applyTheme(this.darkModeSubject.getValue());
  }

  toggleDarkMode(): void {
    const isDarkMode = !this.darkModeSubject.getValue();
    this.darkModeSubject.next(isDarkMode);
    this.applyTheme(isDarkMode);
    localStorage.setItem(this.THEME_STORAGE_KEY, JSON.stringify(isDarkMode));
  }

  isDarkMode(): boolean {
    return this.darkModeSubject.getValue();
  }

  setDarkMode(isDark: boolean): void {
    this.darkModeSubject.next(isDark);
    this.applyTheme(isDark);
    localStorage.setItem(this.THEME_STORAGE_KEY, JSON.stringify(isDark));
  }

  private applyTheme(isDark: boolean): void {
    const htmlElement = document.documentElement;
    if (isDark) {
      htmlElement.setAttribute('data-theme', 'dark');
      document.body.classList.add('dark-theme');
      document.body.classList.remove('light-theme');
    } else {
      htmlElement.setAttribute('data-theme', 'light');
      document.body.classList.add('light-theme');
      document.body.classList.remove('dark-theme');
    }
  }

  private getStoredTheme(): boolean {
    const stored = localStorage.getItem(this.THEME_STORAGE_KEY);
    if (stored !== null) {
      return JSON.parse(stored);
    }
    // Check system preference
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
}
