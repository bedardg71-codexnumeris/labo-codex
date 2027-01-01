import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';
import { avecDialogues } from './_helpers/dialogues-du-banc.js';

// =====================================================================
// #629, dernier point — LES CARTOUCHES SUIVENT UNE GRILLE DUPLIQUÉE (31 déc. 2026)
// =====================================================================
//
// Décision de Grégoire : « Les cartouches devraient suivre une grille ». Les trois gestes « Dupliquer » d'une
// grille (la fiche, le menu de la bibliothèque, « Dupliquer pour créer ma grille ») laissaient les cartouches
// derrière ; le partage et la reprise d'un autre trimestre les emportaient. Une seule fonction pour les trois,
// `emporterCartouchesDeGrille` (js/cartouches.js, propriétaire de `cartouches_<grilleId>`).
//
// A : le comportement de la fonction, sur un faux stockage qui clone à la lecture et à l'écriture.
// B : les cliquets de source : chacun des trois gestes l'appelle, après l'écriture de la copie.
// Le geste réel est jugé au navigateur : `integration/cartouches-suivent-la-grille-629.spec.js`.
// Source, pas stock : les grilles dupliquées avant ce lot ne reçoivent rien.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lireSource = (f) => readFileSync(path.join(racine, f), 'utf8');

const PREFIXE = 'a2032_';
const cloner = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

function fauxDb(refuser) {
    const disque = new Map();
    return {
        disque,
        async get(k, defaut = null) { return disque.has(k) ? cloner(disque.get(k)) : defaut; },
        getSync(k, defaut = null) { return disque.has(k) ? cloner(disque.get(k)) : defaut; },
        async set(k, v) { disque.set(k, cloner(v)); },
        setSync(k, v) { disque.set(k, cloner(v)); },
        async modifier(k, mutateur, defaut = null) {
            const r = await mutateur(disque.has(k) ? cloner(disque.get(k)) : defaut);
            if (r === undefined) return undefined;
            if (refuser && refuser(k)) return undefined;
            disque.set(k, cloner(r));
            return r;
        }
    };
}

function elementInerte() {
    return {
        innerHTML: '', textContent: '', value: '', style: {},
        classList: { add() {}, remove() {}, contains: () => false, toggle: () => false },
        dataset: {}, setAttribute() {}, getAttribute: () => null, appendChild() {}, insertAdjacentHTML() {}, remove() {},
        addEventListener() {}, removeEventListener() {}, querySelector: () => null, querySelectorAll: () => [], focus() {}, click() {}
    };
}

function monter(refuser) {
    const db = fauxDb(refuser);
    let n = 0;
    const win = chargerScript('js/cartouches.js', avecDialogues({
        db,
        cle: (k) => PREFIXE + k,
        echapperHtml: (t) => String(t == null ? '' : t),
        genererIdUnique: (p) => (p || 'CART_') + 'NEUF_' + (++n),
        nommerCopie: (nom) => String(nom) + ' (copie)',
        alert: () => {}, confirm: () => true, prompt: () => 'Copie',
        notifications: { succes() {}, erreur() {}, info() {}, avertissement() {} },
        document: {
            getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
            body: elementInerte(), createElement: () => elementInerte(), addEventListener() {}, removeEventListener() {}
        },
        BibliothequeUI: {
            obtenirAuteurActif: () => 'Enseignante fictive',
            forgerInspireDe: (s) => ({ nom: s.nom, sourceId: s.id }),
            repertoires: { rendre() {} }, filtrerParModeDemo: (l) => l, estItemDemo: () => false
        },
        MenuSelection: { rendre() {}, marquer() {} },
        obtenirIdentiteCCUtilisateur: () => 'banc',
        cartoucheActuel: null
    }));
    if (typeof win.emporterCartouchesDeGrille !== 'function') throw new Error('emporterCartouchesDeGrille absente du sandbox');
    return { db, win };
}

