/**
 * LES CRITÈRES DU COURS — lot B des traces d'apprentissage, 1.277 (15 déc. 2026)
 *
 * Consigne : plans de travail/CONSIGNE-2026-12-15-traces-lot-B-observer-criteres-1.277.md (§ 3, B1).
 * Décision de Grégoire (Q6, 14 déc. 2026, 9 h 13) : hors de « Par standards », l'écran Observer propose TOUS les
 * critères du cours, reconnus par leur NOM, quelle que soit la grille.
 *
 * CE QUE C'EST. Une fonction pure : pour un groupe-cours, la liste de ses critères, dans la forme qu'attend l'écran
 * Observer pour une cible (`{ id, etiquette, criteres: [] }`). Un critère de grille n'a pas de sous-critères.
 *
 * LA RÈGLE (dite au rapport du lot) :
 *   1. LES SOURCES. Les critères des grilles que désignent les productions du groupe-cours (`production.grilleId`), et
 *      ceux que portent ses évaluations (`evaluation.criteres[].critereNom`) : une copie évaluée avec une grille qui
 *      n'est plus rattachée à aucune production garde ses critères.
 *   2. UN CRITÈRE PAR NOM. Deux noms qui ne diffèrent que par les majuscules, les accents ou les espaces sont UN critère
 *      (`cleCritere`, profil-etudiant-helpers.js : la règle des moyennes par critère, #529). « Structure » et
 *      « Structure du texte » restent deux.
 *   3. LE NOM MONTRÉ. Celui de la source la plus récente : une grille rattachée à une production dit l'orthographe
 *      d'aujourd'hui, elle l'emporte sur les copies ; entre deux copies, la plus récente (`dateEvaluation`), comme
 *      `criteresDistinctsDesEvaluations`. Entre deux grilles, celle que le plus de productions emploient.
 *   4. L'ORDRE. Celui de la grille la plus employée (le nombre de productions qui la désignent ; à égalité, l'ordre des
 *      productions), puis les critères des autres grilles et des copies, par nom.
 *   5. Un critère sans nom n'entre pas. Rien n'est écrit, rien n'est réécrit.
 *
 * Ce module ne lit aucun stockage : la porte (js/observation-criteres.js) lui donne ce qu'elle a lu.
 */
(function () {
    'use strict';

    /** La règle de la clé d'un nom : celle qu'on reçoit, sinon `cleCritere` (profil-etudiant-helpers.js). Un seul endroit pour la règle. */
    function _cleDe(option) {
        if (typeof option === 'function') return option;
        if (typeof window !== 'undefined' && typeof window.cleCritere === 'function') return window.cleCritere;
        if (typeof cleCritere === 'function') return cleCritere;   // eslint-disable-line no-undef
        return null;
    }

    /**
     * @param {Object} o
     * @param {Array} o.productions - les productions du groupe-cours (`{ id, grilleId }`), dans leur ordre
     * @param {Array} o.grilles - les grilles du trimestre (`{ id, criteres: [{ nom }] }`)
     * @param {Array} [o.evaluations] - les évaluations du groupe-cours (`{ dateEvaluation, criteres: [{ critereNom }] }`)
     * @param {function(string): string} [o.cleDe] - la règle de la clé d'un nom (absente : `cleCritere`)
     * @returns {Array<{id: string, etiquette: string, criteres: Array}>}
     */
    function lister(o) {
        const q = o || {};
        const cleDe = _cleDe(q.cleDe);
        if (!cleDe) return [];
        const productions = (Array.isArray(q.productions) ? q.productions : []).filter(p => p && p.grilleId);
        const grilles = new Map();
        (Array.isArray(q.grilles) ? q.grilles : []).forEach(g => { if (g && g.id && !grilles.has(String(g.id))) grilles.set(String(g.id), g); });

        // Les grilles employées, la plus employée d'abord ; à égalité, celle que la première production désigne.
        const emplois = new Map();
        productions.forEach((p, rang) => {
            const id = String(p.grilleId);
            if (!grilles.has(id)) return;
            const e = emplois.get(id) || { id, n: 0, rang };
            e.n++;
            emplois.set(id, e);
        });
        const employees = Array.from(emplois.values()).sort((a, b) => (b.n - a.n) || (a.rang - b.rang));

        const parCle = new Map();   // clé du nom → { id, etiquette, deGrille }
        const poser = (nom, source) => {
            const texte = String(nom == null ? '' : nom).replace(/\s+/g, ' ').trim();
            const cleNom = texte ? cleDe(texte) : '';
            if (!cleNom) return;
            const deja = parCle.get(cleNom);
            if (!deja) { parCle.set(cleNom, { id: cleNom, etiquette: texte, deGrille: source.deGrille }); return; }
            // Le nom montré. Les grilles sont posées AVANT les copies, la plus employée d'abord : le premier nom venu d'une
            // grille reste (il l'emporte sur les grilles suivantes et sur toute copie). Entre deux copies, la dernière posée
            // l'emporte (elles arrivent de la plus ancienne à la plus récente).
            if (!deja.deGrille && !source.deGrille) deja.etiquette = texte;
        };

        const ordre = [];   // les clés de la grille la plus employée, dans son ordre
        employees.forEach((e, rangGrille) => {
            const criteres = Array.isArray(grilles.get(e.id).criteres) ? grilles.get(e.id).criteres : [];
            criteres.forEach(c => {
                if (!c) return;
                poser(c.nom, { deGrille: true });
                const cleNom = c.nom ? cleDe(String(c.nom).replace(/\s+/g, ' ').trim()) : '';
                if (rangGrille === 0 && cleNom && ordre.indexOf(cleNom) === -1) ordre.push(cleNom);
            });
        });

        (Array.isArray(q.evaluations) ? q.evaluations : []).filter(Boolean).slice()
            .sort((a, b) => String(a.dateEvaluation || '').localeCompare(String(b.dateEvaluation || '')))
            .forEach(e => (Array.isArray(e.criteres) ? e.criteres : []).forEach(c => { if (c) poser(c.critereNom, { deGrille: false }); }));

        const rang = (cleNom) => { const i = ordre.indexOf(cleNom); return i === -1 ? 1e6 : i; };
        return Array.from(parCle.values())
            .sort((a, b) => (rang(a.id) - rang(b.id)) || String(a.etiquette).localeCompare(String(b.etiquette), 'fr'))
            .map(c => ({ id: c.id, etiquette: c.etiquette, criteres: [] }));
    }

    window.CriteresDuCours = { lister };
})();
