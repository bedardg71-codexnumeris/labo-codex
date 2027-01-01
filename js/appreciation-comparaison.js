/* ===============================
   MODULE: APPRÉCIATION DE L'ENSEIGNEMENT — COMPARER DES GROUPES
   1er janv. 2027 (demande de Grégoire, 8 h 43 ; maquette approuvée à 8 h 52).

   Dans Labo › Bilan › « Comparer les appréciations » : les appréciations importées de deux à quatre
   groupes-cours, de tous les trimestres présents, côte à côte. Une entrée par question, une barre par
   groupe, et l'écart entre le groupe le plus en accord et le moins en accord.

   RIEN N'EST ÉCRIT. Les appréciations se lisent par `AppreciationEnseignement.lire` ; les choix de l'écran
   (groupes, ordre, sections) vivent jusqu'au rechargement. Une section laissée hors du classement dans les
   résultats d'un des groupes part décochée ici.

   DEUX QUESTIONS SONT LA MÊME quand leur texte est le même, sans égard aux majuscules, aux accents ni à la
   ponctuation. Leur numéro et leur section ne comptent pas : un questionnaire renuméroté se compare encore.

   Dépendances (à l'appel) : AppreciationEnseignement, AppreciationEnseignementEcran (barre et légende),
   BilanReflexifCSV.normaliserTexte, db, obtenirTrimestres, echapperHtml.
   Pures éprouvées par tests/unit/appreciation-comparaison.test.js.
   =============================== */

