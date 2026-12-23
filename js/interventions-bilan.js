/**
 * LE BILAN D'UNE INTERVENTION — #1261 et #1259, étape 4 (lot B de la 1.287, 23 déc. 2026)
 *
 * Consigne : plans de travail/CONSIGNE-2026-12-22-reperer-et-accompagner.md (B2, B3).
 * Décisions de Grégoire : 8 nov. 2026 (le bilan compare aussi l'assiduité, la complétion et l'écart avec le groupe) ;
 * 22 déc. (SB2 : le groupe, ce sont les AUTRES étudiant·es du groupe-cours, sans les participant·es).
 * Mots PROPOSÉS (à valider) : plans de travail/RAPPORT-2026-12-23-ecrans-et-bilan-lot-B.md.
 *
 * CE QUE C'EST. Les règles du bilan avant/après, sans stockage ni écran : `interventions.js` lit, ce module compte et rend.
 *
 * LA DONNÉE.
 *   `intervention.snapshotAvant[da]` = { P, A, C, criteres: { <clé du nom>: 0-1 }, objectifs: { <OBJ:…>: 0-1 } }
 *       · `criteres` : les moyennes PAR NOM, comme avant ce lot (un critère ciblé par son nom se relit ainsi) ;
 *       · `objectifs` : les moyennes des objectifs suivis (#1259), rangées à côté ;
 *       · `A`, `C` : 0-100, ou `null` quand l'indice est inconnu (#743, lot N1b). Jamais 0 à la place.
 *   `intervention.avantGroupe` = { n, A: { moyenne, n }, C: {…}, criteres: { clé: { moyenne, n } }, objectifs: {…} }
 *       · figé UNE fois, au moment du premier « avant » ; rangé HORS de `snapshotAvant`, qui ne porte que des DA
 *         (`correction-da.js` et `reserve.js` le parcourent par DA) ; il ne porte aucun DA lui-même.
 *
 * LES RÈGLES.
 *   1. LE STOCK N'EST PAS COMPLÉTÉ. Un « avant » figé avant ce lot n'a ni A, ni C, ni groupe : un tiret, et la phrase
 *      `MOTS.stock`. La valeur d'aujourd'hui n'est pas celle d'avant.
 *   2. DEUX TEMPS. Une ligne ne compare que les personnes qui ont une valeur avant ET après. Si personne n'a les deux,
 *      la ligne montre ce qui existe, sans évolution.
 *   3. LE GROUPE. La moyenne de ceux qui ont une valeur, avec leur nombre. Aucun autre étudiant : aucune colonne, aucun 0.
 *   4. `null` N'EST PAS 0. Un indice inconnu n'entre dans aucune moyenne.
 */
