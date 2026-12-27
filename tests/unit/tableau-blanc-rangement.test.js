// Tableau blanc, lot A (27 déc. 2026) — les documents du tableau blanc rangés par trimestre et par groupe
// (js/tableau-blanc-rangement.js).
//
// Ici : le plan de la reprise de l'ancienne liste commune (fonction pure), son écriture sur une base doublée (ordre
// écrire, vider la file, relire, retirer), ce qu'un groupe voit et ce que « Reprendre… » offre. Le geste entier, sur la
// vraie page et la vraie base, est jugé par tests/integration/tableau-blanc-rangement.spec.js.
//
// Le défaut que ce lot corrige, mesuré sous Chromium le 27 déc. 2026 : la liste était commune à tous les trimestres,
// ses annotations rangées par trimestre ; inscrire le nom au registre sans plus vidait la liste ou la versait entière
// dans le trimestre actif, loin de ses annotations.

import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';
import { tranche } from './_helpers/tranche.js';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');

// La règle d'une annotation réelle, celle de travaux-ui.js (`annotationContientDuContenu`) : au moins un trait, un
// texte, une forme ou un tampon sur une page.
const contient = (a) => !!a && !!a.pages && Object.values(a.pages).some((p) =>
    (p.strokes && p.strokes.length > 0) || (p.textAnnotations && p.textAnnotations.length > 0)
    || (p.shapes && p.shapes.length > 0) || (p.stickers && p.stickers.length > 0));

const TRAIT = { 0: { strokes: [{ points: [[0, 0], [1, 1]] }] } };
const annotation = (fichierId, pages = TRAIT) => ({ id: 'AN_' + fichierId, fichierId, pages });
const doc = (id, dateImport = '2026-10-01T12:00:00Z', plus = {}) => Object.assign({ id, nomFichier: id + '.png', dateImport }, plus);

const AUTOMNE = { id: 'a2026', nom: 'Automne 2026', actif: false };
const HIVER = { id: 'h2027', nom: 'Hiver 2027', actif: true };
const CADRES = {
    a2026_cadreCalendrier: { dateDebut: '2026-08-24', finCours: '2026-12-11', finTrimestre: '2026-12-22' },
    h2027_cadreCalendrier: { dateDebut: '2027-01-18', finCours: '2027-05-14', finTrimestre: '2027-05-25' }
};

let cles;
let win;
let R;

function monter(donnees = {}, pannes = {}) {
    cles = new Map(Object.entries(JSON.parse(JSON.stringify(donnees))));
    const db = {
        getSync: (k, def = null) => {
            if (pannes.relecture && pannes.relecture(k)) return def;
            return cles.has(k) ? cles.get(k) : def;
        },
        setSync: (k, v) => { if (!(pannes.ecriture && pannes.ecriture(k))) cles.set(k, JSON.parse(JSON.stringify(v))); },
        removeSync: (k) => { cles.delete(k); },
        keysSync: () => Array.from(cles.keys()),
        flush: async () => { if (pannes.file) throw new Error('file en panne (banc)'); }
    };
    win = chargerScript('js/tableau-blanc-rangement.js', { db });
    win.db = db;
    win.travauxUI = { annotationContientDuContenu: contient };
    R = win.TableauBlancRangement;
    return R;
}

const ids = (k) => (cles.get(k) || []).map((f) => f.id);

beforeEach(() => monter());

