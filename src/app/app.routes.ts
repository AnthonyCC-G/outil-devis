import { Routes } from '@angular/router';

export const routes: Routes = [
  // L'accueil est la liste des devis.
  { path: '', redirectTo: 'devis', pathMatch: 'full' },
  {
    path: 'devis',
    loadComponent: () => import('./pages/liste/liste').then((m) => m.Liste),
  },
  {
    path: 'devis/nouveau',
    // Lazy loading : le fichier de la page n'est chargé que lorsqu'on visite cette adresse.
    loadComponent: () => import('./pages/editeur/editeur').then((m) => m.Editeur),
  },
];
