/* ============================================================
   COMPARAISON « DES GROUPES » : LE PARCOURS « PRÉPARER LA COMPARAISON » (29 déc. 2026)
   ------------------------------------------------------------
   Consigne : plans de travail/CONSIGNE-2026-12-29-comparaison-parcours-guide.md
   Maquette : https://claude.ai/artifact/3VPV4isoLXkh6zY7zNa7Jn (elle fait foi pour les mots et l'apparence)

   CE QUE C'EST. Quatre étapes sous la chaîne d'étapes commune (`ChaineEtapes`) : Groupes, Seuils, Critères, Vérification.
   Ensuite s'ouvre le tableau (js/comparateur-trimestres.js), qui garde les colonnes et leurs calculs ; ce module-ci
   demande ce qui manque pour que rien ne reste « sans repère » sans que ce soit dit. Les règles (échelles citées, lots
   d'une seule réponse, paires à demander) sont dans js/pratiques/preparation-comparaison.js, pures.

   CE QUI EST GARDÉ. Les seuils posés et les paires confirmées, par `ComparaisonAjouts`, dans la forme d'avant ce lot.
   CE QUI NE L'EST PAS (mémoire de la visite) : l'étape ouverte, une réponse à moitié donnée, une échelle laissée sans
   repère, une paire décochée.

   L'HÔTE (`brancher`) donne ses lectures et ses gestes ; ce module n'écrit nulle part ailleurs.

   API (window.ComparaisonParcours)
     brancher(hote) · enTableau() · dessinerLaChaine(conteneur) · corps() · agir(action, bouton) · changer(champ)
     allerA(etape) · reprendreLaFacon(facon) · raisonsHtml(raisons) · motDeLaRaison(raison) · etat() · oublier()
   ============================================================ */

