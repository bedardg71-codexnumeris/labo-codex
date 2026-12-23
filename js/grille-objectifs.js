/**
 * « ÉVALUE L'OBJECTIF » — #1259, étape 3 (lot B de la 1.287, 23 déc. 2026)
 *
 * Consigne : plans de travail/CONSIGNE-2026-12-22-reperer-et-accompagner.md (B1) ; plan : PLAN-1259-v2-2026-12-22.md.
 * Décision de Grégoire, 10 déc. 2026 : un critère vise, au choix, un objectif de la carte d'alignement (compétence, idée
 * maîtresse, connaissance) ou un élément de compétence du devis ; l'écran propose d'abord les éléments dont un critère de
 * performance ressemble au nom du critère. Rien n'est relié sans geste.
 * Mots PROPOSÉS (à valider) : plans de travail/RAPPORT-2026-12-23-ecrans-et-bilan-lot-B.md. Ne pas les reformuler sans Grégoire.
 *
 * CE QUE C'EST. Sous chaque critère d'une grille (en création comme en modification), un pli où cocher le ou les objectifs
 * que ce critère évalue. La donnée et sa règle de lecture sont celles du lot A (`critere.objectifs`,
 * js/pratiques/objectifs-des-criteres.js) : ce fichier n'en invente aucune, il écrit le lien et le montre.
 *
 * CE QUI EST OFFERT.
 *   · Les blocs admis des cartes des cours dont une production emploie la grille ; à défaut, celles du cours actif (SB1).
 *     Pour chaque cours, la règle de `idsCartesDuCours` (planification-carte.js), reprise ici (`cartesDuCours`) : ses cartes ; à défaut, celles sans cours.
 *   · Les éléments de compétence de tous les devis rangés (la réserve de la démonstration quand on y est).
 *   · En tête, les éléments de devis dont un critère de performance ressemble au nom du critère (`ressemble`).
 *
 * CE QUI S'ÉCRIT, ET QUAND.
 *   · `critere.objectifs`, au geste, par `_modifierCritereCible` (grilles.js) : en création rien ne va en base avant
 *     « Créer la grille ».
 *   · Un devis rangé avant le lot A n'a pas d'identifiants d'éléments : ils sont posés au premier geste de lien vers ce
 *     devis (`devisLecture.donnerLesIds`), jamais à la lecture.
 *   · Au premier lien d'une grille qui a déjà des productions évaluées, une question dit ce qui change (aucune note).
 *
 * Sécurité : tout texte passe par `echapperHtml` ; aucun handler inline (`data-on-change`, `data-action`).
 */
