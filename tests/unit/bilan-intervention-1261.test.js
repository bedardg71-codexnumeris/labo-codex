// =======================================================================
// #1261 ET #1259 (ÉTAPE 4) — LE BILAN D'UNE INTERVENTION, 1.287 LOT B (23 DÉC. 2026)
// =======================================================================
// Consigne : plans de travail/CONSIGNE-2026-12-22-reperer-et-accompagner.md, B2 et B3. Le module est pur
// (js/interventions-bilan.js) : ce banc lui donne des lectures et lit ce qu'il compte et ce qu'il rend.
//   A. la lecture d'une personne : `null` n'est pas 0 (#743, lot N1b) ; les objectifs à côté des critères ;
//   B. le groupe : la moyenne de ceux qui ont une valeur, leur nombre, AUCUN DA ;
//   C. les lignes : critères et objectifs ciblés, puis Assiduité et Complétion ; deux temps seulement ;
//   D. le stock : un « avant » d'avant ce lot n'est pas complété, un tiret et la phrase ;
//   E. sans autre étudiant : aucune colonne du groupe ; sur un service : le tableau d'avant ;
//   F. le rendu : tout est échappé.
// BREAK-TESTS (23 déc. 2026), chacun joué puis remis :
//   M1. `estNombre(indices.A) ? indices.A : null` → `indices.A || 0` (lecture)            → A1 rouge ;
//   M2. `paires.length ? paires : couples` → `couples` (calculer)                          → C2 rouge ;
//   M3. `stock` ne regarde plus ni la clé `A` des « avant » ni le groupe figé (toujours faux) → D1 rouge ;
//   M4. `avecGroupe = complet || (…)` au lieu de `complet && (…)`                          → E1 rouge ;
//   M5. `esc(l.nom)` → `l.nom` (html)                                                      → F1 rouge ;
//   M6. `d === 0 ? MOTS.zero :` retiré de `signe`                                          → F4 rouge.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const win = {};
new Function('window', readFileSync(path.join(RACINE, 'js/interventions-bilan.js'), 'utf8'))(win);
const B = win.BilanIntervention;

const OBJ = 'OBJ:carte:carte_1:n2';
const estCleObjectif = (k) => typeof k === 'string' && k.indexOf('OBJ:') === 0;
const cleDe = (nom) => String(nom).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '');
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rendu = (bilan, complet = true) => B.html(bilan, { esc, pourcentage: (n) => n + ' %', points: (n) => n + ' pts', lettre: () => 'D', complet });
const lecture = (A, C, criteres, objectifs) => ({ A, C, criteres: criteres || {}, objectifs: objectifs || {} });

describe('A · la lecture d\'une personne', () => {
    it('A1 · un indice inconnu reste `null`, jamais 0', () => {
        const l = B.lecture({ indices: { A: null, C: null, P: 0, noteConstructible: false }, parNom: null, suivies: null, estCleObjectif });
        expect(l).toEqual({ A: null, C: null, criteres: {}, objectifs: {} });
    });
    it('A2 · les objectifs suivis se rangent à côté des critères lus par leur nom', () => {
        const l = B.lecture({ indices: { A: 90, C: 50 }, parNom: { rigueur: 0.5, nuance: null }, suivies: { structure: 0.8, [OBJ]: 0.4 }, estCleObjectif });
        expect(l).toEqual({ A: 90, C: 50, criteres: { rigueur: 0.5 }, objectifs: { [OBJ]: 0.4 } });
    });
    it('A3 · l\'« avant » d\'une personne : P non constructible s\'écrit `null` (#777), A et C figés', () => {
        const a = B.avantDeLaPersonne({ indices: { A: 80, C: null, P: 0, noteConstructible: false }, parNom: { rigueur: 0.5 }, suivies: null, estCleObjectif });
        expect(a).toEqual({ P: null, A: 80, C: null, criteres: { rigueur: 0.5 }, objectifs: {} });
    });
});

describe('B · le groupe', () => {
    it('B1 · la moyenne de ceux qui ont une valeur, leur nombre, et aucun DA', () => {
        const g = B.groupe([lecture(100, 80, { rigueur: 0.6 }), lecture(null, 60, { rigueur: 0.8 }, { [OBJ]: 0.5 }), lecture(50, null, {})]);
        expect(g.n).toBe(3);
        expect(g.A).toEqual({ moyenne: 75, n: 2 });
        expect(g.C).toEqual({ moyenne: 70, n: 2 });
        expect(g.criteres.rigueur.n).toBe(2);
        expect(g.criteres.rigueur.moyenne).toBeCloseTo(0.7, 10);
        expect(g.objectifs[OBJ]).toEqual({ moyenne: 0.5, n: 1 });
        expect(Object.keys(g).sort()).toEqual(['A', 'C', 'criteres', 'n', 'objectifs']);
    });
    it('B2 · aucun autre étudiant : n = 0, aucune moyenne inventée', () => {
        expect(B.groupe([])).toEqual({ n: 0, A: null, C: null, criteres: {}, objectifs: {} });
    });
});

