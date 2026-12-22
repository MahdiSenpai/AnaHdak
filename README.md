# AnaHdak — Des compétences près de chez vous

**Trouvez le bon professionnel. Proposez vos compétences. Faites avancer vos projets.**

AnaHdak (أنا حدّاك) est une plateforme de services de proximité qui a pour ambition de simplifier la mise en relation entre les personnes qui ont besoin d'un coup de main et les professionnels ou particuliers compétents près de chez elles.

Le projet démarre au **Maroc**, avec une vision d'évolution vers d'autres marchés, notamment la **France**. L'objectif : rendre les services locaux plus accessibles, donner de la visibilité aux talents et créer de nouvelles opportunités économiques.

## Pourquoi AnaHdak ?

Trouver un professionnel fiable peut prendre du temps. De leur côté, de nombreux artisans, indépendants et personnes qualifiées ont du mal à faire connaître leurs services. AnaHdak veut rapprocher ces deux besoins dans une expérience simple, pratique et accessible.

### Les bénéfices pour les utilisateurs

- **Un accès plus simple aux services locaux** : trouver des personnes proposant des prestations près de chez soi.
- **Un espace pour valoriser ses compétences** : publier une annonce et présenter ses services, ses disponibilités et son savoir-faire.
- **Des échanges centralisés** : discuter directement avec l'autre partie et suivre une demande depuis la plateforme.
- **Plus de transparence** : consulter les profils, les descriptions et les avis laissés après une prestation.
- **Une expérience accessible** : interface en français et en arabe, avec prise en charge de l'écriture de droite à gauche (RTL).
- **Un parcours pratique** : photos des prestations, gestion des demandes et suivi de leur avancement.

### Des services du quotidien, au même endroit

AnaHdak a vocation à accueillir une grande variété de prestations, par exemple :

- Réparation et mécanique automobile
- Déménagement et aide au transport
- Peinture, bricolage et petits travaux
- Plomberie, électricité et entretien
- Aide à domicile et assistance ponctuelle
- Cours particuliers et accompagnement
- Informatique, dépannage et assistance numérique

Cette diversité doit permettre aux utilisateurs de trouver une aide adaptée à leurs besoins et aux prestataires de toucher de nouveaux clients.

## Comment ça fonctionne ?

1. **Créer un compte** en tant que client ou prestataire.
2. **Présenter ses services** avec une description, une ville et des photos.
3. **Découvrir les annonces** et contacter un prestataire en envoyant une demande.
4. **Échanger directement** grâce à la messagerie intégrée.
5. **Suivre la prestation** : acceptation, refus, annulation ou clôture de la demande.
6. **Partager son expérience** en laissant un avis après une prestation terminée.

## Fonctionnalités disponibles dans la version web

- Inscription, connexion et gestion de profil.
- Publication et consultation d'annonces de services.
- Ajout de photos aux annonces et aux profils.
- Demandes de prestations avec suivi des statuts.
- Messagerie entre le client et le prestataire, avec actualisation en temps réel.
- Avis et évaluations après réalisation d'une prestation.
- Interface française et arabe avec affichage RTL.
- Stockage des données et authentification via Supabase.

> AnaHdak est en cours de développement et de validation. Les fonctionnalités et les parcours seront progressivement améliorés avant le lancement public.

## Une vision : du web au mobile

La première étape consiste à finaliser, tester et stabiliser **l'application web** afin de proposer une expérience fiable aux clients et aux prestataires.

**Après la finalisation de l'application web, le projet prévoit le lancement des applications mobiles Android et iOS.** Elles permettront d'accéder aux services AnaHdak depuis un smartphone et d'accompagner les utilisateurs au quotidien.

Le développement commencera par le marché marocain, avec une ambition d'ouverture à la France dans une prochaine phase.

## Technologies

- **Frontend** : React, TypeScript, Vite
- **Interface** : CSS, Lucide React
- **Backend et données** : Supabase
- **Authentification** : Supabase Auth
- **Stockage des images** : Supabase Storage
- **Temps réel** : Supabase Realtime
- **Qualité** : compilation TypeScript et build automatisés via GitHub Actions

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

## Base de données et sécurité

Projet Supabase : `absvkqalnldljcmsrfgq`.

Tables : `profiles`, `profile_private`, `services`, `service_images`, `service_requests`, `messages` et `reviews`.

Les tables exposées utilisent la sécurité RLS. Les photos des annonces sont stockées dans le bucket public `service-photos`, les photos de profil dans `avatars`. Les règles d'upload limitent chaque utilisateur à son propre dossier. Les messages et demandes ne sont visibles que par leurs participants.

## Déploiement

Le dépôt est configuré pour construire l'application et la publier sur **GitHub Pages** à chaque mise à jour de la branche `main`. Le site sera accessible à l'adresse :

`https://mahdisenpai.github.io/AnaHdak/`

La publication nécessite que GitHub Pages soit activé pour le dépôt avec la source **GitHub Actions** (Settings → Pages → Build and deployment → Source).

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

Les étapes ci-dessus sont des tests manuels à effectuer avec de vrais comptes. La compilation est contrôlée automatiquement par GitHub Actions.

## Suivre le projet

- Dépôt GitHub : https://github.com/MahdiSenpai/AnaHdak
- Tableau de bord Supabase : https://supabase.com/dashboard/project/absvkqalnldljcmsrfgq

---

**AnaHdak — Des compétences près de chez vous.**
