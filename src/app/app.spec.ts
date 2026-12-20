import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { provideRouter } from '@angular/router';

describe('App', () => {
  beforeEach(() => {
    // État propre : aucun thème mémorisé, pas de classe sur <html>.
    localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      // Un routeur vide suffit : on ne teste pas la navigation,
      // seulement que l'appli s'affiche (le menu utilise RouterLink).
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Outil Devis');
  });

  it('bascule le thème au clic sur le bouton', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const bouton = (fixture.nativeElement as HTMLElement).querySelector(
      'header button',
    ) as HTMLButtonElement;

    expect(bouton.textContent).toContain('Mode sombre');

    bouton.click();
    await fixture.whenStable();

    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(bouton.textContent).toContain('Mode clair');
  });
});