const intervention = (plus) => Object.assign({
    etudiants: ['D1', 'D2'],
    criteresCibles: ['Rigueur'],
    objectifsCibles: [{ cle: OBJ, libelle: 'Lire avec méthode' }],
    snapshotAvant: {
        D1: { P: 60, A: 80, C: 50, criteres: { rigueur: 0.4 }, objectifs: { [OBJ]: 0.3 } },
        D2: { P: 70, A: 60, C: null, criteres: { rigueur: 0.6 }, objectifs: {} }
    },
    avantGroupe: { n: 3, A: { moyenne: 90, n: 3 }, C: { moyenne: 80, n: 2 }, criteres: { rigueur: { moyenne: 0.7, n: 3 } }, objectifs: { [OBJ]: { moyenne: 0.6, n: 2 } } }
}, plus || {});
const apres = { D1: lecture(90, 70, { rigueur: 0.6 }, { [OBJ]: 0.5 }), D2: lecture(80, 90, { rigueur: 0.8 }, { [OBJ]: 0.9 }) };
const groupeApres = { n: 3, A: { moyenne: 92, n: 3 }, C: { moyenne: 85, n: 3 }, criteres: { rigueur: { moyenne: 0.72, n: 3 } }, objectifs: { [OBJ]: { moyenne: 0.65, n: 3 } } };
const calculer = (i, plus) => B.calculer(Object.assign({ intervention: i, cleDe, apresDe: (da) => apres[da] || null, groupeApres, complet: true }, plus || {}));
const ligne = (bilan, cle) => bilan.lignes.find((l) => l.cle === cle);

describe('C · les lignes', () => {
    it('C1 · critères ciblés, objectifs ciblés, puis Assiduité et Complétion, dans cet ordre', () => {
        const b = calculer(intervention());
        expect(b.lignes.map((l) => [l.type, l.nom])).toEqual([['critere', 'Rigueur'], ['objectif', 'Lire avec méthode'], ['indice', 'Assiduité'], ['indice', 'Complétion']]);
        expect(ligne(b, 'rigueur')).toMatchObject({ avant: 50, apres: 70, evolution: 20, compares: 2, ecartAvant: -20, ecartApres: -2 });
        expect(ligne(b, 'A')).toMatchObject({ avant: 70, apres: 85, evolution: 15, ecartAvant: -20, ecartApres: -7 });
        expect(b.stock).toBe(false);
        expect(b.avecGroupe).toBe(true);
    });
    it('C2 · une ligne ne compare que les personnes qui ont les deux temps', () => {
        const b = calculer(intervention());
        // L'objectif : D1 seul a un « avant » (0,3) ; D2 (0,9 après) n'entre pas dans la comparaison.
        expect(ligne(b, OBJ)).toMatchObject({ avant: 30, apres: 50, evolution: 20, compares: 1, participants: 2 });
        // La complétion : D2 n'avait pas de C connu (`null`) ; seule D1 se compare (50 → 70), jamais (50 + 0) / 2.
        expect(ligne(b, 'C')).toMatchObject({ avant: 50, apres: 70, evolution: 20, compares: 1 });
        expect(rendu(b)).toContain('1 sur 2');
    });
    it('C3 · personne n\'a les deux temps : la ligne montre ce qui existe, sans évolution', () => {
        const i = intervention({ snapshotAvant: { D1: { P: 1, A: 80, C: 50, criteres: {}, objectifs: {} } }, objectifsCibles: [] });
        const b = calculer(i);
        expect(ligne(b, 'rigueur')).toMatchObject({ avant: null, apres: 70, evolution: null, compares: 0 });
    });
    it('C4 · un critère ciblé sans aucune valeur n\'a pas de ligne ; Assiduité et Complétion en ont toujours une', () => {
        const b = calculer(intervention({ criteresCibles: ['Inconnu'], objectifsCibles: [] }));
        expect(b.lignes.map((l) => l.cle)).toEqual(['A', 'C']);
    });
    it('C5 · le stock par nom (#553) passe par le lecteur tolérant reçu', () => {
        const i = intervention({ criteresCibles: ['Français écrit'], objectifsCibles: [], snapshotAvant: { D1: { P: 1, criteres: { francais: 0.4 } } }, etudiants: ['D1'] });
        const b = B.calculer({ intervention: i, cleDe, apresDe: () => lecture(null, null, { francaisecrit: 0.7 }), complet: false,
            lireCritereAvant: (snap, k) => (snap && typeof snap[k] === 'number' ? snap[k] : (k === 'francaisecrit' && snap ? snap.francais : null)) });
        expect(ligne(b, 'francaisecrit')).toMatchObject({ avant: 40, apres: 70, evolution: 30 });
    });
});

