import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { Devis } from '../../models/devis.model';
import { CalculDevis } from '../../services/calcul-devis';
import { StockageDevis } from '../../services/stockage-devis';

@Component({
  selector: 'app-liste',
  imports: [ReactiveFormsModule, CurrencyPipe, DatePipe, RouterLink],
  templateUrl: './liste.html',
  styleUrl: './liste.scss',
})
export class Liste {
  private readonly stockage = inject(StockageDevis);
  private readonly calcul = inject(CalculDevis);

  // Le champ de recherche. Un FormControl est un champ isolé, sans formulaire autour.
  readonly recherche = new FormControl('', { nonNullable: true });

  // Le texte tapé, converti en signal (même principe que les totaux de l'éditeur).
  private readonly terme = toSignal(this.recherche.valueChanges, { initialValue: '' });

  // Les lignes du tableau : recalculées dès que la liste ou la recherche change.
  readonly lignes = computed(() => {
    const terme = this.terme().trim().toLowerCase();

    return (
      this.stockage
        .devis()
        // On garde les devis dont le numéro ou le nom du client contient le texte tapé.
        // Avec un texte vide, includes('') est toujours vrai : tout est gardé.
        .filter(
          (d) =>
            d.numero.toLowerCase().includes(terme) || d.client.nom.toLowerCase().includes(terme),
        )
        // On associe à chaque devis son total TTC, calculé par le service de calcul.
        .map((devis) => ({ devis, totalTtc: this.calcul.calculerTotaux(devis).totalTtc }))
        // Les plus récents d'abord. sort() modifie le tableau, mais ici c'est une copie
        // fraîchement fabriquée par filter() et map() : le stockage n'est pas touché.
        .sort((a, b) => b.devis.numero.localeCompare(a.devis.numero))
    );
  });

  // Vrai s'il n'existe aucun devis du tout (différent de "aucun résultat de recherche").
  readonly aucunDevis = computed(() => this.stockage.devis().length === 0);

  dupliquer(devis: Devis): void {
    // La copie apparaît d'elle-même dans le tableau : la liste est un signal.
    this.stockage.dupliquer(devis.id);
  }

  supprimer(devis: Devis): void {
    // confirm() ouvre la boîte "OK / Annuler" du navigateur et renvoie true si OK.
    const ok = confirm(
      `Supprimer le devis ${devis.numero} ? Son numéro ne sera pas réattribué à un autre devis.`,
    );
    if (ok) {
      this.stockage.supprimer(devis.id);
    }
  }
}
