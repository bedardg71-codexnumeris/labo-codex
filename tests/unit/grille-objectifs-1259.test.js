// =======================================================================
// #1259, ÉTAPE 3 — « ÉVALUE L'OBJECTIF », LE PLI SOUS UN CRITÈRE DE GRILLE (1.287 LOT B, 23 DÉC. 2026)
// =======================================================================
// Consigne : plans de travail/CONSIGNE-2026-12-22-reperer-et-accompagner.md, B1. Ce banc charge le VRAI
// js/grille-objectifs.js avec la VRAIE règle des liens (js/pratiques/objectifs-des-criteres.js) et le VRAI lecteur des
// devis (js/devis-lecture.js). Le geste lui-même (écriture, question du premier lien) se joue dans l'application :
// tests/integration/ecrans-et-bilan-1259-1261.spec.js.
//   A. ce qui est offert : les blocs admis d'une carte, les éléments d'un devis, avec leur clé suivie ;
//   B. « Proposés d'après ton devis » : la ressemblance, et rien n'est coché d'avance ;
//   C. le pli : coché = lié ; ni carte ni devis = une phrase, pas de menu vide ; lien rompu = le dire ;
//   D. les textes entrent échappés.
// BREAK-TESTS (23 déc. 2026), chacun joué puis remis :
//   M1. le filtre `admis.indexOf(n.type) !== -1` retiré de `offrir`     → A1 et A3 rouges ;
//   M2. `ressemble` rend toujours `true`                                 → B1 et B2 rouges ;
//   M3. `rienAOffrir` forcé à `false`                                    → C2 rouge ;
//   M4. les avis de lien rompu retirés du rendu                          → C3, C4 et D1 rouges ;
//   M5. `esc(choix.etiquette)` → `choix.etiquette` dans la case          → D1 rouge ;
//   M6. `_cleSuivie` rend toujours la clé écrite (`cleObjectif`)         → C6 rouge.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');
const echapperHtml = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cleCritere = (nom) => String(nom).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '');

const win = { cleCritere };
new Function('window', lire('js/pratiques/objectifs-des-criteres.js'))(win);
new Function('window', lire('js/devis-lecture.js'))(win);
new Function('window', 'echapperHtml', 'document', 'db', 'cle', 'confirm', lire('js/grille-objectifs.js'))(win, echapperHtml, {}, {}, (k) => k, () => true);
const G = win.GrilleObjectifs, O = win.ObjectifsDesCriteres, L = win.devisLecture;

const CONTENUS = { carte_1: { noeuds: [
    { id: 'n1', type: 'lecon', titre: 'Leçon 1' },
    { id: 'n2', type: 'idee-maitresse', titre: 'Lire avec méthode' },
    { id: 'n3', type: 'competence', titre: 'Analyser des textes' },
    { id: 'n4', type: 'procedurale', titre: '' }
] } };
const RESERVE = L.ranger([], L.pourReserve({ numero: '4EF0', enonce: 'Analyser des textes littéraires', contexte: [], elements: [
    { texte: 'Reconnaître le propos du texte', criteres: ['Formulation personnelle et rigoureuse du propos'] },
    { texte: 'Rédiger une analyse littéraire', criteres: ['Respect des règles orthographiques', 'Structure cohérente du texte'] }
], activites: {} }), { idNeuf: 'D1', maintenant: '2026-12-23T00:00:00.000Z' });
const offre = () => G.offrir({ cartes: [{ id: 'carte_1', nom: 'Ma carte' }], contenus: CONTENUS, devis: RESERVE });
const contexte = (criteres, vide) => ({
    grilleId: 'G1',
    offre: vide ? { cartes: [], devis: [] } : offre(),
    correspondance: O.creer({ grilles: [{ id: 'G1', criteres }], cartes: CONTENUS, devis: RESERVE, cleDe: cleCritere })
});

