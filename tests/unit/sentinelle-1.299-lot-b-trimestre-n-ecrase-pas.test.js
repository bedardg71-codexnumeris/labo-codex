import { describe, it, expect, vi } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';
import { chargerCodex } from './_helpers/charger-codex.js';

// 1.299, lot B (25 déc. 2026) — UN TRIMESTRE N'ÉCRASE PAS L'AUTRE (#340, #545, #1194) ET LE TRAVAIL D'AVANT TOUT TRIMESTRE.
//
// Ce que ce banc verrouille, par les vrais modules (js/trimestres.js, js/productions-namespace-garde.js, js/codex.js) :
//   1. un résidu nu qui est une liste à `id` se RÉUNIT à la clé du trimestre au lieu d'être purgé sans copie
//      (constat 1 de l'audit d'intégrité du 24 déc. ; #1194 reproduit le 25 déc.) ; rien n'est écrasé ;
//   2. les grilles que rien n'utilise entrent dans le trimestre actif au lieu de rester dans une clé sans lecteur ;
//   3. le travail d'avant tout trimestre : ce qui en est, ce qui n'en est pas ;
//   4. réunir deux codex : ce travail est versé dans le trimestre actif, dit dans la fenêtre, et la phrase
//      « Rien n'est effacé » reste vraie ;
//   5. la garde du trimestre quitté : le cas refusé, et les gestes ordinaires qu'elle laisse passer.
// Break-tests (25 déc. 2026) : notés à chaque bloc. Données fictives.

function dbDepuisStore(store) {
    return {
        getSync: (c, d) => (c in store ? store[c] : (d !== undefined ? d : null)),
        setSync: (c, v) => { store[c] = v; },
        removeSync: (c) => { delete store[c]; },
        keysSync: () => Object.keys(store)
    };
}
const chargerTrimestres = (store) => chargerScript('js/trimestres.js', { db: dbDepuisStore(store) });
const g = (id) => ({ id, nom: 'Grille fictive ' + id, criteres: [] });
const ids = (l) => (l || []).map((x) => x.id);
const DEUX = [{ id: 'a2030', nom: 'Automne 2030', actif: false }, { id: 'h2031', nom: 'Hiver 2031', actif: true }];

describe('1.299 B · 1 — un résidu nu se réunit au trimestre, sans rien écraser', () => {
    // Break-test : `_verserResiduDansTrimestre` ramenée à « copie si vide, sinon rien » → les deux premiers cas rougissent.
    it('forcerMigration : une intervention saisie sans trimestre rejoint celles du trimestre', () => {
        const store = { trimestres: DEUX, interventions: [{ id: 'INT_ICI' }], h2031_interventions: [{ id: 'INT_LA', titre: 'du trimestre' }] };
        const win = chargerTrimestres(store);
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        win.forcerMigration('h2031');
        expect(ids(store.h2031_interventions)).toEqual(['INT_LA', 'INT_ICI']);
        expect('interventions' in store, 'le résidu est purgé une fois versé').toBe(false);
    });
    it('migrerResidusClesNues : même règle', () => {
        const store = { trimestres: DEUX, grillesTemplates: [g('G5'), g('G1')], h2031_grillesTemplates: [g('G1')] };
        const win = chargerTrimestres(store);
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        win.migrerResidusClesNues();
        expect(ids(store.h2031_grillesTemplates)).toEqual(['G1', 'G5']);
    });
    it('un même id garde la version du trimestre ; un objet déjà en place n\'est pas remplacé', () => {
        const store = { trimestres: DEUX,
            grillesTemplates: [{ id: 'G1', nom: 'version nue' }], h2031_grillesTemplates: [{ id: 'G1', nom: 'version du trimestre' }],
            modalitesEvaluation: { pratique: 'nue' }, h2031_modalitesEvaluation: { pratique: 'du trimestre' } };
        const win = chargerTrimestres(store);
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        win.forcerMigration('h2031');
        expect(store.h2031_grillesTemplates).toEqual([{ id: 'G1', nom: 'version du trimestre' }]);
        expect(store.h2031_modalitesEvaluation).toEqual({ pratique: 'du trimestre' });
    });
    // Audit d'intégrité, 25 déc. 2026 : les fiches d'élèves n'ont pas d'`id` (un DA). Break-test : la branche « DA » de
    // `_verserResiduDansTrimestre` retirée → rouge (l'élève d'ici est purgé sans copie).
    it('une liste d\'élèves (un DA, pas d\'id) se réunit par DA ; un même DA garde la fiche du trimestre', () => {
        const store = { trimestres: DEUX, groupeEtudiants: [{ da: '9000001', nom: 'Fictif', prenom: 'Alix' }, { da: 9000002, nom: 'nue' }],
            h2031_groupeEtudiants: [{ da: '9000002', nom: 'du trimestre' }, { da: '9000003', nom: 'Essai' }] };
        const win = chargerTrimestres(store);
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        win.forcerMigration('h2031');
        expect(store.h2031_groupeEtudiants.map((e) => String(e.da))).toEqual(['9000002', '9000003', '9000001']);
        expect(store.h2031_groupeEtudiants[0].nom).toBe('du trimestre');
        expect('groupeEtudiants' in store).toBe(false);
    });
    it('cible vide : copie telle quelle (règle de #464, inchangée) ; l\'autre trimestre n\'est pas touché', () => {
        const store = { trimestres: DEUX, interventions: [{ id: 'INT_ICI' }], a2030_interventions: [{ id: 'INT_A' }] };
        const win = chargerTrimestres(store);
        win.forcerMigration('h2031');
        expect(ids(store.h2031_interventions)).toEqual(['INT_ICI']);
        expect(ids(store.a2030_interventions)).toEqual(['INT_A']);
    });
});