describe('tableau blanc · le plan de la reprise (fonction pure)', () => {
    const plan = (donnees) => R.planDeReprise(donnees, { annotationContient: contient });

    it('un document annoté à l\'automne va à l\'automne, même si l\'hiver est actif', () => {
        const p = plan(Object.assign({
            trimestres: [AUTOMNE, HIVER],
            fichiersModelisation: [doc('FM_AUT', '2027-02-01T12:00:00Z')],
            a2026_annotationsTravaux: [annotation('FM_AUT')]
        }, CADRES));
        expect(p.raison).toBeNull();
        expect(Object.keys(p.versements)).toEqual(['a2026_fichiersModelisation']);
        expect(p.versements.a2026_fichiersModelisation.map((f) => f.id)).toEqual(['FM_AUT']);
        expect(p.parRegle).toEqual({ annotation: 1, date: 0, actif: 0 });
    });

    it('un document annoté dans deux trimestres va dans les deux', () => {
        const p = plan({
            trimestres: [AUTOMNE, HIVER],
            fichiersModelisation: [doc('FM_2')],
            a2026_annotationsTravaux: [annotation('FM_2')],
            h2027_annotationsTravaux: [annotation('FM_2')]
        });
        expect(Object.keys(p.versements).sort()).toEqual(['a2026_fichiersModelisation', 'h2027_fichiersModelisation']);
        expect(p.documents).toBe(1);
    });

    it('une annotation vide (aucun trait) ne compte pas : le document suit la date de son import', () => {
        const p = plan(Object.assign({
            trimestres: [AUTOMNE, HIVER],
            fichiersModelisation: [doc('FM_VIDE', '2026-10-01T12:00:00Z')],
            h2027_annotationsTravaux: [annotation('FM_VIDE', { 0: { strokes: [] } })]
        }, CADRES));
        expect(Object.keys(p.versements)).toEqual(['a2026_fichiersModelisation']);
        expect(p.parRegle).toEqual({ annotation: 0, date: 1, actif: 0 });
    });

    it('sans annotation ni date reconnue, le document va au trimestre réel actif', () => {
        const p = plan(Object.assign({
            trimestres: [AUTOMNE, HIVER],
            fichiersModelisation: [doc('FM_ETE', '2026-07-01T12:00:00Z'), { id: 'FM_SANS_DATE', nomFichier: 'x.pdf' }]
        }, CADRES));
        expect(p.versements.h2027_fichiersModelisation.map((f) => f.id)).toEqual(['FM_ETE', 'FM_SANS_DATE']);
        expect(p.parRegle.actif).toBe(2);
    });

    it('un document annoté dans la démo va dans la liste de la démo', () => {
        const p = plan({
            trimestres: [AUTOMNE, HIVER],
            fichiersModelisation: [doc('FM_DEMO')],
            demo_annotationsTravaux: [annotation('FM_DEMO')]
        });
        expect(Object.keys(p.versements)).toEqual(['demo_fichiersModelisation']);
    });

    it('le document arrive sans groupe : il est commun, rien ne dit à quel groupe il a servi', () => {
        const p = plan({ trimestres: [HIVER], fichiersModelisation: [doc('FM_1')] });
        expect(p.versements.h2027_fichiersModelisation[0].groupeCoursId).toBeUndefined();
    });

    it('une fiche déjà en place garde sa version : elle n\'est pas versée de nouveau, mais sa relecture est attendue', () => {
        const p = plan({
            trimestres: [HIVER],
            fichiersModelisation: [doc('FM_1'), doc('FM_2')],
            h2027_fichiersModelisation: [doc('FM_1', '2027-02-02T00:00:00Z', { groupeCoursId: 'GC_A' })]
        });
        expect(p.versements.h2027_fichiersModelisation.map((f) => f.id)).toEqual(['FM_2']);
        expect(p.attendus.h2027_fichiersModelisation).toEqual(['FM_1', 'FM_2']);
    });

    it('sans trimestre réel, rien : l\'ancienne clé est la bonne', () => {
        expect(plan({ trimestres: [], fichiersModelisation: [doc('FM_1')] }).raison).toBe('sans-trimestre');
        expect(plan({ trimestres: [{ id: 'demo', isDemo: true, actif: true }], fichiersModelisation: [doc('FM_1')] }).raison).toBe('sans-trimestre');
    });

    it('la démo ouverte : la reprise attend (la démo n\'est pas un trimestre où ranger le travail de la personne)', () => {
        const p = plan({
            trimestres: [Object.assign({}, HIVER, { actif: false }), { id: 'demo', isDemo: true, actif: true }],
            fichiersModelisation: [doc('FM_1')]
        });
        expect(p.raison).toBe('demo-ouverte');
        expect(p.versements).toEqual({});
    });

    it('sans ancienne liste, rien', () => {
        expect(plan({ trimestres: [HIVER] }).raison).toBe('absente');
    });

    it('une liste abîmée (null, fiche sans id, id en double) ne casse rien', () => {
        const p = plan({ trimestres: [HIVER], fichiersModelisation: [null, {}, doc('FM_1'), doc('FM_1'), 'texte'] });
        expect(p.documents).toBe(1);
        expect(p.versements.h2027_fichiersModelisation.map((f) => f.id)).toEqual(['FM_1']);
    });
});