describe('A · ce qui est offert', () => {
    it('A1 · d\'une carte : les blocs admis seulement, la compétence d\'abord, chacun avec sa clé suivie', () => {
        const g = offre().cartes;
        expect(g).toHaveLength(1);
        expect(g[0].titre).toBe('Carte « Ma carte »');
        expect(g[0].choix.map((c) => [c.type, c.etiquette, c.cle])).toEqual([
            ['competence', 'Analyser des textes', 'OBJ:carte:carte_1:n3'],
            ['idee-maitresse', 'Lire avec méthode', 'OBJ:carte:carte_1:n2'],
            ['procedurale', 'Sans titre', 'OBJ:carte:carte_1:n4']
        ]);
    });
    it('A2 · d\'un devis rangé : ses éléments, par leur identifiant stable', () => {
        const g = offre().devis;
        expect(g[0].titre).toBe('Devis 4EF0');
        expect(g[0].choix.map((c) => c.etiquette)).toEqual(['Reconnaître le propos du texte', 'Rédiger une analyse littéraire']);
        g[0].choix.forEach((c) => {
            expect(c.lien.source).toBe('devis');
            expect(c.lien.elementId).toMatch(/^EL_/);
            expect(c.cle).toBe('OBJ:devis:4EF0:' + c.lien.elementId);
        });
    });
    it('A3 · une carte sans bloc admis, un devis sans élément : aucun groupe vide', () => {
        const o = G.offrir({ cartes: [{ id: 'c', nom: 'Vide' }], contenus: { c: { noeuds: [{ id: 'x', type: 'lecon', titre: 'L' }] } }, devis: [{ code: 'X', elements: [] }] });
        expect(o).toEqual({ cartes: [], devis: [] });
    });
});

describe('A bis · les cartes du cours', () => {
    // RÉGRESSION TROUVÉE À L'ÉCRAN (23 déc. 2026) : la première écriture appelait `idsCartesDuCours`, qui vit dans la
    // fermeture de planification-carte.js ; dans l'application, le pli n'offrait donc aucune carte.
    it('A4 · les cartes du cours ; à défaut, celles sans cours ; jamais celles d\'un autre cours', () => {
        const fiches = [{ id: 'a', coursId: 'C1' }, { id: 'b' }, { id: 'c', coursId: 'C2' }];
        expect(G.cartesDuCours(fiches, 'C1')).toEqual(['a']);
        expect(G.cartesDuCours(fiches, 'C3')).toEqual(['b']);
        expect(G.cartesDuCours(fiches, null)).toEqual(['b']);
        expect(G.cartesDuCours(null, 'C1')).toEqual([]);
    });
    it('A5 · le module ne compte sur aucune fonction de la fermeture de la carte', () => {
        expect(lire('js/grille-objectifs.js')).not.toMatch(/typeof idsCartesDuCours/);
    });
});

describe('B · « Proposés d\'après ton devis »', () => {
    it('B1 · un critère de performance qui partage un mot porteur avec le nom du critère', () => {
        expect(G.ressemble('Structure', 'Structure cohérente du texte')).toBe(true);
        expect(G.ressemble('Français écrit', 'Respect des règles orthographiques')).toBe(false);
        expect(G.ressemble('Cohérence', 'Structure cohérente du texte')).toBe(true);
        expect(G.ressemble('', 'Structure cohérente du texte')).toBe(false);
        expect(G.ressemble('Le sens', 'Sens du texte')).toBe(true);
        expect(G.ressemble('Avec', 'Avec rigueur')).toBe(false);   // un mot vide ne rapproche rien
    });
    it('B2 · la proposition nomme l\'élément, une fois ; sans ressemblance, rien', () => {
        expect(G.proposer('Structure', offre().devis).map((c) => c.etiquette)).toEqual(['Rédiger une analyse littéraire']);
        expect(G.proposer('Nuance', offre().devis)).toEqual([]);
    });
    it('B3 · rien n\'est coché d\'avance', () => {
        const critere = { id: 'c1', nom: 'Structure' };
        const html = G.html(critere, 0, contexte([critere]));
        expect(html).toContain(G.MOTS.proposes);
        expect(html).not.toMatch(/<input type="checkbox" checked/);
        expect(html).toContain('aucun pour l’instant');
    });
});

