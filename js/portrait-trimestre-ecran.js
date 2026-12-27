/* ===============================
   MODULE : LE PORTRAIT DU GROUPE — L'ÉCRAN (portrait de fin de trimestre, lot 2, 24 déc. 2026)
   Consigne : CONSIGNE-2026-12-24-portrait-lots-2-et-3.md (§ 2.6)

   Où on produit le portrait :
     - Labo › Bilan › « Portrait du groupe », en tout temps, pour le trimestre ouvert : par groupe-cours, le champ
       « Ce que je retiens de ce groupe », la case des commentaires, le bouton ;
     - la fenêtre « Clore » (js/cloture-trimestre.js), une étape facultative : une ligne par groupe-cours, sans le
       champ. Elle lit les notes que la fenêtre vient de confirmer.
   Les deux emploient la même ligne (`ligneDuGroupe`) : un seul chemin de production.

   Les passages douteux qui paraîtraient dans le portrait se relisent avant de le produire, avec les lignes de la
   fenêtre de clôture (`ClotureTrimestre.lignePassage`). Aucun passage douteux : pas d'écran.

   Rien de cet écran ne lit par `cle()` : le trimestre est toujours nommé par son identifiant.

   Dépendances (à l'appel) : PortraitTrimestre (MOTS), PortraitTrimestreProduction, ClotureTrimestre (lignePassage, MOTS),
   obtenirTrimestreId.
   API : window.PortraitTrimestreEcran { rendre, ligneDuGroupe, MOTS }
   =============================== */

