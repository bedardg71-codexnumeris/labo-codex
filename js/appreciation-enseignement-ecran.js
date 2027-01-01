/* ===============================
   MODULE: APPRÉCIATION DE L'ENSEIGNEMENT — ÉCRAN
   Portrait de fin de trimestre, lot 1 (24 déc. 2026).

   Dans Labo › Bilan › « Importer les résultats » : la liste des groupes-cours du trimestre et
   leur appréciation, l'import d'un fichier, l'écran de confirmation (ce que Luciole a compris :
   groupe-cours, colonne retenue, sens des réponses, questions et sections, commentaires à
   relire), puis les résultats par question.

   Rien n'est écrit avant « Enregistrer l'appréciation ». La lecture et le rangement sont dans
   appreciation-enseignement.js ; ce fichier ne garde que l'état de l'écran.

   Dépendances (à l'appel) : AppreciationEnseignement, uiDialogues, Codex, db, window.cle,
   echapperHtml, nomAfficheGroupeCours, window.dateEnLettres.
   =============================== */

(function () {
'use strict';

const ID_ZONE = 'appreciation-zone';
const TAILLE_MAX = 5 * 1024 * 1024;

const LIBELLES_SENS = {
    accord: 'En accord',
    neutre: 'Neutre',
    desaccord: 'En d\u00e9saccord',
    na: 'Ne s\u2019applique pas',
    aucune: 'Ne pas compter'
};
const LIBELLES_ROLES = {
    question: 'Question',
    commentaires: 'Commentaires',
    ignoree: 'Ne pas importer'
};

// L'import en cours : { source, lignes, lecture, groupeCoursId, commentaires: [{ cleItem, morceaux, masques, ecarte }], nbSansMot }
let brouillon = null;
// Le groupe-cours dont les résultats sont dépliés.
let groupeOuvert = null;
// L'ordre des questions dans les résultats : un coup d'œil, gardé jusqu'au rechargement ; les sections exclues, elles, sont rangées.
const LIBELLES_ORDRE = {
    moins: 'Moins appr\u00e9ci\u00e9es d\u2019abord',
    mieux: 'Mieux appr\u00e9ci\u00e9es d\u2019abord',
    questionnaire: 'Ordre du questionnaire'
};
let ordre = 'moins';
let message = null;

function h(texte) { return echapperHtml(texte === undefined || texte === null ? '' : String(texte)); }
function zone() { return document.getElementById(ID_ZONE); }

function _groupesCours() {
    const tous = db.getSync(window.cle('groupesCours'), []) || [];
    return tous.filter((g) => g && g.id);
}

function _nomGroupe(gc) {
    return (typeof nomAfficheGroupeCours === 'function' && nomAfficheGroupeCours(gc)) || gc.nom || gc.id;
}

function _pluriel(n, un, plusieurs) { return n + '\u00a0' + (n > 1 ? plusieurs : un); }

function _dateCourte(iso) {
    const d = new Date(iso);
    return isNaN(d.getTime()) ? '' : window.dateEnLettres(d);
}

/* ===============================
   1. RENDU
   =============================== */

function rendre() {
    const z = zone();
    if (!z) return;
    // Un champ qui redessine l'écran (sens, rôle, groupe-cours) garde le focus.
    const actif = document.activeElement;
    const repere = (actif && z.contains(actif) && actif.getAttribute('data-on-change'))
        ? { action: actif.getAttribute('data-on-change'), param: actif.getAttribute('data-param') } : null;
    z.innerHTML = brouillon ? _htmlConfirmation() : _htmlAccueil();
    if (repere) {
        const memes = Array.prototype.filter.call(z.querySelectorAll('[data-on-change]'), (el) =>
            el.getAttribute('data-on-change') === repere.action && el.getAttribute('data-param') === repere.param);
        if (memes[0]) memes[0].focus();
    }
    const champ = document.getElementById('appreciation-fichier');
    if (champ) champ.addEventListener('change', (e) => { if (e.target.files && e.target.files[0]) _lireFichier(e.target.files[0]); });
}

function _htmlMessage() {
    if (!message) return '';
    const html = '<p class="appreciation-message" role="status">' + h(message) + '</p>';
    message = null;
    return html;
}

function _htmlAccueil() {
    const html = [];
    html.push('<section class="appreciation" aria-labelledby="appreciation-titre">');
    html.push('<h3 id="appreciation-titre" class="appreciation-titre">Appr\u00e9ciation de l\u2019enseignement</h3>');
    html.push('<p class="appreciation-intro">Le fichier de r\u00e9sultats que ton \u00e9tablissement te remet pour un groupe. Luciole lit ses questions, te montre ce qu\u2019elle a compris, puis tu confirmes.</p>');
    html.push(_htmlMessage());

    const groupes = _groupesCours();
    if (!groupes.length) {
        html.push('<p class="appreciation-vide">Cr\u00e9e d\u2019abord un groupe-cours dans ce trimestre\u00a0: l\u2019appr\u00e9ciation se range par groupe-cours.</p>');
        html.push('</section>');
        return html.join('');
    }

    // Lot 3 du portrait (24 déc. 2026, décision 5 et SP6) : dans un trimestre clos, l'appréciation s'ajoute, se remplace et
    // se retire encore. Le refus du lot 1 est retiré d'ici ; l'exception vit dans js/modes.js, à un seul endroit.
    html.push('<ul class="appreciation-groupes">');
    groupes.forEach((gc) => {
        const enr = AppreciationEnseignement.lire(gc.id);
        html.push('<li class="appreciation-groupe">');
        html.push('<div class="appreciation-groupe-ligne">');
        html.push('<div class="appreciation-groupe-nom"><strong>' + h(_nomGroupe(gc)) + '</strong><br>');
        if (enr) {
            html.push('<span class="appreciation-groupe-etat">' + h(_pluriel(enr.nbBulletins, 'bulletin', 'bulletins')) + ', import\u00e9s le ' + h(_dateCourte(enr.dateImport)) + '</span>');
        } else {
            html.push('<span class="appreciation-groupe-etat">Aucune appr\u00e9ciation import\u00e9e</span>');
        }
        html.push('</div>');
        if (enr) {
            const ouvert = groupeOuvert === gc.id;
            html.push('<div class="appreciation-groupe-gestes">');
            html.push('<button type="button" class="btn btn-neutre" aria-expanded="' + (ouvert ? 'true' : 'false') + '" data-action="AppreciationEnseignementEcran.basculerResultats" data-param="' + h(gc.id) + '">' + (ouvert ? 'Fermer' : 'Voir les r\u00e9sultats') + '</button>');
            html.push('<button type="button" class="btn btn-supprimer" data-action="AppreciationEnseignementEcran.retirer" data-param="' + h(gc.id) + '">Retirer</button>');
            html.push('</div>');
        }
        html.push('</div>');
        if (enr && groupeOuvert === gc.id) html.push(_htmlResultats(enr));
        html.push('</li>');
    });
    html.push('</ul>');

    html.push('<div class="appreciation-gestes">');
    html.push('<button type="button" class="btn btn-principal" data-action="AppreciationEnseignementEcran.choisirFichier">Importer un fichier d\u2019appr\u00e9ciation</button>');
    html.push('<input type="file" id="appreciation-fichier" accept=".csv,.tsv,.txt,text/csv" class="appreciation-fichier" tabindex="-1" aria-hidden="true">');
    html.push('</div>');
    html.push('</section>');
    return html.join('');
}

/** « 2. Le cours », « Section 2 » ou le titre seul ; vide quand le fichier n'a pas de sections. */
function _nomSection(s) {
    if (s.titre) return (s.id ? s.id + '. ' : '') + s.titre;
    return s.id ? 'Section\u00a0' + s.id : '';
}

/** La barre d'une question : une part par réponse donnée. Partagée avec la comparaison (appreciation-comparaison.js). */
function _htmlBarre(reponses, nb) {
    return '<span class="appreciation-barre" aria-hidden="true">' + reponses.filter((r) => nb(r.valeur) > 0).map((r) =>
        '<i class="appreciation-part appreciation-part--' + r.sens + '-' + r.nuance + '" style="flex-grow:' + nb(r.valeur) + '"></i>').join('') + '</span>';
}

function _htmlLegende(reponses) {
    return '<div class="appreciation-legende">' + reponses.map((r) => '<span><i class="appreciation-part appreciation-part--' + r.sens + '-' + r.nuance
        + '" aria-hidden="true"></i>' + h(r.libelle) + '</span>').join('') + '</div>';
}

function _htmlQuestion(x, reponses, avecSection) {
    const c = x.chiffres;
    const nb = (valeur) => c.parValeur.filter((v) => v.valeur === valeur)[0].nb;
    const pourcent = c.pourcentAccord === null ? '\u2013' : c.pourcentAccord + '\u00a0%';
    const repere = [x.question.numero, avecSection ? _nomSection(x.section) : ''].filter(Boolean).join(' \u00b7 ');
    const detail = reponses.map((r) => r.libelle + '\u00a0: ' + nb(r.valeur));
    if (c.na) detail.push('Ne s\u2019applique pas\u00a0: ' + c.na);
    return '<li><details class="appreciation-question"><summary>'
        + '<span class="appreciation-question-texte">' + h(x.question.texte) + (repere ? '<small>' + h(repere) + '</small>' : '') + '</span>'
        + _htmlBarre(reponses, nb)
        + '<strong class="appreciation-pourcent">' + h(pourcent) + '<span class="u-lecteur-ecran"> en accord</span></strong>'
        + '</summary><p class="appreciation-note">' + detail.map(h).join(' \u00b7 ') + '</p></details></li>';
}

function _htmlBlocQuestions(titre, liste, reponses, avecSection, note) {
    if (!liste.length) return '';
    return (titre ? '<h4 class="appreciation-sous-titre">' + h(titre) + '</h4>' : '') + (note ? '<p class="appreciation-note">' + h(note) + '</p>' : '')
        + '<ol class="appreciation-questions">' + liste.map((x) => _htmlQuestion(x, reponses, avecSection)).join('') + '</ol>';
}

function _htmlChoixDuClassement(sections, hors) {
    const html = ['<fieldset class="appreciation-choix"><legend>Ordre des questions</legend><div class="appreciation-choix-rang">'];
    Object.keys(LIBELLES_ORDRE).forEach((k) => html.push('<label><input type="radio" name="appreciation-ordre" value="' + k + '"' + (k === ordre ? ' checked' : '')
        + ' data-on-change="AppreciationEnseignementEcran.changerOrdre" data-param="' + k + '">' + h(LIBELLES_ORDRE[k]) + '</label>'));
    html.push('</div></fieldset>');
    if (ordre !== 'questionnaire' && sections.length > 1) {
        html.push('<fieldset class="appreciation-choix"><legend>Sections \u00e0 classer</legend><div class="appreciation-choix-rang">');
        // `s:` : sans lui, le dispatcher rendrait « 2 » en nombre (même précaution que le titre d'une section).
        sections.forEach((s) => html.push('<label><input type="checkbox"' + (hors.indexOf(s.id) === -1 ? ' checked' : '')
            + ' data-on-change="AppreciationEnseignementEcran.basculerSection" data-param="s:' + h(s.id) + '">' + h(_nomSection(s) || 'Autres questions') + '</label>'));
        html.push('</div></fieldset>');
    }
    return html.join('');
}

function _horsClassement(enr) { return (enr.forme && enr.forme.horsClassement) || []; }

/** Le poids d'une seule réponse : dit seulement quand il pèse (2 points et plus). */
function _phraseDuPoids(questions) {
    const n = Math.max.apply(null, questions.map((x) => x.chiffres.exprimes));
    const points = n > 0 ? Math.round(100 / n) : 0;
    return points < 2 ? '' : ' Avec ' + _pluriel(n, 'r\u00e9ponse', 'r\u00e9ponses') + ' \u00e0 une question, une seule le d\u00e9place d\u2019environ ' + points + ' points.';
}

/** Les questions, classées selon les réponses (1er janv. 2027, demande et maquette approuvée de Grégoire). */
function _htmlQuestions(enr) {
    const A = AppreciationEnseignement;
    const reponses = A.reponsesOrdonnees(enr.echelle);
    const sections = enr.sections.filter((s) => s.questions.length);
    if (!sections.length) return '';
    const hors = _horsClassement(enr);
    const toutes = A.classerQuestions(enr, 'moins', sections.map((s) => s.id)).hors;
    const html = [_htmlChoixDuClassement(sections, hors)];
    html.push(_htmlLegende(reponses));
    html.push('<p class="appreciation-note">Le pourcentage est la part des r\u00e9ponses en accord'
        + (enr.echelle.some((e) => e.sens === 'na') ? ', sans les \u00ab\u00a0ne s\u2019applique pas\u00a0\u00bb' : '') + '.' + h(_phraseDuPoids(toutes)) + ' Touche une question pour voir les nombres.</p>');
    if (ordre === 'questionnaire') {
        sections.forEach((s) => html.push(_htmlBlocQuestions(_nomSection(s), toutes.filter((x) => x.section === s), reponses, false)));
        return html.join('');
    }
    const tri = A.classerQuestions(enr, ordre, hors);
    html.push(_htmlBlocQuestions(LIBELLES_ORDRE[ordre], tri.classees, reponses, sections.length > 1)
        || '<p class="appreciation-note">Aucune section \u00e0 classer. Coche au moins une section.</p>');
    html.push(_htmlBlocQuestions('Hors du classement', tri.hors, reponses, true, 'Ces sections restent visibles, dans l\u2019ordre du questionnaire.'));
    return html.join('');
}

function _htmlResultats(enr) {
    const html = ['<div class="appreciation-resultats">'];
    if (enr.nbBulletinsSansAvis > 0) {
        html.push('<p class="appreciation-note">' + h(_pluriel(enr.nbBulletinsSansAvis, 'bulletin ne porte', 'bulletins ne portent')) + ' aucune r\u00e9ponse d\u2019accord ou de d\u00e9saccord.</p>');
    }
    html.push(_htmlQuestions(enr));
    if (enr.commentaires) {
        html.push('<h4 class="appreciation-sous-titre">Commentaires (' + enr.commentaires.textes.length + ')</h4>');
        if (enr.commentaires.question) html.push('<p class="appreciation-note">' + h(enr.commentaires.question) + '</p>');
        if (enr.commentaires.textes.length) {
            html.push('<ul class="appreciation-commentaires-lus">');
            enr.commentaires.textes.forEach((t) => html.push('<li>' + h(t) + '</li>'));
            html.push('</ul>');
        }
        if (enr.commentaires.nbEcartes > 0) html.push('<p class="appreciation-note">' + h(_pluriel(enr.commentaires.nbEcartes, 'commentaire \u00e9cart\u00e9', 'commentaires \u00e9cart\u00e9s')) + ' \u00e0 la relecture.</p>');
    }
    html.push('</div>');
    return html.join('');
}

function _options(table, choisi) {
    return Object.keys(table).map((k) => '<option value="' + h(k) + '"' + (k === choisi ? ' selected' : '') + '>' + h(table[k]) + '</option>').join('');
}

function _htmlBoutonEnregistrer() {
    return '<button type="button" class="btn btn-principal" data-action="AppreciationEnseignementEcran.enregistrer">Enregistrer l\u2019appr\u00e9ciation</button>';
}

/** L'encadré du haut (1er janv. 2027) : le bouton du bas est à une trentaine de questions, l'import passait pour fini. */
function _htmlPasEncoreEnregistre() {
    const aRelire = brouillon.commentaires.length > 0;
    return '<div class="appreciation-a-enregistrer"><p><strong>Ton fichier est lu, mais pas encore enregistr\u00e9.</strong> V\u00e9rifie ce que Luciole a compris, '
        + (aRelire ? 'relis les commentaires plus bas, ' : '') + 'puis enregistre.</p>' + _htmlBoutonEnregistrer() + '</div>';
}

function _htmlConfirmation() {
    const A = AppreciationEnseignement;
    const l = brouillon.lecture;
    const questions = l.items.filter((i) => i.role === 'question');
    const html = [];
    html.push('<section class="appreciation" aria-labelledby="appreciation-titre">');
    html.push('<h3 id="appreciation-titre" class="appreciation-titre" tabindex="-1">Ce que Luciole a compris du fichier</h3>');
    html.push('<p class="appreciation-intro">' + h(brouillon.source) + '\u00a0: ' + h(_pluriel(l.nbBulletins, 'bulletin', 'bulletins')) + ', ' + h(_pluriel(questions.length, 'question', 'questions')) + ', ' + h(_pluriel(_commentairesGardes().length, 'commentaire', 'commentaires')) + '.</p>');
    html.push(_htmlPasEncoreEnregistre());
    if (l.items.some((i) => i.repris) || l.echelle.some((e) => e.repris)) {
        html.push('<p class="appreciation-note">Tes choix du dernier import sont repris l\u00e0 o\u00f9 le fichier a la m\u00eame forme.</p>');
    }
    html.push(_htmlMessage());

    // 1. Le groupe-cours
    html.push('<div class="appreciation-etape"><label class="appreciation-etiquette" for="appreciation-groupe">Groupe-cours</label>');
    html.push('<select id="appreciation-groupe" class="controle-form" data-on-change="AppreciationEnseignementEcran.changerGroupe">');
    html.push('<option value="">Choisir un groupe-cours</option>');
    _groupesCours().forEach((gc) => {
        html.push('<option value="' + h(gc.id) + '"' + (gc.id === brouillon.groupeCoursId ? ' selected' : '') + '>' + h(_nomGroupe(gc)) + '</option>');
    });
    html.push('</select>');
    if (brouillon.groupeCoursId && A.lire(brouillon.groupeCoursId)) {
        html.push('<p class="appreciation-note">Ce groupe-cours a d\u00e9j\u00e0 une appr\u00e9ciation\u00a0: celle-ci la remplacera.</p>');
    }
    html.push('</div>');

    // 2. La colonne retenue
    if (l.etiquettes.length > 1) {
        html.push('<div class="appreciation-etape"><label class="appreciation-etiquette" for="appreciation-colonne">Colonne retenue</label>');
        html.push('<p class="appreciation-note">Chaque question a ' + l.etiquettes.length + ' colonnes dans le fichier (' + h(l.etiquettes.join(', ')) + '). Une seule est lue.</p>');
        html.push('<select id="appreciation-colonne" class="controle-form" data-on-change="AppreciationEnseignementEcran.changerColonne">');
        l.etiquettes.forEach((e) => html.push('<option value="' + h(e) + '"' + (e === l.etiquetteRetenue ? ' selected' : '') + '>' + h(e) + '</option>'));
        html.push('</select></div>');
    }

    // 3. Le sens des réponses
    html.push('<div class="appreciation-etape"><h4 class="appreciation-sous-titre">Le sens de chaque r\u00e9ponse</h4>');
    if (!l.echelle.length) {
        html.push('<p class="appreciation-vide">Aucune colonne n\u2019est lue comme une question. Change le r\u00f4le d\u2019une colonne plus bas.</p>');
    } else {
        html.push('<p class="appreciation-note">Le \u00ab\u00a0%\u00a0en accord\u00a0\u00bb compte les r\u00e9ponses en accord parmi celles en accord, neutres et en d\u00e9saccord.</p>');
        html.push('<div class="appreciation-defile"><table class="tableau appreciation-tableau"><thead><tr><th scope="col">Dans le fichier</th><th scope="col" class="appreciation-nombre">R\u00e9ponses</th><th scope="col">Libell\u00e9</th><th scope="col">Sens</th></tr></thead><tbody>');
        l.echelle.forEach((e, i) => {
            html.push('<tr><th scope="row">' + h(e.valeur) + '</th><td class="appreciation-nombre">' + e.nb + '</td>');
            html.push('<td><input type="text" class="controle-form" aria-label="Libell\u00e9 de la r\u00e9ponse ' + h(e.valeur) + '" value="' + h(e.libelle) + '" data-on-change="AppreciationEnseignementEcran.changerLibelle" data-param="' + i + '"></td>');
            html.push('<td><select class="controle-form" aria-label="Sens de la r\u00e9ponse ' + h(e.valeur) + '" data-on-change="AppreciationEnseignementEcran.changerSens" data-param="' + i + '">' + _options(LIBELLES_SENS, e.sens) + '</select></td></tr>');
        });
        html.push('</tbody></table></div>');
        const sansAvis = A.compterBulletinsSansAvis(l, brouillon.lignes);
        if (sansAvis > 0) html.push('<p class="appreciation-alerte">' + h(_pluriel(sansAvis, 'bulletin ne porte', 'bulletins ne portent')) + ' aucune r\u00e9ponse d\u2019accord ou de d\u00e9saccord. ' + (sansAvis > 1 ? 'Ils restent compt\u00e9s' : 'Il reste compt\u00e9') + ' parmi les bulletins re\u00e7us.</p>');
    }
    html.push('</div>');

    // 4. Les sections
    const sectionsNommables = l.sections.filter((s) => s.id !== '' && l.items.some((i) => i.section === s.id && i.role === 'question'));
    if (sectionsNommables.length) {
        html.push('<div class="appreciation-etape"><h4 class="appreciation-sous-titre">Les sections</h4>');
        html.push('<p class="appreciation-note">Le fichier ne donne que leur num\u00e9ro. Tu peux leur donner un titre.</p>');
        sectionsNommables.forEach((s) => {
            html.push('<div class="appreciation-section-ligne"><label for="appreciation-section-' + h(s.id) + '">Section\u00a0' + h(s.id) + '</label>');
            html.push('<input type="text" id="appreciation-section-' + h(s.id) + '" class="controle-form" value="' + h(s.titre) + '" data-on-change="AppreciationEnseignementEcran.changerTitreSection" data-param="s:' + h(s.id) + '"></div>');
        });
        html.push('</div>');
    }

    // 5. Les colonnes
    html.push('<div class="appreciation-etape"><h4 class="appreciation-sous-titre">Les questions</h4>');
    html.push('<p class="appreciation-note">Corrige le texte d\u2019une question au besoin. Une colonne qui n\u2019est ni une question ni des commentaires n\u2019est pas import\u00e9e.</p>');
    html.push('<div class="appreciation-defile"><table class="tableau appreciation-tableau"><thead><tr><th scope="col">N\u00b0</th><th scope="col">Texte</th><th scope="col">Lue comme</th></tr></thead><tbody>');
    l.items.forEach((item, i) => {
        html.push('<tr><th scope="row">' + h(item.numero) + '</th><td>');
        if (item.role === 'ignoree') html.push('<span class="appreciation-ignoree">' + h(item.texte) + '</span>');
        else html.push('<textarea class="controle-form appreciation-texte" rows="2" aria-label="Texte de la question ' + h(item.numero) + '" data-on-change="AppreciationEnseignementEcran.changerTexte" data-param="' + i + '">' + h(item.texte) + '</textarea>');
        html.push('</td><td>');
        if (item.vide) html.push('<span class="appreciation-ignoree">Colonne vide</span>');
        else html.push('<select class="controle-form" aria-label="R\u00f4le de la colonne ' + h(item.numero || item.texte) + '" data-on-change="AppreciationEnseignementEcran.changerRole" data-param="' + i + '">' + _options(LIBELLES_ROLES, item.role) + '</select>');
        html.push('</td></tr>');
    });
    html.push('</tbody></table></div></div>');

    // 6. Les commentaires
    if (brouillon.commentaires.length || brouillon.nbSansMot) {
        html.push('<div class="appreciation-etape"><h4 class="appreciation-sous-titre">Les commentaires \u00e0 relire</h4>');
        html.push('<p class="appreciation-note">Ils sont gard\u00e9s mot pour mot. Touche un mot pour le masquer (un nom, par exemple)\u00a0; touche-le de nouveau pour le remettre. Tu peux aussi \u00e9carter un commentaire en entier.</p>');
        if (brouillon.nbSansMot) html.push('<p class="appreciation-note">' + h(_pluriel(brouillon.nbSansMot, 'r\u00e9ponse faite seulement de ponctuation n\u2019est pas compt\u00e9e', 'r\u00e9ponses faites seulement de ponctuation ne sont pas compt\u00e9es')) + ' comme commentaire.</p>');
        html.push('<ol class="appreciation-relecture">');
        brouillon.commentaires.forEach((c, i) => html.push(_htmlCommentaire(c, i)));
        html.push('</ol></div>');
    }

    html.push('<div class="appreciation-gestes">');
    html.push(_htmlBoutonEnregistrer());
    html.push('<button type="button" class="btn btn-neutre" data-action="AppreciationEnseignementEcran.annuler">Annuler</button>');
    html.push('</div></section>');
    return html.join('');
}

function _htmlCommentaire(c, i) {
    const html = ['<li class="appreciation-commentaire' + (c.ecarte ? ' appreciation-commentaire--ecarte' : '') + '" id="appreciation-commentaire-' + i + '">'];
    html.push('<p class="appreciation-mots">');
    c.morceaux.forEach((m, n) => {
        if (/^\s+$/.test(m)) { html.push(' '); return; }
        const masque = !!c.masques[n];
        html.push('<button type="button" class="appreciation-mot' + (masque ? ' appreciation-mot--masque' : '') + '" aria-pressed="' + (masque ? 'true' : 'false') + '"' + (c.ecarte ? ' disabled' : '') + ' data-action="AppreciationEnseignementEcran.basculerMot" data-param="' + i + '" data-param2="' + n + '">' + h(m) + '</button>');
    });
    html.push('</p>');
    html.push('<button type="button" class="btn btn-neutre appreciation-ecarter" aria-pressed="' + (c.ecarte ? 'true' : 'false') + '" data-action="AppreciationEnseignementEcran.basculerEcarte" data-param="' + i + '">' + (c.ecarte ? 'Garder ce commentaire' : '\u00c9carter ce commentaire') + '</button>');
    html.push('</li>');
    return html.join('');
}

/* ===============================
   2. LE FICHIER
   =============================== */

function choisirFichier() {
    const champ = document.getElementById('appreciation-fichier');
    if (champ) { champ.value = ''; champ.click(); }
}

function _refuser(phrase) {
    message = phrase;
    brouillon = null;
    rendre();
}

function _lireFichier(fichier) {
    if (fichier.size > TAILLE_MAX) { _refuser('Ce fichier est trop gros pour un fichier d\u2019appr\u00e9ciation (plus de 5\u00a0Mo). Rien n\u2019a \u00e9t\u00e9 import\u00e9.'); return; }
    const lecteur = new FileReader();
    lecteur.onerror = () => _refuser('Le fichier n\u2019a pas pu \u00eatre lu. Rien n\u2019a \u00e9t\u00e9 import\u00e9.');
    lecteur.onload = (e) => ouvrirOctets(new Uint8Array(e.target.result), fichier.name);
    lecteur.readAsArrayBuffer(fichier);
}

/** Les octets d'un fichier → l'écran de confirmation. Exposé pour les essais. */
function ouvrirOctets(octets, nomFichier) {
    const A = AppreciationEnseignement;
    const decode = A.decoderOctets(octets);
    const tableau = decode ? A.lireTableau(decode.texte) : null;
    if (!tableau) { _refuser('Ce fichier n\u2019est pas un tableau de r\u00e9ponses (CSV)\u00a0: il lui faut une ligne de titres et au moins une ligne de r\u00e9ponses. Rien n\u2019a \u00e9t\u00e9 import\u00e9.'); return; }
    const actif = db.getSync('groupeCoursActif', null);
    const groupes = _groupesCours();
    brouillon = {
        source: nomFichier || '',
        lignes: tableau.lignes,
        lecture: A.analyser(tableau.entetes, tableau.lignes, A.derniereForme()),
        groupeCoursId: (actif && groupes.some((g) => g.id === actif.id)) ? actif.id : (groupes.length === 1 ? groupes[0].id : ''),
        commentaires: [],
        nbSansMot: 0
    };
    _relireCommentaires();
    rendre();
    const titre = document.getElementById('appreciation-titre');
    if (titre && titre.focus) titre.focus();
}

/** Refait la liste des commentaires à relire, en gardant les masques déjà posés sur un même texte. */
function _relireCommentaires() {
    const A = AppreciationEnseignement;
    const avant = {};
    brouillon.commentaires.forEach((c) => { avant[c.cleItem + '\n' + c.texte] = c; });
    const extrait = A.extraireCommentaires(brouillon.lecture, brouillon.lignes);
    brouillon.nbSansMot = extrait.nbSansMot;
    brouillon.commentaires = extrait.commentaires.map((c) => {
        const deja = avant[c.cleItem + '\n' + c.texte];
        if (deja) { delete avant[c.cleItem + '\n' + c.texte]; return deja; }
        return { cleItem: c.cleItem, texte: c.texte, morceaux: A.decouperEnMots(c.texte), masques: {}, ecarte: false };
    });
}

function _commentairesGardes() {
    const A = AppreciationEnseignement;
    return brouillon.commentaires.filter((c) => !c.ecarte)
        .map((c) => A.appliquerMasques(c.morceaux, c.masques))
        // Un commentaire dont tous les mots sont masqués ne dit plus rien : il compte parmi les écartés.
        .filter((t) => A.estCommentaire(t.split(A.MARQUE_MASQUE).join('')));
}

/* ===============================
   3. LES GESTES DE L'ÉCRAN DE CONFIRMATION
   =============================== */

function _valeur(el) { return el && el.value !== undefined ? el.value : ''; }

function changerGroupe(el) {
    if (!brouillon) return;
    brouillon.groupeCoursId = _valeur(el);
    rendre();
}

function _reproposerEchelle() {
    const A = AppreciationEnseignement;
    // Les choix déjà faits à l'écran passent devant ceux du dernier import.
    const memoire = A.derniereForme() || {};
    const forme = A.formeDeLaLecture(brouillon.lecture);
    const echelle = Object.assign({}, memoire.echelle || {}, forme.echelle);
    brouillon.lecture.echelle = A.proposerEchelle(brouillon.lecture, brouillon.lignes, { echelle: echelle });
}

function changerColonne(el) {
    if (!brouillon) return;
    const A = AppreciationEnseignement;
    brouillon.lecture.etiquetteRetenue = _valeur(el);
    brouillon.lecture.echelle = A.proposerEchelle(brouillon.lecture, brouillon.lignes, A.derniereForme());
    rendre();
}

function changerLibelle(i, el) {
    if (brouillon && brouillon.lecture.echelle[i]) brouillon.lecture.echelle[i].libelle = _valeur(el);
}

function changerSens(i, el) {
    if (!brouillon || !brouillon.lecture.echelle[i]) return;
    brouillon.lecture.echelle[i].sens = _valeur(el);
    rendre();
}

function changerTitreSection(param, el) {
    if (!brouillon) return;
    const id = String(param).replace(/^s:/, '');
    const s = brouillon.lecture.sections.filter((x) => x.id === id)[0];
    if (s) s.titre = _valeur(el);
}

function changerTexte(i, el) {
    if (brouillon && brouillon.lecture.items[i]) brouillon.lecture.items[i].texte = _valeur(el);
}

function changerRole(i, el) {
    if (!brouillon || !brouillon.lecture.items[i]) return;
    brouillon.lecture.items[i].role = _valeur(el);
    _reproposerEchelle();
    _relireCommentaires();
    rendre();
}

function _rendreCommentaire(i) {
    const li = document.getElementById('appreciation-commentaire-' + i);
    if (!li) return;
    const actif = document.activeElement;
    const param2 = actif && actif.dataset ? actif.dataset.param2 : undefined;
    const etaitEcarter = actif && actif.classList && actif.classList.contains('appreciation-ecarter');
    li.outerHTML = _htmlCommentaire(brouillon.commentaires[i], i);
    const neuf = document.getElementById('appreciation-commentaire-' + i);
    const cible = etaitEcarter ? neuf.querySelector('.appreciation-ecarter')
        : (param2 !== undefined ? neuf.querySelector('.appreciation-mot[data-param2="' + param2 + '"]') : null);
    if (cible && cible.focus) cible.focus();
}

function basculerMot(i, n) {
    const c = brouillon && brouillon.commentaires[i];
    if (!c || c.ecarte) return;
    if (c.masques[n]) delete c.masques[n]; else c.masques[n] = true;
    _rendreCommentaire(i);
}

function basculerEcarte(i) {
    const c = brouillon && brouillon.commentaires[i];
    if (!c) return;
    c.ecarte = !c.ecarte;
    _rendreCommentaire(i);
}

function annuler() {
    brouillon = null;
    rendre();
}

async function enregistrer() {
    if (!brouillon) return;
    const A = AppreciationEnseignement;
    const l = brouillon.lecture;
    if (!brouillon.groupeCoursId) { message = 'Choisis le groupe-cours de ce fichier.'; rendre(); return; }
    if (!l.items.some((i) => i.role === 'question') && !_commentairesGardes().length) {
        message = 'Aucune question ni aucun commentaire \u00e0 importer.'; rendre(); return;
    }
    const gcId = brouillon.groupeCoursId;
    // Remplacer efface l'appréciation déjà là : le codex est proposé d'abord (#1007).
    if (A.lire(gcId) && typeof Codex !== 'undefined' && !(await Codex.proposerAvantSuppression('appreciationRemplacee'))) return;
    if (!brouillon || brouillon.groupeCoursId !== gcId) return;   // l'écran a changé pendant l'attente
    const enr = A.construireEnregistrement(l, brouillon.lignes, {
        groupeCoursId: gcId,
        source: brouillon.source,
        commentairesGardes: _commentairesGardes(),
        nbCommentairesRecus: brouillon.commentaires.length
    });
    const hors = A.reprendreHorsClassement(enr.forme, A.derniereForme());
    if (hors.length) enr.forme.horsClassement = hors;
    const ecrit = A.ecrire(gcId, enr);
    if (ecrit === null) return;   // trimestre clos : le témoin l'a dit
    if (!ecrit) { message = 'L\u2019appr\u00e9ciation n\u2019a pas pu \u00eatre enregistr\u00e9e.'; rendre(); return; }
    brouillon = null;
    groupeOuvert = gcId;
    message = 'Appr\u00e9ciation enregistr\u00e9e\u00a0: ' + _pluriel(enr.nbBulletins, 'bulletin', 'bulletins') + '.';
    rendre();
}

/* ===============================
   4. LES GESTES DE L'ACCUEIL
   =============================== */

function basculerResultats(gcId) {
    gcId = String(gcId);
    groupeOuvert = groupeOuvert === gcId ? null : gcId;
    rendre();
}

function changerOrdre(choix) {
    if (!LIBELLES_ORDRE[choix]) return;
    ordre = choix;
    rendre();
}

/** Classer une section ou la laisser hors du classement. */
function basculerSection(param) {
    const A = AppreciationEnseignement;
    const enr = groupeOuvert && A.lire(groupeOuvert);
    if (!enr) return;
    const id = String(param).replace(/^s:/, '');
    const hors = _horsClassement(enr);
    A.reglerHorsClassement(groupeOuvert, hors.indexOf(id) === -1 ? hors.concat(id) : hors.filter((x) => x !== id));
    rendre();
}

async function retirer(gcId) {
    gcId = String(gcId);
    if (typeof Codex !== 'undefined' && !(await Codex.proposerAvantSuppression('appreciationEnseignement'))) return;
    const ok = await uiDialogues.confirmerAction({
        titre: 'Retirer l\u2019appr\u00e9ciation',
        message: 'Retirer l\u2019appr\u00e9ciation de ce groupe-cours\u00a0? Tu pourras importer le fichier de nouveau.',
        texteConfirmer: 'Retirer',
        variante: 'danger'
    });
    if (!ok) return;
    if (AppreciationEnseignement.retirer(gcId) !== true) return;
    if (groupeOuvert === gcId) groupeOuvert = null;
    message = 'Appr\u00e9ciation retir\u00e9e.';
    rendre();
}

window.AppreciationEnseignementEcran = {
    ID_ZONE: ID_ZONE,
    rendre: rendre,
    nomSection: _nomSection,
    htmlBarre: _htmlBarre,
    htmlLegende: _htmlLegende,
    choisirFichier: choisirFichier,
    ouvrirOctets: ouvrirOctets,
    changerGroupe: changerGroupe,
    changerColonne: changerColonne,
    changerLibelle: changerLibelle,
    changerSens: changerSens,
    changerTitreSection: changerTitreSection,
    changerTexte: changerTexte,
    changerRole: changerRole,
    basculerMot: basculerMot,
    basculerEcarte: basculerEcarte,
    annuler: annuler,
    enregistrer: enregistrer,
    basculerResultats: basculerResultats,
    changerOrdre: changerOrdre,
    basculerSection: basculerSection,
    retirer: retirer
};

})();