describe('D · le stock n\'est pas complété', () => {
    it('D1 · un « avant » d\'avant ce lot : tiret pour A, C et le groupe d\'avant, et la phrase', () => {
        const i = intervention({ snapshotAvant: { D1: { P: 60, criteres: { rigueur: 0.4 } }, D2: { P: 70, criteres: { rigueur: 0.6 } } }, avantGroupe: undefined, objectifsCibles: [] });
        const b = calculer(i);
        expect(b.stock).toBe(true);
        expect(ligne(b, 'A')).toMatchObject({ avant: null, apres: 85, evolution: null, ecartAvant: null, groupeAvant: null });
        expect(ligne(b, 'rigueur')).toMatchObject({ avant: 50, apres: 70, evolution: 20, ecartAvant: null, ecartApres: -2 });
        const html = rendu(b);
        expect(html).toContain('data-bilan-stock');
        expect(html).toContain(B.MOTS.stock);
        expect(B.MOTS.stock).toBe('Cette intervention a commencé avant que Luciole garde ces données.');
    });
    it('D2 · des « avant » complets et un groupe figé : pas de phrase', () => {
        expect(rendu(calculer(intervention()))).not.toContain('data-bilan-stock');
    });
});

describe('E · le groupe absent, le service', () => {
    it('E1 · aucun autre étudiant, ni avant ni maintenant : aucune colonne du groupe, aucun 0', () => {
        const vide = { n: 0, A: null, C: null, criteres: {}, objectifs: {} };
        const b = calculer(intervention({ avantGroupe: vide }), { groupeApres: vide });
        expect(b.avecGroupe).toBe(false);
        const html = rendu(b);
        expect(html).not.toContain(B.MOTS.colEcartAvant);
        expect(html).not.toContain('groupe :');
        expect((html.match(/<th scope="col"/g) || []).length).toBe(4);
    });
    it('E2 · sur un service : les critères seuls, quatre colonnes, ni Assiduité ni phrase de remontée', () => {
        const b = calculer(intervention({ objectifsCibles: [] }), { complet: false });
        expect(b.lignes.map((l) => l.cle)).toEqual(['rigueur']);
        const html = rendu(b, false);
        expect(html).toContain('>Critère</th>');
        expect(html).not.toContain(B.MOTS.assiduite);
        expect(html).not.toContain(B.MOTS.remontee);
        expect(html).toContain('D 50 %');
    });
    it('E3 · dans un cours : la phrase de la remontée, celle du parcours', () => {
        expect(rendu(calculer(intervention()))).toContain('Une remontée n’est qu’un signe : qui part du plus bas remonte souvent un peu, même sans intervention.');
    });
});

describe('F · le rendu', () => {
    it('F1 · le libellé d\'un objectif est échappé', () => {
        const b = calculer(intervention({ objectifsCibles: [{ cle: OBJ, libelle: '<img src=x onerror=1>' }] }));
        const html = rendu(b);
        expect(html).not.toContain('<img');
        expect(html).toContain('&lt;img src=x onerror=1&gt;');
    });
    it('F2 · une baisse se lit avec un vrai signe moins et sa flèche', () => {
        const b = calculer(intervention(), { apresDe: () => lecture(10, 10, { rigueur: 0.1 }, { [OBJ]: 0.1 }) });
        expect(rendu(b)).toContain('−40 pts ↘');
    });
    it('F4 · rien n\'a bougé : « 0 pt », sans signe, avec la flèche à plat (validé par Grégoire, 23 déc. 2026)', () => {
        const fige = { D1: lecture(80, 50, { rigueur: 0.4 }, { [OBJ]: 0.3 }), D2: lecture(60, 70, { rigueur: 0.6 }, {}) };
        const html = rendu(calculer(intervention({ objectifsCibles: [] }), { apresDe: (da) => fige[da] }));
        expect(html).toContain('0\u00a0pt →');
        expect(html).not.toContain('+0');
        expect(html).not.toContain('−0');
    });
    it('F3 · sans aucune ligne : rien', () => {
        expect(B.html({ lignes: [] }, {})).toBe('');
    });
});
