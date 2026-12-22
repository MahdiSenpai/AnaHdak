# AnaHdak

**Des compétences près de chez vous.** Une marketplace locale qui met en relation les personnes qui proposent des services et celles qui en ont besoin. Lancement au Maroc, architecture pensée pour une future ouverture en France.

## Démarrer
```bash
npm install
npm run dev
```

## Stack
- React + TypeScript + Vite
- CSS responsive avec composants accessibles
- Lucide React pour les icônes

## MVP — état actuel
- Interface de découverte avec recherche, filtres par catégorie, ville et budget
- Fiches prestataires et détail des annonces
- Formulaire de connexion / inscription (prototype UI)
- Publication d'une annonce (stockage local dans le navigateur)
- Demande de contact et espace tableau de bord (données de démonstration + stockage local)
- Bascule FR / AR et mise en page RTL pour l'arabe

## Important — limites de cette première version
Cette livraison est un **prototype frontend fonctionnel**. L'authentification, les comptes, les photos hébergées, la messagerie entre utilisateurs et les avis ne sont pas encore reliés à un backend. Les données créées sont conservées uniquement dans le navigateur via localStorage et ne sont pas partagées entre appareils. Avant une mise en production, il faudra connecter une API/base de données, sécuriser les accès, gérer l'upload d'images et modérer les annonces.

## Prochaines étapes
1. Backend et authentification (Supabase ou API dédiée)
2. Base de données : utilisateurs, profils, services, demandes, conversations, avis
3. Stockage sécurisé des photos
4. Vérification des prestataires et signalement/modération
5. Déploiement et tests utilisateurs au Maroc


## Configuration Supabase

L'application utilise Supabase pour l'authentification et les données du marketplace.

1. Copier `.env.example` vers `.env.local`.
2. Renseigner `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY` depuis le projet Supabase (clé **publishable**, jamais la clé `service_role`).
3. Installer les dépendances avec `npm install`, puis lancer `npm run dev`.

Le schéma de base est géré par les migrations Supabase. Les tables principales sont `profiles`, `services`, `service_images`, `service_requests`, `messages` et `reviews`. Les règles RLS protègent les opérations privées.
