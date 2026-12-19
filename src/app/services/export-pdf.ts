import { Injectable } from '@angular/core';
// "import type" : on n'importe que la forme (le type) de la définition, pas le code de pdfmake.
// Rien de pdfmake ne sera donc chargé tant qu'on n'a pas cliqué sur « Télécharger ».
import type { TDocumentDefinitions } from 'pdfmake/interfaces';

import { Devis } from '../models/devis.model';

// Transforme "2026-12-19" en "19/12/2026" (le format qu'on écrit sur un devis en France).
function formaterDateFr(date: string): string {
  // split('-') coupe le texte à chaque tiret : ["2026", "12", "19"].
  // Les crochets à gauche rangent chaque morceau dans sa propre variable.
  const [annee, mois, jour] = date.split('-');
  return `${jour}/${mois}/${annee}`;
}

@Injectable({ providedIn: 'root' })
export class ExportPdf {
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
      ],
      // Les "styles" nommés, réutilisables avec style: '...'
      styles: {
        titre: { fontSize: 20, bold: true, margin: [0, 0, 0, 10] },
        sousTitre: { bold: true, margin: [0, 0, 0, 4] },
      },
    };
  }
}
