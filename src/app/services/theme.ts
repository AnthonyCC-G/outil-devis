import { Injectable, signal } from '@angular/core';

export type ThemeChoisi = 'clair' | 'sombre';

const CLE_THEME = 'outil-devis.theme';

@Injectable({ providedIn: 'root' })
export class Theme {
  private readonly actuel = signal<ThemeChoisi>(this.lireThemeInitial());

  readonly theme = this.actuel.asReadonly();

  constructor() {
    this.appliquer(this.actuel());
  }

  // Passe de clair à sombre, et inversement.
  basculer(): void {
    const suivant: ThemeChoisi = this.actuel() === 'clair' ? 'sombre' : 'clair';
    this.actuel.set(suivant);
    localStorage.setItem(CLE_THEME, suivant);
    this.appliquer(suivant);
  }

  private appliquer(theme: ThemeChoisi): void {
    document.documentElement.classList.toggle('dark', theme === 'sombre');
  }

  private lireThemeInitial(): ThemeChoisi {
    const memorise = localStorage.getItem(CLE_THEME);
    if (memorise === 'clair' || memorise === 'sombre') {
      return memorise;
    }
    const systemeSombre = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    return systemeSombre ? 'sombre' : 'clair';
  }
}
