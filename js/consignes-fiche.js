/* ===============================
   MODULE CONSIGNES-FICHE : « Obtenir le guide pour mon IA », « Copier ma fiche en texte » et « Remplir ma fiche avec un texte », dans la fiche d'une production
   Date : 31 décembre 2026 (consigne « consignes dans la fiche », Conception › Productions)

   Vocation
     Reprendre les consignes d'un trimestre à l'autre : la production se duplique, ses consignes partent en texte (vers une IA
     ou ailleurs) et reviennent dans la copie. Le format du texte est celui de « Préparer une production » : `composer` et
     `repartir` (js/demarche-production.js, `pur`), jamais recopiés ici.

   Règles
     · Seuls l'objectif, la tâche et les détails voyagent. Ni date ni pondération ; les champs ajoutés sont nommés, pas copiés.
     · Un champ écrit n'est remplacé qu'après avoir été montré ; une partie absente du texte laisse son champ tel quel.
     · Le chemin est complet sans l'accueil ni une démarche (Grégoire, 31 déc. 2026, 7 h 37) : le skill, s'il y en a un, s'ouvre aussi ici.
     · Rien ne s'enregistre ici : le champ rempli annonce son changement, et la fiche fait comme d'habitude (tout de suite pour
       une production existante, avec « Créer la production » pour une neuve).

   Sécurité : toute valeur interpolée passe par `esc` (`echapperHtml`) ; aucun gestionnaire en ligne.
   =============================== */
