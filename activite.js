/* =====================================================================
   Badminton NDP · réglages de l'appli (identité, couleurs, seuils)
   Appli autonome construite avec les éléments du kit N'EPS 1.7 :
   thème académique (styles.css), bascule élève ⇄ prof, QR automatiques
   (Base45 + compression, série de QR qui défile), PWA hors ligne.
   ===================================================================== */
window.APP_CONFIG = {
  id: 'badminton-ndp-q7k2',          // NE JAMAIS CHANGER après diffusion : sépare les données et filtre les QR
  name: 'Badminton NDP',
  short: 'Bad NDP',
  sub: 'Diagnostic des espaces de jeu · leçon initiale',
  author: 'Quentin Delisle',
  color: '#204DB9',                  // bleu du site EPS académique
  accent: '#2C9468',                 // vert du site EPS académique
  version: '1.0.0',                  // à augmenter à chaque mise en ligne (sw.js : CACHE)
  url: '',                           // adresse en ligne si connue ; sinon l'enseignant la saisit une fois

  /* Lecture de la trajectoire dessinée au doigt (vue de profil) :
     angle du départ du tracé, en degrés au-dessus (+) ou en dessous (−) de l'horizontale */
  seuilMontant: 14,                  // au-dessus : trajectoire montante → Dégagé
  seuilDescendant: -14,              // en dessous : trajectoire descendante → Attaque ; entre les deux : coup neutre

  types: [
    { id:'A', nom:'Attaque', trajet:'descendante', c:'#D0161B' },
    { id:'N', nom:'Neutre',  trajet:'plate',       c:'#F07000' },
    { id:'D', nom:'Dégagé',  trajet:'montante',    c:'#1E5FD8' },
  ],
};