(function() {
'use strict';

var GROUPES = 0, SEUILS = 1, CRITERES = 2, VERIFICATION = 3, TABLEAU = 4;
var IDS = ['groupes', 'seuils', 'criteres', 'verification'];

var MOTS_RAISONS = {
    'aucun-niveau': 'Aucun niveau lu',
    'echelle-sans-reperes': 'L’échelle n’a pas ses deux seuils',
    'code-hors-echelle': 'Le niveau noté n’est pas dans l’échelle',
    'echelle-introuvable': 'L’échelle citée est introuvable',
    'echelle-non-designee': 'Aucune échelle n’est choisie',
    'note-sous-l-echelle': 'La note est plus basse que le premier niveau de l’échelle'
};
var MOT_AUTRE_RAISON = 'Raison inconnue';
var MOT_SANS_EFFET = 'Ces seuils servent à la comparaison seulement. Ton trimestre et tes notes ne changent pas.';
var OU_COMPLETER = 'Ça se règle dans l’échelle du trimestre (Conception › Échelles).';

/* ── État de la visite ─────────────────────────────────────── */
var _h = null;            // l'hôte : comparateur-trimestres.js
var _etape = GROUPES;
var _facon = 'trimestres';   // ou 'groupes' : des groupes d'un même trimestre
var _vue = false;         // le tableau a été ouvert depuis la vérification
var _enCours = {};        // une réponse à moitié donnée, par clé de seuils
var _laissees = {};       // les échelles laissées sans repère, par clé de seuils
var _decochees = {};      // les paires décochées, par clé
var _lots = [];           // les lots du dernier dessin, tels que l'écran les a numérotés

function _P() { return window.PreparationComparaison; }
function _A() { return window.ComparaisonAjouts; }
function _esc(s) { return window.echapperHtml(String(s === undefined || s === null ? '' : s)); }
function _code(c) { return String(c === undefined || c === null ? '' : c).trim().toUpperCase(); }
function _nb(n, un, plusieurs) { return n + ' ' + (n > 1 ? plusieurs : un); }
function _evaluations(n) { return _nb(n, 'évaluation', 'évaluations'); }
function _guillemets(nom) { return '«\u00a0' + _esc(nom) + '\u00a0»'; }

/** « de l'automne 2025 » ; un trimestre qui porte un autre nom est cité tel quel. */
function _duTrimestre(nom) {
    return /^(automne|hiver|été) \d{4}$/i.test(nom) ? 'de l’' + _esc(nom.toLowerCase()) : 'de ' + _guillemets(nom);
}

/* ════════════════════════════════════════════════════════
   CE QUE LES ÉTAPES LISENT
   ════════════════════════════════════════════════════════ */

function _pretes() {
    return _h.colonnes().map(function(col, i) { return { col: col, i: i, calcul: _h.calculs()[i] || {} }; })
        .filter(function(x) { return x.calcul.etat === 'pret'; });
}
function _enLecture() { return _h.calculs().some(function(c) { return c.etat === 'lecture'; }); }

function _ajouterUneFiche(fiches, f) {
    var deja = fiches.filter(function(x) { return x.id === f.id && x.etat === f.etat; })[0];
    if (!deja) { deja = Object.assign({}, f, { nombre: 0, situeLaNote: false, deLaPratique: false }); fiches.push(deja); }
    deja.nombre += f.nombre;
    return deja;
}

/** Une échelle lue sans qu'une évaluation la cite : celle de la pratique (cibles), celle qui situe la note. */
function _ficheSansCopie(document, id) {
    var echelle = id ? _P().echelleParId(document, id) : null;
    return echelle ? { id: String(echelle.id), nom: String(echelle.nom || echelle.id), nombre: 0, echelle: echelle, etat: _P().etatDeLEchelle(echelle) } : null;
}

/** Par trimestre comparé : les échelles que ses groupes cochés emploient, chacune avec son état et son nombre de copies. */
function _sourcesLues() {
    var sources = [];
    var groupesVus = {};
    _pretes().forEach(function(x) {
        var s = sources.filter(function(y) { return y.cle === x.col.source; })[0];
        if (!s) { s = { cle: x.col.source, nom: _h.nomDuTrimestre(x.col), echelles: [] }; sources.push(s); }
        var groupes = _h.groupesChoisis(x.col);
        var cibles = x.calcul.resume.mode === 'cibles';
        if (cibles) {
            var f = _ficheSansCopie(groupes[0].document, x.calcul.echelleDesCibles);
            if (f) _ajouterUneFiche(s.echelles, f).deLaPratique = true;
        } else {
            groupes.forEach(function(g) {
                if (groupesVus[g.cle]) return;   // le même groupe dans deux colonnes ne compte qu'une fois
                groupesVus[g.cle] = true;
                _P().echellesCitees(g.document, g.copies).forEach(function(c) { _ajouterUneFiche(s.echelles, c); });
            });
        }
        var deLaNote = _ficheSansCopie(groupes[0].document, x.calcul.echelleId);
        if (deLaNote) _ajouterUneFiche(s.echelles, deLaNote).situeLaNote = true;
    });
    return sources;
}

/** La réponse de l'enseignant·e pour une échelle : à moitié donnée, gardée ou laissée. Une réponse gardée dont un niveau n'existe plus ne vaut plus. */
function _reponseDe(cleSource, f) {
    var k = _A().cleDeSeuils(cleSource, f.id);
    var gardee = _h.ajouts().seuils[k];
    var codes = _P().niveauxOrdonnes(f.echelle).map(function(n) { return n.code; });
    var vaut = !!gardee && codes.indexOf(_code(gardee.suffisance)) !== -1 && codes.indexOf(_code(gardee.maitrise)) !== -1;
    var r = _enCours[k] || (vaut ? gardee : {});
    return { suffisance: _code(r.suffisance), maitrise: _code(r.maitrise), date: r.date || null, laissee: !!_laissees[k] };
}

function _etatDesSeuils() {
    var memes = window.EnsemblesCibles.memesNiveaux;
    var sources = _sourcesLues();
    var lots = [];
    sources.forEach(function(s) {
        s.lots = _P().lotsSansSeuils(s.echelles, function(f) { return _reponseDe(s.cle, f); }, memes);
        s.lots.forEach(function(l) { l.source = s; l.rang = lots.length; lots.push(l); });
    });
    return { sources: sources, lots: lots, aRegler: lots.filter(function(l) { return !l.regle; }) };
}

/** Les seuils que d'autres échelles aux mêmes niveaux portent déjà : ce que « Reprendre » offre, chaque réponse une fois. */
function _reprisesPour(lot, sources) {
    var modele = lot.echelles[0].echelle;
    var actuelle = lot.pose ? lot.reponse.suffisance + '|' + lot.reponse.maitrise : '';
    var vues = {};
    var reprises = [];
    sources.forEach(function(s) {
        s.echelles.forEach(function(f) {
            if (!f.echelle || !window.EnsemblesCibles.memesNiveaux(modele, f.echelle)) return;
            var r = f.etat === 'complete' ? { suffisance: _code(f.echelle.seuilSuffisance), maitrise: _code(f.echelle.seuilMaitrise) }
                : (f.etat === 'sans-seuils' ? _reponseDe(s.cle, f) : {});
            var k = r.suffisance + '|' + r.maitrise;
            if (!r.suffisance || !r.maitrise || vues[k] || k === actuelle) return;
            vues[k] = true;
            reprises.push({ suffisance: r.suffisance, maitrise: r.maitrise, texte: 'Reprendre les seuils ' + (s === lot.source ? 'de ' + _guillemets(f.nom) : _duTrimestre(s.nom)) });
        });
    });
    return reprises;
}

function _etatDesCriteres() {
    var alignement = window.ResumeCohorte.aligner(_h.colonnesAAligner(), {});
    var e = _P().pairesADemander(alignement, _h.ajouts().paires, _decochees);
    e.aConfirmer = e.paires.filter(function(p) { return p.cochee && !p.gardee; });
    return e;
}

/** Les mots de l'étape 3, selon ce que suivent les pratiques comparées. */
function _mots() {
    var genres = {};
    _pretes().forEach(function(x) { x.calcul.resume.objets.forEach(function(o) { genres[o.genre] = true; }); });
    if (genres.cible && !genres.critere && !genres.objectif) return { un: 'cible', des: 'cibles', titre: 'Cibles', ce: 'cette cible', aucun: 'aucune cible commune', les: 'les mêmes cibles', tes: 'Tes cibles sont déjà alignées', ceux: 'celles', Aucun: 'Aucune cible commune' };
    return { un: 'critère', des: 'critères', titre: 'Critères', ce: 'ce critère', aucun: 'aucun critère commun', les: 'les mêmes critères', tes: 'Tes critères sont déjà alignés', ceux: 'ceux', Aucun: 'Aucun critère commun' };
}

/** Où en est chaque étape, relu à chaque dessin. */
function _lire() {
    var pretes = _pretes();
    var seuils = _etatDesSeuils();
    var criteres = _etatDesCriteres();
    var faits = [pretes.length > 0 && !_enLecture()];
    faits[SEUILS] = faits[GROUPES] && seuils.aRegler.length === 0;
    faits[CRITERES] = faits[GROUPES] && criteres.aConfirmer.length === 0;
    faits[VERIFICATION] = _vue && faits[SEUILS] && faits[CRITERES];
    return { pretes: pretes, seuils: seuils, criteres: criteres, faits: faits, mots: _mots() };
}

function _premiereARegler(faits) {
    for (var i = GROUPES; i < VERIFICATION; i++) if (!faits[i]) return i;
    return TABLEAU;
}

/* ════════════════════════════════════════════════════════
   LES MORCEAUX COMMUNS
   ════════════════════════════════════════════════════════ */

function _bouton(action, texte, options) {
    var o = options || {};
    return '<button type="button" class="btn ' + (o.principal ? 'btn-principal' : 'btn-secondaire') + ' comptri-geste" data-ct-action="' + action + '"'
        + (o.attributs || '') + (o.inactif ? ' disabled' : '') + '>' + texte + '</button>';
}

function _titre(titre, aide) {
    return '<h3 class="comptri-etape-titre" tabindex="-1">' + titre + '</h3>' + (aide ? '<p class="comptri-aide">' + aide + '</p>' : '');
}

function _pied(etat, texte, permis) {
    var toutRegle = _premiereARegler(etat.faits) === TABLEAU;
    return '<div class="comptri-pied">'
        + (_etape === GROUPES ? '<span></span>' : _bouton('parcours-retour', 'Retour'))
        + '<span class="comptri-pied-suite">'
        + (toutRegle && _etape !== VERIFICATION ? _bouton('parcours-voir', 'Voir la comparaison') : '')
        + _bouton(_etape === VERIFICATION ? 'parcours-voir' : 'parcours-continuer', texte, { principal: true, inactif: !permis }) + '</span></div>';
}

/** Une ligne d'état : réglée (coche) ou à savoir (avertissement). `titre` et `texte` : déjà échappés. */
function _constat(fait, titre, texte, modifier) {
    return '<div class="comptri-constat"><span class="comptri-marque' + (fait ? ' comptri-marque--fait' : '') + '" aria-hidden="true"></span>'
        + '<div class="comptri-constat-corps"><strong>' + titre + '</strong>' + (texte ? '<span class="comptri-constat-texte">' + texte + '</span>' : '') + '</div>'
        + (modifier === undefined ? '' : _bouton('parcours-etape', 'Modifier<span class="u-lecteur-ecran">\u00a0: ' + titre + '</span>', { attributs: ' data-ct-etape="' + modifier + '"' })) + '</div>';
}

/* ════════════════════════════════════════════════════════
   ÉTAPE 1 : LES GROUPES
   ════════════════════════════════════════════════════════ */

function _choixDeLaFacon() {
    var choix = function(valeur, titre, exemple) {
        return '<button type="button" class="comptri-choix" data-ct-action="parcours-facon" data-ct-facon="' + valeur + '" aria-pressed="' + (_facon === valeur) + '">'
            + '<strong>' + titre + '</strong><span>' + exemple + '</span></button>';
    };
    return '<div class="comptri-cartes" role="group" aria-label="Ce que tu compares">'
        + choix('trimestres', 'Des trimestres', 'Par exemple, l’hiver et l’automne')
        + choix('groupes', 'Des groupes d’un même trimestre', 'Par exemple, le groupe 3 et le groupe 5') + '</div>';
}

function _carteDeColonne(col, i) {
    var calcul = _h.calculs()[i] || {};
    var h = '<section class="comptri-carte" aria-label="Colonne ' + (i + 1) + '"><h4 class="comptri-carte-titre">Colonne ' + (i + 1) + '</h4>'
        + (_facon === 'groupes' ? _h.boutonRetirer(i) : _h.enteteDeColonne(col, i));
    if (calcul.etat !== 'vide') h += _h.celluleDesGroupes(col, i, calcul);
    if (calcul.etat === 'echec') h += '<p class="comptri-refus">' + _h.motifDe(calcul) + '</p>';
    return h + '</section>';
}

function _groupesHtml(etat) {
    var colonnes = _h.colonnes();
    var h = _titre('Que veux-tu comparer\u00a0?', 'Une colonne par trimestre ou par groupe. Des groupes du même cours et de la même pratique peuvent être réunis dans une colonne.')
        + _choixDeLaFacon();
    if (_facon === 'groupes') h += '<div class="comptri-commun">' + _h.menuDeSource(colonnes[0], 'data-ct-source-commune', 'Trimestre des groupes') + '</div>';
    h += '<div class="comptri-cartes">' + colonnes.map(_carteDeColonne).join('') + '</div>';
    if (_facon === 'trimestres') h += '<p class="comptri-aide">Les trimestres se placent du plus ancien au plus récent.</p>';
    else if (_h.groupesDe(colonnes[0].source).length === 1) h += '<p class="comptri-aide">Ce trimestre n’a qu’un groupe avec des élèves.</p>';
    return h + '<div class="comptri-actions">' + _h.boutonsDesColonnes() + '</div>' + _pied(etat, 'Continuer', etat.faits[GROUPES]);
}

/** « Des groupes d'un même trimestre » : une colonne par groupe, les deux premiers d'office. */
async function _choisirLaSourceCommune(cleSource) {
    var depart = _h.poserLesColonnes([{ source: cleSource, groupes: [] }]);
    if (!cleSource) return;
    var groupes = await _h.chargerLesGroupes(cleSource);
    if (_facon !== 'groupes' || _h.colonnes() !== depart) return;   // l'enseignant·e est passé·e à autre chose
    _h.poserLesColonnes((groupes.length ? groupes.slice(0, 2) : [null]).map(function(g) { return { source: cleSource, groupes: g ? [g.cle] : [] }; }));
}

function _choisirLaFacon(facon) {
    if (facon === _facon) return;
    _facon = facon;
    var premiere = _h.colonnes().filter(function(c) { return c.source; })[0];
    if (facon === 'groupes') { _choisirLaSourceCommune(premiere ? premiere.source : ''); return; }
    _h.poserLesColonnes([premiere || { source: '', groupes: [] }, { source: '', groupes: [] }]);
}

/** Une colonne de plus : en « groupes », le premier groupe qui n'a pas encore la sienne. */
function _colonneAAjouter() {
    if (_facon !== 'groupes') return { source: '', groupes: [] };
    var colonnes = _h.colonnes();
    var pris = colonnes.reduce(function(l, c) { return l.concat(c.groupes); }, []);
    var libre = _h.groupesDe(colonnes[0].source).filter(function(g) { return pris.indexOf(g.cle) === -1; })[0];
    return { source: colonnes[0].source, groupes: libre ? [libre.cle] : [] };
}

/* ════════════════════════════════════════════════════════
   ÉTAPE 2 : LES SEUILS
   ════════════════════════════════════════════════════════ */

function _emploi(f) {
    var emplois = [];
    if (f.deLaPratique) emplois.push('l’échelle de la pratique');
    if (f.nombre > 0) emplois.push(_evaluations(f.nombre));
    if (f.situeLaNote) emplois.push('situe la note du cours');
    return emplois.join(', ');
}

function _rangDe(lot, code) {
    var n = lot.niveaux.filter(function(x) { return x.code === code; })[0];
    return n ? n.rang : null;
}
function _nomDuNiveau(lot, code) {
    var n = lot.niveaux.filter(function(x) { return x.code === code; })[0];
    return n ? (n.nom || n.code) : code;
}

function _questionDeSeuil(lot, lequel, question) {
    var bas = lequel === 'maitrise' ? _rangDe(lot, lot.reponse.suffisance) : null;
    var id = 'comptri-q-' + lot.rang + '-' + lequel;
    return '<p class="comptri-question" id="' + id + '">' + question + '</p>'
        + '<div class="comptri-niveaux" role="group" aria-labelledby="' + id + '">' + lot.niveaux.map(function(n) {
            return '<button type="button" class="comptri-niveau" data-ct-action="parcours-niveau" data-ct-lot="' + lot.rang + '" data-ct-seuil="' + lequel + '" data-ct-code="' + _esc(n.code) + '"'
                + ' aria-pressed="' + (lot.reponse[lequel] === n.code) + '"' + (bas !== null && n.rang < bas ? ' disabled' : '') + '>'
                + _esc(n.nom || n.code) + ' <small>' + _esc(_h.nombre(n.min)) + '</small></button>';
        }).join('') + '</div>';
}

/** Ce que la réponse donne : les niveaux rangés dans les trois zones. */
function _zonesHtml(lot) {
    var s = _rangDe(lot, lot.reponse.suffisance), m = _rangDe(lot, lot.reponse.maitrise);
    var zone = function(etat, mot, garder) {
        var noms = lot.niveaux.filter(garder).map(function(n) { return n.nom || n.code; });
        return noms.length ? '<li data-etat="' + etat + '"><strong>' + mot + '</strong> ' + _esc(noms.join(', ')) + '</li>' : '';
    };
    return '<ul class="comptri-zones">'
        + zone('defi', 'En défi', function(n) { return n.rang < s && n.rang < m; })
        + zone('progression', 'En progression', function(n) { return n.rang >= s && n.rang < m; })
        + zone('force', 'En force', function(n) { return n.rang >= m; }) + '</ul>';
}

function _titreDuLot(lot) {
    var n = lot.echelles.length;
    if (n > 1) return n + ' échelles qui ont les mêmes niveaux';
    var avant = lot.source.lots.slice(0, lot.source.lots.indexOf(lot));
    if (avant.length === 0) return 'Une échelle sans seuils';
    var pareille = avant.some(function(l) { return window.EnsemblesCibles.memesNiveaux(l.echelles[0].echelle, lot.echelles[0].echelle); });
    return pareille ? 'Une autre échelle, aux mêmes niveaux' : 'Une échelle différente';
}

function _mesEvaluations(lot) {
    if (lot.nombre === 0) return 'cette échelle';
    return lot.nombre > 1 ? 'ces ' + _evaluations(lot.nombre) : 'cette évaluation';
}

function _lotHtml(lot, sources) {
    var attribut = ' data-ct-lot="' + lot.rang + '"';
    var h = '<section class="comptri-carte" data-ct-bloc-de-seuils="' + lot.rang + '"><h5 class="comptri-carte-titre">' + _titreDuLot(lot) + '</h5>'
        + '<ul class="comptri-echelles">' + lot.echelles.map(function(f) { return '<li>' + _esc(f.nom) + '\u00a0: ' + _emploi(f) + '</li>'; }).join('') + '</ul>';
    if (lot.reponse.laissee) {
        return h + '<p>Tu as choisi de laisser ' + _mesEvaluations(lot) + ' sans repère.</p>' + _bouton('parcours-reprendre-lot', 'Poser les seuils', { attributs: attribut }) + '</section>';
    }
    lot.reprises = _reprisesPour(lot, sources);
    h += lot.reprises.map(function(r, k) { return _bouton('parcours-reprise', r.texte, { attributs: attribut + ' data-ct-reprise="' + k + '"' }); }).join(' ')
        + _questionDeSeuil(lot, 'suffisance', 'À partir de quel niveau est-ce réussi\u00a0?')
        + _questionDeSeuil(lot, 'maitrise', 'À partir de quel niveau est-ce maîtrisé\u00a0?');
    if (!lot.pose) return h + '<button type="button" class="comptri-lien" data-ct-action="parcours-laisser"' + attribut + '>Laisser ' + _mesEvaluations(lot) + ' sans repère</button></section>';
    return h + _zonesHtml(lot) + '<p class="comptri-apres-coup">' + _esc(_h.apresCoup(lot.reponse.date)) + '</p>'
        + _bouton('parcours-retirer', 'Retirer ces seuils', { attributs: attribut }) + '</section>';
}

var ETATS_A_DIRE = {
    partielle: function(f) { return [_guillemets(f.nom) + ' n’a qu’un des deux seuils', _emploi(f) + '. Une partie restera sans repère. ' + OU_COMPLETER]; },
    illisible: function(f) { return [_guillemets(f.nom) + ' ne se lit pas', _emploi(f) + '. Aucun de ses niveaux n’a de plage. ' + OU_COMPLETER]; },
    introuvable: function(f) { return ['Une échelle citée est introuvable', _evaluations(f.nombre) + '. ' + (f.nombre > 1 ? 'Elles restent' : 'Elle reste') + ' sans repère\u00a0: l’échelle n’est plus dans le trimestre.']; },
    'non-designee': function(f) { return [_evaluations(f.nombre) + ' sans échelle', (f.nombre > 1 ? 'Elles ne disent' : 'Elle ne dit') + ' pas quelle échelle a servi\u00a0: ' + (f.nombre > 1 ? 'elles restent' : 'elle reste') + ' sans repère.']; },
    'dans-la-pratique': function(f) { return ['Une échelle est écrite dans la pratique', _emploi(f) + '. Il lui manque des seuils\u00a0: ils se règlent dans la pratique, pas ici.']; }
};

function _echellesReglees(s) {
    return s.echelles.filter(function(f) { return f.etat === 'complete'; }).map(function(f) {
        var seuils = window.ResumeCohorte.seuilsDeLEchelle(f.echelle);
        var dire = function(x) { return _esc(x.nom) + (x.min === null ? '' : ' (' + _esc(_h.nombre(x.min)) + ')'); };
        return _constat(true, _esc(f.nom), 'Les seuils sont déjà dans l’échelle\u00a0: ' + dire(seuils.suffisance) + ' et ' + dire(seuils.maitrise) + '.');
    }).join('');
}

/** Ce qui ne se règle pas ici : dit à l'étape 2 et repris à la vérification. */
function _avertissements(s) {
    return s.echelles.filter(function(f) { return !!ETATS_A_DIRE[f.etat]; }).map(function(f) { return ETATS_A_DIRE[f.etat](f); });
}

function _seuilsHtml(etat) {
    var e = etat.seuils;
    _lots = e.lots;
    var h = e.lots.length === 0
        ? _titre('Il n’y a aucun seuil à poser', 'Aucune des échelles que tes groupes emploient n’attend ses seuils.')
        : _titre('Où places-tu la réussite et la maîtrise\u00a0?', 'Ces échelles n’ont pas de seuils. Sans eux, l’application ne peut pas dire qui est en défi, en progression ou en force.');
    e.sources.forEach(function(s) {
        h += '<h4 class="comptri-source-titre">' + _esc(s.nom) + '</h4>'
            + s.lots.map(function(l) { return _lotHtml(l, e.sources); }).join('')
            + _echellesReglees(s)
            + _avertissements(s).map(function(a) { return _constat(false, a[0], a[1]); }).join('');
    });
    if (e.lots.length > 0) h += '<p class="comptri-aide">' + MOT_SANS_EFFET + '</p>';
    if (e.aRegler.length > 0) h += '<p class="comptri-aide" role="status">' + (e.aRegler.length > 1 ? 'Il reste ' + e.aRegler.length + ' réponses à donner' : 'Il reste une réponse à donner') + '\u00a0: pose les deux seuils ou laisse sans repère.</p>';
    return h + _pied(etat, 'Continuer', etat.faits[SEUILS]);
}

/** Écrit la réponse sur chaque échelle du lot ; une réponse à moitié donnée n'est pas gardée, et retire l'ancienne. */
function _repondre(lot, reponse) {
    lot.echelles.forEach(function(f) {
        var k = _A().cleDeSeuils(lot.source.cle, f.id);
        var complete = !!(reponse.suffisance && reponse.maitrise);
        delete _laissees[k];
        var ecrit = _h.ajouter('seuils', k, complete ? { suffisance: reponse.suffisance, maitrise: reponse.maitrise } : null);
        if (ecrit && (complete || !reponse.suffisance && !reponse.maitrise)) delete _enCours[k];
        else _enCours[k] = { suffisance: reponse.suffisance, maitrise: reponse.maitrise };
    });
    _h.redessiner();
}

function _choisirUnNiveau(lot, lequel, code) {
    var r = { suffisance: lot.reponse.suffisance, maitrise: lot.reponse.maitrise };
    r[lequel] = code;
    // La maîtrise ne peut pas être sous la réussite : devenue impossible, elle se redemande, elle ne se devine pas.
    if (r.suffisance && r.maitrise && _rangDe(lot, r.maitrise) < _rangDe(lot, r.suffisance)) r.maitrise = '';
    _repondre(lot, r);
}

function _laisser(lot, laisser) {
    lot.echelles.forEach(function(f) {
        var k = _A().cleDeSeuils(lot.source.cle, f.id);
        delete _enCours[k];
        if (laisser) _laissees[k] = true; else delete _laissees[k];
    });
    _h.redessiner();
}

/* ════════════════════════════════════════════════════════
   ÉTAPE 3 : LES CRITÈRES OU LES CIBLES
   ════════════════════════════════════════════════════════ */

/** Le nom court d'une colonne : son trimestre, ou son groupe quand le trimestre est le même. */
function _nomCourt(i) {
    var colonnes = _h.colonnes();
    var seule = colonnes.filter(function(c) { return c.source === colonnes[i].source; }).length === 1;
    return seule ? _h.nomDuTrimestre(colonnes[i]) : _h.titreDesGroupes(colonnes[i]);
}
function _enumerer(noms) { return noms.length < 2 ? noms.join('') : noms.slice(0, -1).join(', ') + ' et ' + noms[noms.length - 1]; }

function _paireHtml(p) {
    var signaux = [];
    if (p.signaux.description) signaux.push('Sa description a changé.');
    if (p.signaux.ponderation) signaux.push('Sa pondération a changé.');
    var ou = _h.colonnes().length > 2 ? ' (' + _esc(_enumerer([_nomCourt(p.a.col), _nomCourt(p.b.col)])) + ')' : '';
    return '<li><label class="comptri-groupe"><input type="checkbox" data-ct-paire-cochee value="' + _esc(p.cle) + '"' + (p.cochee ? ' checked' : '') + '>'
        + '<span><strong>' + _esc(p.nom) + '</strong>' + ou + (signaux.length ? ' <span class="comptri-signal">' + signaux.join(' ') + '</span>' : '') + '</span></label></li>';
}

function _lignesHorsDesPaires(etat) {
    var pretes = etat.pretes.map(function(x) { return x.i; });
    return etat.criteres.groupes.filter(function(g) { return !g.demandee; }).map(function(g) {
        var ou = pretes.filter(function(i) { return g.colonnes[i]; });
        var cible = g.genre === 'cible';
        if (ou.length === pretes.length) return _constat(true, _esc(g.nom), '');
        return _constat(false, _esc(g.nom), (cible ? 'Cette cible' : 'Ce critère') + ' existe seulement ici\u00a0: ' + _esc(_enumerer(ou.map(_nomCourt))) + '. '
            + (ou.length > 1 ? 'Une colonne restera sans vis-à-vis.' : (cible ? 'Elle' : 'Il') + ' s’affichera sans vis-à-vis.'));
    }).join('');
}

function _texteDuPiedDesCriteres(etat) {
    var n = etat.criteres.aConfirmer.length;
    if (n > 0) return 'Confirmer ' + (n > 1 ? 'ces ' + n + ' ' + etat.mots.des : etat.mots.ce);
    return etat.pretes.length > 1 && _communs(etat) === 0 ? 'Continuer sans ' + etat.mots.aucun.replace(/^aucune? /, '') : 'Continuer';
}

/** Combien de critères seront côte à côte dans deux colonnes au moins. */
function _communs(etat) { return etat.criteres.groupes.filter(function(g) { return g.colonnes.filter(Boolean).length > 1; }).length; }

function _criteresHtml(etat) {
    var paires = etat.criteres.paires;
    var m = etat.mots;
    var h;
    if (etat.pretes.length < 2) h = _titre('Rien à aligner', 'Tu as choisi une seule colonne.');
    else if (paires.length > 0) {
        h = _titre('Est-ce que ce sont ' + m.les + '\u00a0?', 'Même nom, mais Luciole ne peut pas savoir si c’est la même chose. Décoche ' + m.ceux + ' qui n’évaluent plus la même chose.')
            + '<ul class="comptri-paires">' + paires.map(_paireHtml).join('') + '</ul>';
    } else if (_communs(etat) > 0) h = _titre(m.tes, 'Il n’y a rien à confirmer.');
    else h = _titre(m.Aucun, 'Aucun nom ne revient d’une colonne à l’autre\u00a0: seules les notes se comparent.');
    if (etat.pretes.length > 1) h += _lignesHorsDesPaires(etat);
    return h + _pied(etat, _texteDuPiedDesCriteres(etat), true);
}

/** Les paires cochées sont gardées d'un seul geste (une paire déjà gardée garde sa date) ; une paire décochée quitte ce qui est gardé. */
function _confirmerLesPaires() {
    _etatDesCriteres().paires.forEach(function(p) {
        if (p.cochee && !p.gardee) _h.ajouter('paires', p.cle, {});
        else if (!p.cochee && p.gardee) _h.ajouter('paires', p.cle, null);
    });
}

/* ════════════════════════════════════════════════════════
   ÉTAPE 4 : LA VÉRIFICATION
   ════════════════════════════════════════════════════════ */

function _eleves(n) { return _nb(n, 'élève', 'élèves'); }

/** Ce qui restera « sans repère » dans une colonne, par raison : les critères et leur nombre d'élèves, puis la note. */
function _reservesDeLaColonne(x, reglable) {
    var parRaison = {};
    var noter = function(raison, texte) { (parRaison[raison] = parRaison[raison] || []).push(texte); };
    x.calcul.resume.objets.forEach(function(o) {
        Object.keys(o.raisons).forEach(function(r) { noter(r, _esc(o.nom) + ' (' + _eleves(o.raisons[r]) + ')'); });
    });
    var zones = x.calcul.resume.zones.raisons;
    Object.keys(zones).forEach(function(r) { noter(r, 'note du cours (' + _eleves(zones[r]) + ')'); });
    return Object.keys(parRaison).map(function(r) {
        var ou = reglable && r === 'echelle-sans-reperes' ? SEUILS : undefined;
        return _constat(false, 'Sans repère, ' + _esc(_nomCourt(x.i)), motDeLaRaison(r) + '\u00a0: ' + parRaison[r].join(', ') + '.', ou);
    });
}

function _constatsDesSeuils(etat) {
    return etat.seuils.sources.map(function(s) {
        var lots = s.lots.map(function(l) {
            var noms = _enumerer(l.echelles.map(function(f) { return _guillemets(f.nom); }));
            var nombre = l.nombre > 0 ? ' ' + _evaluations(l.nombre) + '.' : '';
            if (!l.pose) return _constat(false, 'Seuils, ' + _esc(s.nom), noms + '\u00a0: laissé sans repère.' + nombre, SEUILS);
            return _constat(true, 'Seuils, ' + _esc(s.nom), noms + '. Réussite\u00a0: ' + _esc(_nomDuNiveau(l, l.reponse.suffisance)) + '. Maîtrise\u00a0: ' + _esc(_nomDuNiveau(l, l.reponse.maitrise)) + '.' + nombre, SEUILS);
        }).join('');
        var completes = s.echelles.filter(function(f) { return f.etat === 'complete'; }).length;
        if (completes > 0) lots += _constat(true, 'Seuils, ' + _esc(s.nom), completes > 1 ? 'Déjà dans ' + completes + ' échelles.' : 'Déjà dans l’échelle.', SEUILS);
        return lots;
    }).join('');
}

function _constatsDeLEchelleDeLaNote(etat) {
    return etat.pretes.filter(function(x) { return x.calcul.echelleChoisiePar === 'citee'; }).map(function(x) {
        var e = _P().echelleParId(_h.groupesChoisis(x.col)[0].document, x.calcul.echelleId);
        return _constat(true, 'Échelle de la note, ' + _esc(_nomCourt(x.i)), _guillemets(e && e.nom) + ', la plus citée. Tu peux en changer dans le tableau.');
    }).join('');
}

function _verificationHtml(etat) {
    var avertis = etat.seuils.sources.reduce(function(l, s) {
        return l.concat(_avertissements(s).map(function(a) { return _constat(false, a[0] + ', ' + _esc(s.nom), a[1]); }));
    }, []);
    var echecs = _h.calculs().map(function(c, i) { return c.etat === 'echec' ? _constat(false, _esc(_h.titreDeColonne(_h.colonnes()[i])), _h.motifDe(c), GROUPES) : ''; }).filter(Boolean);
    var reserves = etat.pretes.reduce(function(l, x) { return l.concat(_reservesDeLaColonne(x, etat.seuils.lots.length > 0)); }, []);
    var n = avertis.length + reserves.length + echecs.length;
    var communs = _communs(etat);
    var h = _titre('Ta comparaison est prête' + (n === 0 ? '' : (n > 1 ? ', avec des réserves' : ', avec une réserve')), '')
        + _constat(true, 'Groupes', etat.pretes.map(function(x) { return _esc(_h.titreDeColonne(x.col)); }).join(' ; ') + '.', GROUPES)
        + _constatsDesSeuils(etat) + _constatsDeLEchelleDeLaNote(etat);
    if (etat.pretes.length > 1) {
        h += _constat(communs > 0, etat.mots.titre, communs > 0 ? _nb(communs, etat.mots.un, etat.mots.des) + ' côte à côte.' : etat.mots.Aucun + '\u00a0: seules les notes se comparent.', CRITERES);
    }
    return h + echecs.join('') + avertis.join('') + reserves.join('') + _pied(etat, 'Voir la comparaison', true);
}

/* ════════════════════════════════════════════════════════
   L'ENTRÉE ET LES GESTES
   ════════════════════════════════════════════════════════ */

/** Le contenu de l'étape ouverte. Chaque morceau échappe ses données. */
function corps() {
    var etat = _lire();
    if (_etape !== GROUPES && _enLecture()) return '<p class="comparateur-vide" role="status">Lecture du trimestre…</p>';
    if (_etape === SEUILS) return _seuilsHtml(etat);
    if (_etape === CRITERES) return _criteresHtml(etat);
    if (_etape === VERIFICATION) return _verificationHtml(etat);
    return _groupesHtml(etat);
}

function dessinerLaChaine(conteneur) {
    var etat = _lire();
    var aRegler = etat.seuils.aRegler.length;
    var infos = [
        etat.pretes.length > 0 ? String(etat.pretes.length) : '',
        aRegler > 0 ? aRegler + ' à poser' : '',
        etat.criteres.aConfirmer.length > 0 ? etat.criteres.aConfirmer.length + ' à confirmer' : '', ''
    ];
    var libelles = ['Groupes', 'Seuils', etat.mots.titre, 'Vérification'];
    window.ChaineEtapes.dessiner(conteneur, IDS.map(function(id, i) {
        return { id: id, libelle: libelles[i], info: infos[i], reglee: etat.faits[i], ouverte: _etape === i, arrivee: i === VERIFICATION };
    }), { libelle: 'Étapes de la préparation', surClic: function(id) { allerA(IDS.indexOf(id)); } });
}

/** Ouvre une étape ; si une étape d'avant attend une réponse, c'est elle qui s'ouvre. */
function allerA(etape) {
    if (etape > GROUPES) _h.preparerLesColonnes();
    var voulue = etape === GROUPES ? GROUPES : Math.min(etape, _premiereARegler(_lire().faits));
    if (voulue === TABLEAU) _vue = true;
    _etape = voulue;
    _h.redessiner();
    _h.montrerLeTitre();
}

var GESTES = {
    'parcours-ouvrir': function() { allerA(GROUPES); },
    'parcours-seuils': function() { allerA(SEUILS); },
    'parcours-voir': function() { allerA(TABLEAU); },
    'parcours-retour': function() { allerA(_etape - 1); },
    'parcours-continuer': function() {
        if (_etape === CRITERES) _confirmerLesPaires();
        allerA(_etape + 1);
    },
    'parcours-etape': function(b) { allerA(Number(b.getAttribute('data-ct-etape'))); },
    'parcours-facon': function(b) { _choisirLaFacon(b.getAttribute('data-ct-facon')); },
    'parcours-niveau': function(b, lot) { _choisirUnNiveau(lot, b.getAttribute('data-ct-seuil'), b.getAttribute('data-ct-code')); },
    'parcours-reprise': function(b, lot) { _repondre(lot, lot.reprises[Number(b.getAttribute('data-ct-reprise'))]); },
    'parcours-retirer': function(b, lot) { _repondre(lot, { suffisance: '', maitrise: '' }); },
    'parcours-laisser': function(b, lot) { _laisser(lot, true); },
    'parcours-reprendre-lot': function(b, lot) { _laisser(lot, false); }
};

/** Un clic du parcours ; rend faux si l'action n'est pas la sienne. */
function agir(action, b) {
    if (!GESTES[action]) return false;
    GESTES[action](b, _lots[Number(b.getAttribute('data-ct-lot'))]);
    return true;
}

/** Un champ du parcours a changé ; rend faux s'il n'est pas à lui. */
function changer(champ) {
    if (champ.hasAttribute('data-ct-source-commune')) { _choisirLaSourceCommune(champ.value); return true; }
    if (!champ.hasAttribute('data-ct-paire-cochee')) return false;
    if (champ.checked) delete _decochees[champ.value]; else _decochees[champ.value] = true;
    _h.redessiner();
    return true;
}

/** Sous un critère du tableau : pourquoi des élèves sont « sans repère », et combien par raison. */
function raisonsHtml(raisons) {
    var cles = Object.keys(raisons || {});
    if (cles.length === 0) return '';
    return '<ul class="comptri-raisons">' + cles.map(function(r) {
        return '<li data-raison="' + _esc(r) + '">' + motDeLaRaison(r) + '\u00a0: ' + _eleves(raisons[r]) + '</li>';
    }).join('') + '</ul>' + (raisons['echelle-sans-reperes'] ? boutonDesSeuils() : '');
}

function motDeLaRaison(raison) { return MOTS_RAISONS[raison] || MOT_AUTRE_RAISON; }

function boutonDesSeuils() { return _bouton('parcours-seuils', 'Régler les seuils'); }

window.ComparaisonParcours = {
    brancher: function(h) { _h = h; },
    enTableau: function() { return _etape === TABLEAU; },
    dessinerLaChaine: dessinerLaChaine,
    corps: corps,
    agir: agir,
    changer: changer,
    allerA: allerA,
    colonneAAjouter: _colonneAAjouter,
    raisonsHtml: raisonsHtml,
    motDeLaRaison: motDeLaRaison,
    boutonDesSeuils: boutonDesSeuils,
    boutonPreparer: function() { return _bouton('parcours-ouvrir', 'Préparer la comparaison'); },
    etat: function() { return { etape: IDS[_etape] || 'tableau', facon: _facon }; },
    reprendreLaFacon: function(facon) { _facon = facon === 'groupes' ? 'groupes' : 'trimestres'; },
    oublier: function() { _etape = GROUPES; _facon = 'trimestres'; _vue = false; _enCours = {}; _laissees = {}; _decochees = {}; _lots = []; }
};

})();
