/**
 * LE DIAGNOSTIC N'EST PLUS GARDÉ (23 déc. 2026)
 *
 * Décision de Grégoire (23 déc. 2026, 20 h 09 et 20 h 38), à la suite de la revue de la Loi 25
 * (plans de travail/REVUE-2026-12-23-inventaire-donnees-et-loi-25.md) : la catégorie et la sous-catégorie de
 * diagnostic sortent de la fenêtre « Informations confidentielles », et ce qui en était enregistré est effacé,
 * dans tous les trimestres, au démarrage et après l'ouverture d'un vieux codex.
 *
 * Trois essais de rupture sont notés « RUPTURE » : chacun a été vu rouge en défaisant la règle qu'il garde.
 * Noms fictifs.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');

/** Un faux stockage : IndexedDB (`idb`) et localStorage (`ls`), et le journal des écritures. */
function banc(idb = {}, ls = {}, { dialogues = true } = {}) {
    const ecrits = [];
    const annonces = [];
    const ecouteurs = [];
    const db = {
        keys: async () => Object.keys(idb),
        get: async (k, d = null) => (k in idb ? JSON.parse(JSON.stringify(idb[k])) : (k in ls ? JSON.parse(ls[k]) : d)),
        set: async (k, v) => { ecrits.push(k); idb[k] = JSON.parse(JSON.stringify(v)); return true; },
        getSync: (k, d = null) => (k in idb ? idb[k] : d)
    };
    const win = { addEventListener: (nom, f) => { if (nom === 'db-ready') ecouteurs.push(f); } };
    if (dialogues) win.uiDialogues = { informer: (o) => annonces.push(o) };
    const localStorage = new Proxy({}, { ownKeys: () => Object.keys(ls), getOwnPropertyDescriptor: (c, k) => (k in ls ? { enumerable: true, configurable: true, value: ls[k] } : undefined) });
    chargerScript('js/profil-etudiant-confidentiel.js', { db, localStorage, document: { addEventListener() {}, getElementById: () => null } }, win);
    return { win, idb, ecrits, annonces, dbPret: () => Promise.all(ecouteurs.map(f => f({}))) };
}

const FICHE = () => ({ epgc: true, categorie: 'apprentissage', sousCategorie: 'Dyslexie', defiFLS: true, notes: 'Note fictive' });

describe('le diagnostic retiré · la collection sans diagnostic (pure)', () => {
    const { sansDiagnostic, estCle, CHAMPS } = banc().win.ConfidentielSansDiagnostic;

    it('les deux champs partent, le reste de la fiche ne bouge pas, l\'entrée n\'est pas modifiée', () => {
        const entree = { '2000001': FICHE(), '2000002': { notes: 'Autre' } };
        const copie = JSON.parse(JSON.stringify(entree));
        const r = sansDiagnostic(entree);
        expect(r.valeur).toEqual({ '2000001': { epgc: true, defiFLS: true, notes: 'Note fictive' }, '2000002': { notes: 'Autre' } });
        expect([r.eleves, r.change]).toEqual([1, true]);
        expect(entree).toEqual(copie);
        expect([...CHAMPS]).toEqual(['categorie', 'sousCategorie']);
    });

    it('un champ vide part aussi, sans compter pour un diagnostic effacé ; une collection déjà nette ne change pas', () => {
        const vide = sansDiagnostic({ '2000001': { categorie: '', sousCategorie: '', notes: 'x' } });
        expect([vide.eleves, vide.change, vide.valeur]).toEqual([0, true, { '2000001': { notes: 'x' } }]);
        expect(sansDiagnostic({ '2000001': { notes: 'x' } }).change).toBe(false);
    });

    it('une valeur illisible est rendue telle quelle', () => {
        for (const v of [null, undefined, 'texte', [1, 2]]) expect(sansDiagnostic(v)).toEqual({ valeur: v, eleves: 0, change: false });
        expect(sansDiagnostic({ a: null, b: 'x' }).valeur).toEqual({ a: null, b: 'x' });
    });

    it('la clé : tout trimestre, la clé nue et la démonstration ; pas une clé voisine', () => {
        expect(['confidentielEtudiants', 'a2026_confidentielEtudiants', 'demo_h2027_confidentielEtudiants'].map(estCle)).toEqual([true, true, true]);
        expect(['confidentielEtudiantsX', 'a2026_groupeEtudiants', 'monconfidentielEtudiants', ''].map(estCle)).toEqual([false, false, false, false]);
    });
});

