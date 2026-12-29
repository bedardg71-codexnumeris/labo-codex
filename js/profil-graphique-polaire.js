/* ============================================================
   L'ONGLET « FORCES ET DÉFIS » : LE GRAPHIQUE POLAIRE (29 déc. 2026)
   ------------------------------------------------------------
   Consigne : plans de travail/CONSIGNE-2026-12-29-graphique-polaire-profil.md
   Aperçu   : https://claude.ai/artifact/5RjSQNheXkFLqTWy8fwfp1, première carte (elle fait foi pour l'apparence)

   CE QUE C'EST. Au-dessus des listes de js/profil-forces-defis.js : un rayon par critère, objectif ou cible, un seul
   contour, deux cercles pour les deux seuils. Il lit la lecture que l'onglet a déjà (`lireObjetSuivi`), demandée avec la
   place des niveaux (`avecPlaces`) : le NIVEAU RETENU, jamais une moyenne. Aucune écriture, aucune règle de calcul.
   Écran de l'enseignant·e seulement : ni rapport, ni PDF.

   LES RÈGLES (consigne, § 2, § 3 et § 3 bis)
     1. LA DISTANCE dit la place du niveau devant les deux seuils DE SA PROPRE échelle : réussite à la moitié du rayon,
        maîtrise aux trois quarts, dernier niveau au bord. Deux échelles différentes partagent donc les mêmes cercles.
     2. L'ÉTAT NE SE RECALCULE PAS : c'est `objet.etat`. La distance ne fait que placer le point dans sa zone.
     3. L'AXE INTERROMPU, jamais zéro : sans repère, ou échelle à un seul seuil (même si l'état se lit d'un côté, la place
        devant l'autre seuil n'existe pas). La raison est écrite sous le nom.
     4. Moins de trois points, ou plus de douze rayons : pas de graphique, les listes suffisent.
     5. CHOISIR LES RAYONS (Grégoire, 29 déc., 10 h 40) : tous, avec un niveau, avec au moins deux traces (production,
        observation ou conversation, non annulée, même sans niveau). On dit toujours combien sont cachés. Si aucun des
        trois choix ne donne un graphique, rien ne paraît.
     6. L'ordre des rayons est celui de la lecture, le même d'un·e élève à l'autre.

   CE QUI N'EST PAS GARDÉ : le choix des rayons (mémoire de la visite).

   API (window.ProfilGraphiquePolaire)
     distance(objet)          → de 0 à 1, ou null (règles 1 et 3). PUR.
     lire(objets, choix)      → { rayons, caches, points, vue: 'polaire'|'trop-peu'|'trop' }. PUR.
     html(lecture)            → la carte, ou une chaîne vide
   window.choisirRayonsDuProfil(choix) : le geste des trois boutons (dispatcher `data-action` de main.js)
   ============================================================ */