describe('1.299 B · 2 — #1194 : sept grilles dont trois utilisées n\'en montrent plus trois', () => {
    // Break-test : le versement des orphelins retiré de `viderModelesGlobalHerite` → rouge (G5, G6, G7 restent sous la clé nue).
    it('les grilles sans usage entrent dans le trimestre actif ; la clé commune est vidée', () => {
        const store = { trimestres: DEUX, grillesTemplates: [1, 2, 3, 4, 5, 6, 7].map((i) => g('G' + i)),
            h2031_productions: [1, 2, 3].map((i) => ({ id: 'P' + i, grilleId: 'G' + i })),
            a2030_productions: [{ id: 'PA', grilleId: 'G4' }] };
        const win = chargerTrimestres(store);
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        win.migrerModelesVersNamespace();
        const rapport = win.viderModelesGlobalHerite();
        expect(ids(store.h2031_grillesTemplates).sort()).toEqual(['G1', 'G2', 'G3', 'G5', 'G6', 'G7']);
        expect(ids(store.a2030_grillesTemplates)).toEqual(['G4']);
        expect('grillesTemplates' in store).toBe(false);
        expect(rapport.grilles.verses).toEqual(['G5', 'G6', 'G7']);
    });
    it('sans trimestre réel actif (la démo ouverte), elles attendent sous la clé commune, comme avant', () => {
        const store = { trimestres: [{ id: 'demo', nom: 'Démonstration', actif: true, isDemo: true }], grillesTemplates: [g('G5')] };
        const win = chargerTrimestres(store);
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        win.viderModelesGlobalHerite();
        expect(ids(store.grillesTemplates)).toEqual(['G5']);
        expect('demo_grillesTemplates' in store).toBe(false);
    });
});

describe('1.299 B · 3 — ce qui est « du travail fait avant tout trimestre »', () => {
    const win = chargerTrimestres({});
    it('une installation neuve n\'en a pas : les clés que l\'application écrit seule ne comptent pas', () => {
        expect(win.travailSansTrimestre({ calendrierComplet: {}, seancesCompletes: {}, interventions: [],
            indicesAssiduite: { sommatif: {}, dateCalcul: '2031-01-10' }, indicesCP: { dateCalcul: '2031-01-10' } })).toEqual([]);
    });
    it('une grille, une cartouche, une intervention en sont ; une clé de trimestre, une clé globale et les jetons d\'avant n\'en sont pas', () => {
        const travail = win.travailSansTrimestre({ grillesTemplates: [g('G1'), g('G2')], cartouches_G1: [{ id: 'C1' }], interventions: [{ id: 'I1' }],
            h2031_grillesTemplates: [g('G9')], cours: [{ id: 'C' }], jetonsEtudiants: { x: 1 }, bibliothequeGrilles: [g('B')] });
        expect(travail.map((t) => t.cle + ':' + t.nombre).sort()).toEqual(['cartouches_G1:1', 'grillesTemplates:2', 'interventions:1']);
    });
});

