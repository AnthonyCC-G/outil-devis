import { Injectable } from '@angular/core';
import { Devis, LigneDevis, TauxTva } from '../models/devis.model';

// Le détail de la TVA pour un taux donné (ex. tout ce qui est à 20 %).
export interface DetailTva {
  taux: TauxTva;
  base: number; // montant HT sur lequel on applique ce taux
  montant: number; // montant de TVA
}

// Tous les totaux d'un devis, prêts à afficher.
export interface TotauxDevis {
  totalHtBrut: number;
  montantRemise: number;
  totalHtNet: number;
  detailsTva: DetailTva[];
  totalTva: number;
  totalTtc: number;
}

// Les seules données nécessaires au calcul : pas besoin du client, des dates, etc.
export type DonneesCalcul = Pick<Devis, 'lignes' | 'remiseGlobalePct' | 'franchiseTva'>;

// providedIn: 'root' = une seule instance partagée dans toute l'application.
@Injectable({ providedIn: 'root' })
export class CalculDevis {
  // Arrondit à 2 décimales (les centimes).
  arrondir(valeur: number): number {
    return Math.round(valeur * 100) / 100;
  }

  // Total HT d'une ligne : quantité x prix unitaire.
  totalLigneHt(ligne: LigneDevis): number {
    return this.arrondir(ligne.quantite * ligne.prixUnitaireHt);
  }

  // Calcule tous les totaux d'un devis.
  calculerTotaux(devis: DonneesCalcul): TotauxDevis {
    // 1. Total HT brut : la somme de toutes les lignes.
    let totalHtBrut = 0;
    for (const ligne of devis.lignes) {
      totalHtBrut += this.totalLigneHt(ligne);
    }
    totalHtBrut = this.arrondir(totalHtBrut);

    // 2. Remise globale, puis total HT net.
    const montantRemise = this.arrondir((totalHtBrut * devis.remiseGlobalePct) / 100);
    const totalHtNet = this.arrondir(totalHtBrut - montantRemise);

    // 3. TVA : on regroupe les montants HT par taux (20, 10, 5.5, 0).
    //    Une Map associe un taux à la somme HT des lignes qui ont ce taux.
    const basesParTaux = new Map<TauxTva, number>();
    for (const ligne of devis.lignes) {
      const dejaCumule = basesParTaux.get(ligne.tauxTva) ?? 0;
      basesParTaux.set(ligne.tauxTva, dejaCumule + this.totalLigneHt(ligne));
    }

    // 4. Pour chaque taux : on applique la remise à la base, puis on calcule la TVA.
    //    En franchise en base, on ne calcule aucune TVA.
    const detailsTva: DetailTva[] = [];
    if (!devis.franchiseTva) {
      for (const [taux, baseBrute] of basesParTaux) {
        const base = this.arrondir(baseBrute * (1 - devis.remiseGlobalePct / 100));
        const montant = this.arrondir((base * taux) / 100);
        detailsTva.push({ taux, base, montant });
      }
    }

    // 5. Total TVA et total TTC.
    let totalTva = 0;
    for (const detail of detailsTva) {
      totalTva += detail.montant;
    }
    totalTva = this.arrondir(totalTva);
    const totalTtc = this.arrondir(totalHtNet + totalTva);

    return { totalHtBrut, montantRemise, totalHtNet, detailsTva, totalTva, totalTtc };
  }
}
