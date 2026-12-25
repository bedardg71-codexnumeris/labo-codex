/**
 * #1080 (3.114), 1.289 lot A, A1 · LE TÉMOIN : `calculerNote` rend la même note avant et après la sortie
 * du calcul (`noteDepuisPortee`, js/evaluation-calcul.js), sur toutes les évaluations de la démo.
 *
 * La référence (`fixtures/temoin-calculer-note-demo-1080.json`) a été écrite par CE banc sur le code
 * d'AVANT la sortie (branche lot/1.288-b-alertes-678-2026-12-23, ee41131), avec `ECRIRE_TEMOIN_1080=1`.
 * Elle ne se régénère pas : une note qui bouge ici est une note que le moteur a changée.
 *
 * Chaque évaluation du pack devient l'évaluation en cours de l'écran (niveaux, données algorithmiques,
 * points, plafond), sans copie verrouillée en base : c'est le calcul seul qui est comparé.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

const ici = path.dirname(fileURLToPath(import.meta.url));
const FICHIER = path.resolve(ici, '..', 'fixtures', 'temoin-calculer-note-demo-1080.json');

const PACK = chargerScript('js/pack-demo-10.js').PACK_DEMARRAGE;
const { valeurNumeriqueDuNiveau } = chargerScript('js/echelles.js');
const notes = chargerScript('js/note-pourcentage.js');

function classList() {
    const s = new Set();
    return {
        add(c) { s.add(c); }, remove(c) { s.delete(c); }, contains(c) { return s.has(c); },
        toggle(c, force) { if (force === undefined) force = !s.has(c); if (force) s.add(c); else s.delete(c); return force; }
    };
}
function elementDom(init) {
    return Object.assign({
        value: '', textContent: '', style: {}, classList: classList(),
        closest() { return null; }, querySelector() { return null; }, querySelectorAll() { return []; },
        appendChild() {}, replaceChildren() {}, setAttribute() {}, addEventListener() {}
    }, init || {});
}

/** `calculerNote` sur une évaluation du pack, devenue l'évaluation en cours. */
function calculer(e) {
    const ecran = {
        noteProduction1: elementDom(), niveauProduction1: elementDom(), criteresCopier: elementDom(),
        porteeNote1: elementDom(), noteRemise1: elementDom(), selectEchelle1: elementDom({ value: e.echelleId })
    };
    const document = {
        getElementById: (id) => ecran[id] || null,
        querySelector: () => null, querySelectorAll: () => [],
        createElement: () => elementDom(), addEventListener() {}, removeEventListener() {},
        body: elementDom(), documentElement: elementDom()
    };
    const criteres = {};
    (e.criteres || []).forEach((c) => { if (c && c.critereId && c.niveauSelectionne) criteres[c.critereId] = c.niveauSelectionne; });
    const ec = {
        grilleId: e.grilleId, echelleId: e.echelleId, criteres,
        donneesAlgorithmiques: JSON.parse(JSON.stringify(e.donneesAlgorithmiques || {})),
        pointsAnalytiques: JSON.parse(JSON.stringify(e.pointsAnalytiques || {})),
        plafondNoteCiblee: e.plafondNoteCiblee
    };
    const base = { grillesTemplates: PACK.grillesTemplates, echellesTemplates: PACK.echellesTemplates, pratiquesConfigurables: PACK.pratiquesConfigurables || [], evaluationsSauvegardees: [] };
    const win = { addEventListener() {}, removeEventListener() {} };
    chargerScript('js/evaluation-calcul.js', Object.assign({
        document, evaluationEnCours: ec,
        db: { getSync: (k, d) => (k in base ? JSON.parse(JSON.stringify(base[k])) : d) },
        cle: (k) => k, valeurNumeriqueDuNiveau
    }, notes), win);
    win.calculerNote();
    return {
        id: e.id,
        note: (typeof win.noteCalculeeCourante === 'number') ? win.noteCalculeeCourante : null,
        ecranNote: ecran.noteProduction1.textContent,
        ecranNiveau: ecran.niveauProduction1.textContent,
        copier: ecran.criteresCopier.textContent,
        couverte: win.porteeCalculeeCourante ? win.porteeCalculeeCourante.ponderationCouverte : null,
        incomplete: win.porteeCalculeeCourante ? win.porteeCalculeeCourante.incomplete : null
    };
}

/** 74,7 % ne touche pas le plancher de « M » (75) ; l'arrondi à l'entier d'avant donnait 75, donc « M ». */
const NIVEAUX_AU_DIXIEME = { EVAL_1763825379770: { note: '74,7\u00a0%', avant: 'M', apres: 'D' } };

describe('#1080 (3.114) · témoin : calculerNote rend la même note après la sortie du calcul', () => {
    const obtenu = PACK.evaluationsSauvegardees.map(calculer);

    if (process.env.ECRIRE_TEMOIN_1080 === '1') {
        writeFileSync(FICHIER, JSON.stringify(obtenu, null, 1) + '\n');
    }
    const reference = JSON.parse(readFileSync(FICHIER, 'utf8'));

    it('la référence couvre les 101 évaluations de la démo, et la plupart portent une note', () => {
        expect(reference.length).toBe(101);
        expect(reference.filter((r) => typeof r.note === 'number' && r.ecranNote !== '--').length).toBeGreaterThan(90);
        // Le plafond d'une reprise ciblée est dans le lot : il doit tenir à travers la sortie.
        expect(PACK.evaluationsSauvegardees.some((e) => e.plafondNoteCiblee)).toBe(true);
    });

    it('chaque note, chaque niveau, chaque ligne à copier et chaque portée sont ceux d\'avant', () => {
        // ↻ Le niveau au dixième (24 déc. 2026, demande n° 253, validé par Grégoire le 23 déc.) : UN niveau change, nommé
        // ici, et aucune note. La référence n'est pas régénérée : tout autre écart reste rouge.
        const attendu = reference.map((r) => {
            const change = NIVEAUX_AU_DIXIEME[r.id];
            if (!change) return r;
            expect([r.ecranNote, r.ecranNiveau]).toEqual([change.note, change.avant]);
            return Object.assign({}, r, { ecranNiveau: change.apres });
        });
        expect(obtenu).toEqual(attendu);
    });
});
