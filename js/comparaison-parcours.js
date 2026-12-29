/* ============================================================
   COMPARAISON « DES TRIMESTRES » : LE PARCOURS ASSISTÉ (29 déc. 2026)
   ------------------------------------------------------------
   Consigne : plans de travail/CONSIGNE-2026-12-29-comparaison-parcours-assiste.md

   Quatre étapes, dessinées par la frise commune (`ChaineEtapes`) : quoi comparer, les seuils, les critères ou les
   cibles, le résultat. Ce module DIT où en est chaque étape et rend le HTML des trois premières ; le résultat est le
   tableau de comparateur-trimestres.js, qui tient l'état et les gestes.

   PUR : aucun stockage, aucun état. Toute donnée passe par `echapperHtml`, aucun gestionnaire en ligne.

   API (window.ComparaisonParcours)
     etapes(c)                → les étapes pour `ChaineEtapes.dessiner`
     suivante(etapes, id)     → la prochaine étape à régler après celle-ci, sinon « resultat »
     precedente(id)
     comparer(c) · seuils(c) · objets(c) → le HTML d'une étape
     raisons(raisons, lien)   → pourquoi des élèves sont « sans repère » à un objet
   ============================================================ */

(function() {
'use strict';

var ORDRE = ['comparer', 'seuils', 'objets', 'resultat'];
var TITRES = { comparer: 'Quoi comparer', seuils: 'Les seuils', resultat: 'Le résultat' };
var MOTS_RAISONS = {
    'aucun-niveau': 'aucun niveau noté',
    'echelle-sans-reperes': 'échelle sans seuils',
    'code-hors-echelle': 'niveau absent de l’échelle',
    'echelle-introuvable': 'échelle introuvable dans ce trimestre'
};
var MOT_RAISON_AUTRE = 'raison non précisée';
var MOTS_ROLES = { note: 'situe la note', cibles: 'situe les cibles' };

function _esc(s) { return window.echapperHtml(String(s === undefined || s === null ? '' : s)); }
function _pluriel(n, un, plusieurs) { return n + '\u00a0' + (n > 1 ? plusieurs : un); }
function _evaluations(n) { return _pluriel(n, 'évaluation', 'évaluations'); }

/** « Critères », « Cibles » ou les deux, selon ce que suivent les pratiques comparées. */
function nomDesObjets(modes) {
    var cibles = modes.indexOf('cibles') !== -1;
    var criteres = modes.some(function(m) { return m !== 'cibles'; });
    if (cibles && criteres) return 'Critères et cibles';
    return cibles ? 'Cibles' : 'Critères';
}

/* ── Où en est chaque étape ─────────────────────────────── */

/**
 * @param {{ouverte:string, pretes:number, seuilsAPoser:number, notesSansEchelle:number, pairesAVoir:number, modes:Array}} c
 */
function etapes(c) {
    var lues = c.pretes > 0;
    var faites = {
        comparer: c.pretes >= 2,
        seuils: lues && c.seuilsAPoser === 0 && c.notesSansEchelle === 0,
        objets: lues && c.pairesAVoir === 0
    };
    faites.resultat = faites.comparer && faites.seuils && faites.objets;
    var infos = {
        comparer: lues ? _pluriel(c.pretes, 'colonne', 'colonnes') : '',
        seuils: c.seuilsAPoser > 0 ? c.seuilsAPoser + '\u00a0à poser' : (c.notesSansEchelle > 0 ? 'échelle à choisir' : ''),
        objets: c.pairesAVoir > 0 ? c.pairesAVoir + '\u00a0à confirmer' : '',
        resultat: ''
    };
    var libelles = { comparer: TITRES.comparer, seuils: 'Seuils', objets: nomDesObjets(c.modes), resultat: 'Résultat' };
    return ORDRE.map(function(id) {
        return { id: id, libelle: libelles[id], info: infos[id], reglee: faites[id], ouverte: c.ouverte === id, arrivee: id === 'resultat' };
    });
}

function suivante(liste, id) {
    var apres = liste.slice(ORDRE.indexOf(id) + 1).filter(function(e) { return !e.reglee; })[0];
    return apres ? apres.id : 'resultat';
}

function precedente(id) { return ORDRE[Math.max(0, ORDRE.indexOf(id) - 1)]; }

/* ── Les morceaux communs ───────────────────────────────── */

function _titre(texte) { return '<h3 class="comptri-etape-titre" tabindex="-1">' + _esc(texte) + '</h3>'; }

function navigation(id, avecSuite) {
    var h = '<div class="comptri-actions">';
    if (id !== 'comparer') h += '<button type="button" class="btn btn-secondaire" data-ct-action="etape-precedente">Étape précédente</button>';
    if (avecSuite) h += '<button type="button" class="btn btn-principal" data-ct-action="etape-suivante">Continuer</button>';
    return h + '</div>';
}

/* ── Étape 1 : quoi comparer ────────────────────────────── */

function _choixDeLaFacon(facon) {
    var choix = function(valeur, texte) {
        return '<label class="comptri-groupe"><input type="radio" name="comptri-facon" data-ct-facon value="' + valeur + '"' + (facon === valeur ? ' checked' : '') + '> ' + texte + '</label>';
    };
    return '<fieldset class="comptri-bloc"><legend>Que veux-tu comparer ?</legend>'
        + choix('trimestres', 'Des trimestres') + choix('groupes', 'Des groupes d’un même trimestre') + '</fieldset>';
}

function _ordreDesColonnes(colonnes, mot) {
    if (colonnes.length < 2) return '';
    var bouton = function(c, sens, texte, permis) {
        return '<button type="button" class="btn btn-tres-compact btn-secondaire" data-ct-action="deplacer" data-ct-sens="' + sens + '" data-ct-col="' + c.i + '"'
            + ' aria-label="' + texte + ' : ' + _esc(c.titre) + '"' + (permis ? '' : ' disabled') + '>' + texte + '</button>';
    };
    return '<div class="comptri-bloc"><p class="comptri-bloc-titre">L’ordre des colonnes</p>'
        + '<p class="comptri-aide">' + mot + ' Tu peux le changer.</p><ol class="comptri-ordre">'
        + colonnes.map(function(c, rang) {
            return '<li><span class="comptri-ordre-nom">' + _esc(c.titre) + '</span>'
                + bouton(c, -1, 'Monter', rang > 0) + bouton(c, 1, 'Descendre', rang < colonnes.length - 1) + '</li>';
        }).join('') + '</ol></div>';
}

/** `cartes` et `menuCommun` : du HTML déjà rendu (et échappé) par comparateur-trimestres.js. */
function comparer(c) {
    var h = _titre(TITRES.comparer) + _choixDeLaFacon(c.facon);
    if (c.facon === 'groupes') {
        h += '<div class="comptri-bloc"><p class="comptri-bloc-titre">Le trimestre et ses groupes</p>'
            + '<p class="comptri-aide">Chaque groupe coché devient une colonne, quatre au plus.</p>' + c.menuCommun + '</div>';
    } else {
        h += '<p class="comptri-aide">Choisis un trimestre par colonne, puis son groupe. Des groupes du même cours et de la même pratique peuvent être réunis dans une colonne.</p>'
            + '<div class="comptri-cartes">' + c.cartes.map(function(carte, i) {
                return '<section class="comptri-bloc" aria-label="Colonne ' + (i + 1) + '"><p class="comptri-bloc-titre">Colonne ' + (i + 1) + '</p>' + carte + '</section>';
            }).join('') + '</div>';
    }
    h += _ordreDesColonnes(c.ordre, c.ordreManuel ? 'C’est l’ordre que tu as choisi.' : (c.facon === 'groupes' ? 'C’est l’ordre des groupes dans le trimestre.' : 'De la plus ancienne à la plus récente.'));
    h += '<div class="comptri-actions">'
        + (c.peutAjouter && c.facon !== 'groupes' ? '<button type="button" class="btn btn-secondaire" data-ct-action="ajouter">Ajouter une colonne</button>' : '')
        + '<button type="button" class="btn btn-secondaire" data-ct-action="charger">Charger un fichier anonymisé</button>'
        + (c.pretes > 0 ? '<button type="button" class="btn btn-principal" data-ct-action="etape-suivante">Continuer</button>' : '') + '</div>';
    return h;
}

/* ── Étape 2 : les seuils ───────────────────────────────── */

/** « IDME », Hiver 2026 : 66 évaluations, situe la note */
function _ligneDEchelle(e) {
    var emploi = [];
    if (e.compte > 0) emploi.push(_evaluations(e.compte));
    e.roles.forEach(function(r) { emploi.push(MOTS_ROLES[r]); });
    return '<strong>' + _esc(e.nom) + '</strong>, ' + _esc(e.sourceNom) + '\u00a0: ' + emploi.join(', ');
}

function _menuDeNiveau(rang, lequel, libelle, niveaux, choisi) {
    return '<label class="comptri-seuil-pose"><span>' + libelle + '</span> <select class="comparateur-select" data-ct-seuil-commun="' + lequel + '" data-ct-lot="' + rang + '">'
        + '<option value=""' + (choisi ? '' : ' selected') + '>Choisir un niveau</option>'
        + niveaux.map(function(n) {
            return '<option value="' + _esc(n.code) + '"' + (String(n.code) === String(choisi) ? ' selected' : '') + '>' + _esc(n.nom || n.code) + '</option>';
        }).join('') + '</select></label>';
}

function _lotAPoser(lot, rang) {
    var n = lot.echelles.length;
    var h = '<fieldset class="comptri-bloc" data-ct-lot-de-seuils="' + rang + '"><legend>'
        + (n > 1 ? 'Ces ' + n + ' échelles n’ont pas de seuils. Elles ont les mêmes niveaux et les mêmes plages.' : 'Cette échelle n’a pas de seuils.') + '</legend>'
        + '<ul class="comptri-echelles">' + lot.echelles.map(function(e) { return '<li>' + _ligneDEchelle(e) + '</li>'; }).join('') + '</ul>'
        + _menuDeNiveau(rang, 'suffisance', 'Seuil minimal de réussite', lot.niveaux, lot.choix.suffisance)
        + _menuDeNiveau(rang, 'maitrise', 'Seuil de maîtrise', lot.niveaux, lot.choix.maitrise);
    if (lot.refus) h += '<p class="comptri-refus" role="alert">' + _esc(lot.refus) + '</p>';
    return h + '<div class="comptri-actions"><button type="button" class="btn btn-principal" data-ct-action="poser-seuils" data-ct-lot="' + rang + '">'
        + (n > 1 ? 'Poser ces seuils sur les ' + n + ' échelles' : 'Poser ces seuils') + '</button></div></fieldset>';
}

function _echellesReglees(liste) {
    if (liste.length === 0) return '';
    return '<div class="comptri-bloc"><p class="comptri-bloc-titre">Échelles qui ont leurs seuils</p><ul class="comptri-echelles">' + liste.map(function(e) {
        var h = '<li>' + _ligneDEchelle(e) + '<span class="comptri-seuils-lus">Seuil minimal de réussite\u00a0: ' + _esc(e.suffisance || 'aucun')
            + '. Seuil de maîtrise\u00a0: ' + _esc(e.maitrise || 'aucun') + '.</span>';
        if (!e.suffisance || !e.maitrise) h += '<span class="comptri-seuils-lus">Il en manque un\u00a0: complète-la dans tes échelles.</span>';
        if (e.apresCoup) {
            h += '<span class="comptri-apres-coup">Seuils posés ici. ' + _esc(e.apresCoup) + '</span>'
                + '<button type="button" class="btn btn-tres-compact btn-secondaire" data-ct-action="retirer-seuils-echelle" data-ct-cle="' + _esc(e.cle) + '" aria-label="Retirer les seuils posés\u00a0: ' + _esc(e.nom) + '">Retirer ces seuils</button>';
        }
        return h + '</li>';
    }).join('') + '</ul></div>';
}

function _echellesNonReglables(liste) {
    if (liste.length === 0) return '';
    return '<div class="comptri-bloc"><p class="comptri-bloc-titre">Ce qui ne se règle pas ici</p><ul class="comptri-echelles">' + liste.map(function(e) {
        var debut = _esc(e.sourceNom) + '\u00a0: ' + _evaluations(e.compte);
        if (e.etat === 'pratique') return '<li>' + debut + (e.compte > 1 ? ' emploient' : ' emploie') + ' l’échelle de la pratique. Ses seuils se règlent dans la pratique.</li>';
        return '<li>' + debut + (e.compte > 1 ? ' citent' : ' cite') + ' une échelle introuvable dans ce trimestre. Les critères notés avec elle restent sans repère.</li>';
    }).join('') + '</ul></div>';
}

/** `notes` : les colonnes où plusieurs échelles pourraient situer la note, `{ titre, menu }` (menu déjà rendu). */
function seuils(c) {
    var h = _titre(TITRES.seuils)
        + '<p class="comptri-aide">Les seuils disent qui est en défi, en progression ou en force. Voici les échelles que tes évaluations emploient. Ce que tu poses ici sert à la comparaison seulement\u00a0: le trimestre n’est pas modifié.</p>';
    if (c.lots.length === 0 && c.notes.length === 0) {
        h += '<p class="comptri-fait" role="status">' + (c.reglees.length > 0 ? 'Rien à régler\u00a0: ces échelles ont leurs seuils.' : 'Rien à régler ici.') + '</p>';
    }
    h += c.lots.map(_lotAPoser).join('');
    // Tant que des seuils manquent, le choix de l'échelle de la note attend : souvent, il ne se pose plus ensuite.
    if (c.lots.length === 0) {
        h += c.notes.map(function(n) {
            return '<div class="comptri-bloc"><p class="comptri-bloc-titre">' + _esc(n.titre) + '\u00a0: quelle échelle situe la note du cours ?</p>'
                + '<p class="comptri-aide">Ses évaluations emploient des échelles différentes. Celle-ci sert aux zones de la note, pas aux critères.</p>' + n.menu + '</div>';
        }).join('');
    }
    return h + _echellesReglees(c.reglees) + _echellesNonReglables(c.nonReglables) + navigation('seuils', true);
}

/* ── Étape 3 : les critères ou les cibles ───────────────── */

function _paire(p) {
    var signaux = [];
    if (p.signaux.description) signaux.push('sa description a changé');
    if (p.signaux.ponderation) signaux.push('sa pondération a changé');
    return '<li><label class="comptri-groupe"><input type="checkbox" data-ct-paire-choisie value="' + _esc(p.cle) + '"' + (p.cochee ? ' checked' : '') + '>'
        + '<span><strong>' + _esc(p.nom) + '</strong>, colonnes ' + (p.a.col + 1) + ' et ' + (p.b.col + 1)
        + (signaux.length ? '\u00a0: <span class="comptri-signal">' + signaux.join(', ') + '</span>' : '') + '</span></label></li>';
}

function objets(c) {
    var nom = nomDesObjets(c.modes);
    var h = _titre(nom);
    if (c.paires.length === 0) {
        h += '<p class="comptri-fait" role="status">Rien à confirmer.</p>';
    } else {
        var cochees = c.paires.filter(function(p) { return p.cochee; }).length;
        h += '<p class="comptri-aide">Ces éléments portent le même nom d’une colonne à l’autre, mais Luciole ne peut pas savoir si c’est la même chose. Décoche ceux qui ne se comparent pas.</p>'
            + '<ul class="comptri-bloc comptri-paires">' + c.paires.map(_paire).join('') + '</ul>'
            + '<div class="comptri-actions"><button type="button" class="btn btn-principal" data-ct-action="confirmer-paires">'
            + (cochees === 0 ? 'N’en aligner aucun' : 'Aligner ' + _pluriel(cochees, 'élément coché', 'éléments cochés')) + '</button></div>';
    }
    if (c.confirmees > 0) h += '<p class="comptri-aide">' + _pluriel(c.confirmees, 'ligne alignée par toi', 'lignes alignées par toi') + '. Tu peux défaire un alignement dans le résultat.</p>';
    return h + navigation('objets', true);
}

/* ── Étape 4 : pourquoi « sans repère » ─────────────────── */

function raisons(comptes, avecLien) {
    var cles = Object.keys(comptes || {}).filter(function(k) { return comptes[k] > 0; });
    if (cles.length === 0) return '';
    return '<ul class="comptri-raisons" aria-label="Pourquoi sans repère">' + cles.map(function(k) {
        var h = '<li data-raison="' + _esc(k) + '">' + _pluriel(comptes[k], 'élève', 'élèves') + '\u00a0: ' + (MOTS_RAISONS[k] || MOT_RAISON_AUTRE);
        if (k === 'echelle-sans-reperes' && avecLien) h += ' <button type="button" class="btn btn-tres-compact btn-secondaire" data-ct-action="aller-aux-seuils">Régler les seuils</button>';
        return h + '</li>';
    }).join('') + '</ul>';
}

window.ComparaisonParcours = {
    ORDRE: ORDRE.slice(), etapes: etapes, suivante: suivante, precedente: precedente, navigation: navigation,
    comparer: comparer, seuils: seuils, objets: objets, raisons: raisons, nomDesObjets: nomDesObjets,
    titreDuResultat: function() { return _titre(TITRES.resultat); }
};

})();
