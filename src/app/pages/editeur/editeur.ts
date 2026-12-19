import { ActivatedRoute, RouterLink } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { map } from 'rxjs';

import { Devis, TauxTva, Unite } from '../../models/devis.model';
import { CalculDevis } from '../../services/calcul-devis';
import { StockageDevis } from '../../services/stockage-devis';
import { ExportPdf } from '../../services/export-pdf';

// Donne une date au format "2026-12-19" (celui de notre modèle), à partir d'un objet Date.
// 'sv-SE' (suédois) est un petit truc : cette langue écrit les dates dans ce format.
function formaterDate(date: Date): string {
  return date.toLocaleDateString('sv-SE');
}

@Component({
  selector: 'app-editeur',
  imports: [ReactiveFormsModule, CurrencyPipe, RouterLink],
  templateUrl: './editeur.html',
  styleUrl: './editeur.scss',
})
export class Editeur {
  // inject() récupère le "fabricant de formulaires" fourni par Angular.
  // NonNullable : un champ vidé redevient '' et non null, ce qui simplifie le typage.
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly calcul = inject(CalculDevis);
  private readonly stockage = inject(StockageDevis);
  private readonly exportPdf = inject(ExportPdf);
  // ActivatedRoute donne accès à l'adresse actuelle, dont le paramètre ":id".
  private readonly route = inject(ActivatedRoute);
  // Vrai sur /devis/nouveau, faux sur /devis/:id. Calculé une fois : la page est recréée quand on change de route.
  readonly estNouveau = !this.route.snapshot.paramMap.get('id');

  // Le titre de la page : "Nouveau devis", puis "Devis DEV-2026-001" une fois connu.
  readonly titre = signal('Nouveau devis');

  // Vrai si l'adresse contient un id qui ne correspond à aucun devis stocké.
  readonly introuvable = signal(false);

  // L'identité du devis en cours : vide tant qu'on n'a jamais enregistré.
  private devisEnCours: { id: string; numero: string } | null = null;

  // Le message de confirmation affiché sous le bouton.
  readonly message = signal('');

  // Vrai dès que le devis existe dans le stockage : le bouton PDF s'active alors.
  readonly peutTelecharger = signal(false);

  // Le message d'erreur affiché si le PDF n'a pas pu être créé.
  readonly erreur = signal('');

  // Les choix des listes déroulantes.
  readonly unites: Unite[] = ['heure', 'jour', 'forfait', 'pièce', 'm²', 'km'];
  readonly tauxTva: TauxTva[] = [20, 10, 5.5, 0];

  readonly form = this.fb.group({
    dateCreation: [formaterDate(new Date()), Validators.required],
    dateValidite: [this.dateDans30Jours(), Validators.required],
    emetteur: this.fb.group({
      nom: ['', Validators.required],
      siret: ['', [Validators.required, Validators.pattern(/^\d{14}$/)]], // 14 chiffres
      adresse: ['', Validators.required],
    }),
    client: this.fb.group({
      nom: ['', Validators.required],
      adresse: ['', Validators.required],
    }),
    // Une liste de lignes, qui démarre avec une ligne vide.
    lignes: this.fb.array([this.creerLigne()]),
    remiseGlobalePct: [0, [Validators.min(0), Validators.max(100)]],
    franchiseTva: [false],
    conditions: [''],
  });

  // À chaque modification du formulaire, on relit ses valeurs complètes (getRawValue)
  // et on les range dans un signal. initialValue = les valeurs au démarrage.
  private readonly valeurs = toSignal(
    this.form.valueChanges.pipe(map(() => this.form.getRawValue())),
    { initialValue: this.form.getRawValue() },
  );

  // Les totaux : recalculés automatiquement dès que "valeurs" change.
  readonly totaux = computed(() => {
    const v = this.valeurs();
    return this.calcul.calculerTotaux({
      lignes: v.lignes,
      remiseGlobalePct: v.remiseGlobalePct,
      franchiseTva: v.franchiseTva,
    });
  });

  // Un raccourci : "this.lignes" au lieu de "this.form.controls.lignes".
  get lignes() {
    return this.form.controls.lignes;
  }

  // Raccourci pour le champ SIRET : plus lisible dans le HTML.
  get siret() {
    return this.form.controls.emetteur.controls.siret;
  }