describe('le diagnostic retiré · l\'effacement de ce qui est enregistré', () => {
    it('RUPTURE · tous les trimestres sont nettoyés, clos compris, et le reste des fiches est gardé', async () => {
        const b = banc({
            a2026_confidentielEtudiants: { '2000001': FICHE(), '2000002': { notes: 'Autre' } },
            h2026_confidentielEtudiants: { '2000003': { categorie: 'organique', sousCategorie: 'Épilepsie' } },
            a2026_groupeEtudiants: [{ da: '2000001', categorie: 'A' }]
        });
        const bilan = await b.win.effacerDiagnosticsEnregistres();
        expect(bilan).toEqual({ cles: 2, eleves: 2 });
        expect(JSON.stringify(b.idb)).not.toMatch(/Dyslexie|Épilepsie|sousCategorie/);
        expect(b.idb.a2026_confidentielEtudiants['2000001']).toEqual({ epgc: true, defiFLS: true, notes: 'Note fictive' });
        expect(b.idb.a2026_groupeEtudiants).toEqual([{ da: '2000001', categorie: 'A' }]);   // une autre clé n'est pas touchée
    });

    it('une clé restée en localStorage seulement est atteinte aussi', async () => {
        const b = banc({}, { vieux_confidentielEtudiants: JSON.stringify({ '2000001': FICHE() }) });
        expect(await b.win.effacerDiagnosticsEnregistres()).toEqual({ cles: 1, eleves: 1 });
        expect(b.idb.vieux_confidentielEtudiants['2000001'].sousCategorie).toBeUndefined();
    });

    it('RUPTURE · rien à effacer : rien n\'est écrit, rien n\'est annoncé ; une seconde passe n\'écrit plus', async () => {
        const net = banc({ a2026_confidentielEtudiants: { '2000001': { notes: 'x' } } });
        expect(await net.win.effacerDiagnosticsEnregistres()).toEqual({ cles: 0, eleves: 0 });
        expect([net.ecrits, net.annonces]).toEqual([[], []]);

        const b = banc({ a2026_confidentielEtudiants: { '2000001': FICHE() } });
        await b.win.effacerDiagnosticsEnregistres();
        await b.win.effacerDiagnosticsEnregistres();
        expect([b.ecrits.length, b.annonces.length]).toEqual([1, 1]);
    });

    it('l\'annonce dit combien, et parle des fichiers déjà écrits ; sans fenêtre de dialogue, l\'effacement se fait quand même', async () => {
        const b = banc({ a_confidentielEtudiants: { '1': FICHE(), '2': FICHE() } });
        await b.win.effacerDiagnosticsEnregistres();
        expect(b.annonces[0].titre).toBe('Diagnostics effacés');
        expect(b.annonces[0].message).toMatch(/Celui de 2 étudiant·es vient d'être effacé/);
        expect(b.annonces[0].message).toMatch(/fichiers codex et les archives/);
        const { MOTS } = b.win.ConfidentielSansDiagnostic;
        expect(MOTS.message(1)).toMatch(/Celui d'un·e étudiant·e vient d'être effacé/);

        const muet = banc({ a_confidentielEtudiants: { '1': FICHE() } }, {}, { dialogues: false });
        expect(await muet.win.effacerDiagnosticsEnregistres()).toEqual({ cles: 1, eleves: 1 });
    });

    it('RUPTURE · l\'effacement repart à CHAQUE « db-ready » : un vieux codex ouvert plus tard est nettoyé', async () => {
        const b = banc({ a_confidentielEtudiants: { '1': { notes: 'x' } } });
        await b.dbPret();
        expect(b.ecrits).toEqual([]);
        b.idb.a_confidentielEtudiants = { '1': FICHE() };   // un vieux codex vient d'être ouvert ou fusionné
        await b.dbPret();
        expect(b.idb.a_confidentielEtudiants['1']).toEqual({ epgc: true, defiFLS: true, notes: 'Note fictive' });
        expect(lire('js/profil-etudiant-confidentiel.js')).toMatch(/auDbPret\(function \(\) \{ effacerDiagnosticsEnregistres\(\); \}, \{ once: false \}\)/);
    });
});

describe('le diagnostic retiré · la fenêtre et le code ne le portent plus', () => {
    const html = lire('index.html');
    const module_ = lire('js/profil-etudiant-confidentiel.js');

    it('la fenêtre n\'a plus ni catégorie ni sous-catégorie ; la case des services adaptés reste, en lecture', () => {
        expect(html).not.toMatch(/confidentiel-categorie|confidentiel-sous-categorie|confidentiel-services-details|mettreAJourSousCategories/);
        expect(html).not.toMatch(/Trouble de santé mentale|Trouble neurologique|Trouble organique/);
        expect(html).toMatch(/<input type="checkbox" id="confidentiel-services-adaptes" disabled>/);
    });

    it('le module ne lit ni n\'écrit plus le diagnostic, et n\'en garde aucune liste', () => {
        expect(module_).not.toMatch(/infos\.categorie|infos\.sousCategorie|SOUS_CATEGORIES_SERVICES|Dyslexie|Épilepsie|schizophrénie/);
        expect(module_).not.toMatch(/^\s*categorie:|^\s*sousCategorie:/m);
    });

    it('aucun autre module de l\'application ne lit ces champs', () => {
        const ailleurs = ['js/profil-etudiant-sections-affichage.js', 'js/codex-data.js', 'js/trimestres.js', 'js/reserve.js', 'js/rapport-bug.js']
            .filter(f => /sousCategorie/.test(lire(f)));
        expect(ailleurs).toEqual([]);
    });
});