(function () {
'use strict';

const ID_ZONE = 'bilan-vue-comparaison';
const MAX_GROUPES = 4;
const LIBELLES_ORDRE = {
    ecart: 'Plus grands \u00e9carts d\u2019abord',
    questionnaire: 'Ordre du questionnaire'
};

let choisis = null;        // les groupes cochés ; `null` tant que la personne n'a rien touché
let ordre = 'ecart';
let sectionsReglees = {};  // { [titre ou numéro de la section]: cochée }, là où la personne a touché la case

function h(texte) { return echapperHtml(texte === undefined || texte === null ? '' : String(texte)); }

/* ===============================
   1. LES GROUPES QUI ONT UNE APPRÉCIATION
   =============================== */

const RANG_SESSION = { h: 0, e: 1, \u00e9: 1, a: 2 };

function _rangDuTrimestre(t) {
    const rang = RANG_SESSION[String(t.session || '').charAt(0).toLowerCase()];
    return (Number(t.annee) || 0) * 10 + (rang === undefined ? 3 : rang);
}

function _ficheDuGroupe(t, g, fiche, enr) {
    return {
        id: t.id + '|' + g.id, rang: _rangDuTrimestre(t), trimestre: t.nom || t.id, enr: enr,
        code: fiche.codeCours || fiche.sigle || fiche.nomCours || '',
        numero: String(g.groupeNum || '').replace(/^0+(?=.)/, '')
    };
}

/** Tous les groupes-cours qui ont une appréciation, du plus ancien au plus récent : `{ id, nom, enr }`. */
function groupesDisponibles() {
    const trouves = [];
    const cours = db.getSync('cours', []) || [];
    obtenirTrimestres().filter((t) => t && t.id).forEach((t) => {
        (db.getSync(t.id + '_groupesCours', []) || []).filter((g) => g && g.id).forEach((g) => {
            const enr = AppreciationEnseignement.lire(g.id, t.id);
            if (!enr) return;
            trouves.push(_ficheDuGroupe(t, g, cours.find((c) => c && c.id === g.coursId) || {}, enr));
        });
    });
    trouves.sort((a, b) => (a.rang - b.rang) || a.numero.localeCompare(b.numero, 'fr', { numeric: true }));
    // Le code du cours n'aide que s'il y en a plusieurs.
    const plusieursCours = trouves.some((g) => g.code !== trouves[0].code);
    return trouves.map((g) => ({
        id: g.id, enr: g.enr,
        nom: [g.trimestre, plusieursCours ? g.code : '', g.numero ? 'gr.\u00a0' + g.numero : ''].filter(Boolean).join(', ')
    }));
}

/** Les groupes comparés : ceux qu'on a cochés et qui existent encore ; au départ, les quatre plus récents. */
function _groupesCompares(disponibles) {
    return choisis ? disponibles.filter((g) => choisis.indexOf(g.id) !== -1) : disponibles.slice(-MAX_GROUPES);
}

/* ===============================
   2. LA COMPARAISON (pure)
   =============================== */

const _norm = (texte) => BilanReflexifCSV.normaliserTexte(texte);

/** La section commune où ranger celle d'un groupe : par une question partagée, sinon par le titre, sinon par le numéro. */
function _sectionCommune(sections, s, cles) {
    const titre = _norm(s.titre);
    return sections.find((x) => x.lignes.some((l) => cles.indexOf(l.cle) !== -1))
        || (titre ? sections.find((x) => _norm(x.titre) === titre) : sections.find((x) => x.id === s.id))
        || null;
}

/** Un même texte posé deux fois dans un questionnaire : la deuxième fois se compare à la deuxième fois. */
function _cleDeQuestion(question, vues) {
    const t = _norm(question.texte);
    vues[t] = (vues[t] || 0) + 1;
    return t + '#' + vues[t];
}

/** La section commune de `s`, créée au besoin ; elle prend le premier titre donné, et reste exclue dès qu'un groupe l'exclut. */
function _ouvrirSection(sections, s, cles, enr) {
    const hors = (enr.forme && enr.forme.horsClassement) || [];
    let commune = _sectionCommune(sections, s, cles);
    if (!commune) {
        commune = { id: s.id, titre: s.titre, horsClassement: false, lignes: [] };
        sections.push(commune);
    }
    if (!commune.titre) commune.titre = s.titre;
    if (hors.indexOf(s.id) !== -1) commune.horsClassement = true;
    return commune;
}

/**
 * Les questions de plusieurs appréciations, réunies.
 * @param {Array<Object>} enrs - les enregistrements, dans l'ordre de l'écran
 * @returns {Array<{id, titre, horsClassement: boolean, lignes: Array<{cle, numero, texte, parGroupe: Array<Object|null>, ecart: number|null, mince: boolean}>}>}
 *   `parGroupe` : les chiffres de la question pour chaque groupe ; `null` si son questionnaire ne la pose pas.
 *   `ecart` : en points ; `null` si moins de deux groupes y ont répondu. `mince` : une ou deux réponses suffisent à le produire.
 */
function comparer(enrs) {
    const A = AppreciationEnseignement;
    const sections = [];
    const lignes = {};
    enrs.forEach((enr, i) => {
        const vues = {};
        enr.sections.filter((s) => s.questions.length).forEach((s) => {
            const cles = s.questions.map((q) => _cleDeQuestion(q, vues));
            const commune = _ouvrirSection(sections, s, cles, enr);
            s.questions.forEach((q, n) => {
                const k = cles[n];
                if (!lignes[k]) {
                    lignes[k] = { cle: k, numero: q.numero, texte: q.texte, parGroupe: enrs.map(() => null) };
                    commune.lignes.push(lignes[k]);
                }
                lignes[k].parGroupe[i] = A.chiffresDeLaQuestion(q, enr.echelle);
            });
        });
    });
    Object.keys(lignes).forEach((k) => _mesurerEcart(lignes[k]));
    return sections;
}

function _mesurerEcart(ligne) {
    const repondus = ligne.parGroupe.filter((c) => c && c.exprimes > 0);
    ligne.ecart = null;
    ligne.mince = false;
    if (repondus.length < 2) return;
    const parts = repondus.map((c) => c.pourcentAccord);
    ligne.ecart = Math.max.apply(null, parts) - Math.min.apply(null, parts);
    ligne.mince = ligne.ecart > 0 && ligne.ecart <= Math.round(200 / Math.min.apply(null, repondus.map((c) => c.exprimes)));
}

/** Les plus grands écarts d'abord ; à écart égal, l'ordre du questionnaire ; les questions sans écart mesurable, à la fin. */
function classerParEcart(sections) {
    const toutes = [];
    sections.forEach((s) => s.lignes.forEach((l) => toutes.push({ section: s, ligne: l })));
    const rang = (x) => (x.ligne.ecart === null ? -1 : x.ligne.ecart);
    return toutes.sort((a, b) => rang(b) - rang(a));
}

/* ===============================
   3. L'ÉCRAN
   =============================== */

function _nomSection(s) { return AppreciationEnseignementEcran.nomSection(s) || 'Autres questions'; }
function _repereSection(s) { return _norm(s.titre) || '#' + s.id; }
function _estCochee(s) {
    const r = _repereSection(s);
    return Object.prototype.hasOwnProperty.call(sectionsReglees, r) ? sectionsReglees[r] : !s.horsClassement;
}

function _htmlCase(type, action, param, coche, libelle, suite) {
    return '<label><input type="' + type + '"' + (suite || '') + (coche ? ' checked' : '')
        + ' data-on-change="AppreciationComparaison.' + action + '" data-param="' + h(param) + '">' + h(libelle) + '</label>';
}

function _htmlChoix(legende, cases) {
    return '<fieldset class="appreciation-choix"><legend>' + h(legende) + '</legend><div class="appreciation-choix-rang">' + cases.join('') + '</div></fieldset>';
}

function _htmlEcart(ligne) {
    if (ligne.ecart === null) {
        const poses = ligne.parGroupe.filter(Boolean).length;
        return '<small>' + (poses < 2 ? 'Pos\u00e9e \u00e0 un seul groupe' : 'Pas assez de r\u00e9ponses pour comparer') + '</small>';
    }
    const mot = ligne.ecart === 0 ? 'Aucun \u00e9cart' : '\u00c9cart de ' + ligne.ecart + '\u00a0' + (ligne.ecart > 1 ? 'points' : 'point');
    return '<strong>' + mot + '</strong>' + (ligne.mince ? '<small>Peut tenir \u00e0 une ou deux r\u00e9ponses</small>' : '');
}

function _htmlGroupe(groupe, chiffres, reponses) {
    const nom = '<span class="comparaison-avis-groupe">' + h(groupe.nom) + '</span>';
    if (!chiffres) return '<li>' + nom + '<span class="comparaison-avis-absente">Question absente de ce questionnaire</span></li>';
    if (!chiffres.exprimes) return '<li>' + nom + '<span class="comparaison-avis-absente">Aucune r\u00e9ponse</span></li>';
    const nb = (valeur) => chiffres.parValeur.filter((v) => v.valeur === valeur)[0].nb;
    return '<li>' + nom + AppreciationEnseignementEcran.htmlBarre(reponses, nb)
        + '<strong class="appreciation-pourcent">' + h(chiffres.pourcentAccord + '\u00a0%') + '<span class="u-lecteur-ecran"> en accord. '
        + h(reponses.map((r) => r.libelle + '\u00a0: ' + nb(r.valeur)).join(', ')) + '</span></strong></li>';
}

function _htmlQuestion(x, groupes, reponses, avecSection) {
    const repere = [x.ligne.numero, avecSection ? _nomSection(x.section) : ''].filter(Boolean).join(' \u00b7 ');
    return '<li class="comparaison-avis-question"><div class="comparaison-avis-tete"><span class="appreciation-question-texte">' + h(x.ligne.texte)
        + (repere ? '<small>' + h(repere) + '</small>' : '') + '</span><span class="comparaison-avis-ecart">' + _htmlEcart(x.ligne) + '</span></div>'
        + '<ul class="comparaison-avis-groupes">' + groupes.map((g, i) => _htmlGroupe(g, x.ligne.parGroupe[i], reponses[i])).join('') + '</ul></li>';
}

function _htmlListe(titre, liste, groupes, reponses, avecSection) {
    return '<h4 class="appreciation-sous-titre">' + h(titre) + '</h4><ol class="appreciation-questions">'
        + liste.map((x) => _htmlQuestion(x, groupes, reponses, avecSection)).join('') + '</ol>';
}

/** Une couleur, un libellé ; deux échelles qui ne disent pas le même mot pour une couleur donnent les deux. */
function legendeCommune(reponses) {
    const ordreDesCouleurs = ['accord-fort', 'accord-moyen', 'accord-doux', 'neutre-neutre', 'desaccord-doux', 'desaccord-moyen', 'desaccord-fort'];
    const parCouleur = {};
    reponses.forEach((liste) => liste.forEach((r) => {
        const k = r.sens + '-' + r.nuance;
        if (!parCouleur[k]) parCouleur[k] = { sens: r.sens, nuance: r.nuance, mots: [] };
        if (!parCouleur[k].mots.some((m) => _norm(m) === _norm(r.libelle))) parCouleur[k].mots.push(r.libelle);
    }));
    return ordreDesCouleurs.filter((k) => parCouleur[k])
        .map((k) => ({ sens: parCouleur[k].sens, nuance: parCouleur[k].nuance, libelle: parCouleur[k].mots.join(' / ') }));
}

function _htmlResultats(groupes) {
    if (groupes.length < 2) return '<p class="appreciation-vide">Choisis au moins deux groupes.</p>';
    const reponses = groupes.map((g) => AppreciationEnseignement.reponsesOrdonnees(g.enr.echelle));
    const sections = comparer(groupes.map((g) => g.enr));
    if (!sections.length) return '<p class="appreciation-vide">Ces appr\u00e9ciations n\u2019ont aucune question \u00e0 comparer.</p>';
    const cochees = sections.filter(_estCochee);
    const html = [_htmlChoix('Ordre des questions', Object.keys(LIBELLES_ORDRE).map((k) =>
        _htmlCase('radio', 'changerOrdre', k, k === ordre, LIBELLES_ORDRE[k], ' name="comparaison-avis-ordre"')))];
    if (sections.length > 1) {
        // `s:` et `g:` : sans eux, le dispatcher rendrait un numéro en nombre.
        html.push(_htmlChoix('Sections \u00e0 comparer', sections.map((s) => _htmlCase('checkbox', 'basculerSection', 's:' + _repereSection(s), _estCochee(s), _nomSection(s)))));
    }
    html.push(AppreciationEnseignementEcran.htmlLegende(legendeCommune(reponses)));
    html.push('<p class="appreciation-note">Le pourcentage est la part des r\u00e9ponses en accord. Ce ne sont pas les m\u00eames \u00e9l\u00e8ves d\u2019un groupe \u00e0 l\u2019autre\u00a0: un \u00e9cart est une piste \u00e0 examiner, pas une preuve.</p>');
    if (!cochees.length) html.push('<p class="appreciation-vide">Aucune section \u00e0 comparer. Coche au moins une section.</p>');
    else if (ordre === 'ecart') html.push(_htmlListe(LIBELLES_ORDRE.ecart, classerParEcart(cochees), groupes, reponses, sections.length > 1));
    else cochees.forEach((s) => html.push(_htmlListe(_nomSection(s), s.lignes.map((l) => ({ section: s, ligne: l })), groupes, reponses, false)));
    return html.join('');
}

function _html() {
    const disponibles = groupesDisponibles();
    const html = ['<section class="appreciation" aria-labelledby="comparaison-avis-titre"><h3 id="comparaison-avis-titre" class="appreciation-titre">Comparer les appr\u00e9ciations</h3>'];
    if (disponibles.length < 2) {
        html.push('<p class="appreciation-vide">Il faut les appr\u00e9ciations d\u2019au moins deux groupes. ' + (disponibles.length ? 'Une seule est import\u00e9e.' : 'Aucune n\u2019est import\u00e9e.')
            + ' Pour un trimestre pass\u00e9, ouvre-le, puis importe son fichier dans \u00ab\u00a0Importer les r\u00e9sultats\u00a0\u00bb.</p></section>');
        return html.join('');
    }
    const groupes = _groupesCompares(disponibles);
    html.push(_htmlChoix('Groupes \u00e0 comparer (de deux \u00e0 quatre)', disponibles.map((g) => {
        const coche = groupes.indexOf(g) !== -1;
        return _htmlCase('checkbox', 'basculerGroupe', 'g:' + g.id, coche, g.nom, !coche && groupes.length >= MAX_GROUPES ? ' disabled' : '');
    })));
    html.push(_htmlResultats(groupes), '</section>');
    return html.join('');
}

function rendre() {
    const z = document.getElementById(ID_ZONE);
    if (!z) return;
    const actif = document.activeElement;
    const repere = actif && z.contains(actif) ? [actif.getAttribute('data-on-change'), actif.getAttribute('data-param')] : null;
    z.innerHTML = _html();   // security-ok: tout texte venu d'une fiche ou d'un fichier passe par h() (echapperHtml)
    const cible = repere && Array.from(z.querySelectorAll('input')).find((el) => el.getAttribute('data-on-change') === repere[0] && el.getAttribute('data-param') === repere[1]);
    if (cible) cible.focus();
}

function basculerGroupe(param) {
    const id = String(param).replace(/^g:/, '');
    const coches = _groupesCompares(groupesDisponibles()).map((g) => g.id);
    if (coches.indexOf(id) !== -1) choisis = coches.filter((x) => x !== id);
    else if (coches.length < MAX_GROUPES) choisis = coches.concat(id);
    rendre();
}

function changerOrdre(choix) {
    if (!LIBELLES_ORDRE[choix]) return;
    ordre = choix;
    rendre();
}

function basculerSection(param, el) {
    sectionsReglees[String(param).replace(/^s:/, '')] = !!(el && el.checked);
    rendre();
}

window.AppreciationComparaison = {
    ID_ZONE: ID_ZONE,
    groupesDisponibles: groupesDisponibles,
    comparer: comparer,
    classerParEcart: classerParEcart,
    legendeCommune: legendeCommune,
    rendre: rendre,
    basculerGroupe: basculerGroupe,
    changerOrdre: changerOrdre,
    basculerSection: basculerSection
};

})();