(function () {
    'use strict';

    const MOTS = Object.freeze({
        rienACopier: 'Rien à copier : l’objectif, la tâche et les détails sont vides.',
        copie: 'Consignes copiées.', champsRestes: (noms) => `Tes champs ajoutés n’y sont pas : ${noms}.`, echecCopie: 'Le texte n’a pas pu être copié.',
        zone: 'Texte de tes consignes', aide: 'Garde les titres « Objectif », « Tâche » et « Détails », chacun sur sa ligne.',
        repartir: 'Répartir le texte', annuler: 'Annuler', rienColle: 'Colle d’abord ton texte.', pareil: 'Ce texte dit la même chose que ta fiche.',
        comparer: 'Ta fiche contient déjà du texte', comparerAide: 'Voici ce qui changerait. Le reste de la fiche ne bouge pas.',
        avant: 'Dans ta fiche', apres: 'Dans ton texte', vide: '(vide)', remplacer: 'Remplacer', garder: 'Garder ma fiche', fermer: 'Fermer',
        fait: 'Tes consignes sont dans la fiche. Relis chaque champ.', aCreer: 'Elles s’enregistreront avec « Créer la production ».'
    });
    const CHAMPS = Object.freeze({ objectif: 'productionObjectif', tache: 'productionTache', detailTache: 'productionDetailTache' });

    const esc = (t) => echapperHtml(t == null ? '' : String(t));
    const el = (id) => document.getElementById(id);
    const rempli = (t) => !!String(t || '').trim();
    const format = () => window.DemarcheProduction.pur;
    let _lu = null;   // le texte réparti qui attend une réponse

    const poser = (html) => { const n = el('consignesFicheZone'); if (n) n.innerHTML = html; };
    const dire = (mot, erreur) => { const n = el('consignesFicheRetour'); if (n) n.innerHTML = mot ? `<p class="cf-mot${erreur ? ' cf-mot--erreur' : ''}" role="${erreur ? 'alert' : 'status'}">${esc(mot)}</p>` : ''; };   // security-ok: esc est echapperHtml ; le reste est fixe
    const bouton = (action, mot, plein) => `<button type="button" class="btn ${plein ? 'btn-principal' : 'btn-secondaire'}" data-action="ConsignesFiche.${action}">${esc(mot)}</button>`;

    /** Les trois champs, lus à l'écran : la fiche fait foi tant qu'elle est ouverte. */
    const lireLaFiche = () => Object.fromEntries(Object.entries(CHAMPS).map(([nom, id]) => [nom, (el(id) || {}).value || '']));

    /** Ce que le texte changerait à la fiche : les parties écrites, et différentes. Pure. */
    function changements(fiche, lu) {
        const net = (t) => String(t || '').normalize('NFC').trim();
        return Object.keys(CHAMPS).filter((c) => rempli(lu[c]) && net(lu[c]) !== net(fiche[c]));
    }

    /** La section offre-t-elle un skill ? Sans skill, ni bouton ni zone vide. */
    const skillOffert = () => window.SkillsIA.offerts('consignes', window.SkillsIA.lireBibliotheque(), window.SkillsIA.lireReglages()).length > 0;

    /** Une autre fiche s'ouvre : rien de la précédente ne reste. */
    function fermer() {
        _lu = null;
        poser('');
        dire('');
        const ia = el('consignesFicheIA');
        if (ia) ia.hidden = !skillOffert();
    }

    /** Le skill, sans quitter la fiche : la même zone que dans l'accueil de la section. */
    function ouvrirIA() {
        _lu = null;
        dire('');
        poser(`<div class="cf-zone">${window.BibliothequeIA.zoneHTML('consignes')}<p class="cf-gestes">${bouton('fermer', MOTS.fermer)}</p></div>`);
    }

    async function copier() {
        const fiche = lireLaFiche();
        if (!Object.values(fiche).some(rempli)) { dire(MOTS.rienACopier, true); return; }
        const libres = window.champsPersonnalisesAEnregistrer().map((c) => c.titre).join(', ');
        const fait = await window.SkillsIA.copierAuPressePapier(format().composer(fiche));
        dire(!fait ? MOTS.echecCopie : libres ? `${MOTS.copie} ${MOTS.champsRestes(libres)}` : MOTS.copie, !fait);
    }

    function coller() {
        _lu = null;
        dire('');
        poser(`<div class="cf-zone"><label for="consignesFicheTexte">${esc(MOTS.zone)}</label><p class="cf-note" id="consignesFicheAide">${esc(MOTS.aide)}</p>
            <textarea id="consignesFicheTexte" class="controle-form" rows="8" aria-describedby="consignesFicheAide"></textarea>
            <p class="cf-gestes">${bouton('repartir', MOTS.repartir, true)}${bouton('fermer', MOTS.annuler)}</p></div>`);
        el('consignesFicheTexte').focus();
    }

    function repartir() {
        const lu = format().repartir((el('consignesFicheTexte') || {}).value);
        if (!Object.values(lu).some(rempli)) { dire(MOTS.rienColle, true); return; }
        const fiche = lireLaFiche();
        const change = changements(fiche, lu);
        if (!change.length) { fermer(); dire(MOTS.pareil); return; }
        _lu = lu;
        if (!change.some((c) => rempli(fiche[c]))) { remplacer(); return; }
        dire('');
        const titres = Object.fromEntries(window.lireBlocsConsignesDepuisFormulaire().map((b) => [b.ref, b.titre]));
        const partie = (mot, texte) => `<div><dt>${esc(mot)}</dt><dd>${esc(rempli(texte) ? texte : MOTS.vide)}</dd></div>`;
        poser(`<div class="cf-zone"><p class="cf-titre" id="consignesFicheTitre" tabindex="-1">${esc(MOTS.comparer)}</p><p class="cf-note">${esc(MOTS.comparerAide)}</p>
            ${change.map((c) => `<p class="cf-partie">${esc(titres[c])}</p><dl class="cf-compare">${partie(MOTS.avant, fiche[c])}${partie(MOTS.apres, lu[c])}</dl>`).join('')}
            <p class="cf-gestes">${bouton('remplacer', MOTS.remplacer, true)}${bouton('fermer', MOTS.garder)}</p></div>`);
        el('consignesFicheTitre').focus();
    }

    /** Pose les parties qui changent, puis laisse la fiche s'enregistrer comme après une frappe. */
    function remplacer() {
        const lu = _lu;
        if (!lu) return;
        const change = changements(lireLaFiche(), lu);
        change.forEach((c) => { el(CHAMPS[c]).value = lu[c]; });
        fermer();
        if (!change.length) return;
        const premier = el(CHAMPS[change[0]]);
        premier.dispatchEvent(new Event('change', { bubbles: true }));
        dire(window.productionEnCreationSaisie() ? `${MOTS.fait} ${MOTS.aCreer}` : MOTS.fait);
        premier.focus();
    }

    window.ConsignesFiche = { MOTS, copier, coller, repartir, remplacer, ouvrirIA, fermer, pur: { changements } };
})();