  enregistrer(): void {
    // Sécurité : même si le bouton est désactivé, on ne stocke jamais un formulaire invalide.
    if (this.form.invalid) {
      return;
    }

    // Premier enregistrement : on attribue un identifiant unique et le numéro suivant.
    // Aux suivants, on réutilise les mêmes : le devis est mis à jour, pas dupliqué.
    if (!this.devisEnCours) {
      // "2026-12-19".slice(0, 4) donne "2026", et Number() le transforme en nombre.
      const annee = Number(this.form.controls.dateCreation.value.slice(0, 4));
      this.devisEnCours = {
        id: crypto.randomUUID(),
        numero: this.stockage.attribuerNumero(annee),
      };
    }

    // Les "..." étalent le contenu d'un objet dans un autre :
    // on réunit les valeurs du formulaire, l'identité du devis et le statut.
    const devis: Devis = {
      ...this.form.getRawValue(),
      ...this.devisEnCours,
      statut: 'brouillon',
    };

    this.stockage.enregistrer(devis);
    // On retient l'émetteur : il sera pré-rempli sur les prochains devis.
    this.stockage.memoriserEmetteur(devis.emetteur);
    this.message.set(`Devis ${devis.numero} enregistré.`);
    this.titre.set(`Devis ${devis.numero}`);
    this.peutTelecharger.set(true);
  }

  // Remet l'éditeur dans l'état d'un devis tout neuf.
  viderFormulaire(): void {
    // Une seule ligne vide, comme au premier affichage.
    this.lignes.clear();
    this.ajouterLigne();

    // reset() remet chaque champ à sa valeur de départ (vide, 0, false...).
    this.form.reset();
    // Mais les dates de départ dataient de l'ouverture de la page : on les remet à aujourd'hui.
    this.form.patchValue({
      dateCreation: formaterDate(new Date()),
      dateValidite: this.dateDans30Jours(),
    });
    // L'émetteur mémorisé redevient pré-rempli, comme sur un nouveau devis.
    this.preremplirEmetteur();

    // On oublie l'identité du devis précédent : le prochain enregistrement créera un NOUVEAU devis.
    this.devisEnCours = null;
    this.message.set('');
    this.titre.set('Nouveau devis');
    this.peutTelecharger.set(false);
    this.erreur.set('');
  }

  // Télécharge le PDF de la dernière version enregistrée du devis.
  async telechargerPdf(): Promise<void> {
    // Sécurité : sans devis enregistré, il n'y a rien à télécharger.
    if (!this.devisEnCours) {
      return;
    }
    // On relit le devis dans le stockage : le PDF reflète toujours ce qui est enregistré.
    const devis = this.stockage.trouver(this.devisEnCours.id);
    if (!devis) {
      return;
    }

    this.erreur.set('');
    // try/catch : si quelque chose échoue (chargement de pdfmake, par exemple),
    // on affiche un message au lieu de laisser l'erreur passer en silence.
    try {
      await this.exportPdf.telecharger(devis);
    } catch {
      this.erreur.set("Le PDF n'a pas pu être créé. Vérifie ta connexion et réessaie.");
    }
  }

  // Le constructeur s'exécute une fois, à la création de la page.
  constructor() {
    // Sur /devis/nouveau il n'y a pas d'id : get('id') renvoie null.
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.charger(id);
    } else {
      // Nouveau devis : on pré-remplit l'émetteur avec celui du dernier devis enregistré.
      this.preremplirEmetteur();
    }
  }

  // Remplit le formulaire avec un devis déjà enregistré.
  private charger(id: string): void {
    const devis = this.stockage.trouver(id);
    if (!devis) {
      this.introuvable.set(true);
      return;
    }

    // Le formulaire démarre avec UNE ligne vide : on l'ajuste au nombre de lignes du devis.
    this.lignes.clear();
    for (let i = 0; i < devis.lignes.length; i++) {
      this.lignes.push(this.creerLigne());
    }

    // patchValue remplit les champs avec les valeurs du devis.
    // Les propriétés sans champ (id, numero, statut) sont simplement ignorées.
    this.form.patchValue(devis);

    // On retient l'identité : le prochain "Enregistrer" met ce devis à jour, il n'en crée pas un autre.
    this.devisEnCours = { id: devis.id, numero: devis.numero };
    this.titre.set(`Devis ${devis.numero}`);
    // Un devis rouvert est forcément déjà enregistré.
    this.peutTelecharger.set(true);
  }

  private preremplirEmetteur(): void {
    const emetteur = this.stockage.lireEmetteur();
    // lireEmetteur() renvoie null si rien n'a encore été mémorisé : on ne fait alors rien.
    if (emetteur) {
      this.form.controls.emetteur.patchValue(emetteur);
    }
  }

  ajouterLigne(): void {
    this.lignes.push(this.creerLigne());
  }

  supprimerLigne(index: number): void {
    this.lignes.removeAt(index);
  }

  // Fabrique le groupe de champs d'UNE ligne de devis.
  private creerLigne() {
    return this.fb.group({
      description: ['', Validators.required],
      quantite: [1, [Validators.required, Validators.min(0)]],
      unite: ['heure' as Unite],
      prixUnitaireHt: [0, [Validators.required, Validators.min(0)]],
      tauxTva: [20 as TauxTva],
    });
  }

  private dateDans30Jours(): string {
    const date = new Date();
    date.setDate(date.getDate() + 30);
    return formaterDate(date);
  }
}
