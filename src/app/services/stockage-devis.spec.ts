import { TestBed } from '@angular/core/testing';

import { Devis } from '../models/devis.model';
import { StockageDevis } from './stockage-devis';

// Fabrique un devis de test : on ne précise que ce qui change d'un test à l'autre.
function creerDevis(id: string, numero: string): Devis {
  return {
    id,
    numero,
    dateCreation: '2026-12-19',
    dateValidite: '2027-01-19',
    emetteur: { nom: 'Emetteur', siret: '12345678900012', adresse: '1 rue du Test' },
    client: { nom: 'Client', adresse: '2 rue du Test' },
    lignes: [],
    remiseGlobalePct: 0,
    franchiseTva: false,
    conditions: '',
    statut: 'brouillon',
  };
}

describe('StockageDevis', () => {
  let service: StockageDevis;

  beforeEach(() => {
    // On vide le localStorage AVANT de créer le service, car il le lit au démarrage.
    localStorage.clear();
    service = TestBed.inject(StockageDevis);
  });

  it('démarre avec une liste vide', () => {
    expect(service.devis()).toEqual([]);
  });

  it('enregistre un devis et le retrouve par son id', () => {
    const devis = creerDevis('a', 'DEV-2026-001');
    service.enregistrer(devis);

    expect(service.devis().length).toBe(1);
    expect(service.trouver('a')).toEqual(devis);
  });

  it('remplace un devis existant au lieu de créer un doublon', () => {
    service.enregistrer(creerDevis('a', 'DEV-2026-001'));
    service.enregistrer({ ...creerDevis('a', 'DEV-2026-001'), conditions: 'Paiement à 30 jours' });

    expect(service.devis().length).toBe(1);
    expect(service.trouver('a')?.conditions).toBe('Paiement à 30 jours');
  });

  it('supprime un devis', () => {
    service.enregistrer(creerDevis('a', 'DEV-2026-001'));
    service.supprimer('a');

    expect(service.devis()).toEqual([]);
    expect(service.trouver('a')).toBeUndefined();
  });

  it('retrouve les devis après un rechargement (nouvelle instance du service)', () => {
    service.enregistrer(creerDevis('a', 'DEV-2026-001'));

    // On simule un rechargement de page : on jette l'instance et on en redemande une.
    // Le localStorage, lui, n'est pas vidé.
    TestBed.resetTestingModule();
    const nouveauService = TestBed.inject(StockageDevis);

    expect(nouveauService.trouver('a')).toBeDefined();
  });

  it('repart d’une liste vide si le contenu stocké est corrompu', () => {
    localStorage.setItem('outil-devis.devis', 'ceci n’est pas du JSON');
    TestBed.resetTestingModule();

    expect(TestBed.inject(StockageDevis).devis()).toEqual([]);
  });

  describe('numérotation', () => {
    it('attribue des numéros consécutifs', () => {
      expect(service.attribuerNumero(2026)).toBe('DEV-2026-001');
      expect(service.attribuerNumero(2026)).toBe('DEV-2026-002');
    });

    it('ne réutilise jamais le numéro d’un devis supprimé', () => {
      const numero = service.attribuerNumero(2026); // DEV-2026-001
      service.enregistrer(creerDevis('a', numero));
      service.supprimer('a');

      expect(service.attribuerNumero(2026)).toBe('DEV-2026-002');
    });

    it('garde un compteur par année', () => {
      service.attribuerNumero(2026);
      service.attribuerNumero(2026);

      expect(service.attribuerNumero(2027)).toBe('DEV-2027-001');
    });
  });

  describe('émetteur mémorisé', () => {
    it('renvoie null tant que rien n’est mémorisé', () => {
      expect(service.lireEmetteur()).toBeNull();
    });

    it('relit l’émetteur mémorisé', () => {
      const emetteur = { nom: 'Anthony', siret: '12345678900012', adresse: '1 rue de Lille' };
      service.memoriserEmetteur(emetteur);

      expect(service.lireEmetteur()).toEqual(emetteur);
    });
  });

  describe('duplication', () => {
    it('crée une copie avec une nouvelle identité et un nouveau numéro', () => {
      const annee = new Date().getFullYear();
      const numero = service.attribuerNumero(annee); // 001
      service.enregistrer(creerDevis('a', numero));

      const copie = service.dupliquer('a');

      expect(copie?.id).not.toBe('a');
      expect(copie?.numero).toBe(`DEV-${annee}-002`);
      expect(copie?.client).toEqual(service.trouver('a')?.client);
      // L'original est toujours là : il y a maintenant deux devis.
      expect(service.devis().length).toBe(2);
    });

    it('renvoie undefined si le devis à dupliquer n’existe pas', () => {
      expect(service.dupliquer('inconnu')).toBeUndefined();
      expect(service.devis()).toEqual([]);
    });
  });
});
