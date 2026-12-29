// #1077 et #1019 (22 déc. 2026, 1.286) — les fichiers d'un trimestre supprimé (js/fichiers-restes.js).
//
// Ici : la règle (fonctions pures), les gardes de la recherche et le recalcul au retrait, sur une base
// doublée. Le geste entier, sur la vraie page et la vraie IndexedDB (deux trimestres, un id partagé, une
// démo installée), est jugé par tests/integration/fichiers-restes-1077.spec.js.
//
// La règle de ce qu'une liste désigne est celle du codex : ce banc charge le VRAI js/codex.js et la passe
// telle quelle, pour qu'une dérive entre les deux fichiers rougisse ici.

import { describe, it, expect, beforeEach } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';
import { chargerCodex } from './_helpers/charger-codex.js';

const Codex = chargerCodex().Codex;

const HEURE = 60 * 60 * 1000;
const MAINTENANT = Date.parse('2026-12-22T12:00:00Z');
const ilYA = (ms) => new Date(MAINTENANT - ms).toISOString();

let cles;        // clé → valeur (le magasin clé-valeur)
let fichiers;    // id → { id, dateStored, blob }
let journal;     // ce qui a été retiré
let pannes;      // { lecture: clé, liste: bool, suppression: id }
let demo;
let win;

function monter() {
    cles = new Map();
    fichiers = new Map();
    journal = { fichiers: [], cles: [] };
    pannes = {};
    demo = false;
    const db = {
        ready: true, useIndexedDB: true, db: {},
        flush: async () => {},
        keys: async () => (pannes.liste ? [] : Array.from(cles.keys())),
        keysSync: () => (pannes.liste ? [] : Array.from(cles.keys())),
        // Comme le vrai `db.get` : une lecture en échec rend la valeur de repli, sans lever.
        get: async (k, def = null) => (pannes.lecture === k || !cles.has(k) ? def : cles.get(k)),
        remove: async (k) => { journal.cles.push(k); cles.delete(k); },
        listBlobIds: async () => Array.from(fichiers.keys()),
        getBlob: async (id) => fichiers.get(id) || null,
        deleteBlob: async (id) => {
            if (pannes.suppression === id) throw new Error('suppression refusée (banc)');
            journal.fichiers.push(id);
            fichiers.delete(id);
        }
    };
    win = chargerScript('js/fichiers-restes.js', { db, Codex, estEnModeDemo: () => demo });
    win.db = db;
    win.Codex = Codex;
    win.estEnModeDemo = () => demo;
    return win.FichiersRestes;
}

const fichier = (id, age = 48 * HEURE, octets = 1000) => fichiers.set(id, { id, dateStored: ilYA(age), blob: { size: octets } });