(function () {
    'use strict';

    const MOTS = Object.freeze({
        colLigne: 'Critère ou objectif',
        colLigneSimple: 'Critère',
        colAvant: 'Avant',
        colApres: 'Après',
        colEvolution: 'Évolution',
        colEcartAvant: 'Écart avec le groupe, avant',
        colEcartApres: 'Écart avec le groupe, après',
        assiduite: 'Assiduité',
        completion: 'Complétion',
        groupe: (pct, n) => `groupe : ${pct} (${n})`,
        paires: (n, total) => `${n} sur ${total}`,
        legendeGroupe: 'Le groupe : les autres étudiant·es du groupe-cours, sans les personnes de l’intervention. Entre parenthèses, le nombre de personnes qui ont une valeur.',
        legendePaires: 'Une ligne ne compare que les personnes qui ont une valeur avant et après ; leur nombre est indiqué quand il en manque.',
        stock: 'Cette intervention a commencé avant que Luciole garde ces données.',
        zero: '0\u00a0pt',
        remontee: 'Une remontée n’est qu’un signe : qui part du plus bas remonte souvent un peu, même sans intervention.',
        criteresDeLObjectif: (noms) => `Critères : ${noms}`
    });

    const estNombre = (v) => typeof v === 'number' && isFinite(v);
    const propre = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);

    /** La moyenne des nombres d'une liste, avec leur compte ; `null` sans aucun nombre. */
    function moyenne(valeurs) {
        const lus = (Array.isArray(valeurs) ? valeurs : []).filter(estNombre);
        return lus.length ? { moyenne: lus.reduce((s, v) => s + v, 0) / lus.length, n: lus.length } : null;
    }

    /** Les seules valeurs numériques d'un objet `{ clé: nombre }`. */
    function _nombres(o) {
        const r = {};
        if (o && typeof o === 'object') Object.keys(o).forEach((k) => { if (estNombre(o[k])) r[k] = o[k]; });
        return r;
    }

    /**
     * La lecture d'une personne à un moment : ce que le bilan compare. Pure.
     * @param {Object} o
     * @param {{A:(number|null), C:(number|null), P?:number, noteConstructible?:boolean}|null} o.indices - `calculerTousLesIndices(da)`
     * @param {Object|null} o.parNom - `calculerMoyennesCriteres(da, { parNom: true })`
     * @param {Object|null} o.suivies - `lireMoyennesSuivies(da).moyennes`
     * @param {function(string): boolean} o.estCleObjectif
     * @returns {{A:(number|null), C:(number|null), criteres:Object, objectifs:Object}}
     */
    function lecture(o) {
        const q = o || {};
        const indices = q.indices || {};
        const objectifs = {};
        const suivies = _nombres(q.suivies);
        Object.keys(suivies).forEach((k) => { if (typeof q.estCleObjectif === 'function' && q.estCleObjectif(k)) objectifs[k] = suivies[k]; });
        return {
            A: estNombre(indices.A) ? indices.A : null,
            C: estNombre(indices.C) ? indices.C : null,
            criteres: _nombres(q.parNom),
            objectifs
        };
    }

    /**
     * L'« avant » d'une personne, à ranger sous son DA. #777 : une note non constructible s'écrit `null`.
     * @param {Object} o - voir `lecture`
     */
    function avantDeLaPersonne(o) {
        const l = lecture(o);
        const indices = (o && o.indices) || null;
        return {
            P: (indices && indices.noteConstructible !== false && estNombre(indices.P)) ? indices.P : null,
            A: l.A, C: l.C, criteres: l.criteres, objectifs: l.objectifs
        };
    }

    /**
     * Le groupe à un moment : la moyenne de ceux qui ont une valeur, et leur nombre. Aucun DA n'y entre. Pure.
     * @param {Array<{A, C, criteres, objectifs}>} lectures - une par AUTRE étudiant·e du groupe-cours
     * @returns {{n:number, A:(Object|null), C:(Object|null), criteres:Object, objectifs:Object}}
     */
    function groupe(lectures) {
        const lues = (Array.isArray(lectures) ? lectures : []).filter(Boolean);
        const parCle = (champ) => {
            const cles = new Set();
            lues.forEach((l) => Object.keys(l[champ] || {}).forEach((k) => cles.add(k)));
            const r = {};
            cles.forEach((k) => { const m = moyenne(lues.map((l) => (l[champ] || {})[k])); if (m) r[k] = m; });
            return r;
        };
        return { n: lues.length, A: moyenne(lues.map((l) => l.A)), C: moyenne(lues.map((l) => l.C)), criteres: parCle('criteres'), objectifs: parCle('objectifs') };
    }

    /**
     * Ce qu'une intervention cible : ses critères (des noms, comme toujours) puis ses objectifs (clé et libellé du jour
     * où ils ont été cochés). Pure.
     * @param {Object} intervention
     * @param {function(string): string} cleDe - `cleCritere`
     * @returns {Array<{type:('critere'|'objectif'), cle:string, nom:string}>}
     */
    function cibles(intervention, cleDe) {
        const i = intervention || {};
        const vus = new Set();
        const lignes = [];
        (Array.isArray(i.criteresCibles) ? i.criteresCibles : []).forEach((nom) => {
            const k = (typeof nom === 'string' && nom && typeof cleDe === 'function') ? cleDe(nom) : '';
            if (!k || vus.has('c:' + k)) return;
            vus.add('c:' + k);
            lignes.push({ type: 'critere', cle: k, nom });
        });
        (Array.isArray(i.objectifsCibles) ? i.objectifsCibles : []).forEach((o) => {
            const k = (o && typeof o.cle === 'string') ? o.cle : '';
            if (!k || vus.has('o:' + k)) return;
            vus.add('o:' + k);
            lignes.push({ type: 'objectif', cle: k, nom: String(o.libelle || '') });
        });
        return lignes;
    }

    /** La valeur d'une ligne dans une lecture, en pourcentage (0-100), ou `null`. */
    function _valeur(l, ligne, lireCritere) {
        if (!l) return null;
        if (ligne.type === 'indice') return estNombre(l[ligne.cle]) ? l[ligne.cle] : null;
        if (ligne.type === 'objectif') return estNombre((l.objectifs || {})[ligne.cle]) ? l.objectifs[ligne.cle] * 100 : null;
        const v = (typeof lireCritere === 'function') ? lireCritere(l.criteres, ligne.cle) : (l.criteres || {})[ligne.cle];
        return estNombre(v) ? v * 100 : null;
    }

    /** La moyenne du groupe pour une ligne, en pourcentage, avec son compte ; `null` sans valeur. */
    function _duGroupe(g, ligne) {
        if (!g) return null;
        const m = ligne.type === 'indice' ? g[ligne.cle] : (ligne.type === 'objectif' ? (g.objectifs || {})[ligne.cle] : (g.criteres || {})[ligne.cle]);
        if (!m || !estNombre(m.moyenne) || !(m.n > 0)) return null;
        return { moyenne: ligne.type === 'indice' ? m.moyenne : m.moyenne * 100, n: m.n };
    }

    /**
     * Les lignes du bilan. Pure.
     * @param {Object} o
     * @param {Object} o.intervention - `etudiants`, `snapshotAvant`, `avantGroupe`, `criteresCibles`, `objectifsCibles`
     * @param {function(string): string} o.cleDe - `cleCritere`
     * @param {function(string): ({A, C, criteres, objectifs}|null)} o.apresDe - la lecture d'aujourd'hui d'un DA
     * @param {Object|null} [o.groupeApres] - `groupe(...)` des autres, aujourd'hui ; absent en bilan simple
     * @param {boolean} [o.complet] - vrai : Assiduité, Complétion et le groupe (un cours) ; faux : les critères seuls (un service)
     * @param {function(Object, string): (number|null)} [o.lireCritereAvant] - la lecture tolérante du stock (#553)
     * @returns {{lignes:Array, avecGroupe:boolean, stock:boolean, participants:number}}
     */
    function calculer(o) {
        const q = o || {};
        const intervention = q.intervention || {};
        const das = Array.isArray(intervention.etudiants) ? intervention.etudiants : [];
        const avants = (intervention.snapshotAvant && typeof intervention.snapshotAvant === 'object') ? intervention.snapshotAvant : {};
        const complet = !!q.complet;
        const groupeAvant = (complet && intervention.avantGroupe && typeof intervention.avantGroupe === 'object') ? intervention.avantGroupe : null;
        const groupeApres = complet ? (q.groupeApres || null) : null;
        const apres = new Map();
        das.forEach((da) => apres.set(da, typeof q.apresDe === 'function' ? q.apresDe(da) : null));

        const aCompter = cibles(intervention, q.cleDe);
        if (complet) {
            aCompter.push({ type: 'indice', cle: 'A', nom: MOTS.assiduite });
            aCompter.push({ type: 'indice', cle: 'C', nom: MOTS.completion });
        }

        // Règle 1 : un « avant » d'avant ce lot ne porte pas la clé `A` (même à `null`).
        const avantsFiges = das.filter((da) => avants[da]);
        const stock = complet && avantsFiges.length > 0 && (avantsFiges.some((da) => !propre(avants[da], 'A')) || !groupeAvant);

        const lignes = aCompter.map((ligne) => {
            const couples = das.map((da) => ({
                avant: _valeur(avants[da], ligne, ligne.type === 'critere' ? q.lireCritereAvant : null),
                apres: _valeur(apres.get(da), ligne, null)
            }));
            const paires = couples.filter((c) => c.avant !== null && c.apres !== null);
            const source = paires.length ? paires : couples;
            const mAvant = moyenne(source.map((c) => c.avant));
            const mApres = moyenne(source.map((c) => c.apres));
            const avant = mAvant ? mAvant.moyenne : null;
            const apresM = mApres ? mApres.moyenne : null;
            const gAvant = _duGroupe(groupeAvant, ligne);
            const gApres = _duGroupe(groupeApres, ligne);
            // L'évolution et les écarts se lisent sur les pourcentages AFFICHÉS (arrondis), comme la lettre du bilan.
            const arr = (v) => (v === null ? null : Math.round(v));
            return {
                type: ligne.type, cle: ligne.cle, nom: ligne.nom,
                avant: arr(avant), apres: arr(apresM),
                evolution: (paires.length && avant !== null && apresM !== null) ? arr(apresM) - arr(avant) : null,
                compares: paires.length, participants: das.length,
                groupeAvant: gAvant ? { pct: arr(gAvant.moyenne), n: gAvant.n } : null,
                groupeApres: gApres ? { pct: arr(gApres.moyenne), n: gApres.n } : null,
                ecartAvant: (gAvant && avant !== null) ? arr(avant) - arr(gAvant.moyenne) : null,
                ecartApres: (gApres && apresM !== null) ? arr(apresM) - arr(gApres.moyenne) : null
            };
        }).filter((l) => l.type === 'indice' || l.avant !== null || l.apres !== null);

        // Règle 3 : aucune colonne du groupe quand il n'y a, ni avant ni maintenant, aucun autre étudiant.
        const avecGroupe = complet && ((groupeAvant && groupeAvant.n > 0) || (groupeApres && groupeApres.n > 0));
        return { lignes, avecGroupe: !!avecGroupe, stock, participants: das.length };
    }

    /**
     * Le tableau du bilan. Tout texte passe par `esc` ; aucune donnée d'élève n'y entre (des moyennes seulement).
     * @param {{lignes:Array, avecGroupe:boolean, stock:boolean}} bilan - `calculer(...)`
     * @param {Object} o
     * @param {function(*): string} o.esc - `echapperHtml`
     * @param {function(number): string} o.pourcentage - `formaterPourcentage`
     * @param {function(number): string} o.points - l'écart en points, sans signe
     * @param {function(number): string} [o.lettre] - le niveau de l'échelle pour un pourcentage (déjà échappé), ou ''
     * @param {boolean} [o.complet]
     * @returns {string} '' sans aucune ligne
     */
    function html(bilan, o) {
        const b = bilan || { lignes: [] };
        if (!b.lignes || b.lignes.length === 0) return '';
        const q = o || {};
        const esc = q.esc, pct = q.pourcentage, pts = q.points;
        const lettre = (l, v) => (l.type !== 'indice' && typeof q.lettre === 'function' && v !== null) ? (q.lettre(v) + ' ') : '';
        const valeur = (l, v) => (v === null ? '—' : lettre(l, v) + esc(pct(v)));
        // Rien n'a bougé : « 0 pt », sans signe (Grégoire, 23 déc. 2026) ; l'écart nul avec le groupe se lit de même.
        const signe = (d) => (d === 0 ? MOTS.zero : (d > 0 ? '+' : '−') + pts(Math.abs(d)));
        const classe = (d) => (d === null ? 'bi-neutre' : (d > 0 ? 'bi-hausse' : (d < 0 ? 'bi-baisse' : 'bi-neutre')));
        const fleche = (d) => (d > 0 ? ' ↗' : (d < 0 ? ' ↘' : ' →'));
        const ecart = (e, g) => `<td class="bi-centre">${e === null ? '—' : esc(signe(e))}`
            + (g ? `<span class="bi-detail">${esc(MOTS.groupe(pct(g.pct), g.n))}</span>` : '') + '</td>';
        let ilManque = false;
        const corps = b.lignes.map((l) => {
            const partiel = l.compares > 0 && l.compares < l.participants;
            if (partiel) ilManque = true;
            return `<tr data-bilan-ligne="${esc(l.type === 'indice' ? l.cle : l.type)}">`
                + `<th scope="row">${esc(l.nom)}${partiel ? `<span class="bi-detail">${esc(MOTS.paires(l.compares, l.participants))}</span>` : ''}</th>`
                + `<td class="bi-centre">${valeur(l, l.avant)}</td><td class="bi-centre">${valeur(l, l.apres)}</td>`
                + `<td class="bi-centre ${classe(l.evolution)}">${l.evolution === null ? '—' : esc(signe(l.evolution)) + fleche(l.evolution)}</td>`
                + (b.avecGroupe ? ecart(l.ecartAvant, l.groupeAvant) + ecart(l.ecartApres, l.groupeApres) : '')
                + '</tr>';
        }).join('');
        const entete = `<tr><th scope="col">${esc(q.complet ? MOTS.colLigne : MOTS.colLigneSimple)}</th>`
            + `<th scope="col" class="bi-centre">${esc(MOTS.colAvant)}</th><th scope="col" class="bi-centre">${esc(MOTS.colApres)}</th>`
            + `<th scope="col" class="bi-centre">${esc(MOTS.colEvolution)}</th>`
            + (b.avecGroupe ? `<th scope="col" class="bi-centre">${esc(MOTS.colEcartAvant)}</th><th scope="col" class="bi-centre">${esc(MOTS.colEcartApres)}</th>` : '')
            + '</tr>';
        const notes = [];
        if (b.stock) notes.push(`<p class="bi-note" data-bilan-stock>${esc(MOTS.stock)}</p>`);
        if (b.avecGroupe) notes.push(`<p class="bi-note">${esc(MOTS.legendeGroupe)}</p>`);
        if (ilManque) notes.push(`<p class="bi-note">${esc(MOTS.legendePaires)}</p>`);
        if (q.complet) notes.push(`<p class="bi-note">${esc(MOTS.remontee)}</p>`);
        return `<div class="bi-defilement"><table class="bilan-intervention"><thead>${entete}</thead><tbody>${corps}</tbody></table></div>${notes.join('')}`;
    }

    window.BilanIntervention = { MOTS, moyenne, lecture, avantDeLaPersonne, groupe, cibles, calculer, html };
})();