describe('tableau blanc · la reprise écrite (écrire, vider la file, relire, retirer)', () => {
    const DEPART = Object.assign({
        trimestres: [AUTOMNE, HIVER],
        fichiersModelisation: [doc('FM_AUT', '2026-10-01T12:00:00Z'), doc('FM_NU', '2026-11-01T12:00:00Z'), doc('FM_HIV', '2027-02-01T12:00:00Z')],
        a2026_annotationsTravaux: [annotation('FM_AUT')],
        h2027_annotationsTravaux: [annotation('FM_HIV')]
    }, CADRES);

    it('le cas mesuré : chaque document rejoint ses annotations, l\'ancienne clé est retirée', async () => {
        monter(DEPART);
        const rapport = await R.ranger();
        expect(rapport).toMatchObject({ raison: null, documents: 3, ajoutes: 3, echecs: [], ancienneCleRetiree: true });
        expect(ids('a2026_fichiersModelisation')).toEqual(['FM_AUT', 'FM_NU']);
        expect(ids('h2027_fichiersModelisation')).toEqual(['FM_HIV']);
        expect(cles.has('fichiersModelisation')).toBe(false);
    });

    it('aucune annotation n\'est déplacée ni réécrite', async () => {
        monter(DEPART);
        const avant = JSON.stringify([cles.get('a2026_annotationsTravaux'), cles.get('h2027_annotationsTravaux')]);
        await R.ranger();
        expect(JSON.stringify([cles.get('a2026_annotationsTravaux'), cles.get('h2027_annotationsTravaux')])).toBe(avant);
    });

    it('jouée deux fois : même résultat', async () => {
        monter(DEPART);
        await R.ranger();
        const apres = JSON.stringify(Array.from(cles.entries()));
        expect((await R.ranger()).raison).toBe('absente');
        expect(JSON.stringify(Array.from(cles.entries()))).toBe(apres);
    });

    it('un vieux codex ramène l\'ancienne liste sur un appareil déjà repris : rien en double, rien de perdu', async () => {
        monter(DEPART);
        await R.ranger();
        // La personne a rangé FM_AUT dans un groupe depuis ; le vieux codex ramène la liste d'avant, plus un document.
        cles.set('a2026_fichiersModelisation', cles.get('a2026_fichiersModelisation').map((f) => (f.id === 'FM_AUT' ? Object.assign({}, f, { groupeCoursId: 'GC_A' }) : f)));
        cles.set('fichiersModelisation', DEPART.fichiersModelisation.concat([doc('FM_VIEUX', '2026-09-15T12:00:00Z')]));
        const rapport = await R.ranger();
        expect(rapport.ajoutes).toBe(1);
        expect(ids('a2026_fichiersModelisation')).toEqual(['FM_AUT', 'FM_NU', 'FM_VIEUX']);
        expect(ids('h2027_fichiersModelisation')).toEqual(['FM_HIV']);
        expect(cles.get('a2026_fichiersModelisation')[0].groupeCoursId).toBe('GC_A');   // la fiche en place a gardé sa version
        expect(cles.has('fichiersModelisation')).toBe(false);
    });

    it('une relecture qui échoue laisse l\'ancienne clé en place', async () => {
        let ecrit = false;
        monter(DEPART, { relecture: (k) => ecrit && k === 'a2026_fichiersModelisation' });
        const depart = win.db.setSync;
        win.db.setSync = (k, v) => { depart(k, v); ecrit = true; };
        const rapport = await R.ranger();
        expect(rapport.echecs).toEqual(['a2026_fichiersModelisation']);
        expect(rapport.ancienneCleRetiree).toBe(false);
        expect(ids('fichiersModelisation')).toEqual(['FM_AUT', 'FM_NU', 'FM_HIV']);
    });

    it('une écriture qui n\'atterrit pas laisse l\'ancienne clé en place', async () => {
        monter(DEPART, { ecriture: (k) => k === 'h2027_fichiersModelisation' });
        const rapport = await R.ranger();
        expect(rapport.echecs).toEqual(['h2027_fichiersModelisation']);
        expect(cles.has('fichiersModelisation')).toBe(true);
    });

    it('une file d\'écriture en panne laisse l\'ancienne clé en place', async () => {
        monter(DEPART, { file: true });
        const rapport = await R.ranger();
        expect(rapport.echecs).toEqual(['file']);
        expect(cles.has('fichiersModelisation')).toBe(true);
    });

    it('sans trimestre réel, rien n\'est touché', async () => {
        monter({ trimestres: [], fichiersModelisation: [doc('FM_1')] });
        expect((await R.ranger()).raison).toBe('sans-trimestre');
        expect(ids('fichiersModelisation')).toEqual(['FM_1']);
    });

    it('un trimestre clos reçoit ses documents : c\'est un rangement, pas un geste de l\'usager', async () => {
        monter(Object.assign({}, DEPART, { trimestres: [Object.assign({}, AUTOMNE, { archive: true }), HIVER] }));
        await R.ranger();
        expect(ids('a2026_fichiersModelisation')).toEqual(['FM_AUT', 'FM_NU']);
    });

    it('sans la règle d\'une annotation réelle (travaux-ui.js absent), rien n\'est fait', async () => {
        monter(DEPART);
        win.travauxUI = undefined;
        expect((await R.ranger()).raison).toBe('regle-absente');
        expect(cles.has('fichiersModelisation')).toBe(true);
    });

    // 27 déc. 2026 : l'ouverture d'un codex rejoue le démarrage AVANT sa purge ; la reprise rangeait, la purge retirait
    // les listes rangées (le fichier ne les porte pas) : documents perdus. L'ouverture suspend donc la reprise.
    it('suspendue (ouverture d\'un codex en cours) : rien n\'est lu ni écrit ; rendue, elle range', async () => {
        monter(DEPART);
        const avant = JSON.stringify(Array.from(cles.entries()));
        R.suspendre(true);
        expect((await R.ranger()).raison).toBe('suspendue');
        expect((await R.rangerSansEchec()).raison).toBe('suspendue');
        expect(JSON.stringify(Array.from(cles.entries()))).toBe(avant);
        R.suspendre(false);
        expect(await R.ranger()).toMatchObject({ raison: null, ajoutes: 3, ancienneCleRetiree: true });
        expect(cles.has('fichiersModelisation')).toBe(false);
    });

    it('l\'ouverture d\'un codex suspend la reprise avant sa première écriture et la rend avant de ranger, et aussi si elle échoue (source lue)', () => {
        const corps = tranche(readFileSync(path.join(racine, 'js/codex.js'), 'utf8'), 'async function chargerCodex(fichierZip)', '\n}\n');
        const avantLaPremiereEtape = tranche(corps, 'try {', '// 1. Valider le ZIP');
        expect(avantLaPremiereEtape).toContain('_suspendreLeRangementDuTableauBlanc(true);');
        const apresLaPurge = tranche(corps, 'await _executerPurgeEspace(planPurge)', '// 6. Mettre à jour l\'état');
        expect(apresLaPurge).toContain('_suspendreLeRangementDuTableauBlanc(false);\n    await _rangerLesDocumentsDuTableauBlanc();');
        expect(tranche(corps, '} catch (erreur) {', 'throw erreur;')).toContain('_suspendreLeRangementDuTableauBlanc(false);');
    });
});

