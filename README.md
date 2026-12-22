# AnaHdak

**Des compétences près de chez vous.** Une marketplace de services locaux, lancée au Maroc et conçue pour une future ouverture en France.

## Démarrer en local

Prérequis : Node.js 20 ou plus récent.

1. Cloner le dépôt et ouvrir le dossier `AnaHdak` dans VS Code.
2. À la racine du projet (au même niveau que `package.json`), copier `.env.example` vers `.env.local`.
3. Installer les dépendances : `npm install`.
4. Lancer le serveur : `npm run dev`.
5. Ouvrir l'adresse locale affichée dans le terminal (généralement `http://localhost:5173`).

Sous Windows PowerShell :
```powershell
Copy-Item .env.example .env.local
```

Les variables `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY` sont déjà indiquées dans `.env.example`. Si tu modifies la clé dans Supabase, remplace uniquement la valeur de la clé publishable. **Ne mets jamais une clé `service_role` ou une clé secrète dans le frontend.**

Le fichier `.env.local` est ignoré par Git : il ne doit pas être envoyé sur GitHub.

## Fonctionnalités reliées à Supabase

- Inscription, connexion et déconnexion par Supabase Auth.
- Création et consultation des annonces.
- Téléversement de jusqu'à 5 photos par annonce (JPG, PNG, WebP, 5 Mo par photo).
- Affichage des photos des annonces et des avatars prestataires.
- Modification du profil : nom, téléphone, ville, présentation et photo.
- Création et suivi des demandes de service.
- Acceptation, refus, annulation et clôture d'une demande avec transitions contrôlées côté base.
- Messagerie entre les deux participants d'une demande, avec mise à jour en temps réel.
- Avis et notes après clôture d'une prestation.
- Interface française et arabe avec prise en charge RTL.

## Base de données et sécurité

Projet Supabase : `absvkqalnldljcmsrfgq`.

Tables : `profiles`, `profile_private`, `services`, `service_images`, `service_requests`, `messages` et `reviews`.

Les tables exposées utilisent la sécurité RLS. Les photos des annonces sont stockées dans le bucket public `service-photos`, les photos de profil dans `avatars`. Les règles d'upload limitent chaque utilisateur à son propre dossier. Les messages et demandes ne sont visibles que par leurs participants.

## Configuration du déploiement

Sur l'hébergeur (Vercel, Netlify ou autre), ajouter dans les variables d'environnement de production :

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Puis relancer un déploiement. Ne pas déposer le fichier `.env.local` dans le dépôt.

## Parcours de test manuel

Utiliser deux adresses e-mail distinctes pour simuler un client et un prestataire :

1. Créer un compte prestataire et compléter son profil.
2. Publier un service avec plusieurs photos, puis vérifier leur affichage dans les annonces.
3. Créer un second compte client.
4. Depuis le compte client, envoyer une demande sur le service.
5. Ouvrir les deux sessions dans deux navigateurs différents et vérifier l'échange de messages en temps réel.
6. Depuis le compte prestataire, accepter puis clôturer la demande.
7. Depuis le compte client, publier une note et un avis.
8. Vérifier que la note moyenne est mise à jour et que le profil peut être modifié.

Les étapes ci-dessus sont des tests manuels à effectuer avec de vrais comptes. La compilation est contrôlée séparément par GitHub Actions.
