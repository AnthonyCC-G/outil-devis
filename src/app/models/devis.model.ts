// Les taux de TVA possibles (en %). On limite aux valeurs permises :
export type TauxTva = 20 | 10 | 5.5 | 0;

// Les unités proposées dans une ligne de devis.
export type Unite = 'heure' | 'jour' | 'forfait' | 'pièce' | 'm²' | 'km';

// Une ligne du devis (une prestation ou un produit).
export interface LigneDevis {
  description: string;
  quantite: number;
  unite: Unite;
  prixUnitaireHt: number; // prix hors taxe pour 1 unité
  tauxTva: TauxTva;
}

// Les informations de celui qui émet le devis.
export interface Emetteur {
  nom: string;
  siret: string;
  adresse: string;
}

// Les informations du client.
export interface Client {
  nom: string;
  adresse: string;
}

// Le devis complet.
export interface Devis {
  id: string;
  numero: string;
  dateCreation: string; // format "2026-12-19"
  dateValidite: string;
  emetteur: Emetteur;
  client: Client;
  lignes: LigneDevis[];
  remiseGlobalePct: number; // remise en %, ex. 10 pour 10 %
  franchiseTva: boolean; // true = pas de TVA, avec mention légale
  conditions: string;
  statut: 'brouillon'; // un seul statut pour l'instant
}