(function() {
'use strict';

const MAX_RAYONS = 12;
const REUSSITE = 0.5;
const MAITRISE = 0.75;
const CERCLES = [
    { distance: 1 },
    { distance: REUSSITE, trace: 'seuil-tirets' },
    { distance: MAITRISE, trace: 'seuil' }
];
const CHOIX = {
    tous: () => true,
    niveau: (o) => !!o.retenu,
    traces: (o) => _traces(o) >= 2
};
const RAISONS = {
    'echelle-sans-reperes': 'Échelle sans ses deux seuils',
    'code-hors-echelle': 'Niveau absent de l’échelle',
    'echelle-introuvable': 'Échelle introuvable'
};

let _choix = 'tous';

const _esc = (s) => window.echapperHtml(String(s === undefined || s === null ? '' : s));

/* ------------------------------------------------------------------ La lecture (pure) */

function _traces(o) {
    const t = o.traces || {};
    return (t.copies || 0) + (t.observations || 0) + (t.conversations || 0);
}

/** Règle 1. Les rangs de `places` commencent à 1 (le plus faible). */
function distance(objet) {
    const p = objet && objet.places;
    if (!p || p.reussite == null || p.maitrise == null) return null;
    if (objet.etat === 'defi') return REUSSITE * p.rang / p.reussite;
    if (objet.etat === 'progression') return REUSSITE + (MAITRISE - REUSSITE) * (p.rang - p.reussite) / (p.maitrise - p.reussite);
    if (objet.etat === 'force') return p.dernier > p.maitrise ? MAITRISE + (1 - MAITRISE) * (p.rang - p.maitrise) / (p.dernier - p.maitrise) : MAITRISE;
    return null;
}

function lire(objets, choix) {
    const rayons = objets.filter(CHOIX[choix] || CHOIX.tous).map((o) => ({ objet: o, distance: distance(o) }));
    const points = rayons.filter((r) => r.distance !== null).length;
    let vue = 'polaire';
    if (points < window.GraphiquePolaire.MIN_AXES) vue = 'trop-peu';
    else if (rayons.length > MAX_RAYONS) vue = 'trop';
    return { rayons, caches: objets.length - rayons.length, points, vue };
}

/* ------------------------------------------------------------------ Le rendu */

function _mots(lecture) {
    if (lecture.mode === 'cibles') return { un: 'cible', des: 'cibles', titre: 'Cibles', tous: 'Toutes', e: 'e' };
    if (lecture.objets.some((o) => o.objectif)) return { un: 'critère ou objectif', des: 'critères ou objectifs', titre: 'Critères ou objectifs', tous: 'Tous', e: '' };
    return { un: 'critère', des: 'critères', titre: 'Critères', tous: 'Tous', e: '' };
}

function _sousLeNom(rayon, mots) {
    const o = rayon.objet;
    if (rayon.distance !== null) return o.retenu.nom;
    // Un seul seuil : l'objet a un état, donc aucune raison, mais sa distance n'existe pas (règle 3).
    if (o.etat !== 'sansRepere') return RAISONS['echelle-sans-reperes'];
    if (RAISONS[o.raison]) return RAISONS[o.raison];
    const n = _traces(o);
    return n === 0 ? 'Pas encore évalué' + mots.e : 'Sans niveau, ' + n + (n > 1 ? ' traces' : ' trace');
}

function _boutonsHtml(mots) {
    const noms = { tous: mots.tous, niveau: 'Avec un niveau', traces: 'Avec au moins deux traces' };
    return '<div class="osg-choix" role="group" aria-label="' + mots.titre + ' à afficher">' + Object.keys(noms).map((k) =>
        '<button type="button" class="osg-bouton" data-action="choisirRayonsDuProfil" data-param="' + k + '" aria-pressed="' + (k === _choix) + '">' + noms[k] + '</button>'
    ).join('') + '</div>';
}

/** « 9 cibles affichées sur 12. 3 sont cachées par ton choix. » */
function _cachesHtml(lu, mots) {
    if (lu.caches === 0) return '';
    const n = lu.rayons.length;
    const s = n > 1 ? 's' : '';
    const montre = lu.vue === 'polaire' ? 'affiché' : 'retenu';
    const debut = n === 0 ? 'Aucun' + mots.e + ' ' + mots.un : n + ' ' + (n > 1 ? mots.des : mots.un);
    return debut + ' ' + montre + mots.e + s + ' sur ' + (n + lu.caches) + '. '
        + (lu.caches > 1 ? lu.caches + ' sont caché' + mots.e + 's' : '1 est caché' + mots.e) + ' par ton choix.';
}

function _pourquoiRien(lu, mots) {
    if (lu.vue === 'trop') return 'Au-delà de douze ' + mots.des + ', le graphique ne se lit plus. Choisis-en moins, ou lis les listes plus bas.';
    return 'Il faut au moins trois ' + mots.des + ' avec un niveau pour dessiner le graphique. Les listes plus bas montrent tout.';
}

function _resumeParle(lu, mots) {
    const combien = (etat) => lu.rayons.filter((r) => r.distance !== null && r.objet.etat === etat).length;
    const sans = lu.rayons.length - lu.points;
    return 'Forces et défis, ' + lu.rayons.length + ' ' + mots.des + '\u00a0: ' + combien('force') + ' en force, ' + combien('progression') + ' en progression, '
        + combien('defi') + ' en défi' + (sans > 0 ? ', ' + sans + ' sans point' : '') + '. Les niveaux sont dans les listes qui suivent.';
}

function _dessinHtml(lu, mots) {
    const G = window.GraphiquePolaire;
    return G.dessiner({
        axes: lu.rayons.map((r) => ({ nom: r.objet.nom, sous: _sousLeNom(r, mots) })),
        series: [{ teinte: 'texte', valeurs: lu.rayons.map((r) => r.distance) }],
        cercles: CERCLES,
        resume: _resumeParle(lu, mots)
    }) + '<ul class="osg-legende"><li>' + G.signeDeCercle('seuil-tirets') + '<span>Seuil de réussite</span></li><li>' + G.signeDeCercle('seuil') + '<span>Seuil de maîtrise</span></li></ul>'
        + (lu.points < lu.rayons.length ? '<p class="tc-aide">Là où il manque un point, ce n’est pas un zéro\u00a0: la raison est sous le nom.</p>' : '');
}

function html(lecture) {
    const objets = (lecture && Array.isArray(lecture.objets)) ? lecture.objets : [];
    if (!window.GraphiquePolaire || !Object.keys(CHOIX).some((k) => lire(objets, k).vue === 'polaire')) return '';   // règle 5
    const mots = _mots(lecture);
    const lu = lire(objets, _choix);
    const caches = _cachesHtml(lu, mots);
    return '<section class="osg" data-vue="' + lu.vue + '" aria-label="Vue d’ensemble">'
        + '<p class="tc-aide">Un rayon par ' + _esc(mots.un) + '. La distance montre la place du niveau devant tes deux seuils, pas une note.</p>'
        + _boutonsHtml(mots)
        + '<p class="tc-aide osg-caches" role="status">' + caches + '</p>'
        + (lu.vue === 'polaire' ? _dessinHtml(lu, mots) : '<p class="tc-aide">' + _pourquoiRien(lu, mots) + '</p>')
        + '</section>';
}

/* ------------------------------------------------------------------ Le geste */

function choisirRayonsDuProfil(choix) {
    if (!CHOIX[choix]) return;
    _choix = choix;
    const carte = document.querySelector('.onglets-developpement .osg');
    if (!carte) return;
    const da = carte.closest('.onglets-developpement').dataset.da;
    const gabarit = document.createElement('template');
    gabarit.innerHTML = html(window.lireObjetSuivi(da, null, { avecPlaces: true }));
    carte.replaceWith(gabarit.content);
    const bouton = document.querySelector('.osg [data-param="' + choix + '"]');
    if (bouton) bouton.focus({ preventScroll: true });
}

window.ProfilGraphiquePolaire = { distance, lire, html };
window.choisirRayonsDuProfil = choisirRayonsDuProfil;

})();
