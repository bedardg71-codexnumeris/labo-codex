/* ============================================================
   COMPARAISON « DES GROUPES » — ce que l'enseignant·e y ajoute (28 déc. 2026)
   ------------------------------------------------------------
   Consigne : plans de travail/CONSIGNE-2026-12-28-ecran-comparaison-des-trimestres.md (§ 1, point 6)
   Décisions de Grégoire (28 déc. 2026) : D9 (seuils posés), D10 (paires confirmées), D12 (notes libres),
   D13 (tout est GARDÉ dans le codex, hors des trimestres, marqué « ajouté après coup » avec la date).

   UNE SEULE CLÉ, GLOBALE : `comparaisonTrimestresAjouts`. Elle ne porte le préfixe d'aucun trimestre : poser un seuil
   ou écrire une note ne modifie aucun trimestre, clos ou non. Ce module en est le SEUL écrivain.

       { version: 1,
         echelles: { '<groupes de la colonne>': { echelleId, date } },      D6 : l'échelle choisie
         seuils:   { '<source>|<échelle>':      { suffisance, maitrise, date } },   D9 : codes de niveau
         notes:    { '<source>|<axe>':          { texte, date } },          D12
         paires:   { '<clé de paire>':          { date } },                 D10
         colonnes: { 'choix' ou 'demo':         { facon, liste: [{ source, groupes }], date } } }
                   Les groupes comparés en dernier (29 déc. 2026), repris à la visite suivante. La démo a les siens.

   Une SOURCE est `trimestre:<id>` ou `fichier:<sceau>` : un fichier anonymisé se rattache par son sceau, pas par
   son nom. `date` : le jour de l'ajout, AAAA-MM-JJ.

   API (window.ComparaisonAjouts)
     lire()                         → l'état gardé, toujours de bonne forme
     garder(famille, cle, valeur)   → vrai si c'est écrit (la date du jour est posée)
     oublier(famille, cle)          → vrai si c'est écrit
     poser / retirer / nettoyer     → les mêmes gestes, purs (bancs)
     cleDEchelle, cleDeSeuils, cleDeNote, dateLisible
   ============================================================ */

(function() {
'use strict';

var CLE = 'comparaisonTrimestresAjouts';
var GESTE = 'Comparaison des groupes';
var FAMILLES = ['echelles', 'seuils', 'notes', 'paires', 'colonnes'];
var NOTE_MAX = 280;

function _objet(v) { return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {}; }

/** L'état gardé, ramené à sa forme : cinq familles, chacune un dictionnaire d'objets. Le reste est écarté. */
function nettoyer(brut) {
    var source = _objet(brut);
    var net = { version: 1 };
    FAMILLES.forEach(function(famille) {
        net[famille] = {};
        var entrees = _objet(source[famille]);
        Object.keys(entrees).forEach(function(k) {
            if (entrees[k] && typeof entrees[k] === 'object' && !Array.isArray(entrees[k])) net[famille][k] = entrees[k];
        });
    });
    return net;
}

function _jour(d) {
    var deux = function(n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate());
}

/** Rend un NOUVEL état où l'ajout est posé, daté. Une famille inconnue ne change rien. */
function poser(etat, famille, cleEntree, valeur, jour) {
    var net = nettoyer(etat);
    if (FAMILLES.indexOf(famille) === -1 || !cleEntree) return net;
    var entree = {};
    Object.keys(_objet(valeur)).forEach(function(k) { entree[k] = valeur[k]; });
    entree.date = jour || _jour(new Date());
    net[famille][String(cleEntree)] = entree;
    return net;
}

/** Rend un NOUVEL état sans cet ajout. */
function retirer(etat, famille, cleEntree) {
    var net = nettoyer(etat);
    if (FAMILLES.indexOf(famille) !== -1) delete net[famille][String(cleEntree)];
    return net;
}

function lire() {
    var brut = null;
    try { brut = window.db.getSync(CLE, null); } catch (e) { console.warn('[comparaison-ajouts] lecture impossible', e); }
    return nettoyer(brut);
}

function _ecrire(etat) {
    try { return window.sauvegarderDonneesSelonMode(CLE, etat, { geste: GESTE }) !== false; }
    catch (e) { console.warn('[comparaison-ajouts] écriture impossible', e); return false; }
}

function garder(famille, cleEntree, valeur) { return _ecrire(poser(lire(), famille, cleEntree, valeur)); }

function oublier(famille, cleEntree) {
    var etat = lire();
    if (!etat[famille] || !etat[famille][String(cleEntree)]) return true;   // rien à retirer : rien n'est écrit
    return _ecrire(retirer(etat, famille, cleEntree));
}

/** « 28 décembre 2026 », depuis AAAA-MM-JJ, par `dateEnLettres` (la seule façon d'écrire « 1er ») ; une date illisible est rendue telle quelle. */
function dateLisible(jour) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(jour || ''));
    if (!m || typeof window.dateEnLettres !== 'function') return String(jour || '');
    return window.dateEnLettres(new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
}

function texteDeNote(brut) {
    return String(brut === undefined || brut === null ? '' : brut).replace(/\s+/g, ' ').trim().slice(0, NOTE_MAX);
}

window.ComparaisonAjouts = {
    CLE: CLE,
    NOTE_MAX: NOTE_MAX,
    lire: lire,
    garder: garder,
    oublier: oublier,
    nettoyer: nettoyer,
    poser: poser,
    retirer: retirer,
    dateLisible: dateLisible,
    texteDeNote: texteDeNote,
    cleDEchelle: function(groupes) { return (Array.isArray(groupes) ? groupes : []).map(String).sort().join(' + '); },
    cleDeSeuils: function(source, echelleId) { return String(source) + '|' + String(echelleId); },
    cleDeNote: function(source, axe) { return String(source) + '|' + String(axe); }
};

})();
