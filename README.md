# Badminton NDP · N'EPS

Appli EPS hors ligne pour tablettes (PWA) · éléments du kit N'EPS 1.7 · by Quentin Delisle

Leçon initiale de badminton : diagnostic des espaces de jeu utilisés par l'élève.

- Tablette en paysage, **deux observateurs en même temps** (un demi-écran chacun, ⇄ pour mettre le joueur à gauche ou à droite).
- Chaque observateur saisit le prénom du joueur observé (et le sien), puis pour chaque frappe :
  1. **dessine au doigt la trajectoire** dans la vue de profil : descendante = **Attaque**, plate = **Neutre**, montante = **Dégagé** ;
  2. **touche le terrain** là où le volant arrive. Hors des lignes de simple (couloir intérieur, ligne de fond) = faute dehors ; dans son propre camp = faute filet.
  - **1 doigt** : frappe qui fait durer l'échange · **2 doigts** (pendant le tracé ou la touche) : frappe qui donne le point.
- Élève : 📊 bilan des observations de la tablette, 📤 envoi par QR (ou fichier) à l'enseignant, 📷 réception de la séance.
- Enseignant : 📲 envoi de la séance (classe, code, adresse de l'appli), 📥 récupération des QR, 📊 résultats par joueur
  (nuage de points, zones avant / milieu / fond × gauche / centre / droite, espace couvert, trajectoires, points, fautes) et par classe, export Excel, sauvegarde.

Seuils de lecture du tracé et couleurs : `activite.js`. Code enseignant par défaut : 0000.

## Mise en ligne : GitHub → La Forge (groupe N'EPS)

1. Augmenter `version` dans `activite.js` et `CACHE` dans `sw.js`.
2. Double-cliquer sur `publier.cmd` : il recopie `deploiement/*.yml` dans `.github/workflows/`, puis enregistre et envoie sur GitHub.
3. GitHub publie la version de test (`.github/workflows/pages.yml`) puis copie le dépôt sur La Forge (`.github/workflows/forge.yml`), qui met l'appli en ligne (`.gitlab-ci.yml`) : `https://n-eps.forge.apps.education.fr/badminton-ndp/`.

Réglages à faire une seule fois :

| Où | Quoi |
|---|---|
| GitHub → Settings → Pages | Source : **GitHub Actions** |
| GitHub → Settings → Secrets and variables → Actions → Secrets | `FORGE_TOKEN` : jeton La Forge (rôle Maintainer, droit `write_repository`) |
| GitHub → Settings → Secrets and variables → Actions → Variables | `FORGE_PROJET` : `n-eps/badminton-ndp` |
| La Forge | projet vide `badminton-ndp` créé dans le groupe N'EPS |