describe('C · le pli', () => {
    it('C1 · un critère relié : sa case est cochée, et le résumé nomme l\'objectif à son titre du jour', () => {
        const critere = { id: 'c1', nom: 'Rigueur', objectifs: [{ source: 'carte', carteId: 'carte_1', noeudId: 'n2', texte: 'Ancien titre' }] };
        const html = G.html(critere, 2, contexte([critere]));
        expect((html.match(/<input type="checkbox" checked/g) || []).length).toBe(1);
        expect(html).toMatch(/checked data-on-change="basculerObjectifCritereHandler" data-cible="G1" data-critere-index="2" data-source="carte" data-a="carte_1" data-b="n2"/);
        expect(html).toContain('<span class="go-resume">Lire avec méthode</span>');
        expect(html).not.toContain('data-go-rompu');
    });
    it('C2 · ni carte ni devis : une phrase qui dit où en créer, aucune case', () => {
        const critere = { id: 'c1', nom: 'Rigueur' };
        const html = G.html(critere, 0, contexte([critere], true));
        expect(html).toContain('data-go-rien');
        expect(html).toContain(G.MOTS.rien);
        expect(html).not.toContain('<input');
    });
    it('C3 · un lien rompu : la phrase le dit, le pli est ouvert, un bouton le retire', () => {
        const critere = { id: 'c1', nom: 'Rigueur', objectifs: [{ source: 'carte', carteId: 'carte_1', noeudId: 'parti', texte: 'Objectif supprimé' }] };
        const html = G.html(critere, 1, contexte([critere]));
        expect(html).toContain('L’objectif « Objectif supprimé » n’existe plus. Ce critère est suivi par son nom.');
        expect(html).toMatch(/<details class="go-objectifs"[^>]* open>/);
        expect(html).toContain('data-action="retirerLienRompuCritere" data-param="G1" data-param2="1" data-param3="OBJ:carte:carte_1:parti"');
        expect(html).not.toMatch(/<input type="checkbox" checked/);
    });
    it('C4 · à moitié rompu : le critère suit l\'objectif qui reste, et la phrase ne dit pas « suivi par son nom »', () => {
        const critere = { id: 'c1', nom: 'Rigueur', objectifs: [
            { source: 'carte', carteId: 'carte_1', noeudId: 'parti', texte: 'Objectif supprimé' },
            { source: 'carte', carteId: 'carte_1', noeudId: 'n3', texte: 'Analyser des textes' }] };
        const html = G.html(critere, 0, contexte([critere]));
        expect(html).toContain('L’objectif « Objectif supprimé » n’existe plus.');
        expect(html).not.toContain('Ce critère est suivi par son nom.');
        expect((html.match(/<input type="checkbox" checked/g) || []).length).toBe(1);
    });
    it('C6 · un lien vers un devis retrouvé par son libellé (identifiant d\'ailleurs) : sa case est cochée, une seule', () => {
        const el = offre().devis[0].choix[0];
        const critere = { id: 'c1', nom: 'Propos', objectifs: [{ source: 'devis', codeDevis: '4EF0', elementId: 'EL_VENU_D_AILLEURS', texte: el.etiquette }] };
        const ctx = contexte([critere]);
        expect(ctx.correspondance.objectifDuLien(critere.objectifs[0]), 'le lot A retrouve le lien par son libellé').toBeTruthy();
        const html = G.html(critere, 0, ctx);
        expect(html).not.toContain('data-go-rompu');
        const cochees = html.match(/<input type="checkbox" checked[^>]*>/g) || [];
        expect(cochees.length).toBeGreaterThan(0);
        cochees.forEach((c) => expect(c).toContain(`data-b="${el.lien.elementId}"`));
    });
    it('C5 · sans contexte (module absent) : rien', () => {
        expect(G.html({ nom: 'Rigueur' }, 0, null)).toBe('');
    });
});

describe('D · sécurité', () => {
    it('D1 · le titre d\'un bloc et le texte d\'un lien entrent échappés', () => {
        const contenus = { carte_1: { noeuds: [{ id: 'n9', type: 'competence', titre: '"><img src=x onerror=1>' }] } };
        const critere = { id: 'c1', nom: 'Rigueur', objectifs: [{ source: 'carte', carteId: 'carte_1', noeudId: 'parti', texte: '<script>x</script>' }] };
        const ctx = { grilleId: 'G1', offre: G.offrir({ cartes: [{ id: 'carte_1', nom: '<b>Carte</b>' }], contenus, devis: [] }),
            correspondance: O.creer({ grilles: [{ id: 'G1', criteres: [critere] }], cartes: contenus, devis: [], cleDe: cleCritere }) };
        const html = G.html(critere, 0, ctx);
        expect(html).not.toContain('<img');
        expect(html).not.toContain('<script>');
        expect(html).not.toContain('<b>Carte</b>');
        expect(html).toContain('&lt;script&gt;x&lt;/script&gt;');
    });
});
