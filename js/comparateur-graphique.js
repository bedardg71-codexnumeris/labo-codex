/* ============================================================
   COMPARAISON « DES GROUPES » : LE GRAPHIQUE (29 déc. 2026)
   ------------------------------------------------------------
   Consigne : plans de travail/CONSIGNE-2026-12-29-graphique-polaire-comparaison.md
   Esquisse : https://claude.ai/artifact/YCmeHDitJKSYp2YGriyT6X, seconde carte (elle fait foi pour l'apparence)

   CE QUE C'EST. Au-dessus du tableau de js/comparateur-trimestres.js, une carte : un rayon par critère (ou cible), un
   contour par colonne prête, une mesure à la fois, et les nombres à côté. Elle ne lit que ce que l'écran a déjà compté
   (`ResumeCohorte`) : aucune donnée nouvelle, aucune écriture, AUCUNE RÈGLE DE CALCUL. Aucun nom d'élève, aucun DA.

   LES RÈGLES (consigne, § 1)
     1. LA PART se compte sur les élèves SITUÉS (défi, progression, force), pas sur la cohorte comme au tableau : un·e
        élève sans repère n'est pas un·e élève qui échoue. L'écran dit combien le sont dès qu'il en manque.
     2. L'AXE INTERROMPU, jamais zéro : l'objet n'est pas dans la colonne ; une copie est lue dans une échelle sans ses deux
        seuils (`ObjetSuivi`, règle 5, n'y classe que d'un côté) ; personne n'est situé ; ou moins de la moitié l'est.
     3. LES RAYONS sont les lignes de `ResumeCohorte.aligner`, dans l'ordre du tableau. Dès que deux colonnes sont
        prêtes, une ligne présente dans une seule est nommée sous le graphique, sans rayon.
     4. Moins de trois rayons qui portent un point, ou plus de douze rayons : des barres.
     5. CHOISIR LES RAYONS (Grégoire, 29 déc., 10 h 40 : on compte les traces) : tous, ceux qui ont un niveau, ceux qui ont
        au moins deux traces. Un rayon répond au choix si au moins la moitié des élèves de CHAQUE colonne prête y
        répondent : la liste est la même pour toutes. L'écran dit toujours combien sont cachés ; le tableau montre tout.
     6. L'ÉCART, avec deux colonnes seulement, est celui des deux pourcentages affichés.

   CE QUI N'EST PAS GARDÉ : la mesure et le choix des rayons (mémoire de la visite).

   API (window.ComparaisonGraphique)
     lire(colonnes, lignes, mesure, choix) → les rayons, leurs parts, ce qui n'a pas de rayon, la vue. PUR.
     html(colonnes, lignes)          → la carte ; `colonnes` : [{ titre, teinte, resume }], une par colonne prête ;
                                       `lignes` : celles de `aligner`, une cellule par colonne prête
     agir(action, bouton)            → vrai si le geste était à lui (l'appelant redessine)
     oublier()
   ============================================================ */

