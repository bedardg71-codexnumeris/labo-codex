/* ===============================
   MODULE TRAVAUX-EXPORTER-AFFICHEE — la fenêtre « Exporter cette production » (demande de Grégoire, 2 janv. 2027)

   La production ouverte dans Annoter ou Évaluer, en un seul PDF, avec ou sans les annotations, avec ou sans la page de
   rétroaction. Sert à en parler ailleurs (un collègue, une IA), souvent en mode anonymisé ; ce n'est pas une remise.

   - ⛔ Rien n'est marqué « exporté » (`marquerExporte`), et aucun tampon n'est figé : la production n'est pas rendue.
   - Le PDF est celui de js/travaux-export-pdf.js (`genererDocPDF`) ; la rétroaction, la page du « Dossier PDF ».
   - Il se prépare tout seul à chaque choix, un à la fois. « Enregistrer » ne s'allume qu'une fois le fichier prêt : la
     feuille de partage de l'iPad veut un toucher frais. Ailleurs, le fichier est téléchargé.
   - Les noms sont posés par `textContent`. ⛔ Pas de `innerHTML` ici.

   Dépendances, lues à l'appel : travauxVisionneuse, travauxAnnotation, travauxStockage, travauxResolution,
   travauxExportPDF, TableauBlancExportUI (livrer, telecharger, motPret), ReserveCopies, estModeAnonymisation.
   Banc : tests/integration/exporter-production-affichee-2027-01-02.spec.js.
   =============================== */