describe('#1077 · la suppression d\'un trimestre : seuls ses fichiers propres partent (fonction pure)', () => {
    const DONNEES = {
        // le trimestre qu'on supprime : un fichier dans chaque liste, et un id partagé
        a2024_fichiersTravaux: [{ id: 'FT_A' }, { id: 'FT_PARTAGE' }],
        a2024_corbeilleFichiers: [{ id: 'FT_A_CORB' }, { id: 'FT_DEMO_AUSSI' }],
        a2024_fichiersModelisation: [{ id: 'MOD_A' }],
        // un autre trimestre
        h2026_fichiersTravaux: [{ id: 'FT_H' }, { id: 'FT_PARTAGE' }],
        h2026_corbeilleFichiers: [{ id: 'FT_H_CORB' }],
        h2026_fichiersModelisation: [{ id: 'MOD_H' }],
        // la démo installée : ses listes, et ses annotations (par `fichierId`)
        demo_fichiersTravaux: [{ id: 'FT_DEMO' }],
        demo_corbeilleFichiers: [{ id: 'FT_DEMO_AUSSI' }],
        demo_annotationsTravaux: [{ fichierId: 'MOD_ANNOTE_PAR_LA_DEMO' }]
    };
    const CLES_A2024 = ['a2024_fichiersTravaux', 'a2024_corbeilleFichiers', 'a2024_fichiersModelisation', 'a2024_groupeEtudiants'];

    it('les trois listes du trimestre donnent leurs fichiers ; l\'id d\'un autre trimestre et celui de la démo restent', () => {
        const F = monter();
        const plan = F.planifierSuppression(Codex, DONNEES, CLES_A2024);
        expect(plan.aRetirer.sort()).toEqual(['FT_A', 'FT_A_CORB', 'MOD_A']);
        expect(plan.gardes.sort()).toEqual(['FT_DEMO_AUSSI', 'FT_PARTAGE']);
    });

    it('un fichier que seules les annotations de la démo désignent reste aussi', () => {
        const F = monter();
        const donnees = Object.assign({}, DONNEES, { a2024_fichiersModelisation: [{ id: 'MOD_A' }, { id: 'MOD_ANNOTE_PAR_LA_DEMO' }] });
        const plan = F.planifierSuppression(Codex, donnees, CLES_A2024);
        expect(plan.aRetirer).not.toContain('MOD_ANNOTE_PAR_LA_DEMO');
        expect(plan.gardes).toContain('MOD_ANNOTE_PAR_LA_DEMO');
    });

    it('aucun fichier d\'un autre trimestre n\'est jamais à retirer', () => {
        const F = monter();
        const plan = F.planifierSuppression(Codex, DONNEES, CLES_A2024);
        ['FT_H', 'FT_H_CORB', 'MOD_H', 'FT_DEMO'].forEach((id) => expect(plan.aRetirer).not.toContain(id));
    });

    it('la règle est celle du codex : la constante partagée nomme les trois listes', () => {
        expect(Codex.LISTES_DE_FICHIERS).toEqual(['fichiersTravaux', 'corbeilleFichiers', 'fichiersModelisation', 'imagesTableauBlanc', 'imagesTableauxBibliotheque']);
        expect(Object.keys(Codex.idsReferencesParLesListes({ x2020_fichiersTravaux: [{ id: 'Z' }], autre: [{ id: 'NON' }] }))).toEqual(['Z']);
    });
});

describe('#1077 · le relevé avant la suppression et le retrait après', () => {
    beforeEach(() => { monter(); });

    it('relève les fichiers propres au trimestre, sans rien modifier', async () => {
        const F = win.FichiersRestes;
        cles.set('a2024_fichiersTravaux', [{ id: 'FT_A' }, { id: 'FT_PARTAGE' }]);
        cles.set('h2026_fichiersTravaux', [{ id: 'FT_PARTAGE' }]);
        const r = await F.releverPourSuppression(['a2024_fichiersTravaux']);
        expect(r).toEqual({ aRetirer: ['FT_A'], gardes: ['FT_PARTAGE'], nonVerifie: false });
        expect(journal).toEqual({ fichiers: [], cles: [] });
    });

    it('une liste qui ne se lit pas : aucun fichier relevé, et le relevé le dit (rien en silence)', async () => {
        const F = win.FichiersRestes;
        cles.set('a2024_fichiersTravaux', [{ id: 'FT_A' }]);
        cles.set('h2026_fichiersTravaux', [{ id: 'FT_A' }]);   // FT_A est aussi à l'autre trimestre
        pannes.lecture = 'h2026_fichiersTravaux';
        expect(await F.releverPourSuppression(['a2024_fichiersTravaux'])).toEqual({ aRetirer: [], gardes: [], nonVerifie: true });
    });

    it('sans la règle du codex : aucun fichier relevé, et le relevé le dit', async () => {
        win.Codex = undefined;
        cles.set('a2024_fichiersTravaux', [{ id: 'FT_A' }]);
        expect((await win.FichiersRestes.releverPourSuppression(['a2024_fichiersTravaux'])).nonVerifie).toBe(true);
    });

    it('après : le fichier puis sa vignette ; un fichier qui résiste est compté, garde sa vignette, et n\'arrête pas les autres', async () => {
        const F = win.FichiersRestes;
        ['FT_1', 'FT_2', 'FT_3'].forEach((id) => { fichier(id); cles.set('thumbnail_' + id, 'data:image/png;base64,AAAA'); });
        pannes.suppression = 'FT_2';
        const bilan = await F.retirerApresSuppression(['FT_1', 'FT_2', 'FT_3']);
        expect(bilan).toEqual({ retires: 2, echecs: ['FT_2'] });
        expect(journal.fichiers).toEqual(['FT_1', 'FT_3']);
        expect(journal.cles).toEqual(['thumbnail_FT_1', 'thumbnail_FT_3']);
        expect(cles.has('thumbnail_FT_2')).toBe(true);
    });

    it('le message d\'un fichier qui a résisté nomme l\'endroit où le retrouver', () => {
        const F = win.FichiersRestes;
        expect(F.direLesEchecs(0)).toBe('');
        expect(F.direLesEchecs(1)).toBe('1 fichier n’a pas pu être retiré : Réglages › Données › Maintenance › « Fichiers restés d’un trimestre supprimé » le retrouve.');
        expect(F.direLesEchecs(3)).toContain('3 fichiers n’ont pas pu être retirés');
    });
});

