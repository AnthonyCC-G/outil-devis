import { TestBed } from '@angular/core/testing';

import { Devis, LigneDevis } from '../models/devis.model';
import { CalculDevis } from './calcul-devis';

// Fabrique un devis de test : on ne précise que ce qui change d'un test à l'autre.
// Les valeurs après le "=" sont des valeurs par défaut (pas de remise, avec TVA).
function creerDevis(lignes: LigneDevis[], remiseGlobalePct = 0, franchiseTva = false): Devis {
  return {
    id: 'test',
    numero: 'DEV-2026-001',
    dateCreation: '2026-12-19',
    dateValidite: '2027-01-19',
    emetteur: { nom: 'Emetteur', siret: '12345678900012', adresse: '1 rue du Test' },
    client: { nom: 'Client', adresse: '2 rue du Test' },
    lignes,
    remiseGlobalePct,
    franchiseTva,
    conditions: '',
    statut: 'brouillon',
  };
}

// Les deux lignes de l'exemple calculé à la main.
const lignes: LigneDevis[] = [
  { description: 'Développement', quantite: 10, unite: 'heure', prixUnitaireHt: 50, tauxTva: 20 },
  { description: 'Licence', quantite: 2, unite: 'pièce', prixUnitaireHt: 100, tauxTva: 10 },
];

describe('CalculDevis', () => {
  let service: CalculDevis;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CalculDevis);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('calcule le total HT d une ligne', () => {
    expect(service.totalLigneHt(lignes[0])).toBe(500);
  });

  it('arrondit au centime (3 x 0,10 donne 0,30 et pas 0,30000000000000004)', () => {
    const ligne: LigneDevis = { ...lignes[0], quantite: 3, prixUnitaireHt: 0.1 };
    expect(service.totalLigneHt(ligne)).toBe(0.3);
  });

  it('calcule les totaux sans remise', () => {
    const totaux = service.calculerTotaux(creerDevis(lignes));

    expect(totaux.totalHtBrut).toBe(700);
    expect(totaux.montantRemise).toBe(0);
    expect(totaux.totalHtNet).toBe(700);
    expect(totaux.detailsTva).toEqual([
      { taux: 20, base: 500, montant: 100 },
      { taux: 10, base: 200, montant: 20 },
    ]);
    expect(totaux.totalTva).toBe(120);
    expect(totaux.totalTtc).toBe(820);
  });

  it('applique la remise globale avant la TVA', () => {
    const totaux = service.calculerTotaux(creerDevis(lignes, 10));

    expect(totaux.montantRemise).toBe(70);
    expect(totaux.totalHtNet).toBe(630);
    expect(totaux.detailsTva).toEqual([
      { taux: 20, base: 450, montant: 90 },
      { taux: 10, base: 180, montant: 18 },
    ]);
    expect(totaux.totalTva).toBe(108);
    expect(totaux.totalTtc).toBe(738);
  });

  it('ne calcule aucune TVA en franchise en base', () => {
    const totaux = service.calculerTotaux(creerDevis(lignes, 10, true));

    expect(totaux.detailsTva).toEqual([]);
    expect(totaux.totalTva).toBe(0);
    expect(totaux.totalTtc).toBe(630);
  });

  it('gère un devis sans aucune ligne', () => {
    const totaux = service.calculerTotaux(creerDevis([]));

    expect(totaux.totalHtBrut).toBe(0);
    expect(totaux.totalTtc).toBe(0);
  });
});