(function () {
'use strict';

const MOTS = {
    titre: 'Exporter cette production',
    annotations: 'Inclure mes annotations',
    sansAnnotations: 'Cette production n\u2019a pas d\u2019annotations.',
    retroaction: 'Inclure la r\u00e9troaction',
    sansRetroaction: 'Cette production n\u2019est pas encore \u00e9valu\u00e9e.',
    anonymise: 'Mode anonymis\u00e9\u00a0: le nom de l\u2019\u00e9l\u00e8ve est remplac\u00e9 dans le nom du fichier et dans la r\u00e9troaction. '
        + 'Un nom \u00e9crit sur la page ou dans une annotation reste visible.',
    preparation: 'Pr\u00e9paration du PDF\u2026',
    echec: 'Le PDF n\u2019a pas pu \u00eatre pr\u00e9par\u00e9. R\u00e9essaie, ou ferme d\u2019autres onglets si l\u2019appareil manque de m\u00e9moire.',
    retroactionRatee: 'La r\u00e9troaction n\u2019a pas pu \u00eatre ajout\u00e9e au PDF.',
    attention: function (texte) { return 'Attention\u00a0: ' + texte + '.'; },
    aucune: 'Ouvre d\u2019abord une production.',
    fermer: 'Fermer',
    telecharger: 'T\u00e9l\u00e9charger',
    enregistrer: 'Enregistrer'
};
const ID = 'overlay-exporter-production';

// Les cases telles qu'on les a laissées, le temps de la visite.
const choixGarde = { annotations: true, retroaction: true };

function creer(balise, classe, texte) {
    const el = document.createElement(balise);
    if (classe) el.className = classe;
    if (texte !== undefined) el.textContent = texte;
    return el;
}

function bouton(classe, id, texte, geste) {
    const b = creer('button', classe, texte);
    b.type = 'button';
    b.id = id;
    b.addEventListener('click', geste);
    return b;
}

/** L'annotation de l'écran (le dernier trait n'est peut-être pas encore écrit), sinon celle du stockage. */
function annotationDe(fichier) {
    const courante = window.travauxAnnotation && window.travauxAnnotation.getAnnotationCourante();
    return (courante && courante.fichierId === fichier.id) ? courante : window.travauxStockage.obtenirAnnotationFichier(fichier.id);
}

function estAnnotee(annotation) {
    return Object.values((annotation && annotation.pages) || {}).some(function (p) {
        return p && ['strokes', 'shapes', 'textAnnotations', 'stickers'].some(function (k) { return (p[k] || []).length > 0; });
    });
}

/** Le geste du menu de la deuxième barre. */
function ouvrir() {
    if (document.getElementById(ID)) return;
    const fichier = window.travauxVisionneuse.getFichierActuel();
    if (!fichier || !fichier.id) { window.notifications?.info?.(MOTS.aucune); return; }
    // Un niveau ou un mot tout juste saisi est écrit avant que la rétroaction se lise.
    if (typeof window._flusherAutoSave === 'function') window._flusherAutoSave();
    monter(fichier, annotationDe(fichier));
}

function monter(fichier, annotation) {
    const livraison = window.TableauBlancExportUI;
    const possible = { annotations: estAnnotee(annotation), retroaction: !!window.travauxResolution.trouverEvaluationPourFichier(fichier) };
    const focusPrecedent = document.activeElement;
    let ouverte = true;
    let demande = 0;                // la dernière préparation demandée gagne
    let file = Promise.resolve();   // une à la fois : la mémoire de l'iPad
    let resultat = null;

    const fond = creer('div', 'modal-overlay actif');
    fond.id = ID;
    fond.setAttribute('role', 'presentation');
    const fenetre = creer('div', 'modal-contenu modal-compact');
    fenetre.setAttribute('role', 'dialog');
    fenetre.setAttribute('aria-modal', 'true');
    fenetre.setAttribute('aria-labelledby', 'exporter-production-titre');
    fenetre.tabIndex = -1;
    const titre = creer('h3', 'modal-titre', MOTS.titre);
    titre.id = 'exporter-production-titre';
    fenetre.appendChild(titre);

    const section = creer('div', 'modal-section tableau-export');
    const ajouterCase = function (nom, motAbsent) {
        const etiquette = creer('label', 'ui-dialogue-case');
        const boite = creer('input');
        boite.type = 'checkbox';
        boite.id = 'exporter-production-' + nom;
        boite.disabled = !possible[nom];
        boite.checked = possible[nom] && choixGarde[nom];
        boite.addEventListener('change', function () { choixGarde[nom] = boite.checked; preparer(); });
        etiquette.appendChild(boite);
        etiquette.appendChild(creer('span', '', MOTS[nom]));
        section.appendChild(etiquette);
        if (!possible[nom]) section.appendChild(creer('p', 'ui-dialogue-case-aide', motAbsent));
        return boite;
    };
    const caseAnnotations = ajouterCase('annotations', MOTS.sansAnnotations);
    const caseRetroaction = ajouterCase('retroaction', MOTS.sansRetroaction);
    const statut = creer('p', 'tableau-export-statut');
    statut.id = 'exporter-production-statut';
    statut.setAttribute('role', 'status');
    section.appendChild(statut);
    if (window.estModeAnonymisation()) section.appendChild(creer('p', 'tableau-garder-rappel', MOTS.anonymise));
    fenetre.appendChild(section);

    const actions = creer('div', 'modal-actions');
    const btnFermer = bouton('btn btn-neutre', 'exporter-production-fermer', MOTS.fermer, fermer);
    const btnTelecharger = bouton('btn btn-neutre u-hide', 'exporter-production-telecharger', MOTS.telecharger, telecharger);
    const btnEnregistrer = bouton('btn btn-principal', 'exporter-production-enregistrer', MOTS.enregistrer, enregistrer);
    [btnFermer, btnTelecharger, btnEnregistrer].forEach(function (b) { actions.appendChild(b); });
    fenetre.appendChild(actions);
    fond.appendChild(fenetre);

    function dire(texte, erreur) {
        statut.textContent = texte;
        statut.classList.toggle('tableau-garder-erreur', !!erreur);
    }

    function preparer() {
        const rang = ++demande;
        const choix = { annotations: caseAnnotations.checked, retroaction: caseRetroaction.checked, annotation: annotation };
        const perimee = function () { return !ouverte || rang !== demande; };
        resultat = null;
        btnEnregistrer.disabled = true;
        btnTelecharger.classList.add('u-hide');
        dire(MOTS.preparation);
        file = file.then(async function () {
            if (perimee()) return;
            try {
                const r = await window.travauxExportPDF.genererDocPDF(fichier.id, undefined, undefined, choix);
                if (!perimee()) rendrePret(r);
            } catch (e) {
                console.error('[Exporter la production] Le PDF a \u00e9chou\u00e9 :', e && e.name);
                if (!perimee()) dire(e && e.auxArchives ? window.ReserveCopies.MOTS.copie.apercu : MOTS.echec, true);
            }
        });
    }

    function rendrePret(r) {
        resultat = { blob: r.doc.output('blob'), nom: r.nomSortie };
        btnEnregistrer.disabled = false;
        const ratee = !!r.synthese && !r.synthese.ajoutee;
        const reserve = ratee ? MOTS.retroactionRatee : (r.synthese && r.synthese.avertissement) ? MOTS.attention(r.synthese.avertissement) : '';
        dire([livraison.motPret(resultat), reserve].filter(Boolean).join(' '), ratee);
    }

    function telecharger() { if (resultat) dire(livraison.telecharger(resultat)); }

    /** ⛔ Rien d'asynchrone avant `livrer` : la feuille de partage s'ouvre dans le toucher. */
    function enregistrer() {
        if (!resultat) return;
        livraison.livrer(resultat, function (suite, mot) {
            if (suite === 'partage') { fermer(); return; }
            if (!ouverte) return;
            dire(mot);
            if (suite === 'rate') btnTelecharger.classList.remove('u-hide');
        });
    }

    function fermer() {
        if (!ouverte) return;
        ouverte = false;
        resultat = null;
        document.removeEventListener('keydown', surTouche, true);
        fond.remove();
        if (focusPrecedent && typeof focusPrecedent.focus === 'function') { try { focusPrecedent.focus(); } catch (e) { /* élément détaché */ } }
    }

    /** ⛔ Aucune touche ne passe à Annoter sous la fenêtre : « Supprimer » y effacerait une annotation. */
    function surTouche(e) {
        e.stopPropagation();
        if (e.key === 'Escape') { e.preventDefault(); fermer(); return; }
        if (e.key !== 'Tab') return;
        const atteignables = Array.from(fenetre.querySelectorAll('button, input')).filter(function (b) { return !b.disabled && b.offsetParent; });
        const premier = atteignables[0], dernier = atteignables[atteignables.length - 1];
        if (!fenetre.contains(document.activeElement) || document.activeElement === (e.shiftKey ? premier : dernier)) {
            e.preventDefault();
            (e.shiftKey ? dernier : premier).focus();
        }
    }
    fond.addEventListener('click', function (e) { if (e.target === fond) fermer(); });
    document.addEventListener('keydown', surTouche, true);

    document.body.appendChild(fond);
    fenetre.focus();
    preparer();
}

window.travauxExporterAffichee = { MOTS: MOTS, ouvrir: ouvrir };

})();
