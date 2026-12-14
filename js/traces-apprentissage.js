/**
 * LES TRACES D'APPRENTISSAGE — lot A de la 1.275 (14 déc. 2026)
 *
 * Cadrage : /mnt/project-files/plan-1.275/CADRAGE-profil-categorie-suivie.md (version 2, 14 déc. 2026 ; décisions de
 * Grégoire du 14 déc., 8 h 46 à 9 h 14). Remplace le profil « Gestes cognitifs » (actions-rlo.js, retiré : six
 * identifiants fixes, un relevé figé à l'enregistrement, un interrupteur « Observation des actions »).
 *
 * CE QUE C'EST. Une section du profil, dans TOUTES les pratiques, qui compte les tampons des catégories d'observation
 * (le réglage qui existait déjà, lu par travaux-outils.js : Annotation › Tampons, case « D'observation ») :
 *   - posés sur les copies de l'étudiant·e (origine « production ») : par production, et sur le trimestre ;
 *   - inscrits en « Par standards » à l'écran Observer (origines « observation » et « conversation ») : sur le trimestre.
 * Rangés par critère quand le tampon en déclare un (`personnalisationObservations[id].critere`). Rien en dur : les
 * tampons, leurs noms, leurs catégories et leurs critères sont ceux de l'enseignant·e.
 *
 * LECTURE SEULE, et EN DIRECT. Rien n'est écrit à l'enregistrement d'une évaluation (l'ancien relevé `actionsRLO`
 * l'était) : les tampons se comptent sur l'annotation telle qu'elle est. Les relevés `actionsRLO` déjà écrits restent
 * dans les évaluations, ni lus ni effacés (décision Q5 du 14 déc., 9 h 12).
 *
 * QUATRE RÈGLES DE COMPTE (suppositions nommées au rapport du lot) :
 *   1. Un tampon compte s'il est d'une catégorie d'observation MAINTENANT (`travauxOutils.tamponSuivi`, lu au présent).
 *      Un tampon à soi supprimé compte sous son dernier nom (Q3), tant que sa catégorie est d'observation.
 *   2. Les copies : celles du groupe-cours actif (`obtenirFichiersGroupeActif`), hors corbeille, rattachées à une
 *      production. Une copie annotée qui n'est pas encore évaluée compte : la trace est sur la copie.
 *   3. Une inscription d'origine « production » ne compte pas une seconde fois : ses tampons sont COPIÉS de la copie,
 *      déjà comptée. Une inscription annulée ne compte pas. Une inscription compte chacun de ses tampons une fois.
 *   4. Une inscription se nomme par le nom ACTUEL du tampon quand il existe encore ; sinon, par le nom copié.
 *
 * Mots de l'écran : PROPOSÉS, à valider par Grégoire (plans de travail/TEXTES-2026-12-14-traces-apprentissage.md).
 */
