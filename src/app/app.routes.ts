import { Routes } from '@angular/router';

export const routes: Routes = [
  // Quand l'adresse est vide, on redirige vers l'éditeur.
  { path: '', redirectTo: 'devis/nouveau', pathMatch: 'full' },
  {
    path: 'devis/nouveau',
    // Lazy loading : le fichier de la page n'est chargé que lorsqu'on visite cette adresse.
    loadComponent: () => import('./pages/editeur/editeur').then((m) => m.Editeur),
  },
];