const SRC = 'GRILLE_SRC';
const COPIE = 'GRILLE_COPIE';
const CARTOUCHES = () => ([
    { id: 'CART_1', grilleId: SRC, nom: 'Cartouche fictive', echelleId: 'ECH_1', dansBibliotheque: true, isDemo: true, verrouille: true,
      auteur: 'Demo Labo Codex', idOriginal: 'CART_BIBLIO', auteurOriginal: 'Autrice fictive', metadata_cc: { licence: 'CC' },
      criteres: [{ id: 'CR_1', nom: 'Critère fictif' }], niveaux: [{ code: 'I' }, { code: 'M' }], commentaires: { CR_1_M: 'Texte fictif.' } },
    { id: 'CART_2', grilleId: SRC, nom: 'Cartouche retirée', echelleId: 'ECH_1', dansBibliotheque: false,
      criteres: [{ id: 'CR_1', nom: 'Critère fictif' }], niveaux: [{ code: 'I' }], commentaires: {} }
]);

async function semer(db, { copie = true, cartouches = CARTOUCHES() } = {}) {
    await db.set(PREFIXE + 'grillesTemplates', [{ id: SRC, nom: 'Grille' }].concat(copie ? [{ id: COPIE, nom: 'Grille (copie)' }] : []));
    if (cartouches) await db.set(PREFIXE + 'cartouches_' + SRC, cartouches);
}

describe('#629 · A — emporterCartouchesDeGrille', () => {
    it('A.a les cartouches de la source sont écrites sous la copie, devenues celles de l\'utilisateur', async () => {
        const { db, win } = monter();
        await semer(db);
        const avant = JSON.stringify(db.disque.get(PREFIXE + 'cartouches_' + SRC));

        expect(await win.emporterCartouchesDeGrille(SRC, COPIE)).toBe(2);

        const copies = db.disque.get(PREFIXE + 'cartouches_' + COPIE);
        expect(copies.map((c) => c.nom)).toEqual(['Cartouche fictive', 'Cartouche retirée']);
        copies.forEach((c) => {
            expect(c.id).toMatch(/^CART_NEUF_/);
            expect(c.grilleId).toBe(COPIE);
            expect(c.echelleId).toBe('ECH_1');
            expect(c.auteur).toBe('Enseignante fictive');
            expect(c.isDemo).toBe(false);
            expect(c.verrouille).toBe(false);
            expect('idOriginal' in c).toBe(false);
            expect('auteurOriginal' in c).toBe(false);
            expect('metadata_cc' in c).toBe(false);
        });
        expect(copies[0].inspireDe).toEqual({ nom: 'Cartouche fictive', sourceId: 'CART_1' });
        expect(copies[0].commentaires).toEqual({ CR_1_M: 'Texte fictif.' });
        expect(copies[0].criteres).toEqual([{ id: 'CR_1', nom: 'Critère fictif' }]);
        // Une cartouche retirée de la bibliothèque est copiée dans le même état.
        expect(copies.map((c) => c.dansBibliotheque)).toEqual([true, false]);
        // La source, octet pour octet.
        expect(JSON.stringify(db.disque.get(PREFIXE + 'cartouches_' + SRC))).toBe(avant);
    });

    it('A.b une grille sans cartouche n\'écrit aucune clé (liste absente ou vide)', async () => {
        for (const cartouches of [null, []]) {
            const { db, win } = monter();
            await semer(db, { cartouches });
            expect(await win.emporterCartouchesDeGrille(SRC, COPIE)).toBe(0);
            expect(db.disque.has(PREFIXE + 'cartouches_' + COPIE)).toBe(false);
        }
    });

    it('A.c rien ne s\'écrit si la copie de la grille n\'est pas en stockage (écriture refusée, trimestre clos)', async () => {
        const { db, win } = monter();
        await semer(db, { copie: false });
        expect(await win.emporterCartouchesDeGrille(SRC, COPIE)).toBe(0);
        expect(db.disque.has(PREFIXE + 'cartouches_' + COPIE)).toBe(false);
    });

    it('A.d une écriture refusée par la garde rend 0', async () => {
        const { db, win } = monter((k) => k === PREFIXE + 'cartouches_' + COPIE);
        await semer(db);
        expect(await win.emporterCartouchesDeGrille(SRC, COPIE)).toBe(0);
        expect(db.disque.has(PREFIXE + 'cartouches_' + COPIE)).toBe(false);
    });

    it('A.e une clé déjà remplie sous la copie n\'est pas écrasée ; même grille des deux côtés : rien', async () => {
        const { db, win } = monter();
        await semer(db);
        await db.set(PREFIXE + 'cartouches_' + COPIE, [{ id: 'CART_DEJA_LA', grilleId: COPIE, nom: 'Déjà là' }]);
        expect(await win.emporterCartouchesDeGrille(SRC, COPIE)).toBe(0);
        expect(db.disque.get(PREFIXE + 'cartouches_' + COPIE).map((c) => c.id)).toEqual(['CART_DEJA_LA']);
        expect(await win.emporterCartouchesDeGrille(SRC, SRC)).toBe(0);
        expect(db.disque.get(PREFIXE + 'cartouches_' + SRC).length).toBe(2);
    });

    it('A.f deux copies de suite : identifiants tous distincts ; vider l\'une laisse l\'autre et la source', async () => {
        const { db, win } = monter();
        await semer(db);
        const COPIE_2 = 'GRILLE_COPIE_2';
        await db.modifier(PREFIXE + 'grillesTemplates', (l) => l.concat([{ id: COPIE_2, nom: 'Grille (copie 2)' }]));
        await win.emporterCartouchesDeGrille(SRC, COPIE);
        await win.emporterCartouchesDeGrille(SRC, COPIE_2);
        const ids = [SRC, COPIE, COPIE_2].flatMap((g) => db.disque.get(PREFIXE + 'cartouches_' + g).map((c) => c.id));
        expect(new Set(ids).size).toBe(6);

        await db.modifier(PREFIXE + 'cartouches_' + COPIE, (l) => l.slice(1));
        expect(db.disque.get(PREFIXE + 'cartouches_' + COPIE).length).toBe(1);
        expect(db.disque.get(PREFIXE + 'cartouches_' + COPIE_2).length).toBe(2);
        expect(db.disque.get(PREFIXE + 'cartouches_' + SRC).length).toBe(2);
    });
});