(function () {
    'use strict';

    const MOTS = Object.freeze({
        titre: 'Évalue l’objectif',
        aucun: 'aucun pour l’instant',
        proposes: 'Proposés d’après ton devis',
        carte: (nom) => `Carte « ${nom} »`,
        devis: (code) => `Devis ${code}`,
        types: Object.freeze({
            'competence': 'Compétence',
            'idee-maitresse': 'Idée maîtresse',
            'factuelle': 'Connaissance factuelle',
            'conceptuelle': 'Connaissance conceptuelle',
            'procedurale': 'Connaissance procédurale',
            'metacognitive': 'Connaissance métacognitive',
            'element': 'Élément de compétence'
        }),
        sansTitre: 'Sans titre',
        rien: 'Pour relier ce critère à un objectif, crée une carte dans Conception › Alignement, ou range un devis ministériel dans Conception › Apporter mon matériel.',
        rompu: (texte) => `L’objectif « ${texte} » n’existe plus. Ce critère est suivi par son nom.`,
        rompuAvecAutres: (texte) => `L’objectif « ${texte} » n’existe plus.`,
        retirer: 'Retirer ce lien',
        premierLien: 'Les productions déjà évaluées avec cette grille seront suivies par cet objectif. Des forces et des défis peuvent changer ; aucune note ne change.',
        aide: 'Deux critères reliés au même objectif sont suivis ensemble, même s’ils portent des noms différents.'
    });

    const esc = (t) => echapperHtml(t == null ? '' : String(t));
    const O = () => window.ObjectifsDesCriteres;
    const L = () => window.devisLecture;

    /* ---------- La ressemblance entre un nom de critère et un critère de performance du devis (pure) ---------- */

    const MOTS_VIDES = new Set(['avec', 'dans', 'pour', 'sans', 'sous', 'dont', 'cette', 'entre', 'leur', 'leurs', 'elle', 'elles', 'nous', 'vous', 'être', 'etre', 'tout', 'tous', 'toute', 'toutes', 'plus', 'moins', 'ainsi', 'comme']);

    /** Les mots porteurs d'un texte : sans accents ni majuscules, quatre lettres au moins, hors mots vides. */
    function motsPorteurs(texte) {
        return String(texte == null ? '' : texte).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .split(/[^a-z0-9]+/).filter((m) => m.length >= 4 && !MOTS_VIDES.has(m));
    }

    /** La racine d'un mot pour la comparaison : ses cinq premières lettres (« rigueur » et « rigoureux » ne se répondent pas, « cohérence » et « cohérent » oui). */
    const _racine = (mot) => mot.slice(0, 5);

    /**
     * Un critère de performance du devis ressemble-t-il au nom d'un critère de grille ? Oui quand un mot porteur du nom
     * a la même racine qu'un mot porteur du critère de performance. Simple exprès : la liste n'est qu'une suggestion, en
     * tête, et rien n'est coché d'avance.
     */
    function ressemble(nomCritere, critereDePerformance) {
        const duNom = new Set(motsPorteurs(nomCritere).map(_racine));
        if (duNom.size === 0) return false;
        return motsPorteurs(critereDePerformance).some((m) => duNom.has(_racine(m)));
    }

    /* ---------- Ce qui est offert (pur) ---------- */

    /**
     * Les objectifs qu'on peut cocher, par source. Pure.
     * @param {Object} o
     * @param {Array<{id:string, nom:string}>} o.cartes - les fiches d'index des cartes à offrir, dans l'ordre
     * @param {Object<string, {noeuds:Array}>} o.contenus - le contenu des cartes, par identifiant
     * @param {Array<{code:string, elements:Array<{id?:string, texte:string, criteres:Array<string>}>}>} o.devis - les devis
     *   rangés, AVEC leurs identifiants d'éléments (posés en mémoire pour l'affichage si le stock n'en a pas encore)
     * @returns {{cartes:Array, devis:Array}} des groupes `{ titre, choix: [{ cle, lien, etiquette, type, criteres? }] }`
     */
    function offrir(o) {
        const q = o || {};
        const admis = O().BLOCS_ADMIS;
        const cartes = (Array.isArray(q.cartes) ? q.cartes : []).map((fiche) => {
            const contenu = (q.contenus && fiche && Object.prototype.hasOwnProperty.call(q.contenus, fiche.id)) ? q.contenus[fiche.id] : null;
            const choix = ((contenu && Array.isArray(contenu.noeuds)) ? contenu.noeuds : [])
                .filter((n) => n && n.id != null && admis.indexOf(n.type) !== -1)
                .sort((a, b) => admis.indexOf(a.type) - admis.indexOf(b.type))
                .map((n) => {
                    const etiquette = String(n.titre == null ? '' : n.titre).replace(/\s+/g, ' ').trim() || MOTS.sansTitre;
                    const lien = { source: 'carte', carteId: String(fiche.id), noeudId: String(n.id), texte: etiquette };
                    return { cle: O().cleObjectif(lien), lien, etiquette, type: n.type };
                });
            return { titre: MOTS.carte(fiche.nom || MOTS.sansTitre), choix };
        }).filter((g) => g.choix.length > 0);
        const devis = (Array.isArray(q.devis) ? q.devis : []).map((d) => {
            const choix = ((d && Array.isArray(d.elements)) ? d.elements : [])
                .filter((el) => el && typeof el.id === 'string' && el.id && String(el.texte || '').trim())
                .map((el) => {
                    const etiquette = String(el.texte).replace(/\s+/g, ' ').trim();
                    const lien = { source: 'devis', codeDevis: String(d.code), elementId: el.id, texte: etiquette };
                    return { cle: O().cleObjectif(lien), lien, etiquette, type: 'element', criteres: Array.isArray(el.criteres) ? el.criteres : [] };
                });
            return { titre: MOTS.devis(d.code), choix };
        }).filter((g) => g.choix.length > 0);
        return { cartes, devis };
    }

    /** Les éléments de devis à proposer en tête pour ce nom de critère. Pure. */
    function proposer(nomCritere, groupesDevis) {
        const vus = new Set();
        const proposes = [];
        (Array.isArray(groupesDevis) ? groupesDevis : []).forEach((g) => g.choix.forEach((c) => {
            if (vus.has(c.cle) || !(c.criteres || []).some((p) => ressemble(nomCritere, p))) return;
            vus.add(c.cle);
            proposes.push(c);
        }));
        return proposes;
    }

    /* ---------- La lecture du stockage ---------- */

    function _enDemo() { return typeof window.estEnModeDemo === 'function' && window.estEnModeDemo(); }
    function _cleReserve() { return _enDemo() ? L().CLE_RESERVE_DEMO : L().CLE_RESERVE; }

    /** Les devis rangés, chaque élément avec son identifiant : celui du stock, sinon celui qu'il RECEVRA au geste de lien. */
    function _devisAvecIds() {
        if (!L()) return [];
        let reserve = L().reserveSure(db.getSync(_cleReserve(), []));
        reserve.forEach((d) => { const avecIds = L().donnerLesIds(reserve, d.code); if (avecIds) reserve = avecIds; });
        return reserve;
    }

    /** Les cours dont une production emploie la grille ; à défaut, le cours actif (SB1). */
    function _coursDeLaGrille(grilleId) {
        const productions = db.getSync(cle('productions'), []) || [];
        const ids = [];
        if (grilleId && grilleId !== 'temp') {
            productions.forEach((p) => { if (p && p.grilleId === grilleId && p.coursId && ids.indexOf(p.coursId) === -1) ids.push(p.coursId); });
        }
        if (ids.length > 0) return ids;
        const actif = typeof coursDuContexteActif === 'function' ? coursDuContexteActif() : null;
        return [actif ? actif.id : null];
    }

    /**
     * Les cartes d'un cours : les siennes ; à défaut, celles qui n'ont pas de cours. La même règle que
     * `idsCartesDuCours` (planification-carte.js), qui vit dans la fermeture de la carte et n'est pas joignable d'ici. Pure.
     * @param {Array<{id:string, coursId?:string}>} fiches - l'index des cartes
     * @param {string|null} coursId
     * @returns {string[]}
     */
    function cartesDuCours(fiches, coursId) {
        const duCours = [], sansCours = [];
        (Array.isArray(fiches) ? fiches : []).forEach((f) => {
            if (!f || !f.id) return;
            if (coursId && f.coursId === coursId) duCours.push(f.id);
            else if (!f.coursId) sansCours.push(f.id);
        });
        return duCours.length > 0 ? duCours : sansCours;
    }

    /**
     * Ce que l'écran d'une grille offre : à lire UNE fois par rendu de la liste des critères, puis à passer à `html`.
     * @param {string} grilleId - l'identifiant de la grille, ou `temp` en création
     * @param {Array} criteres - les critères montrés (pour dire les liens rompus)
     */
    function contexte(grilleId, criteres) {
        if (!O()) return null;
        const pd = window.planificationDonnees;
        const index = (pd && typeof pd.getIndex === 'function') ? pd.getIndex() : null;
        const fiches = (index && Array.isArray(index.cartes)) ? index.cartes : [];
        const idsCartes = [];
        _coursDeLaGrille(grilleId).forEach((coursId) => cartesDuCours(fiches, coursId).forEach((id) => { if (idsCartes.indexOf(id) === -1) idsCartes.push(id); }));
        const contenus = (pd && typeof pd.lireCartes === 'function') ? pd.lireCartes() : {};
        const devis = _devisAvecIds();
        const offre = offrir({ cartes: idsCartes.map((id) => fiches.find((f) => f && f.id === id)).filter(Boolean), contenus, devis });
        // Les liens rompus se jugent contre TOUT ce qui existe (une carte d'un autre cours tient encore son lien).
        const correspondance = O().creer({ grilles: [{ id: grilleId, criteres: criteres || [] }], cartes: contenus, devis });
        return { grilleId, offre, correspondance };
    }

    /**
     * La clé de l'objectif qu'un lien désigne AUJOURD'HUI. Un lien vers un devis peut porter un identifiant d'ailleurs
     * (grille reçue d'un·e collègue) et se retrouver par son libellé (lot A, « le lien et le texte du devis ») : sa clé
     * écrite n'est alors pas celle de la case. Sans objectif retrouvé (lien rompu), la clé écrite.
     */
    function _cleSuivie(correspondance, lien) {
        const o = correspondance ? correspondance.objectifDuLien(lien) : null;
        return (o && o.cle) ? o.cle : O().cleObjectif(lien);
    }

    /* ---------- Le rendu ---------- */

    const _ouverts = new Set();   // les plis ouverts, par `<grille>:<rang>` : un état d'écran, jamais une donnée
    const _clePli = (grilleId, index) => grilleId + ':' + index;

    function _caseHTML(choix, coche, ctx, index) {
        const l = choix.lien;
        return `<label class="go-choix"><input type="checkbox" ${coche ? 'checked' : ''} data-on-change="basculerObjectifCritereHandler"`
            + ` data-cible="${esc(ctx.grilleId)}" data-critere-index="${index}" data-source="${esc(l.source)}"`
            + ` data-a="${esc(l.source === 'carte' ? l.carteId : l.codeDevis)}" data-b="${esc(l.source === 'carte' ? l.noeudId : l.elementId)}"`
            + ` data-texte="${esc(choix.etiquette)}">`
            + `<span><span class="go-etiquette">${esc(choix.etiquette)}</span> <span class="go-type">${esc(MOTS.types[choix.type] || '')}</span></span></label>`;
    }

    function _groupeHTML(titre, choix, cochees, ctx, index) {
        if (!choix.length) return '';
        return `<div class="go-groupe"><p class="go-groupe-titre">${esc(titre)}</p>`
            + choix.map((c) => _caseHTML(c, cochees.has(c.cle), ctx, index)).join('') + '</div>';
    }

    /**
     * Le pli « Évalue l'objectif » d'un critère.
     * @param {Object} critere
     * @param {number} index - le rang du critère dans sa grille
     * @param {Object|null} ctx - `contexte(...)`
     * @returns {string}
     */
    function html(critere, index, ctx) {
        if (!ctx || !critere) return '';
        const liens = O().liensDuCritere(critere);
        const rompus = ctx.correspondance ? ctx.correspondance.liensRompus(critere) : [];
        const clesRompues = new Set(rompus.map((l) => O().cleObjectif(l)));
        const tiennent = liens.filter((l) => !clesRompues.has(O().cleObjectif(l)));
        const cochees = new Set(tiennent.map((l) => _cleSuivie(ctx.correspondance, l)));
        const offre = ctx.offre;
        const rienAOffrir = offre.cartes.length === 0 && offre.devis.length === 0;

        const etiquetteDe = (l) => { const o = ctx.correspondance ? ctx.correspondance.objectifDuLien(l) : null; return o ? o.etiquette : l.texte; };
        const resume = tiennent.length ? tiennent.map(etiquetteDe).join(' ; ') : MOTS.aucun;
        const avis = rompus.map((l) => `<p class="go-rompu" data-go-rompu>${esc((tiennent.length ? MOTS.rompuAvecAutres : MOTS.rompu)(l.texte || '…'))} `
            + `<button type="button" class="btn btn-secondaire btn-compact" data-action="retirerLienRompuCritere" data-param="${esc(ctx.grilleId)}" data-param2="${index}" data-param3="${esc(O().cleObjectif(l))}">${esc(MOTS.retirer)}</button></p>`).join('');

        let corps;
        if (rienAOffrir) {
            corps = `<p class="go-aide" data-go-rien>${esc(MOTS.rien)}</p>`;
        } else {
            const proposes = proposer(critere.nom, offre.devis);
            corps = `<p class="go-aide">${esc(MOTS.aide)}</p>`
                + _groupeHTML(MOTS.proposes, proposes, cochees, ctx, index)
                + offre.cartes.map((g) => _groupeHTML(g.titre, g.choix, cochees, ctx, index)).join('')
                + offre.devis.map((g) => _groupeHTML(g.titre, g.choix, cochees, ctx, index)).join('');
        }
        const ouvert = _ouverts.has(_clePli(ctx.grilleId, index)) || rompus.length > 0;
        return `
            <details class="go-objectifs" data-go-pli="${esc(_clePli(ctx.grilleId, index))}"${ouvert ? ' open' : ''}>
                <summary><span class="go-titre">${esc(MOTS.titre)}</span> <span class="go-resume">${esc(resume)}</span></summary>
                ${avis}${corps}
            </details>`;
    }

    /* ---------- Les gestes ---------- */

    /** Une grille enregistrée a-t-elle déjà des productions évaluées ? (En création : non.) */
    function _aDesProductionsEvaluees(grilleId) {
        if (!grilleId || grilleId === 'temp') return false;
        const productions = new Map();
        (db.getSync(cle('productions'), []) || []).forEach((p) => { if (p && p.id != null) productions.set(String(p.id), p); });
        return (db.getSync(cle('evaluationsSauvegardees'), []) || []).some((e) => {
            if (!e) return false;
            const p = productions.get(String(e.productionId));
            return (e.grilleId || (p && p.grilleId)) === grilleId;
        });
    }

    /** Pose les identifiants des éléments d'un devis rangé avant le lot A. Rend `false` si l'écriture a échoué. */
    async function _donnerLesIdsAuDevis(code) {
        if (!L().donnerLesIds(db.getSync(_cleReserve(), []), code)) return true;   // rien à écrire
        let ecrit = null;
        try {
            ecrit = await window.modifierEtAnnoncer(_cleReserve(), (lue) => {
                const neuve = L().donnerLesIds(lue, code);
                return neuve === null ? undefined : neuve;
            }, [], { geste: 'Relier un critère à un objectif', discret: true });
        } catch (err) {
            console.error('[Grille] Écriture des identifiants du devis échouée :', err);
        }
        return !!ecrit || !L().donnerLesIds(db.getSync(_cleReserve(), []), code);
    }

    function _noterLesPlisOuverts() {
        const plis = document.querySelectorAll('details.go-objectifs[data-go-pli]');
        Array.prototype.forEach.call(plis, (d) => { if (d.open) _ouverts.add(d.dataset.goPli); else _ouverts.delete(d.dataset.goPli); });
    }

    /** Cocher ou décocher un objectif sous un critère. */
    async function basculerObjectifCritereHandler(el) {
        const cible = el.dataset.cible;
        const index = parseInt(el.dataset.critereIndex, 10);
        const lien = O().lienSur(el.dataset.source === 'carte'
            ? { source: 'carte', carteId: el.dataset.a, noeudId: el.dataset.b, texte: el.dataset.texte }
            : { source: 'devis', codeDevis: el.dataset.a, elementId: el.dataset.b, texte: el.dataset.texte });
        if (!lien || isNaN(index)) return;
        const k = O().cleObjectif(lien);
        // Un lien déjà posé se compare par l'objectif qu'il DÉSIGNE aujourd'hui, pas par sa clé écrite (`_cleSuivie`).
        const ctx = contexte(cible, []);
        const cleDe = (l) => _cleSuivie(ctx ? ctx.correspondance : null, l);
        _noterLesPlisOuverts();

        if (el.checked) {
            const grille = cible === 'temp' ? null : await window.obtenirGrilleParId(cible);
            const premier = !!grille && !(grille.criteres || []).some((c) => O().liensDuCritere(c).length > 0);
            if (premier && _aDesProductionsEvaluees(cible) && !confirm(MOTS.premierLien)) { el.checked = false; return; }
            if (lien.source === 'devis' && !(await _donnerLesIdsAuDevis(lien.codeDevis))) { el.checked = false; return; }
        }
        await window._modifierCritereCible(cible, index, (c) => {
            const liens = O().liensDuCritere(c);
            const deja = liens.some((l) => cleDe(l) === k);
            if (el.checked === deja) return false;
            const neufs = el.checked ? liens.concat([lien]) : liens.filter((l) => cleDe(l) !== k);
            if (neufs.length > 0) c.objectifs = neufs; else delete c.objectifs;
            return true;
        });
        await window._redessinerCible(cible);
    }

    /** Retirer d'un critère un lien dont l'objectif n'existe plus. */
    async function retirerLienRompuCritere(cible, index, cleDuLien) {
        _noterLesPlisOuverts();
        await window._modifierCritereCible(String(cible), Number(index), (c) => {
            const liens = O().liensDuCritere(c);
            const neufs = liens.filter((l) => O().cleObjectif(l) !== cleDuLien);
            if (neufs.length === liens.length) return false;
            if (neufs.length > 0) c.objectifs = neufs; else delete c.objectifs;
            return true;
        });
        await window._redessinerCible(String(cible));
    }

    window.GrilleObjectifs = { MOTS, motsPorteurs, ressemble, offrir, proposer, cartesDuCours, contexte, html };
    window.basculerObjectifCritereHandler = basculerObjectifCritereHandler;
    window.retirerLienRompuCritere = retirerLienRompuCritere;
})();