(function () {
    'use strict';

    const MOTS = Object.freeze({
        titre: 'Traces d’apprentissage',
        aide: (categories) => `Les tampons de ${categories} que tu as posés pour cet·te étudiant·e : sur ses copies et, en « Par standards », à l’écran Observer. Tu choisis tes catégories d’observation dans Annotation › Tampons.`,
        categories: (noms) => noms.length === 1 ? `ta catégorie « ${noms[0]} »`
            : `tes catégories ${noms.slice(0, -1).map(n => `« ${n} »`).join(', ')} et « ${noms[noms.length - 1]} »`,
        titreTrimestre: 'Sur le trimestre',
        titreProductions: 'Par production',
        colTampon: 'Tampon',
        colCopies: 'Sur ses copies',
        colObservation: 'En observation',
        colConversation: 'En conversation',
        colTotal: 'Total',
        colProduction: 'Production',
        sansCritere: 'Sans critère',
        critere: (texte) => `Critère : ${texte}`,
        retire: 'supprimé',
        productionInconnue: 'Production retirée',
        aucuneTrace: 'Aucun tampon d’observation pour l’instant, ni sur ses copies ni à l’écran Observer.',
        aucuneCopie: 'Aucun tampon d’observation sur ses copies pour l’instant.',
        note: 'Ces comptes disent ce que tu as noté en annotant et en observant. Ils ne relèvent pas tout ce que l’étudiant·e a fait.'
    });

    const esc = (t) => echapperHtml(t == null ? '' : String(t));   // la règle 1 de sécurité : aucun repli sans échappement

    /* ------------------------------------------------------------------ Le compte (fonctions pures) */

    /**
     * Les tampons suivis posés sur UNE annotation : `Map(id → { tampon, n })`. `lireTampon(id)` rend la forme de
     * `travauxOutils.tamponSuivi`, ou null (le tampon ne compte pas).
     */
    function compterAnnotation(annotation, lireTampon) {
        const comptes = new Map();
        const pages = (annotation && annotation.pages && typeof annotation.pages === 'object') ? annotation.pages : {};
        Object.keys(pages).forEach(rang => {
            const page = pages[rang];
            (page && Array.isArray(page.stickers) ? page.stickers : []).forEach(pose => {
                const id = pose && pose.autocollantId != null ? String(pose.autocollantId) : '';
                if (!id) return;
                const tampon = lireTampon(id);
                if (!tampon) return;
                const c = comptes.get(id) || { tampon, n: 0 };
                c.n++;
                comptes.set(id, c);
            });
        });
        return comptes;
    }

    /** Un lecteur de tampon qui ne lit chaque identifiant qu'une fois. */
    function _memoriser(lireTampon) {
        const lus = new Map();
        const lire = typeof lireTampon === 'function' ? lireTampon : () => null;
        return (id) => { if (!lus.has(id)) lus.set(id, lire(id) || null); return lus.get(id); };
    }

    /**
     * LES TRACES D'UN·E ÉTUDIANT·E.
     * @param {Object} o
     * @param {Array} o.fichiers - les copies (`{ id, etudiantDA, productionId, statut }`)
     * @param {Array} o.annotations - `{ fichierId, pages }`
     * @param {Array} [o.inscriptions] - la liste `inscriptionsCibles` (inscriptions et annulations)
     * @param {Array} [o.productions] - pour l'ordre et le titre des productions
     * @param {string} o.da
     * @param {function(string): ?Object} o.lireTampon - `travauxOutils.tamponSuivi`
     * @param {Array<string>} [o.categories] - les catégories d'observation, dans l'ordre de la palette (pour ranger)
     * @param {Array<string>} [o.ordre] - les identifiants des tampons dans l'ordre de la palette ; les autres (masqués,
     *   retirés) viennent après, par nom
     * @param {Object} [o.inscrits] - `InscriptionsCibles` (pour l'origine et les annulations) ; absent : aucune inscription lue
     * @returns {{ tampons: Array, productions: Array, total: number }}
     *   tampons : `{ id, nom, categorieId, categorieNom, critere, emoji, retire, copies, observation, conversation, total }`
     *   productions : `{ productionId, titre, comptes: { [id]: n } }`, dans l'ordre des productions
     */
    function calculer(o) {
        const q = o || {};
        const da = String(q.da);
        const lire = _memoriser(q.lireTampon);
        const parTampon = new Map();
        const ligne = (t) => {
            if (!parTampon.has(t.id)) {
                parTampon.set(t.id, { id: t.id, nom: t.nom || t.id, categorieId: t.categorieId || '', categorieNom: t.categorieNom || '',
                    critere: t.critere || '', emoji: t.emoji || '', retire: !!t.retire, copies: 0, observation: 0, conversation: 0, total: 0 });
            }
            return parTampon.get(t.id);
        };

        // 1. Les copies (origine « production »).
        const annotationDe = new Map();
        (Array.isArray(q.annotations) ? q.annotations : []).forEach(a => { if (a && a.fichierId && !annotationDe.has(a.fichierId)) annotationDe.set(a.fichierId, a); });
        const parProduction = new Map();
        (Array.isArray(q.fichiers) ? q.fichiers : [])
            .filter(f => f && f.productionId && String(f.etudiantDA) === da && f.statut !== 'corbeille')
            .forEach(f => {
                const comptes = compterAnnotation(annotationDe.get(f.id), lire);
                if (comptes.size === 0) return;
                const pid = String(f.productionId);
                const cumul = parProduction.get(pid) || {};
                comptes.forEach(({ tampon, n }) => {
                    const l = ligne(tampon);
                    l.copies += n;
                    l.total += n;
                    cumul[tampon.id] = (cumul[tampon.id] || 0) + n;
                });
                parProduction.set(pid, cumul);
            });

        // 2. Les inscriptions d'observation et de conversation (« Par standards », écran Observer).
        const I = q.inscrits;
        if (I && Array.isArray(q.inscriptions)) {
            const annulees = I.annulationsParInscription(q.inscriptions);
            q.inscriptions.forEach(e => {
                if (!e || e.type !== 'inscription' || !e.id || String(e.da) !== da || annulees.has(e.id)) return;
                const origine = I.lireOrigine(e);
                if (origine !== I.ORIGINES.OBSERVATION && origine !== I.ORIGINES.CONVERSATION) return;
                I.lireTampons(e).forEach(copie => {
                    const id = String(copie.id);
                    const present = lire(id);
                    // Compte seulement un tampon suivi : au présent, ou retiré d'une catégorie encore d'observation ; sinon,
                    // la copie n'entre que si sa catégorie copiée est d'observation (un tampon jamais connu de ce poste).
                    const categories = Array.isArray(q.categories) ? q.categories : null;
                    const tampon = present || ((categories && categories.indexOf(copie.categorieId) !== -1)
                        ? { id, nom: copie.nom, categorieId: copie.categorieId, categorieNom: copie.categorieNom, critere: copie.critere, emoji: copie.emoji, retire: true }
                        : null);
                    if (!tampon) return;
                    const l = ligne(tampon);
                    l[origine]++;
                    l.total++;
                });
            });
        }

        // 3. L'ordre : celui de la palette (catégories, puis tampons) ; ce qu'elle n'offre pas, après, par nom.
        const rang = (liste, id) => { const i = (Array.isArray(liste) ? liste : []).indexOf(id); return i === -1 ? 1e6 : i; };
        const tampons = Array.from(parTampon.values()).sort((a, b) => (rang(q.categories, a.categorieId) - rang(q.categories, b.categorieId))
            || (rang(q.ordre, a.id) - rang(q.ordre, b.id)) || String(a.nom).localeCompare(String(b.nom), 'fr'));
        const productions = Array.isArray(q.productions) ? q.productions : [];
        const rangProduction = (pid) => { const i = productions.findIndex(p => p && String(p.id) === pid); return i === -1 ? 1e6 : i; };
        const lignesProductions = Array.from(parProduction.keys()).sort((a, b) => rangProduction(a) - rangProduction(b)).map(pid => {
            const p = productions.find(x => x && String(x.id) === pid);
            return { productionId: pid, titre: p ? (p.titre || p.nom || '') : '', connue: !!p, comptes: parProduction.get(pid) };
        });
        return { tampons, productions: lignesProductions, total: tampons.reduce((s, t) => s + t.total, 0) };
    }

    /** Les tampons rangés par critère déclaré (texte, sans égard à la casse) ; « sans critère » à la fin. */
    function rangerParCritere(tampons) {
        const groupes = new Map();
        (tampons || []).forEach(t => {
            const cleCritere = t.critere ? t.critere.toLocaleLowerCase('fr') : '';
            if (!groupes.has(cleCritere)) groupes.set(cleCritere, { critere: t.critere || '', tampons: [] });
            groupes.get(cleCritere).tampons.push(t);
        });
        const liste = Array.from(groupes.values());
        return liste.filter(g => g.critere).concat(liste.filter(g => !g.critere));
    }

    /* ------------------------------------------------------------------ Lire ce qui est en mémoire */

    /** Vrai quand la section se montre : au moins une catégorie d'observation (la démo coche « Opérations »). */
    function estActive() {
        const outils = window.travauxOutils;
        return !!(outils && typeof outils.nomsCategoriesObservation === 'function' && outils.nomsCategoriesObservation().length > 0);
    }

    /** Les traces de l'étudiant·e, lues sur ce qui est en mémoire. Rien n'est écrit. */
    function tracesDe(da) {
        const outils = window.travauxOutils, stockage = window.travauxStockage;
        if (!outils || typeof outils.tamponSuivi !== 'function' || !stockage) return { tampons: [], productions: [], total: 0 };
        const I = window.InscriptionsCibles;
        return calculer({
            da,
            fichiers: stockage.obtenirFichiersGroupeActif(),
            annotations: stockage.obtenirAnnotations(),
            inscriptions: I && typeof I.lireToutes === 'function' ? I.lireToutes() : [],
            inscrits: I || null,
            productions: (typeof window.obtenirDonneesSelonMode === 'function') ? (window.obtenirDonneesSelonMode('productions') || []) : [],
            lireTampon: outils.tamponSuivi,
            categories: outils.nomsCategoriesObservation().map(c => c.id),
            ordre: (typeof outils.tamponsDObservation === 'function' ? outils.tamponsDObservation() : []).map(t => t.id)
        });
    }

    /* ------------------------------------------------------------------ L'écran */

    function _tamponHTML(t) {
        const outils = window.travauxOutils;
        const image = (outils && typeof outils.imageDuTampon === 'function') ? outils.imageDuTampon(t.id) : null;
        const dessin = image ? `<img class="tc-tampon-image${image.emoji ? ' tc-tampon-image--emoji' : ''}" src="${esc(image.src)}" alt="">`
            : (t.emoji ? `<span class="tc-tampon-emoji" aria-hidden="true">${esc(t.emoji)}</span>` : '');
        return `<span class="tc-tampon" data-tampon="${esc(t.id)}">${dessin}<span class="tc-tampon-nom">${esc(t.nom)}</span>`
            + `${t.retire ? ` <span class="ta-retire">(${esc(MOTS.retire)})</span>` : ''}</span>`;
    }

    function _aideHTML() {
        const noms = window.travauxOutils.nomsCategoriesObservation().map(c => c.nom);
        return `<p class="tc-aide">${esc(MOTS.aide(MOTS.categories(noms)))}</p>`;
    }

    function _carteTrimestreHTML(traces) {
        const avecInscriptions = traces.tampons.some(t => t.observation > 0 || t.conversation > 0);
        const entete = `<tr><th scope="col">${esc(MOTS.colTampon)}</th><th scope="col" class="ta-nombre">${esc(MOTS.colCopies)}</th>`
            + (avecInscriptions ? `<th scope="col" class="ta-nombre">${esc(MOTS.colObservation)}</th><th scope="col" class="ta-nombre">${esc(MOTS.colConversation)}</th>`
                + `<th scope="col" class="ta-nombre">${esc(MOTS.colTotal)}</th>` : '') + '</tr>';
        const colonnes = avecInscriptions ? 5 : 2;
        const corps = rangerParCritere(traces.tampons).map(g => {
            const titre = `<tr class="ta-critere"><th scope="colgroup" colspan="${colonnes}">${esc(g.critere ? MOTS.critere(g.critere) : MOTS.sansCritere)}</th></tr>`;
            return titre + g.tampons.map(t => `<tr><th scope="row">${_tamponHTML(t)}</th><td class="ta-nombre">${t.copies}</td>`
                + (avecInscriptions ? `<td class="ta-nombre">${t.observation}</td><td class="ta-nombre">${t.conversation}</td><td class="ta-nombre"><strong>${t.total}</strong></td>` : '')
                + '</tr>').join('');
        }).join('');
        return `<div class="profil-carte"><h4 class="ta-sous-titre">${esc(MOTS.titreTrimestre)}</h4>`
            + `<div class="pc-defilement"><table class="tableau ta-tableau"><thead>${entete}</thead><tbody>${corps}</tbody></table></div></div>`;
    }

    function _carteProductionsHTML(traces) {
        if (traces.productions.length === 0) return `<div class="profil-carte"><h4 class="ta-sous-titre">${esc(MOTS.titreProductions)}</h4><p class="tc-aide">${esc(MOTS.aucuneCopie)}</p></div>`;
        const tampons = traces.tampons.filter(t => t.copies > 0);
        const entete = `<tr><th scope="col">${esc(MOTS.colProduction)}</th>${tampons.map(t => `<th scope="col" class="ta-nombre">${_tamponHTML(t)}</th>`).join('')}</tr>`;
        const corps = traces.productions.map(p => `<tr><th scope="row">${esc(p.connue ? (p.titre || p.productionId) : MOTS.productionInconnue)}</th>`
            + tampons.map(t => `<td class="ta-nombre${p.comptes[t.id] ? '' : ' ta-zero'}">${p.comptes[t.id] || 0}</td>`).join('') + '</tr>').join('');
        return `<div class="profil-carte"><h4 class="ta-sous-titre">${esc(MOTS.titreProductions)}</h4>`
            + `<div class="pc-defilement"><table class="tableau ta-tableau ta-tableau--productions"><thead>${entete}</thead><tbody>${corps}</tbody></table></div></div>`;
    }

    /**
     * La section, pour un·e étudiant·e. Lecture seule ; tout texte de l'enseignant·e passe par `echapperHtml`.
     * @param {string} da
     * @returns {string}
     */
    function panneau(da) {
        if (!estActive()) return '';
        const traces = tracesDe(da);
        const tete = `<h3 class="pc-titre">${esc(MOTS.titre)}</h3>${_aideHTML()}`;
        if (traces.total === 0) return `<div class="ta-panneau">${tete}<p class="tc-aide">${esc(MOTS.aucuneTrace)}</p></div>`;
        return `<div class="ta-panneau">${tete}${_carteTrimestreHTML(traces)}${_carteProductionsHTML(traces)}`
            + `<p class="ta-note">${esc(MOTS.note)}</p></div>`;
    }

    window.TracesApprentissage = { MOTS, compterAnnotation, calculer, rangerParCritere, estActive, tracesDe, panneau };
})();
