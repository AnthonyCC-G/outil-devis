import { inject, Injectable } from '@angular/core';
// "import type" : on n'importe que la forme (le type) de la définition, pas le code de pdfmake.
// Rien de pdfmake ne sera donc chargé tant qu'on n'a pas cliqué sur « Télécharger ».
import type { TDocumentDefinitions } from 'pdfmake/interfaces';
import { CalculDevis } from './calcul-devis';

import { Devis } from '../models/devis.model';

// Transforme "2026-12-19" en "19/12/2026" (le format qu'on écrit sur un devis en France).
function formaterDateFr(date: string): string {
  // split('-') coupe le texte à chaque tiret : ["2026", "12", "19"].
  // Les crochets à gauche rangent chaque morceau dans sa propre variable.
  const [annee, mois, jour] = date.split('-');
  return `${jour}/${mois}/${annee}`;
}

// Écrit un montant à la française : 1234.5 devient "1 234,50 €".
function formaterMontant(montant: number): string {
  // toLocaleString utilise les règles d'écriture d'une langue ('fr-FR').
  // Il met des espaces "insécables" (invisibles, de codes spéciaux) que la police du PDF
  // ne sait pas toujours dessiner : on les remplace par de simples espaces.
  return montant
    .toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })
    .replace(/[\u202f\u00a0]/g, ' ');
}

@Injectable({ providedIn: 'root' })
export class ExportPdf {
  // Le service de calcul : on lui demandera le total de chaque ligne.
  private readonly calcul = inject(CalculDevis);
  // Décrit le document PDF à partir d'un devis. Rien n'est téléchargé ici.
  construireDefinition(devis: Devis): TDocumentDefinitions {
    return {
      // "content" : tout ce qui s'affiche dans le PDF, de haut en bas.
      content: [
        { text: `Devis ${devis.numero}`, style: 'titre' },
        { text: `Date : ${formaterDateFr(devis.dateCreation)}` },
        { text: `Valable jusqu'au : ${formaterDateFr(devis.dateValidite)}` },
        {
          columns: [
            {
              stack: [
                { text: 'Émetteur', style: 'sousTitre' },
                devis.emetteur.nom,
                `SIRET : ${devis.emetteur.siret}`,
                devis.emetteur.adresse,
              ],
            },
            {
              stack: [
                { text: 'Client', style: 'sousTitre' },
                devis.client.nom,
                devis.client.adresse,
              ],
            },
          ],
          // margin : [gauche, haut, droite, bas]
          margin: [0, 20, 0, 0],
        },
        {
          table: {
            // headerRows : la 1re ligne est un en-tête (répétée si le tableau passe à la page suivante).
            headerRows: 1,
            // Largeurs des 6 colonnes : '*' = tout l'espace restant, 'auto' = juste la place du contenu.
            widths: ['*', 'auto', 'auto', 'auto', 'auto', 'auto'],
            body: [
              // La ligne d'en-tête : map() transforme chaque titre en cellule mise en forme.
              ['Description', 'Qté', 'Unité', 'PU HT', 'TVA', 'Total HT'].map((titre) => ({
                text: titre,
                style: 'enTeteTableau',
              })),
              // Puis une ligne du tableau par ligne du devis (map, encore).
              ...devis.lignes.map((ligne) => [
                ligne.description,
                { text: String(ligne.quantite), alignment: 'right' as const },
                ligne.unite,
                { text: formaterMontant(ligne.prixUnitaireHt), alignment: 'right' as const },
                // En franchise en base, il n'y a pas de TVA : on affiche un tiret.
                {
                  text: devis.franchiseTva ? '—' : `${ligne.tauxTva.toLocaleString('fr-FR')} %`,
                  alignment: 'right' as const,
                },
                {
                  text: formaterMontant(this.calcul.totalLigneHt(ligne)),
                  alignment: 'right' as const,
                },
              ]),
            ],
          },
          margin: [0, 20, 0, 0],
        },
      ],
      // Les "styles" nommés, réutilisables avec style: '...'
      styles: {
        titre: { fontSize: 20, bold: true, margin: [0, 0, 0, 10] },
        sousTitre: { bold: true, margin: [0, 0, 0, 4] },
        enTeteTableau: { bold: true, fillColor: '#f1f5f9' },
      },
    };
  }
}