describe('#1077 · la recherche des fichiers restés (le stock)', () => {
    beforeEach(() => { monter(); cles.set('trimestres', [{ id: 'h2026' }]); });

    it('trouve ce que plus rien ne désigne, dit le nombre et la taille, et ne modifie rien', async () => {
        const F = win.FichiersRestes;
        cles.set('h2026_fichiersTravaux', [{ id: 'FT_VIVANT' }]);
        cles.set('demo_annotationsTravaux', [{ fichierId: 'FT_DEMO_ANNOTE' }]);
        fichier('FT_VIVANT'); fichier('FT_DEMO_ANNOTE'); fichier('FT_RESTE_1', 48 * HEURE, 2 * 1024 * 1024); fichier('FT_RESTE_2', 72 * HEURE, 1024 * 1024);
        const res = await F.chercher();
        expect(res.restes.map((f) => f.id).sort()).toEqual(['FT_RESTE_1', 'FT_RESTE_2']);
        expect(res.octets).toBe(3 * 1024 * 1024);
        expect(journal).toEqual({ fichiers: [], cles: [] });
        expect(fichiers.size).toBe(4);
    });

    it('GARDE · un fichier rangé depuis moins d\'une heure est écarté (un import écrit le fichier avant sa fiche)', async () => {
        const F = win.FichiersRestes;
        fichier('FT_IMPORT_EN_COURS', 10 * 60 * 1000);
        fichier('FT_VIEUX', 2 * HEURE);
        const plan = F.planifierRecherche(Codex, {}, [
            { id: 'FT_IMPORT_EN_COURS', dateStored: ilYA(59 * 60 * 1000), octets: 1 },
            { id: 'FT_JUSTE_UNE_HEURE', dateStored: ilYA(HEURE), octets: 1 },
            { id: 'FT_DATE_ILLISIBLE', dateStored: 'pas une date', octets: 1 },
            { id: 'FT_DATE_A_VENIR', dateStored: ilYA(-HEURE), octets: 1 },
            { id: 'FT_SANS_DATE', octets: 1 }
        ], MAINTENANT);
        expect(plan.restes.map((f) => f.id)).toEqual(['FT_JUSTE_UNE_HEURE', 'FT_SANS_DATE']);
        expect(plan.recents).toEqual(['FT_IMPORT_EN_COURS', 'FT_DATE_ILLISIBLE', 'FT_DATE_A_VENIR']);
    });

    it('GARDE · démo ouverte : aucune recherche, et l\'écran le dit', async () => {
        const F = win.FichiersRestes;
        fichier('FT_RESTE');
        demo = true;
        expect(await F.chercher()).toEqual({ erreur: F.MOTS.demo });
    });

    it('GARDE · base pas prête : aucune recherche, et l\'écran le dit', async () => {
        const F = win.FichiersRestes;
        fichier('FT_RESTE');
        for (const casser of [(d) => { d.ready = false; }, (d) => { d.useIndexedDB = false; }, (d) => { d.db = null; }]) {
            monter(); fichier('FT_RESTE'); casser(win.db);
            expect(await win.FichiersRestes.chercher()).toEqual({ erreur: F.MOTS.basePasPrete });
        }
    });

    it('GARDE · une lecture qui échoue : aucune recherche, et l\'écran le dit', async () => {
        const F = win.FichiersRestes;
        cles.set('h2026_fichiersTravaux', [{ id: 'FT_VIVANT' }]);
        fichier('FT_VIVANT');
        pannes.lecture = 'h2026_fichiersTravaux';
        expect(await F.chercher()).toEqual({ erreur: F.MOTS.lectureImpossible });
        // la liste des clés qui revient vide (c'est ce que `db.keys()` rend en échec)
        pannes = { liste: true };
        expect(await F.chercher()).toEqual({ erreur: F.MOTS.lectureImpossible });
    });

    it('GARDE · la liste est recalculée au retrait : un id redevenu désigné n\'est pas touché', async () => {
        const F = win.FichiersRestes;
        fichier('FT_RESTE'); fichier('FT_REVENU');
        cles.set('thumbnail_FT_RESTE', 'data:…'); cles.set('thumbnail_FT_REVENU', 'data:…');
        const montres = (await F.chercher()).restes.map((f) => f.id);
        expect(montres.sort()).toEqual(['FT_RESTE', 'FT_REVENU']);
        // entre la recherche et le retrait, une fiche revient (un codex ouvert, une archive reprise)
        cles.set('h2026_fichiersTravaux', [{ id: 'FT_REVENU' }]);
        const bilan = await F.retirer(montres);
        expect(bilan).toMatchObject({ retires: 1, echecs: [], epargnes: 1 });
        expect(journal.fichiers).toEqual(['FT_RESTE']);
        expect(journal.cles).toEqual(['thumbnail_FT_RESTE']);
        expect(fichiers.has('FT_REVENU')).toBe(true);
    });

    it('le retrait ne touche jamais un fichier que l\'écran n\'a pas montré', async () => {
        const F = win.FichiersRestes;
        fichier('FT_MONTRE'); fichier('FT_APPARU_DEPUIS');
        const bilan = await F.retirer(['FT_MONTRE']);
        expect(bilan.retires).toBe(1);
        expect(fichiers.has('FT_APPARU_DEPUIS')).toBe(true);
    });

    it('le retrait refuse comme la recherche (démo ouverte) : rien ne part', async () => {
        const F = win.FichiersRestes;
        fichier('FT_RESTE');
        demo = true;
        expect(await F.retirer(['FT_RESTE'])).toEqual({ erreur: F.MOTS.demo });
        expect(fichiers.has('FT_RESTE')).toBe(true);
    });

    it('les mots du résultat', () => {
        const F = win.FichiersRestes;
        expect(F.direLeResultat(0, 0)).toBe('Aucun fichier resté.');
        expect(F.direLeResultat(1, 0)).toMatch(/^1 fichier, environ .+, n’est plus rattaché à aucun trimestre\.$/);
        expect(F.direLeResultat(12, 0)).toMatch(/^12 fichiers, environ .+, ne sont plus rattachés à aucun trimestre\.$/);
    });
});

describe('#1077 · la fenêtre du codex dit qu\'il ne contient pas ces fichiers', () => {
    it('le message de la proposition ne promet pas que le codex les rendra', () => {
        const m = Codex.messageDeLaProposition('fichiersRestes');
        expect(m).toBe('Retirer ces fichiers les efface pour de bon. Ton codex ne les contient pas, même à jour : le mettre à jour protège le reste de tes données, pas ces fichiers.');
        expect(m).not.toContain('pourra te');
        // les autres gestes gardent leur phrase
        expect(Codex.messageDeLaProposition('corbeille')).toContain('Ton codex à jour pourra te les rendre');
    });
});