describe('tableau blanc · ce qu\'un groupe voit (fonction pure)', () => {
    const GROUPES = [{ id: 'GC_A', coursId: 'C1' }, { id: 'GC_B', coursId: 'C1' }, { id: 'GC_C', coursId: 'C2' }];
    const LISTE = [
        doc('FM_A', undefined, { groupeCoursId: 'GC_A' }),
        doc('FM_B', undefined, { groupeCoursId: 'GC_B' }),
        doc('FM_C', undefined, { groupeCoursId: 'GC_C' }),
        doc('FM_COMMUN'),
        doc('FM_ORPHELIN', undefined, { groupeCoursId: 'GC_SUPPRIME' })
    ];
    const vus = (groupeActif) => R.documentsAffiches(LISTE, { groupeActif, groupes: GROUPES }).map((f) => f.id);

    it('un groupe voit ses documents et les documents communs, pas ceux d\'un autre groupe', () => {
        expect(vus({ modeCours: false, id: 'GC_A', coursId: 'C1' })).toEqual(['FM_A', 'FM_COMMUN', 'FM_ORPHELIN']);
        expect(vus({ modeCours: false, id: 'GC_B', coursId: 'C1' })).toEqual(['FM_B', 'FM_COMMUN', 'FM_ORPHELIN']);
    });

    it('le document d\'un groupe supprimé devient commun : il reste trouvable', () => {
        expect(vus({ modeCours: false, id: 'GC_C', coursId: 'C2' })).toContain('FM_ORPHELIN');
    });

    it('en mode cours : les communs et ceux de tous les groupes du cours', () => {
        expect(vus({ modeCours: true, id: null, coursId: 'C1' })).toEqual(['FM_A', 'FM_B', 'FM_COMMUN', 'FM_ORPHELIN']);
    });

    it('sans groupe actif : les communs', () => {
        expect(vus(null)).toEqual(['FM_COMMUN', 'FM_ORPHELIN']);
    });

    it('le groupe écrit sur un document qu\'on ouvre : celui du groupe actif ; rien en mode cours ni sans groupe', () => {
        expect(R.groupeAEcrire({ modeCours: false, id: 'GC_A' })).toBe('GC_A');
        expect(R.groupeAEcrire({ modeCours: true, id: null, coursId: 'C1' })).toBeNull();
        expect(R.groupeAEcrire(null)).toBeNull();
    });
});

