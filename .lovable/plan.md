# Étape 1 : fondations et Bibliothèque

## Ce que vous verrez
- Un site clair et institutionnel (blanc, rouge pompier, texte ardoise), pensé pour le téléphone.
- Une barre de navigation en bas de l'écran avec 4 entrées : Accueil, Bibliothèque, Quiz, Jeux. Quiz et Jeux affichent « Bientôt disponible ».
- Un accueil qui présente les 3 sections.
- Une Bibliothèque avec les 4 catégories : Doctrines nationales (GTO, GDO…), Doctrines départementales, Consignes opérationnelles départementales, Secourisme (GOSSUAP et GNR SUAP en deux fiches séparées).
- Une recherche par titre et par mot-clé, et un filtre par catégorie.
- Une page par document : la fiche texte lisible sur téléphone (titres, listes, images), plus un bouton « Ouvrir le PDF » ou « Télécharger le PDF ».
- Tous les documents de chaque catégorie présents dans la Bibliothèque, chacun lisible (fiche) et téléchargeable (PDF). Tant que vos vrais fichiers ne sont pas déposés, les fiches affichent le bandeau « EXEMPLE – À REMPLACER », sans aucune valeur technique.
- Les derniers documents consultés et vos favoris, gardés sur votre téléphone.

## Ce que vous pourrez modifier sans toucher au code
```text
public/
  data/
    library.json        liste des catégories et des documents
    quiz/               (préparé pour l'étape 2, vide)
    games/              (préparé pour les étapes 3 à 5, vide)
  documents/
    gto-exemple.md      fiche texte
    gto-exemple.pdf     PDF d'origine (facultatif)
    images/             images des fiches
```

## Préparé pour la suite, sans le construire
- Le format des questions de quiz est défini dès maintenant : document, niveau (facile, modéré, difficile), type (QCM à une réponse, QCM à plusieurs réponses, Vrai/Faux, réponse courte avec la liste des réponses acceptées), explication et source.
- Un module de sauvegarde sur le téléphone, protégé contre les erreurs, que réutiliseront les scores et l'historique.

## Détails techniques
- Garder TanStack Start, mais le compiler en application à page unique (SPA) sans rendu serveur, avec un historique en hash (`createHashHistory`) pour que les adresses soient en `#/…`.
- Utiliser une base Vite relative (`base: './'`) et construire toutes les URL de `/data` et `/documents` à partir de `import.meta.env.BASE_URL`, pour fonctionner dans un sous-dossier.
- Charger le contenu dans le navigateur avec `fetch` et TanStack Query. Si un JSON est mal formé, afficher un message clair qui indique le fichier en cause.
- Valider `library.json` avec zod pour signaler les champs manquants.
- Afficher les fiches avec react-markdown, sans HTML brut.
- Pour un document : `{ id, categorie, titre, sousTitre, motsCles[], fiche: "x.md", pdf?: "x.pdf", version, dateMaj, exemple: true }`.
- Envelopper `localStorage` dans `lib/storage.ts`, avec un try/catch, une clé versionnée et un repli en mémoire si l'accès est impossible.
- Ajouter un workflow GitHub Actions `.github/workflows/pages.yml` qui construit le site et le publie sur GitHub Pages à chaque push. La publication Lovable reste possible en parallèle.
- Remplacer le titre et la description du site, et retirer la page d'attente.
- Écrire un test pour la validation de `library.json` et un test pour le repli du stockage.
- Noter dans AGENTS.md les règles suivantes : site statique, historique en hash, chemins relatifs, contenu dans `/public`.

## Hors de cette étape
- Les quiz, l'export PDF et les mini-jeux. À l'étape 2, vous fournirez vos fichiers de questions déjà préparés : le site les chargera et les gérera, sans rien générer.