(function() {
'use strict';

var ID_ZONE = 'portrait-zone';

/* Les mots de l'écran — VALIDÉS par Grégoire le 24 déc. 2026, 15 h 18 (rapport du lot : P1 à P6, et les suivants). */
var MOTS = {
    onglet: 'Portrait du groupe',
    titre: 'Le portrait du groupe',
    intro: 'Un PDF par groupe-cours, qui se lit sans Luciole : ta configuration, les résultats du groupe, tes rétroactions, l\u2019appréciation des élèves et ton bilan. Aucun élève n\u2019y est nommé.',
    champ: 'Ce que je retiens de ce groupe (facultatif)',
    commentaires: 'Inclure les commentaires des élèves',
    produire: 'Produire le portrait',
    preparation: 'Préparation du portrait…',
    avertissement: 'Si tu remets ce portrait à quelqu\u2019un d\u2019autre : dans un petit groupe, un résultat peut laisser deviner de qui il s\u2019agit.',
    aucunGroupe: 'Crée d\u2019abord un groupe-cours dans ce trimestre : le portrait se fait par groupe-cours.',
    relecture: 'Avant de produire le portrait, relis ces passages de tes textes.',
    continuer: 'Produire le portrait avec ces choix',
    produit: function(nom) { return 'Portrait enregistré : ' + nom; },
    nonEnregistre: 'Le portrait n\u2019est pas compté comme enregistré. Tu peux le produire de nouveau.',
    erreurs: {
        'aucun-eleve': 'Ce groupe-cours n\u2019a aucun élève : il n\u2019y a pas de portrait à produire.',
        'groupe-inconnu': 'Ce groupe-cours est introuvable dans ce trimestre.',
        'fuite': 'Le portrait n\u2019est pas produit : il porte encore un DA.',
        autre: 'Le portrait n\u2019a pas pu être produit. Rien n\u2019est changé dans le trimestre.'
    }
};

function _el(tag, classe, texte, attrs) {
    var el = document.createElement(tag);
    if (classe) el.className = classe;
    if (texte !== undefined && texte !== null) el.textContent = String(texte);
    Object.keys(attrs || {}).forEach(function(k) { el.setAttribute(k, attrs[k]); });
    return el;
}

function _idSur(texte) { return String(texte).replace(/[^A-Za-z0-9_-]/g, '-'); }

/**
 * La ligne d'un groupe-cours : (le champ), la case des commentaires, le bouton, la relecture, l'état.
 * @param {string} trimestreId
 * @param {Object} groupe - une entrée de `PortraitTrimestreProduction.groupes`
 * @param {Object} [options]
 * @param {boolean} [options.avecChamp] - montrer « Ce que je retiens de ce groupe » (Labo › Bilan)
 * @param {string} [options.niveauTitre] - 'h4' (défaut) ou 'h5'
 * @param {function(): (Object|null)} [options.notes] - les notes livrées confirmées dans la fenêtre « Clore »
 * @param {function(): (Object|null)} [options.session] - la session du fichier anonymisé déjà relu dans la fenêtre
 * @param {function(string, string)} [options.surProduit] - (groupeCoursId, nomDuFichier) : le portrait est enregistré
 * @returns {HTMLElement} l'élément porte `data-portrait-groupe` ; son bouton, `data-portrait="produire"`
 */
function ligneDuGroupe(trimestreId, groupe, options) {
    var o = options || {};
    var P = window.PortraitTrimestreProduction;
    var suffixe = _idSur(trimestreId + '-' + groupe.id);
    var ligne = _el('div', 'portrait-groupe', null, { 'data-portrait-groupe': groupe.id });
    ligne.appendChild(_el(o.niveauTitre || 'h4', 'portrait-groupe-titre', groupe.titre));

    var champ = null;
    if (o.avecChamp) {
        var idChamp = 'portrait-retenu-' + suffixe;
        ligne.appendChild(_el('label', 'portrait-etiquette', MOTS.champ, { 'for': idChamp }));
        champ = _el('textarea', 'controle-form portrait-retenu', null, { id: idChamp, rows: '4', 'data-portrait': 'retenu' });
        champ.value = P.lireRetenu(trimestreId, groupe.id);
        // Écriture à la sortie du champ, dite par le témoin commun (`ecrireRetenu`).
        champ.addEventListener('change', function() {
            if (P.ecrireRetenu(trimestreId, groupe.id, champ.value) === null) champ.value = P.lireRetenu(trimestreId, groupe.id);
        });
        ligne.appendChild(champ);
    }

    // La case n'existe que s'il y a des commentaires. Son identifiant commence par « inclure- » : la consultation
    // d'un trimestre clos ne la gèle pas (index.html, `body.mode-archive`).
    var caseCommentaires = null;
    if (groupe.aCommentaires) {
        var idCase = 'inclure-commentaires-portrait-' + suffixe;
        var etiquette = _el('label', 'portrait-case', null, { 'for': idCase });
        caseCommentaires = _el('input', null, null, { type: 'checkbox', id: idCase, 'data-portrait': 'commentaires' });
        caseCommentaires.checked = true;
        etiquette.appendChild(caseCommentaires);
        etiquette.appendChild(document.createTextNode(' ' + MOTS.commentaires));
        ligne.appendChild(etiquette);
    }

    var bouton = _el('button', 'btn btn-principal', MOTS.produire, { type: 'button', 'data-portrait': 'produire' });
    ligne.appendChild(bouton);
    var relecture = _el('div', 'portrait-relecture');
    relecture.hidden = true;
    ligne.appendChild(relecture);
    var etat = _el('p', 'portrait-etat', null, { role: 'status', 'data-portrait': 'etat' });
    etat.hidden = true;
    ligne.appendChild(etat);

    var occupe = false;
    var preparation = null;

    function dire(texte, refus) {
        etat.textContent = texte || '';
        etat.hidden = !texte;
        etat.classList.toggle('portrait-etat-refus', !!refus);
    }
    function occuper(oui) {
        occupe = oui;
        bouton.disabled = oui;
        bouton.textContent = oui ? MOTS.preparation : MOTS.produire;
    }
    function fermerRelecture() {
        relecture.textContent = '';
        relecture.hidden = true;
        preparation = null;
    }
    function choixLus() {
        var choix = {};
        Array.prototype.forEach.call(relecture.querySelectorAll('select[data-passage]'), function(s) { choix[s.getAttribute('data-passage')] = s.value; });
        return choix;
    }
    async function finir(choix) {
        var compose = P.composer(preparation, { choix: choix, inclureCommentaires: !caseCommentaires || caseCommentaires.checked });
        var yEst = await P.telecharger(compose);
        fermerRelecture();
        dire(yEst ? MOTS.produit(compose.nom) : MOTS.nonEnregistre, !yEst);
        if (yEst && typeof o.surProduit === 'function') o.surProduit(groupe.id, compose.nom);
    }
    function montrerRelecture() {
        var C = window.ClotureTrimestre;
        relecture.textContent = '';
        relecture.appendChild(_el('p', 'portrait-note', MOTS.relecture));
        preparation.passages.forEach(function(p) { relecture.appendChild(C.lignePassage(p)); });
        relecture.appendChild(_el('button', 'btn btn-principal', MOTS.continuer, { type: 'button', 'data-portrait': 'continuer' }));
        relecture.hidden = false;
        var premier = relecture.querySelector('select');
        if (premier) premier.focus();
    }
    async function geste(suite) {
        if (occupe) return;
        occuper(true);
        dire('');
        try {
            await suite();
        } catch (e) {
            if (!e || !e.code) console.error('[Portrait] Production du portrait :', e);
            fermerRelecture();
            dire(MOTS.erreurs[e && e.code] || MOTS.erreurs.autre, true);
        }
        occuper(false);
    }

    // La case change ce qui se relit (les noms de tiers des commentaires) : une relecture ouverte est à refaire.
    if (caseCommentaires) caseCommentaires.addEventListener('change', function() { if (!occupe) fermerRelecture(); });
    bouton.addEventListener('click', function() {
        geste(async function() {
            // Le champ qui a le focus s'écrit à sa sortie : un clic direct sur le bouton l'écrit d'abord.
            if (champ) P.ecrireRetenu(trimestreId, groupe.id, champ.value);
            fermerRelecture();
            preparation = await P.preparer(trimestreId, groupe.id, {
                notes: typeof o.notes === 'function' ? o.notes() : null,
                inclureCommentaires: !caseCommentaires || caseCommentaires.checked,
                session: typeof o.session === 'function' ? o.session() : null
            });
            if (preparation.passages.length > 0) { montrerRelecture(); return; }
            await finir({});
        });
    });
    relecture.addEventListener('click', function(e) {
        var b = e.target && e.target.closest ? e.target.closest('button[data-portrait="continuer"]') : null;
        if (!b || !preparation) return;
        geste(function() { return finir(choixLus()); });
    });
    return ligne;
}

/** Labo › Bilan › « Portrait du groupe » : le trimestre ouvert, par son identifiant. */
function rendre() {
    var zone = document.getElementById(ID_ZONE);
    if (!zone) return;
    zone.textContent = '';
    var section = _el('section', 'portrait', null, { 'aria-labelledby': 'portrait-titre' });
    section.appendChild(_el('h3', 'portrait-titre', MOTS.titre, { id: 'portrait-titre' }));
    section.appendChild(_el('p', 'portrait-intro', MOTS.intro));
    var trimestreId = typeof window.obtenirTrimestreId === 'function' ? window.obtenirTrimestreId() : null;
    var groupes = trimestreId ? window.PortraitTrimestreProduction.groupes(trimestreId) : [];
    if (groupes.length === 0) {
        section.appendChild(_el('p', 'portrait-note', MOTS.aucunGroupe));
    } else {
        groupes.forEach(function(g) { section.appendChild(ligneDuGroupe(trimestreId, g, { avecChamp: true })); });
        // Près des boutons ; elle ne bloque rien et ne s'imprime pas.
        section.appendChild(_el('p', 'portrait-note', MOTS.avertissement, { 'data-portrait': 'avertissement' }));
    }
    zone.appendChild(section);
}

window.PortraitTrimestreEcran = {
    MOTS: MOTS,
    ID_ZONE: ID_ZONE,
    rendre: rendre,
    ligneDuGroupe: ligneDuGroupe
};

})();
