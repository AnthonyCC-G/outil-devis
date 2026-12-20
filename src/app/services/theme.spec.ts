import { TestBed } from '@angular/core/testing';

import { Theme } from './theme';

describe('Theme', () => {
  beforeEach(() => {
    // On repart d'un état propre : rien de mémorisé, pas de classe sur <html>.
    localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  it("démarre en clair quand rien n'est mémorisé", () => {
    const service = TestBed.inject(Theme);

    expect(service.theme()).toBe('clair');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('bascule en sombre : pose la classe dark et mémorise le choix', () => {
    const service = TestBed.inject(Theme);
    service.basculer();

    expect(service.theme()).toBe('sombre');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('outil-devis.theme')).toBe('sombre');
  });

  it('rebascule en clair : retire la classe dark', () => {
    const service = TestBed.inject(Theme);
    service.basculer();
    service.basculer();

    expect(service.theme()).toBe('clair');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('reprend le choix mémorisé au démarrage', () => {
    // On mémorise AVANT de créer le service, car il lit le localStorage au démarrage.
    localStorage.setItem('outil-devis.theme', 'sombre');
    const service = TestBed.inject(Theme);

    expect(service.theme()).toBe('sombre');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('ignore une valeur mémorisée invalide', () => {
    localStorage.setItem('outil-devis.theme', 'violet');
    const service = TestBed.inject(Theme);

    expect(service.theme()).toBe('clair');
  });
});