describe('1.299 B · 4 — réunir deux codex : le travail d\'avant tout trimestre est versé et dit', () => {
    const fenetreCodex = chargerCodex();
    fenetreCodex.travailSansTrimestre = chargerTrimestres({}).travailSansTrimestre;
    const Codex = fenetreCodex.Codex;
    const AUTRE = { trimestres: [{ id: 'h2031', nom: 'Hiver 2031', actif: true }], h2031_interventions: [{ id: 'INT_AUTRE' }] };

    it('sans trimestre ici : il entre dans le trimestre actif de l\'autre codex, à côté de ce qui en vient', () => {
        const ici = { interventions: [{ id: 'INT_ICI' }], grillesTemplates: [g('G_ICI')], calendrierComplet: {} };
        const v = Codex._verserLeTravailSansTrimestre(ici, AUTRE);
        expect(v.verses.map((x) => x.cle + '>' + x.vers).sort()).toEqual(['grillesTemplates>h2031_grillesTemplates', 'interventions>h2031_interventions']);
        expect('interventions' in v.local).toBe(false);
        expect(ici.interventions, 'l\'espace lu n\'est pas modifié').toEqual([{ id: 'INT_ICI' }]);
        const analyse = Codex._analyserFusion(v.local, AUTRE);
        expect(analyse.ajouts.h2031_interventions.map((e) => e.id), 'seule celle de l\'autre codex « vient » ; celle d\'ici est gardée').toEqual(['INT_AUTRE']);
        analyse.travailVerse = v;
        const phrases = Codex._phrasesDeLaFusion(analyse, AUTRE);
        expect(phrases.fin).toContain('Rien n\'est effacé : ce qui n\'est qu\'ici est gardé.');
        expect(phrases.fin).toContain('Ce que tu as fait ici avant d\'avoir un trimestre (1 grille et 1 intervention) entrera dans Hiver 2031.');
    });
    // Audit d'intégrité, 25 déc. 2026 : un élève ajouté sans trimestre, réuni à un codex dont le trimestre a déjà des
    // élèves, devenait la rangée « 1 élément ici, 24 là-bas » ; aucun choix ne gardait tout le monde.
    // Break-test : la branche `surLAutre` de `_verserLeTravailSansTrimestre` retirée → rouge (une rangée en bloc reste).
    it('les élèves (pas d\'id) : l\'élève d\'ici rejoint ceux de l\'autre codex, sans rangée à trancher', () => {
        const autre = Object.assign({}, AUTRE, { h2031_groupeEtudiants: [{ da: '9000002', nom: 'Essai' }, { da: '9000003', nom: 'Banc' }] });
        const ici = { groupeEtudiants: [{ da: '9000001', nom: 'Fictif', prenom: 'Alix' }, { da: '9000002', nom: 'version d\'ici' }] };
        const v = Codex._verserLeTravailSansTrimestre(ici, autre);
        expect(v.local.h2031_groupeEtudiants.map((e) => e.da)).toEqual(['9000002', '9000003', '9000001']);
        expect(v.local.h2031_groupeEtudiants[0].nom, 'même DA : la fiche de l\'autre codex').toBe('Essai');
        expect(v.verses[0].surLAutre).toBe(true);
        const analyse = Codex._retirerLesRangeesDuTravailVerse(Codex._analyserFusion(v.local, autre), v);
        expect(analyse.conflits.filter((c) => c.cle === 'h2031_groupeEtudiants')).toEqual([]);
        expect(analyse.importees).not.toContain('h2031_groupeEtudiants');
    });
    // Rejeu de l'audit sur 19bc436 : les élèves de l'autre codex, nés de la démo, portent un `id` EN PLUS du DA ; ceux
    // d'ici (formulaire) n'en ont pas. Break-test : `_estListeADa` qui refuse une fiche à `id` → rouge.
    it('les élèves, fiches à `id` dans l\'autre codex et sans `id` ici : réunis par DA quand même', () => {
        const autre = Object.assign({}, AUTRE, { h2031_groupeEtudiants: [{ id: 'E2', da: '9000002', nom: 'Essai' }, { id: 'E3', da: '9000003', nom: 'Banc' }] });
        const v = Codex._verserLeTravailSansTrimestre({ groupeEtudiants: [{ da: '9000001', nom: 'Fictif' }] }, autre);
        expect(v.local.h2031_groupeEtudiants.map((e) => e.da)).toEqual(['9000002', '9000003', '9000001']);
        const analyse = Codex._retirerLesRangeesDuTravailVerse(Codex._analyserFusion(v.local, autre), v);
        expect(analyse.conflits.filter((c) => c.cle === 'h2031_groupeEtudiants')).toEqual([]);
    });
    it('les élèves, avec un trimestre actif ici qui en a déjà : réunis par DA dans celui-là', () => {
        const ici = { trimestres: [{ id: 'a2030', nom: 'Automne 2030', actif: true }], groupeEtudiants: [{ da: '9000001' }],
            a2030_groupeEtudiants: [{ da: '9000004' }] };
        const v = Codex._verserLeTravailSansTrimestre(ici, AUTRE);
        expect(v.local.a2030_groupeEtudiants.map((e) => e.da)).toEqual(['9000004', '9000001']);
        expect(v.verses[0].surLAutre).toBeUndefined();
    });
    it('avec un trimestre actif ici : il entre dans celui-là, réuni par id à ce qui s\'y trouve', () => {
        const ici = { trimestres: [{ id: 'a2030', nom: 'Automne 2030', actif: true }], interventions: [{ id: 'INT_ICI' }, { id: 'INT_DEJA' }],
            a2030_interventions: [{ id: 'INT_DEJA', titre: 'celle du trimestre' }] };
        const v = Codex._verserLeTravailSansTrimestre(ici, AUTRE);
        expect(v.trimestre.id).toBe('a2030');
        expect(v.local.a2030_interventions).toEqual([{ id: 'INT_DEJA', titre: 'celle du trimestre' }, { id: 'INT_ICI' }]);
    });
    it('aucun trimestre nulle part, ou rien à verser : rien ne bouge et rien n\'est dit', () => {
        const ici = { interventions: [{ id: 'INT_ICI' }] };
        expect(Codex._verserLeTravailSansTrimestre(ici, {}).local).toBe(ici);
        const v = Codex._verserLeTravailSansTrimestre({ calendrierComplet: {} }, AUTRE);
        expect(v.verses).toEqual([]);
        expect(Codex._direLeTravailVerse(v, false)).toBe('');
    });
    it('les mots : comptés, au singulier et au pluriel, le reste en « autres réglages »', () => {
        const dire = Codex._direLeTravailSansTrimestre;
        expect(dire([{ cle: 'grillesTemplates', nombre: 2 }, { cle: 'cartouches_G1', nombre: 1 }, { cle: 'cartouches_G2', nombre: 2 }]))
            .toBe('2 grilles et 3 cartouches de rétroaction');
        expect(dire([{ cle: 'echellesTemplates', nombre: 1 }, { cle: 'modalitesEvaluation', nombre: 1 }])).toBe('1 échelle et d\'autres réglages');
        expect(dire([{ cle: 'modalitesEvaluation', nombre: 1 }])).toBe('des réglages');
        expect(Codex._fenetreTravailSansTrimestre([{ cle: 'grillesTemplates', nombre: 1 }]).message)
            .toContain('Tu as du travail fait ici avant d\'avoir un trimestre : 1 grille.');
    });
});

