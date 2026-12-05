# Feu Fiches Et Quiz

## Publication Netlify

Le fichier `netlify.toml` configure automatiquement la publication du site statique :

- Commande : `bun run build:github` (également utilisable avec `npm run build:github`).
- Dossier publié : `dist/client`.
- Dossier de base : racine du dépôt (laisser vide).
- Node.js 22 ; Bun 1.3.3.

Après synchronisation GitHub, relancer un déploiement Netlify. Le build statique
produit `dist/client/index.html` à partir du shell de l’application ; le build
Lovable par défaut n’est pas destiné à être publié directement comme site statique.
Ne pas publier `dist`, `public` ou `dist/server`.

Le build statique désactive Nitro et utilise directement le rendu de TanStack
pour créer le shell. Cela évite les déplacements de fichiers par l’adaptateur
Netlify et le serveur Node qui restait actif après l’erreur `server.fetch is not a function`.
Les sorties natives sont `dist/client` et `dist/server` ; seul `dist/client`
est publié, sans serveur en ligne. La publication Lovable conserve son adaptateur.

Les pages utilisent `#/bibliotheque`, `#/quiz` et `#/jeux` : pas de règle de
redirection nécessaire. Les fichiers JSON et les documents restent statiques.
Seul le top 10 partagé utilise Lovable Cloud, avec un repli local hors connexion.
Les visiteurs ne peuvent pas écrire dans `public` : il faudrait un service
d’écriture et une nouvelle publication pour partager les scores via un fichier.
Ne jamais placer une clé GitHub privée dans le navigateur pour contourner cela.

Contexte : je veux construire un site de révision pour sapeurs-pompiers, en français, utilisé surtout sur téléphone. Ce message te donne la vision globale et la feuille de route. Ne construis rien pour l'instant : relis tout, signale-moi les incohérences ou risques techniques, et pose-moi tes questions avant que je lance l'étape 1.

CONTRAINTES TECHNIQUES (valables pour tout le projet)
- Site statique, côté navigateur uniquement : pas de backend, pas de base de données, pas de Supabase, pas de Lovable Cloud, pas d'appel à une IA ou à une API externe, aucun service payant ou facturé à l'usage.
- Le site sera hébergé sur GitHub (GitHub Pages) : utilise un routeur compatible avec l'hébergement statique (HashRouter) et des chemins relatifs, pour que tout fonctionne même servi dans un sous-dossier.
- Tout le contenu (documents, questions, données des jeux) vit dans des fichiers de /public/data/ et /public/documents/ que je pourrai modifier ou compléter moi-même sur GitHub, sans toucher au code.
- Les sauvegardes locales (scores, historique) utilisent le localStorage, avec gestion des erreurs.
- Contenu opérationnel : n'invente jamais de valeurs techniques (diamètres, nombres de tuyaux, compositions d'établissement, codes, etc.). Utilise uniquement des données d'EXEMPLE clairement marquées « EXEMPLE – À REMPLACER » en attendant mes vrais contenus.

VISION : 3 grandes sections
1. Bibliothèque : tous les documents opérationnels classés en 4 catégories : Doctrines nationales (dont GTO et GDO), Doctrines départementales, Consignes opérationnelles départementales, Secourisme (dont le GOSSUAP, qui est un document distinct du GNR SUAP : ne les confonds pas et ne les fusionne pas). Consultables avec un beau visuel, sans avoir besoin de scanner un QR code.
2. Quiz : génération de quiz sur un ou plusieurs documents, avec choix du niveau de précision et du type de questions, à faire dans l'app ou à télécharger en PDF à imprimer. Les questions sont pré-générées dans des fichiers JSON : l'app ne génère rien, elle pioche dedans.
3. Mini-jeux : 7 jeux avec chrono et scores, dont un jeu de simulation de progression en milieu enfumé.

FEUILLE DE ROUTE (une étape à la fois, je te dirai quand passer à la suivante)
- Étape 1 : fondations (navigation, design, structure des données) + Bibliothèque
- Étape 2 : section Quiz complète, avec export PDF
- Étape 3 : socle des mini-jeux (hub, scores) + 3 jeux rapides : Vrai/Faux 60 s, Bilan SUAP XABCDE, Plaques danger
- Étape 4 : 3 jeux interactifs : Établissement express, Raccord mystère, Triage UA/UR
- Étape 5 : jeu de progression en 3 sous-étapes : 5A briefing et préparation, 5B exploration, 5C coéquipier, victime et fin

À chaque étape, prévois dès maintenant les composants et structures de données réutilisables par les suivantes (système de scores, chrono, fichiers JSON de contenu), mais ne construis que ce que l'étape demande.

Résume-moi ta compréhension du plan en 10 lignes maximum, puis pose-moi tes questions.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/e29fee70-8672-4da9-beba-ac4a4a71557c).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
