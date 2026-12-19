import { inject, Injectable } from '@angular/core';
import type { Content, TableCell, TDocumentDefinitions } from 'pdfmake/interfaces';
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

// Une cellule de tableau dont le texte est aligné à droite (pour les montants).
function aDroite(texte: string): TableCell {
  return { text: texte, alignment: 'right' };
}

@Injectable({ providedIn: 'root' })
export class ExportPdf {
  // Le service de calcul : on lui demandera le total de chaque ligne.
  private readonly calcul = inject(CalculDevis);
  // Décrit le document PDF à partir d'un devis. Rien n'est téléchargé ici.
  construireDefinition(devis: Devis): TDocumentDefinitions {
    // Tous les totaux viennent du service de calcul, comme à l'écran.
    const totaux = this.calcul.calculerTotaux(devis);

    // Le bloc des totaux : une liste de lignes [libellé, montant].
    // On l'assemble pas à pas, car certaines lignes n'existent que dans certains cas.
    const lignesTotaux: TableCell[][] = [
      ['Total HT', aDroite(formaterMontant(totaux.totalHtBrut))],
    ];

    // La remise n'apparaît que s'il y en a une.
    if (devis.remiseGlobalePct > 0) {
      lignesTotaux.push(
        [
          `Remise (${devis.remiseGlobalePct.toLocaleString('fr-FR')} %)`,
          aDroite(`− ${formaterMontant(totaux.montantRemise)}`),
        ],
        ['Total HT après remise', aDroite(formaterMontant(totaux.totalHtNet))],
      );
    }

    // Une ligne de TVA par taux. En franchise en base, la liste est vide : rien ne s'ajoute.
    for (const detail of totaux.detailsTva) {
      lignesTotaux.push([
        `TVA ${detail.taux.toLocaleString('fr-FR')} %`,
        aDroite(formaterMontant(detail.montant)),
      ]);
    }

    lignesTotaux.push([
      { text: 'Total TTC', bold: true },
      { text: formaterMontant(totaux.totalTtc), bold: true, alignment: 'right' },
    ]);

    // Les textes du bas de page : mention légale et conditions, seulement s'ils existent.
    const notes: Content[] = [];
    if (devis.franchiseTva) {
      notes.push({
        text: 'TVA non applicable, article 293 B du CGI.',
        italics: true,
        margin: [0, 15, 0, 0],
      });
    }
    // trim() retire les espaces : des conditions réduites à des espaces comptent pour vides.
    if (devis.conditions.trim()) {
      notes.push(
        { text: 'Conditions', style: 'sousTitre', margin: [0, 15, 0, 4] },
        devis.conditions,
      );
    }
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
        {
          // Une colonne vide à gauche pousse le tableau des totaux contre le bord droit.
          columns: [
            { text: '', width: '*' },
            {
              width: 'auto',
              table: { widths: [150, 90], body: lignesTotaux },
              layout: 'noBorders',
            },
          ],
          margin: [0, 15, 0, 0],
        },
        // Les "..." étalent le contenu de la liste "notes" à cet endroit.
        ...notes,
      ],

      // Les "styles" nommés, réutilisables avec style: '...'
      styles: {
        titre: { fontSize: 20, bold: true, margin: [0, 0, 0, 10] },
        sousTitre: { bold: true, margin: [0, 0, 0, 4] },
        enTeteTableau: { bold: true, fillColor: '#f1f5f9' },
      },
    };
  }

  // Génère le PDF et lance son téléchargement dans le navigateur.
  // "async" : la méthode attend des opérations lentes (chargement de pdfmake, création du PDF).
  async telecharger(devis: Devis): Promise<void> {
    // import() dynamique : pdfmake et ses polices ne sont téléchargés qu'à ce moment,
    // au premier clic, et non au chargement de l'application (la bibliothèque est lourde).
    // Promise.all les charge en parallèle, et "await" attend que les deux soient arrivés.
    const [moduleOutil, moduleVfs] = await Promise.all([
      import('pdfmake/build/pdfmake'),
      import('pdfmake/build/vfs_fonts'),
    ]);

    // pdfmake est un module ancien : son contenu utile se trouve dans "default".
    const pdfMake = moduleOutil.default;

    // On donne à pdfmake les fichiers de police (Roboto) pour qu'il puisse écrire du texte.
    pdfMake.addVirtualFileSystem(moduleVfs.default);

    // On construit le PDF à partir de la définition, puis on le télécharge sous "DEV-2026-001.pdf".
    await pdfMake.createPdf(this.construireDefinition(devis)).download(`${devis.numero}.pdf`);
  }
}
