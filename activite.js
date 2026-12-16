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
  sub: 'Nuage de points · espace de jeu réellement utilisé',
  author: 'Quentin Delisle',
  color: '#000091',                  // bleu France (académie de Nantes, comme BadSitu)
  accent: '#1F8D6B',                 // vert d'eau foncé (académie de Nantes)
  version: '2.2.0',                  // à augmenter à chaque mise en ligne (sw.js : CACHE)
  url: '',                           // adresse en ligne si connue ; sinon l'enseignant la saisit une fois

  /* Saisie : on touche le terrain là où le volant arrive, avec 1, 2 ou 3 doigts.
     Un appui long (doigts gardés posés) = la frappe donne le point. */
  appuiLong: 600,                    // durée en ms d'un appui long

  /* Type de trajectoire selon le nombre de doigts (les identifiants restent ceux de la v1 :
     D = Dégagé → Défensif, N = Neutre, A = Attaque → Offensif, les anciennes saisies restent lisibles) */
  types: [
    { id:'D', nom:'Défensif', trajet:'qui monte',    doigts:1, c:'#2A6FDB' },
    { id:'N', nom:'Neutre',   trajet:'à plat',       doigts:2, c:'#E08A00' },
    { id:'A', nom:'Offensif', trajet:'qui descend',  doigts:3, c:'#D0161B' },
  ],

  /* Repères AFL1 du référentiel CA4 (LMC) pour l'espace de jeu exploité (EJE).
     espace = surface du nuage (enveloppe des volants dans le terrain) / demi-terrain de simple.
     Degré 1 : 75 % de volants centrés · 2 : 50 % de l'espace · 3 : 75 % · 4 : presque 100 %. */
  eje: { centres: 75, d2: 40, d3: 62, d4: 85 },
  /* Efficacité (fautes directes / frappes) : au-dessus de « beaucoup » → degré 2 ; sous « peu » → degré 4 */
  fautes: { beaucoup: 25, peu: 10 },
  minFrappes: 15,                    // en dessous, le bilan signale que l'échantillon est trop petit
};
