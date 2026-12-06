# Module « Renouvellement ASMAR 2027 »

Plateforme de dépôt, de contrôle et de suivi des dossiers de renouvellement de la couverture santé ASMAR 2027, intégrée à l'Assistant ARECIE : **https://arecie-asmar.com/renouvellement**.

## Ce que contient le module

| Élément | Fichier |
|---|---|
| Page et styles (charte de l'Assistant) | `app/renouvellement/page.tsx`, `app/renouvellement/renouvellement.css` |
| Interface (5 modules, 4 profils) | `components/renouvellement/RenouvellementApp.tsx`, `components/renouvellement/engine.js` |
| Règles métier partagées (pièces, grille Mu2S, empreinte) | `lib/renouvellement/shared.ts` |
| Logique serveur (contrôles, URL de dépôt signées, tickets) | `lib/renouvellement/server.ts` |
| API publiques | `app/api/renouvellement/depot`, `…/public`, `…/complement` |
| Base de données, sécurité, stockage | `supabase/migrations/20261206000000_renouvellement_asmar_2027.sql` |
| Lien « à la une » sur l'accueil du chatbot | `components/ChatWindow.tsx` |
| Connaissances de l'Assistant (procédure 2027, grille) | `KNOWLEDGE.md` § 2.6 bis |

## Mise en service (une seule fois)

1. **Supabase** : créez un projet (région la plus proche : `eu-west`), puis *SQL Editor → New query*, collez le fichier de migration et lancez-le.
2. **Comptes de l'équipe** : *Authentication → Users → Add user* (email + mot de passe) pour chaque agent, gestionnaire et administrateur. Puis, dans le SQL Editor :
   ```sql
   insert into public.rnv_staff(user_id, nom, role)
   select id, 'Roger FLAN', 'admin' from auth.users where email = 'votre@email';
   ```
   Rôles : `agent` (guichet) · `gestionnaire` (contrôle des pièces) · `admin` (tout, dont bordereaux, cartes, paramètres).
3. **Vercel** (projet `assistant-arecie`) : *Environment Variables*, cocher **Production et Preview** :
   - `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY` = clé **publishable** `sb_publishable_…` (*Project Settings → API Keys*)
   - `SUPABASE_SERVICE_ROLE_KEY` = clé **secrète** `sb_secret_…` (serveur uniquement, cochée *Sensitive*)
   - `RNV_TICKET_SECRET` : une longue chaîne aléatoire
4. Redéployez. La page `/renouvellement` est en ligne ; l'accueil du chatbot affiche le bouton « Dossier de renouvellement ASMAR 2027 ».

## Parcours

- **Assuré** (sans compte) : dépôt en 4 étapes (identification + catégorie, situation, famille, pièces), accusé de réception PDF avec QR code et code d'authenticité, suivi par n° de dossier + n° WTW, lien sécurisé pour compléter uniquement les pièces refusées.
- **Espace agents** (`/renouvellement#connexion`) : saisie assistée au guichet, file de contrôle pièce par pièce (écran scindé), message de relance WhatsApp, tableau de bord, bordereaux WTW, cartes émises, remise avec signature, archives et exports (Excel, ZIP classé, ZIP photos renommées).

## Sécurité

- Les assurés n'ont **aucun accès direct** à la base : dépôts, suivi et compléments passent par les API serveur, qui contrôlent tout (champs, format WTW, types et tailles de fichiers, présence réelle des fichiers).
- Les pièces vont dans un **stockage privé** (`rnv-pieces`) par URL de dépôt signées ; l'équipe les consulte par **liens temporaires d'une heure**.
- Toute modification d'un dossier passe par la fonction `rnv_action` : changement + historique + **journal d'audit en ajout seul** (`rnv_audit`), dans la même transaction. Le journal ne peut être ni modifié ni effacé, même par un administrateur.
- Les étapes 5 à 7 (bordereau, carte émise, remise) sont réservées aux administrateurs, côté base de données.

## Formation

*Administration → Paramètres → Charger les dossiers de démonstration* : 12 dossiers fictifs marqués « Démo », supprimables en un clic avant l'exploitation réelle.