describe('tableau blanc · ce que « Reprendre… » offre (fonction pure)', () => {
    const DONNEES = {
        trimestres: [Object.assign({}, AUTOMNE, { archive: true }), HIVER, { id: 'demo', isDemo: true, actif: false }],
        a2026_groupesCours: [{ id: 'GC_AUT', coursId: 'C1' }],
        a2026_fichiersModelisation: [doc('FM_AUT', undefined, { groupeCoursId: 'GC_AUT' }), doc('FM_PARTAGE')],
        h2027_groupesCours: [{ id: 'GC_A', coursId: 'C1' }, { id: 'GC_B', coursId: 'C1' }],
        h2027_fichiersModelisation: [doc('FM_A', undefined, { groupeCoursId: 'GC_A' }), doc('FM_B', undefined, { groupeCoursId: 'GC_B' }), doc('FM_PARTAGE')],
        demo_groupesCours: [{ id: 'GC_DEMO', coursId: 'C9' }],
        demo_fichiersModelisation: [doc('FM_DEMO', undefined, { groupeCoursId: 'GC_DEMO' })]
    };
    const affichesGroupeA = [DONNEES.h2027_fichiersModelisation[0], DONNEES.h2027_fichiersModelisation[2]];
    const plat = (r) => r.map((b) => [b.trimestre.id, b.groupes.map((g) => [g.groupe ? g.groupe.id : null, g.documents.map((d) => d.id)])]);

    it('les autres groupes du trimestre, puis les autres trimestres ; jamais ce qui est déjà affiché', () => {
        const r = R.autresDocuments(DONNEES, { trimestreId: 'h2027', affiches: affichesGroupeA });
        expect(plat(r)).toEqual([
            ['h2027', [['GC_B', ['FM_B']]]],
            ['a2026', [['GC_AUT', ['FM_AUT']]]]   // FM_PARTAGE est déjà affiché ; un trimestre clos peut être la source
        ]);
    });

    it('la démo et les vrais trimestres ne se voient pas l\'un l\'autre', () => {
        const reels = R.autresDocuments(DONNEES, { trimestreId: 'h2027', affiches: [] });
        expect(JSON.stringify(reels)).not.toContain('FM_DEMO');
        expect(R.autresDocuments(DONNEES, { trimestreId: 'demo', affiches: DONNEES.demo_fichiersModelisation })).toEqual([]);
    });

    it('un même document rangé dans deux trimestres n\'est offert qu\'une fois', () => {
        const r = R.autresDocuments(DONNEES, { trimestreId: 'h2027', affiches: [DONNEES.h2027_fichiersModelisation[0]] });
        const tous = r.flatMap((b) => b.groupes.flatMap((g) => g.documents.map((d) => d.id)));
        expect(tous.filter((id) => id === 'FM_PARTAGE')).toHaveLength(1);
    });

    it('aucun autre document : rien (le bouton est inactif)', () => {
        expect(R.autresDocuments({ trimestres: [HIVER], h2027_fichiersModelisation: [doc('FM_1')] }, { trimestreId: 'h2027', affiches: [doc('FM_1')] })).toEqual([]);
        expect(R.autresDocuments(DONNEES, { trimestreId: '', affiches: [] })).toEqual([]);
    });
});