describe('#629 · B — les trois gestes « Dupliquer » d\'une grille appellent la fonction commune', () => {
    const grilles = lireSource('js/grilles.js');
    const corps = (nom) => {
        const debut = grilles.indexOf('async function ' + nom + '(');
        expect(debut, nom + ' trouvée').toBeGreaterThan(-1);
        const fin = grilles.indexOf('\n}\n', debut);
        return grilles.slice(debut, fin);
    };

    it('B.a la fiche : après l\'écriture de la copie, avant le rendu', () => {
        const c = corps('dupliquerGrilleDepuisSidebar');
        const ecriture = c.indexOf('if (!copieCreee) return;');
        const appel = c.indexOf('emporterCartouchesDeLaCopie(id, copie.id)');
        expect(ecriture).toBeGreaterThan(-1);
        expect(appel).toBeGreaterThan(ecriture);
        expect(c.indexOf('afficherListeGrilles()')).toBeGreaterThan(appel);
    });

    it('B.b le menu de la bibliothèque et « Dupliquer pour créer ma grille » : par `apresEcriture`', () => {
        for (const nom of ['dupliquerGrilleBibliotheque', 'dupliquerEtEditerGrille']) {
            expect(corps(nom)).toContain('apresEcriture: (copie) => emporterCartouchesDeLaCopie(id, copie.id)');
        }
    });

    it('B.c les deux séquences communes appellent `apresEcriture` une fois la copie écrite', () => {
        const ui = lireSource('js/bibliotheque-ui.js');
        for (const nom of ['dupliquerEtEditerItem', 'dupliquerVersBibliotheque']) {
            const debut = ui.indexOf('BibliothequeUI.' + nom + ' = async function');
            const c = ui.slice(debut, ui.indexOf('\n    };', debut));
            const garde = c.indexOf('if (!copieCreee) return');
            const appel = c.indexOf('await d.apresEcriture(copieCreee)');
            expect(garde).toBeGreaterThan(-1);
            expect(appel).toBeGreaterThan(garde);
        }
    });

    it('B.d `dupliquerCartouche` et la fonction commune forgent la copie par la même fonction', () => {
        const cart = lireSource('js/cartouches.js');
        expect(cart.match(/forgerCopieCartouche\(/g).length).toBe(3);   // la définition et ses deux appels
        expect(cart.match(/^\s*delete \w+\.auteurOriginal;/gm).length).toBe(1);
    });
});
