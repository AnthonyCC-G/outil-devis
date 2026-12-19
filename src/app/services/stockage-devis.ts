import { Injectable, signal } from '@angular/core';

import { Devis, Emetteur } from '../models/devis.model';

// Les "étiquettes" sous lesquelles on range nos données dans le localStorage.
// Le préfixe évite de se mélanger avec d'autres applis du même navigateur.
const CLE_DEVIS = 'outil-devis.devis';
const CLE_EMETTEUR = 'outil-devis.emetteur';
const CLE_COMPTEURS = 'outil-devis.compteurs';

// providedIn: 'root' = une seule instance partagée par toute l'appli.
// La liste et l'éditeur parleront donc au même service.
@Injectable({ providedIn: 'root' })
export class StockageDevis {
  // Le signal contient la liste des devis. On le remplit au démarrage avec ce qui est déjà stocké.
  private readonly liste = signal<Devis[]>(this.lireDevis());

  // Version en lecture seule, donnée aux pages : elles peuvent la lire mais pas la modifier.
  readonly devis = this.liste.asReadonly();

  // Cherche un devis par son identifiant. Renvoie undefined s'il n'existe pas.
  trouver(id: string): Devis | undefined {
    return this.liste().find((d) => d.id === id);
  }

  // Ajoute le devis s'il est nouveau, le remplace s'il existe déjà (même id).
  enregistrer(devis: Devis): void {
    const actuelle = this.liste();
    const existe = actuelle.some((d) => d.id === devis.id);
    const nouvelle = existe
      ? actuelle.map((d) => (d.id === devis.id ? devis : d))
      : [...actuelle, devis];
    this.sauvegarder(nouvelle);
  }

  supprimer(id: string): void {
    this.sauvegarder(this.liste().filter((d) => d.id !== id));
  }

  // Crée une copie d'un devis : même contenu, mais nouvelle identité et nouvelles dates.
  // Renvoie la copie, ou undefined si le devis d'origine n'existe pas.
  dupliquer(id: string): Devis | undefined {
    const original = this.trouver(id);
    if (!original) {
      return undefined;
    }

    const aujourdhui = new Date();
    const validite = new Date();
    validite.setDate(validite.getDate() + 30); // valable 30 jours, comme un nouveau devis

    const copie: Devis = {
      // structuredClone fabrique une copie indépendante, y compris du tableau de lignes :
      // modifier la copie ne touchera jamais l'original.
      ...structuredClone(original),
      id: crypto.randomUUID(),
      // Un nouveau numéro, attribué par le compteur de l'année en cours.
      numero: this.attribuerNumero(aujourdhui.getFullYear()),
      dateCreation: aujourdhui.toLocaleDateString('sv-SE'),
      dateValidite: validite.toLocaleDateString('sv-SE'),
      statut: 'brouillon',
    };

    this.enregistrer(copie);
    return copie;
  }

  // Attribue le numéro suivant pour une année : DEV-2026-001, DEV-2026-002...
  // Le compteur est stocké à part et ne recule JAMAIS, même si on supprime un devis :
  // un numéro supprimé n'est pas réutilisé (traçabilité en cas d'audit).
  attribuerNumero(annee: number): string {
    const compteurs = this.lireCompteurs();
    const dernier = compteurs[annee] ?? 0;
    const suivant = dernier + 1;

    // On enregistre le nouveau compteur AVANT de rendre le numéro.
    compteurs[annee] = suivant;
    localStorage.setItem(CLE_COMPTEURS, JSON.stringify(compteurs));

    // padStart(3, '0') complète à gauche avec des zéros : 7 devient "007".
    return `DEV-${annee}-${String(suivant).padStart(3, '0')}`;
  }

  // L'émetteur est mémorisé à part, pour pré-remplir les prochains devis.
  lireEmetteur(): Emetteur | null {
    const texte = localStorage.getItem(CLE_EMETTEUR);
    return texte ? (JSON.parse(texte) as Emetteur) : null;
  }

  memoriserEmetteur(emetteur: Emetteur): void {
    localStorage.setItem(CLE_EMETTEUR, JSON.stringify(emetteur));
  }

  // Met à jour le signal ET le localStorage : les deux restent toujours synchronisés.
  private sauvegarder(devis: Devis[]): void {
    this.liste.set(devis);
    // localStorage ne stocke que du texte : JSON.stringify transforme nos objets en texte.
    localStorage.setItem(CLE_DEVIS, JSON.stringify(devis));
  }

  private lireDevis(): Devis[] {
    const texte = localStorage.getItem(CLE_DEVIS);
    if (!texte) {
      return []; // rien n'est encore stocké
    }
    try {
      // JSON.parse fait l'inverse : du texte vers des objets.
      return JSON.parse(texte) as Devis[];
    } catch {
      // Si le texte est corrompu, on repart d'une liste vide plutôt que de planter.
      return [];
    }
  }

  // Lit les compteurs sous la forme { 2026: 3, 2027: 1 } (année → dernier numéro attribué).
  private lireCompteurs(): Record<number, number> {
    const texte = localStorage.getItem(CLE_COMPTEURS);
    if (!texte) {
      return {};
    }
    try {
      return JSON.parse(texte) as Record<number, number>;
    } catch {
      return {};
    }
  }
}