describe('1.299 B · 5 — la garde du trimestre quitté (productions, grilles, échelles)', () => {
    function chargerGarde(store) {
        const gardes = {};
        const db = Object.assign(dbDepuisStore(store), { enregistrerGardeEcriture: (base, fn) => { gardes[base] = fn; } });
        const dit = [];
        const win = chargerScript('js/productions-namespace-garde.js', { db, notifications: { erreur: (t, m) => dit.push(m) } });
        win.notifications = { erreur: (t, m) => dit.push(m) };
        return { win, gardes, dit };
    }
    const Q = [g('GA1'), g('GA2'), g('GA3')];          // le trimestre quitté (a2030)
    const ARRIVEE = [g('GH1'), g('GH2')];              // le trimestre où l'on arrive (h2031)

    // Break-test : `evaluerRepriseDuTrimestreQuitte` rendue toujours cohérente → les deux premiers cas rougissent.
    it('REFUS : après un changement de trimestre, la liste du trimestre quitté remplace celle du trimestre d\'arrivée', () => {
        const store = { a2030_grillesTemplates: Q, h2031_grillesTemplates: ARRIVEE };
        const { win, gardes, dit } = chargerGarde(store);
        vi.spyOn(console, 'error').mockImplementation(() => {});
        win.GardeTrimestreQuitte.noter('a2030', 'h2031');
        expect(gardes.grillesTemplates('h2031_grillesTemplates', Q).coherent).toBe(false);
        expect(dit, 'T4 est dit à l\'écran').toEqual(['Luciole n\'a pas enregistré ce changement : il aurait remplacé le contenu d\'un autre trimestre. Recharge la page, puis recommence.']);
        expect(store._refusGardeTrimestres.length, 'le refus garde sa trace sur l\'appareil').toBe(1);
        expect(store._refusGardeTrimestres[0].cle).toBe('h2031_grillesTemplates');
    });
    it('REFUS aussi quand la liste quittée a été retouchée d\'un élément (un écran resté ouvert qui enregistre), pour les échelles et les productions', () => {
        const store = { a2030_echellesTemplates: Q, h2031_echellesTemplates: ARRIVEE, a2030_productions: Q, h2031_productions: ARRIVEE };
        const { win, gardes } = chargerGarde(store);
        vi.spyOn(console, 'error').mockImplementation(() => {});
        win.GardeTrimestreQuitte.noter('a2030', 'h2031');
        expect(gardes.echellesTemplates('h2031_echellesTemplates', Q.concat([g('NEUVE')])).coherent).toBe(false);
        expect(gardes.productions('h2031_productions', Q.slice(0, 2)).coherent).toBe(false);
    });
    it('PASSE : sans changement de trimestre dans la page, ou une fois le trimestre quitté oublié (ouvrir, réunir)', () => {
        const store = { a2030_grillesTemplates: Q, h2031_grillesTemplates: ARRIVEE };
        const { win, gardes } = chargerGarde(store);
        expect(gardes.grillesTemplates('h2031_grillesTemplates', Q).coherent).toBe(true);
        win.GardeTrimestreQuitte.noter('a2030', 'h2031');
        win.GardeTrimestreQuitte.oublier();
        expect(gardes.grillesTemplates('h2031_grillesTemplates', Q).coherent).toBe(true);
    });
    it('PASSE : les gestes ordinaires du trimestre d\'arrivée', () => {
        const ev = chargerGarde({}).win.GardeTrimestreQuitte.evaluer;
        const meme = [g('GA1'), g('GA2')];   // deux grilles que les deux trimestres partagent
        const cas = {
            'ajouter': [ARRIVEE.concat([g('NEUVE')]), ARRIVEE, Q],
            'supprimer': [ARRIVEE.slice(0, 1), ARRIVEE, Q],
            'tout supprimer sauf une': [[g('GH1')], ARRIVEE.concat([g('GH3')]), Q],
            'importer toutes les grilles du trimestre quitté, en plus des siennes': [ARRIVEE.concat(Q), ARRIVEE, Q],
            'supprimer sa seule grille propre quand le reste est partagé': [meme, meme.concat([g('GH9')]), meme],
            'enregistrer quand les deux trimestres ont les mêmes grilles': [meme, meme, meme],
            'première liste d\'un trimestre vide': [Q, [], Q],
            'le trimestre quitté est vide': [ARRIVEE, ARRIVEE, []]
        };
        Object.keys(cas).forEach((nom) => expect(ev(...cas[nom]).coherent, nom).toBe(true));
    });
    it('une clé d\'un autre trimestre que celui d\'arrivée, ou d\'une autre famille, n\'est pas jugée', () => {
        const store = { a2030_grillesTemplates: Q, h2031_grillesTemplates: ARRIVEE, e2030_grillesTemplates: ARRIVEE };
        const { win } = chargerGarde(store);
        win.GardeTrimestreQuitte.noter('a2030', 'h2031');
        expect(win.GardeTrimestreQuitte.garde('e2030_grillesTemplates', Q).coherent).toBe(true);
        expect(win.GardeTrimestreQuitte.garde('h2031_interventions', Q).coherent).toBe(true);
    });
});

describe('1.299 B · 6 — cliquet : les écritures directes des listes de grilles et d\'échelles', () => {
    // Lu le 25 déc. 2026 : ces sept écritures lisent et écrivent dans le même passage SYNCHRONE (aucun `await` entre les
    // deux), donc sans fenêtre pour un changement de trimestre ; toutes les autres passent par `db.modifier(cle(...))`.
    // Une écriture directe de plus doit être relue avant d'entrer ici.
    it('aucune écriture directe neuve hors de la file', async () => {
        const { readFileSync, readdirSync } = await import('node:fs');
        const path = (await import('node:path')).default;
        const dossier = path.resolve(import.meta.dirname, '..', '..', 'js');
        const compte = {};
        const fichiers = readdirSync(dossier, { recursive: true }).filter((f) => String(f).endsWith('.js'));
        fichiers.forEach((f) => {
            const n = (readFileSync(path.join(dossier, String(f)), 'utf8').match(/db\.set(Sync)?\(cle\('(grilles|echelles)Templates'\)/g) || []).length;
            if (n) compte[String(f)] = n;
        });
        expect(compte).toEqual({ 'echelles.js': 1, 'grilles.js': 1, 'import-export.js': 5 });
    });
});
