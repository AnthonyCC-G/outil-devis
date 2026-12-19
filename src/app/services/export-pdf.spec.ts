import { TestBed } from '@angular/core/testing';

import { Devis, LigneDevis } from '../models/devis.model';
import { ExportPdf } from './export-pdf';

function creerDevis(lignes: LigneDevis[] = [], franchiseTva = false): Devis {
  return {
    id: 'test',
    numero: 'DEV-2026-001',
    dateCreation: '2026-12-19',
    dateValidite: '2027-01-19',
    emetteur: { nom: 'Emetteur', siret: '12345678900012', adresse: '1 rue du Test' },
    client: { nom: 'Client', adresse: '2 rue du Test' },
    lignes,
    remiseGlobalePct: 0,
    franchiseTva,
    conditions: '',
    statut: 'brouillon',
  };
}

describe('ExportPdf', () => {
  let service: ExportPdf;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ExportPdf);
  });

  // JSON.stringify transforme le contenu en un seul texte : on peut alors y chercher un mot,
  // sans avoir à fouiller dans les colonnes et les piles une par une.
  it('met le numéro du devis dans le titre', () => {
    const texte = JSON.stringify(service.construireDefinition(creerDevis()).content);
    expect(texte).toContain('Devis DEV-2026-001');
  });

  it('écrit les dates au format français', () => {
    const texte = JSON.stringify(service.construireDefinition(creerDevis()).content);
    expect(texte).toContain('19/12/2026');
    expect(texte).toContain('19/01/2027');
  });

  it('écrit chaque ligne du devis avec son total', () => {
    const ligne: LigneDevis = {
      description: 'Développement',
      quantite: 10,
      unite: 'heure',
      prixUnitaireHt: 50,
      tauxTva: 20,
    };
    const texte = JSON.stringify(service.construireDefinition(creerDevis([ligne])).content);
    expect(texte).toContain('Développement');
    expect(texte).toContain('500,00 €'); // 10 x 50
    expect(texte).toContain('20 %');
  });

  it('remplace le taux de TVA par un tiret en franchise en base', () => {
    const ligne: LigneDevis = {
      description: 'Conseil',
      quantite: 1,
      unite: 'forfait',
      prixUnitaireHt: 100,
      tauxTva: 20,
    };
    const texte = JSON.stringify(service.construireDefinition(creerDevis([ligne], true)).content);
    expect(texte).not.toContain('20 %');
  });

  const ligne: LigneDevis = {
    description: 'Développement',
    quantite: 10,
    unite: 'heure',
    prixUnitaireHt: 50,
    tauxTva: 20,
  };

  it('écrit le total TTC', () => {
    const texte = JSON.stringify(service.construireDefinition(creerDevis([ligne])).content);
    expect(texte).toContain('Total TTC');
    expect(texte).toContain('600,00 €');
  });

  it('écrit la remise et le total qui en découle', () => {
    // 500 - 10 % = 450 HT, puis 90 de TVA : 540 TTC.
    const devis = { ...creerDevis([ligne]), remiseGlobalePct: 10 };
    const texte = JSON.stringify(service.construireDefinition(devis).content);
    expect(texte).toContain('Remise (10 %)');
    expect(texte).toContain('540,00 €');
  });

  it('écrit la mention légale en franchise en base', () => {
    const texte = JSON.stringify(service.construireDefinition(creerDevis([ligne], true)).content);
    expect(texte).toContain('article 293 B du CGI');
  });

  it('écrit les conditions seulement si elles existent', () => {
    const avec = { ...creerDevis([ligne]), conditions: 'Paiement à 30 jours' };
    expect(JSON.stringify(service.construireDefinition(avec).content)).toContain(
      'Paiement à 30 jours',
    );
    expect(JSON.stringify(service.construireDefinition(creerDevis([ligne])).content)).not.toContain(
      'Conditions',
    );
  });
});