describe('tableau blanc · les registres connaissent la liste (sources lues)', () => {
    const trimestres = lire('js/trimestres.js');

    it('le nom est au registre des trimestres, et les trois boucles du démarrage le sautent', () => {
        const registre = tranche(trimestres, 'const CLES_NAMESPACEES = [', 'const CLES_SANS_RAPATRIEMENT');
        expect(registre).toContain("'fichiersModelisation'");
        expect(trimestres).toMatch(/const CLES_A_REPARTITION_PROPRE = \['fichiersModelisation'\];/);
        expect(trimestres.match(/if \(CLES_A_REPARTITION_PROPRE\.includes\(nomCle\)\) return;/g)).toHaveLength(3);
    });

    it('la liste reste dans le travail fait sans trimestre : elle n\'est pas une clé « sans rapatriement »', () => {
        const sans = trimestres.match(/const CLES_SANS_RAPATRIEMENT = \[([^\]]*)\]/)[1];
        expect(sans).not.toContain('fichiersModelisation');
    });

    it('la démo, le codex, l\'archive d\'un groupe et le fichier anonymisé la nomment', () => {
        expect(lire('js/codex.js')).toMatch(/var LISTES_DU_DEMO = \[[^\]]*'demo_fichiersModelisation'/);
        expect(lire('js/demo-activation.js')).toMatch(/var LISTES_DES_COPIES_DU_DEMO = \[[^\]]*'demo_fichiersModelisation'/);
        expect(lire('js/reserve.js')).toMatch(/CLES_EXCLUES_ARCHIVE = \[[\s\S]*?'fichiersModelisation'\s*\];/);
        expect(lire('js/codex-data-anonyme.js')).toMatch(/fichiersModelisation: '[^']+',/);
    });

    it('le nom d\'un fichier est échappé dans les étiquettes de l\'outil', () => {
        const outil = lire('js/modelisation.js');
        expect(outil).toContain("title=\"' + echapperHtml(nom) + '\"");
        expect(outil).toContain('echapperHtml(tronquerNom(nom, 22))');
        expect(outil).not.toMatch(/\+ f\.nomFichier \+/);
    });
});