(function() {
'use strict';

var MAX_RAYONS = 12;
var MESURES = {
    reussite: { nom: 'Atteignent la réussite', phrase: 'Part des élèves qui atteignent la réussite', etats: ['progression', 'force'] },
    force: { nom: 'En force', phrase: 'Part des élèves en force', etats: ['force'] }
};
// Règle 5 : le compte de `ResumeCohorte` que chaque choix lit.
var CHOIX = {
    tous: { compte: null },
    niveau: { nom: 'Avec un niveau', compte: 'avecNiveau' },
    traces: { nom: 'Avec au moins deux traces', compte: 'deuxTraces' }
};
var CERCLES = [{ distance: 0.25 }, { distance: 0.5, nom: '50\u00a0%' }, { distance: 0.75 }, { distance: 1, nom: '100\u00a0%' }];

var _mesure = 'reussite';
var _choix = 'tous';

function _esc(s) { return window.echapperHtml(String(s === undefined || s === null ? '' : s)); }
function _pourcent(part) { return Math.round(part * 100); }
function _eleves(n) { return n + (n > 1 ? ' élèves' : ' élève'); }

/* ════════════════════════════════════════════════════════
   LA LECTURE (pure)
   ════════════════════════════════════════════════════════ */

/** Règles 1 et 2 : la part d'un objet dans une colonne, ou la raison qui interrompt son axe. */
function _lireUneCellule(objet, eleves, mesure) {
    if (!objet) return { part: null, situes: 0, eleves: eleves, raison: 'sans-vis-a-vis' };
    var c = objet.comptes;
    var situes = c.defi + c.progression + c.force;
    var lu = { part: null, situes: situes, eleves: eleves, raison: null, raisons: Object.keys(objet.raisons || {}) };
    if ((objet.raisons || {})['echelle-sans-reperes'] > 0) lu.raison = 'sans-seuils';
    else if (situes === 0) lu.raison = 'personne';
    else if (situes * 2 < eleves) lu.raison = 'trop-peu';
    else lu.part = MESURES[mesure].etats.reduce(function(somme, etat) { return somme + c[etat]; }, 0) / situes;
    return lu;
}

/** Règle 5 : le seul endroit qui retient ou cache un rayon. */
function _repond(cellules, colonnes, choix) {
    var compte = (CHOIX[choix] || CHOIX.tous).compte;
    return !compte || cellules.every(function(objet, i) { return !!objet && objet[compte] * 2 >= colonnes[i].resume.eleves; });
}

function lire(colonnes, lignes, mesure, choix) {
    var rayons = [];
    var seuls = [];
    var caches = 0;
    lignes.forEach(function(l) {
        var porteurs = l.cellules.filter(Boolean);
        if (porteurs.length === 0) return;
        if (colonnes.length > 1 && porteurs.length < 2) {   // règle 3
            seuls.push({ nom: l.nom, genre: porteurs[0].genre, colonne: l.cellules.indexOf(porteurs[0]) });
            return;
        }
        if (!_repond(l.cellules, colonnes, choix)) { caches++; return; }
        rayons.push({
            nom: l.nom, genre: porteurs[0].genre,
            cellules: l.cellules.map(function(objet, i) { return _lireUneCellule(objet, colonnes[i].resume.eleves, mesure); })
        });
    });
    var avecPoint = rayons.filter(function(r) { return r.cellules.some(function(c) { return c.part !== null; }); }).length;
    var vue = 'polaire';
    if (avecPoint < window.GraphiquePolaire.MIN_AXES || rayons.length > MAX_RAYONS) vue = 'barres';   // règle 4
    if (avecPoint === 0) vue = 'aucune';
    return { rayons: rayons, seuls: seuls, caches: caches, genres: _genres(lignes), vue: vue };
}

function _genres(lignes) {
    var vus = {};
    lignes.forEach(function(l) { l.cellules.forEach(function(o) { if (o) vus[o.genre] = true; }); });
    return Object.keys(vus);
}

/* ════════════════════════════════════════════════════════
   LE RENDU
   ════════════════════════════════════════════════════════ */

function _mots(lu) {
    if (lu.genres.join() === 'cible') return { un: 'cible', des: 'cibles', Un: 'Cible', tous: 'Toutes', affiche: 'affichée', cache: 'cachée', aucun: 'Aucune cible' };
    return { un: 'critère', des: 'critères', Un: 'Critère', tous: 'Tous', affiche: 'affiché', cache: 'caché', aucun: 'Aucun critère' };
}

function _boutons(libelle, geste, noms, retenu) {
    return '<div class="comptri-bascule" role="group" aria-label="' + libelle + '"><span class="comptri-bascule-nom" aria-hidden="true">' + libelle + '</span>' + Object.keys(noms).map(function(k) {
        return '<button type="button" class="comptri-bascule-choix" data-ct-action="graphique-' + geste + '" data-ct-' + geste + '="' + k + '" aria-pressed="' + (k === retenu) + '">' + noms[k] + '</button>';
    }).join('') + '</div>';
}

function _boutonsDeMesure() { return _boutons('Mesure', 'mesure', { reussite: MESURES.reussite.nom, force: MESURES.force.nom }, _mesure); }
function _boutonsDeChoix(mots) { return _boutons(mots.Un + 's', 'rayons', { tous: mots.tous, niveau: CHOIX.niveau.nom, traces: CHOIX.traces.nom }, _choix); }

/** « 9 cibles affichées sur 12. 3 sont cachées par ton choix. » */
function _cachesHtml(lu, mots) {
    if (lu.caches === 0) return '';
    var n = lu.rayons.length;
    var affiches = n === 0 ? mots.aucun + ' ' + mots.affiche : n + ' ' + (n > 1 ? mots.des + ' ' + mots.affiche + 's' : mots.un + ' ' + mots.affiche);
    return '<p class="comptri-aide" data-graphique="caches" role="status">' + affiches + ' sur ' + (n + lu.caches) + '. '
        + (lu.caches > 1 ? lu.caches + ' sont ' + mots.cache + 's' : '1 est ' + mots.cache) + ' par ton choix.</p>';
}

function _legende(colonnes) {
    return '<ul class="comptri-legende">' + colonnes.map(function(c) {
        return '<li>' + window.GraphiquePolaire.signe(c.teinte) + '<span>' + _esc(c.titre) + '</span></li>';
    }).join('') + '</ul>';
}

function _resumeParle(colonnes, lu, mots) {
    return MESURES[_mesure].phrase + ', ' + lu.rayons.length + ' ' + (lu.rayons.length > 1 ? mots.des : mots.un) + '. '
        + colonnes.map(function(c) { return c.titre; }).join('\u00a0; ') + '. Les nombres sont dans la liste qui suit.';
}

function _polaire(colonnes, lu, mots) {
    return window.GraphiquePolaire.dessiner({
        axes: lu.rayons.map(function(r) { return { nom: r.nom }; }),
        series: colonnes.map(function(c, i) { return { teinte: c.teinte, valeurs: lu.rayons.map(function(r) { return r.cellules[i].part; }) }; }),
        cercles: CERCLES,
        resume: _resumeParle(colonnes, lu, mots)
    });
}

function _barre(colonne, cellule) {
    var absente = cellule.part === null;
    return '<div class="comptri-barre gp-serie--' + colonne.teinte + '">' + window.GraphiquePolaire.signe(colonne.teinte)
        + '<span class="comptri-barre-piste">' + (absente ? '' : '<span class="comptri-barre-part" style="width:' + (cellule.part * 100).toFixed(1) + '%"></span>') + '</span>'
        + '<span class="comptri-barre-valeur">' + (absente ? '—' : _pourcent(cellule.part) + '\u00a0%') + '</span></div>';
}

function _barres(colonnes, lu, mots) {
    return '<div class="comptri-barres" role="img" aria-label="' + _esc(_resumeParle(colonnes, lu, mots)) + '">' + lu.rayons.map(function(r) {
        return '<div><span class="comptri-barres-nom">' + _esc(r.nom) + '</span>'
            + r.cellules.map(function(c, i) { return _barre(colonnes[i], c); }).join('') + '</div>';
    }).join('') + '</div>';
}

function _motDeLaRaison(cellule) {
    if (cellule.raison === 'sans-vis-a-vis') return 'Sans vis-à-vis';
    if (cellule.raison === 'sans-seuils') return window.ComparaisonParcours.motDeLaRaison('echelle-sans-reperes');
    if (cellule.raison === 'trop-peu') return 'Moins de la moitié des élèves situés\u00a0: ' + cellule.situes + ' sur ' + cellule.eleves;
    return ['Aucun élève situé'].concat(cellule.raisons.map(window.ComparaisonParcours.motDeLaRaison)).join('. ');
}

function _celluleHtml(cellule) {
    if (cellule.part === null) return '<span class="comptri-nombre">—</span><span class="comptri-situes" data-raison-axe="' + cellule.raison + '">' + _esc(_motDeLaRaison(cellule)) + '</span>';
    var situes = cellule.situes < cellule.eleves ? _eleves(cellule.situes) + ' sur ' + cellule.eleves : _eleves(cellule.eleves);
    return '<span class="comptri-nombre">' + _pourcent(cellule.part) + '\u00a0%</span><span class="comptri-situes">' + situes + '</span>';
}

/** Règle 6. */
function _ecart(cellules) {
    if (cellules[0].part === null || cellules[1].part === null) return '—';
    var e = _pourcent(cellules[1].part) - _pourcent(cellules[0].part);
    return (e > 0 ? '+' : (e < 0 ? '−' : '')) + Math.abs(e);
}

function _nombres(colonnes, lu, mots) {
    var deux = colonnes.length === 2;
    return '<div class="comptri-defilement-nombres" tabindex="0" role="region" aria-label="Les nombres du graphique"><table class="comptri-nombres"><thead><tr><th scope="col">' + mots.Un + '</th>'
        + colonnes.map(function(c) { return '<th scope="col">' + window.GraphiquePolaire.signe(c.teinte) + '<span>' + _esc(c.titre) + '</span></th>'; }).join('')
        + (deux ? '<th scope="col">Écart, en points</th>' : '') + '</tr></thead><tbody>'
        + lu.rayons.map(function(r) {
            return '<tr><th scope="row">' + _esc(r.nom) + '</th>' + r.cellules.map(function(c) { return '<td>' + _celluleHtml(c) + '</td>'; }).join('')
                + (deux ? '<td data-graphique="ecart">' + _ecart(r.cellules) + '</td>' : '') + '</tr>';
        }).join('') + '</tbody></table></div>';
}

function _seulsHtml(colonnes, lu) {
    if (lu.seuls.length === 0) return '';
    return '<p class="comptri-aide" data-graphique="seuls">Sans vis-à-vis, donc sans rayon\u00a0: '
        + lu.seuls.map(function(s) { return '«\u00a0' + _esc(s.nom) + '\u00a0» (' + _esc(colonnes[s.colonne].titre) + ')'; }).join(', ') + '.</p>';
}

/** Ce qu'un·e élève vaut en points, dans la plus petite colonne. */
function _poidsDUnEleve(colonnes) {
    var n = Math.min.apply(null, colonnes.map(function(c) { return c.resume.eleves; }));
    if (!(n > 1)) return '';
    var points = Math.round(100 / n);
    return 'Dans un groupe de ' + _eleves(n) + ', une seule personne vaut ' + (points > 1 ? 'environ ' + points + ' points' : 'environ un point') + ' de pourcentage.';
}

function _phrases(colonnes, lu) {
    var cellules = lu.rayons.reduce(function(t, r) { return t.concat(r.cellules); }, []);
    var phrases = [_poidsDUnEleve(colonnes)];
    if (colonnes.length > 1) phrases.push('L’écart se constate entre des groupes\u00a0; il ne prouve pas l’effet d’une pratique.');
    if (cellules.some(function(c) { return c.part !== null && c.situes < c.eleves; })) phrases.push('Ici, la part se compte sur les élèves situés. Dans le tableau plus bas, elle se compte sur tout le groupe.');
    if (cellules.some(function(c) { return c.part === null; })) phrases.push('Là où il manque un point, ce n’est pas un zéro\u00a0: la raison est avec les nombres.');
    var h = '<p class="comptri-aide" data-graphique="phrases">' + phrases.filter(Boolean).join(' ') + '</p>';
    return h + (cellules.some(function(c) { return c.raison === 'sans-seuils'; }) ? window.ComparaisonParcours.boutonDesSeuils() : '');
}

function _aide(vue, mots) {
    if (vue === 'polaire') return 'Un rayon par ' + mots.un + '. Plus le point est loin du centre, plus il y a d’élèves dans cette situation.';
    return 'Plus la barre est longue, plus il y a d’élèves dans cette situation.';
}

function _dessin(colonnes, lu, mots) {
    if (lu.vue === 'aucune') return '';
    return '<div class="comptri-graphique-dessin">' + (lu.vue === 'polaire' ? _polaire(colonnes, lu, mots) + _legende(colonnes) : _legende(colonnes) + _barres(colonnes, lu, mots)) + '</div>';
}

function _corps(colonnes, lu, mots) {
    if (lu.rayons.length === 0) return '';
    return (lu.vue === 'aucune' ? '<p class="comptri-aide">Pas assez d’élèves situés pour dessiner un graphique.</p>' : '')
        + '<div class="comptri-graphique-duo' + (colonnes.length > 2 ? ' comptri-graphique-duo--empile' : '') + '">' + _dessin(colonnes, lu, mots) + _nombres(colonnes, lu, mots) + '</div>';
}

function html(colonnes, lignes) {
    if (colonnes.length === 0) return '';
    var lu = lire(colonnes, lignes, _mesure, _choix);
    var mots = _mots(lu);
    var candidats = lu.rayons.length + lu.caches;
    if (candidats + lu.seuls.length === 0) return '';
    return '<section class="comptri-graphique" data-vue="' + lu.vue + '" aria-labelledby="comptri-graphique-titre"><h3 class="comptri-graphique-titre" id="comptri-graphique-titre">Vue d’ensemble</h3>'
        + (candidats === 0
            ? '<p class="comptri-aide">' + mots.aucun + ' commun' + (mots.un === 'cible' ? 'e' : '') + '\u00a0: il n’y a rien à superposer.</p>'
            : (lu.vue === 'aucune' ? '' : '<p class="comptri-aide">' + _aide(lu.vue, mots) + '</p>' + _boutonsDeMesure()) + _boutonsDeChoix(mots) + _cachesHtml(lu, mots))
        + _corps(colonnes, lu, mots) + _seulsHtml(colonnes, lu) + (lu.rayons.length > 0 ? _phrases(colonnes, lu) : '') + '</section>';
}

function agir(action, bouton) {
    if (action === 'graphique-mesure' && MESURES[bouton.getAttribute('data-ct-mesure')]) _mesure = bouton.getAttribute('data-ct-mesure');
    else if (action === 'graphique-rayons' && CHOIX[bouton.getAttribute('data-ct-rayons')]) _choix = bouton.getAttribute('data-ct-rayons');
    else return false;
    return true;
}

window.ComparaisonGraphique = { lire: lire, html: html, agir: agir, oublier: function() { _mesure = 'reussite'; _choix = 'tous'; } };

})();
