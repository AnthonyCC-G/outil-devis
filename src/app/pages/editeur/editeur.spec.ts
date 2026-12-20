import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ExportPdf } from '../../services/export-pdf';

import { Editeur } from './editeur';

describe('Editeur', () => {
  let component: Editeur;
  let fixture: ComponentFixture<Editeur>;

  const emetteur = { nom: 'Anthony', siret: '12345678900012', adresse: '1 rue de Lille' };

  beforeEach(async () => {
    // On part d'un navigateur "neuf" : aucun émetteur mémorisé, aucun devis.
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [Editeur],
      // Un routeur vide suffit : on ne teste pas la navigation, seulement que la page se crée.
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Editeur);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  // On nettoie après chaque test pour ne rien laisser dans le localStorage.
  afterEach(() => localStorage.clear());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('préremplit l’émetteur mémorisé pour un nouveau devis', () => {
    localStorage.setItem('outil-devis.emetteur', JSON.stringify(emetteur));

    // Un second composant, créé APRÈS avoir rempli le localStorage : il le lit au démarrage.
    const autre = TestBed.createComponent(Editeur).componentInstance;

    expect(autre.form.controls.emetteur.getRawValue()).toEqual(emetteur);
  });

  it('mémorise l’émetteur à l’enregistrement', () => {
    // On remplit juste ce qu'il faut pour rendre le formulaire valide.
    component.form.patchValue({
      emetteur,
      client: { nom: 'Client', adresse: '2 rue du Test' },
    });
    component.lignes.at(0).patchValue({ description: 'Prestation' });

    component.enregistrer();

    const stocke = JSON.parse(localStorage.getItem('outil-devis.emetteur') ?? 'null');
    expect(stocke).toEqual(emetteur);
  });

  it('repart d’un devis vierge après avoir vidé le formulaire', () => {
    component.form.patchValue({
      emetteur,
      client: { nom: 'Client', adresse: '2 rue du Test' },
    });
    component.lignes.at(0).patchValue({ description: 'Prestation' });
    component.enregistrer();

    component.viderFormulaire();

    // Le formulaire est vide donc invalide, mais l'émetteur mémorisé est de retour.
    expect(component.form.invalid).toBe(true);
    expect(component.form.controls.emetteur.getRawValue()).toEqual(emetteur);
    expect(component.titre()).toBe('Nouveau devis');

    // On remplit et on enregistre : cela doit créer un SECOND devis, pas écraser le premier.
    component.form.patchValue({ client: { nom: 'Autre client', adresse: '3 rue du Test' } });
    component.lignes.at(0).patchValue({ description: 'Autre prestation' });
    component.enregistrer();

    const devis = JSON.parse(localStorage.getItem('outil-devis.devis') ?? '[]');
    expect(devis.length).toBe(2);
  });

  it('n’active le bouton PDF qu’une fois le devis enregistré', () => {
    expect(component.peutTelecharger()).toBe(false);

    component.form.patchValue({
      emetteur,
      client: { nom: 'Client', adresse: '2 rue du Test' },
    });
    component.lignes.at(0).patchValue({ description: 'Prestation' });
    component.enregistrer();
    expect(component.peutTelecharger()).toBe(true);

    component.viderFormulaire();
    expect(component.peutTelecharger()).toBe(false);
  });

  it('télécharge le PDF du devis enregistré', async () => {
    // spyOn "espionne" la méthode : on vérifie qu'elle est appelée, sans créer de vrai PDF.
    const espion = vi.spyOn(TestBed.inject(ExportPdf), 'telecharger').mockResolvedValue();

    component.form.patchValue({
      emetteur,
      client: { nom: 'Client', adresse: '2 rue du Test' },
    });
    component.lignes.at(0).patchValue({ description: 'Prestation' });
    component.enregistrer();

    await component.telechargerPdf();

    expect(espion).toHaveBeenCalledTimes(1);
    expect(espion).toHaveBeenCalledWith(
      expect.objectContaining({ client: { nom: 'Client', adresse: '2 rue du Test' } }),
    );
  });
});
