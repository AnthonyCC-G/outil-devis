# outil-devis

Outil de création de devis pour auto-entrepreneur, développé en Angular, sans serveur : tout tourne dans le navigateur.

**Démo : https://anthonycc-g.github.io/outil-devis/**

![Éditeur : émetteur et client](docs/editeur_emetteur_client.png)
![Éditeur : lignes et totaux](docs/editeur_totaux.png)

## Fonctionnalités

- Création d'un devis avec ses lignes (unités : heure, jour, forfait, pièce, m², km)
- Totaux automatiques : remise globale en %, TVA par taux (20, 10, 5,5, 0 %), franchise en base avec mention de l'article 293 B du CGI
- Export PDF
- Liste des devis enregistrés : recherche, réouverture, duplication, suppression
- Numérotation automatique (DEV-2026-001) : un numéro supprimé n'est jamais réattribué
- Mode clair et sombre

## Stack

Angular 21 (composants standalone, Reactive Forms, signaux, lazy loading), Tailwind CSS 4, pdfmake, Vitest, GitHub Actions pour le déploiement sur GitHub Pages.

## Lancer le projet en local

```
npm ci
npm start
```

L'application est alors disponible sur http://localhost:4200. Pour lancer les tests : `npm test`.

## Choix de conception

- **Données** : stockées dans le `localStorage` du navigateur, via un service Angular. Aucune donnée ne quitte le poste.
- **Calculs** : isolés dans un service testé (arrondi au centime, remise appliquée avant la TVA, par taux).
- **PDF** : pdfmake n'est chargé qu'au clic sur « Télécharger en PDF », pour garder l'application légère.
- **Routes** : en `#` pour éviter les erreurs 404 au rechargement sur GitHub Pages.
- **Historique Git** : une branche par fonctionnalité, fusionnée par pull request dans `develop`.
