import { TestBed } from '@angular/core/testing';

import { Devis } from '../models/devis.model';
import { ExportPdf } from './export-pdf';

function creerDevis(): Devis {
  return {
    id: 'test',
    numero: 'DEV-2026-001',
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
});
