// Tableau blanc, lot E1 (31 déc. 2026) — les six tableaux d'exemple fournis, sans navigateur.
//
// Jugé ici :
//   1. les exemples eux-mêmes (js/tableau-blanc-exemples.js) : six, toujours les mêmes, sains, sans rien d'une image ;
//   2. ce qu'ils disent de juste : les forces du plan incliné s'annulent, le train d'engrenages est au rapport 2 ;
//   3. ⛔ ils ne sont écrits NULLE PART : la bibliothèque (js/tableau-blanc-bibliotheque.js) les réunit en lisant, et
//      aucun de ses gestes n'écrit un exemple dans la base ; « Utiliser » en fait une copie ordinaire.
//
// Ouverts depuis la fenêtre, sur la vraie page : tests/integration/tableau-blanc-signes.spec.js.
// BREAK-TESTS joués le 31 déc. 2026 : dits au rapport du lot (§ preuves).

import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
let win, cles, E, S, C, T, B, P;

beforeEach(() => {
    cles = new Map();
    const aLaDemande = (k) => /(^|_)tableauBlanc_.|^bibliothequeTableau_./.test(k);
    const ecrire = (k, v) => { cles.set(k, JSON.parse(JSON.stringify(v))); };
    const db = {
        getSync: (k, d = null) => (cles.has(k) && !aLaDemande(k) ? JSON.parse(JSON.stringify(cles.get(k))) : d),
        get: async (k, d = null) => (cles.has(k) ? cles.get(k) : d),
        setSync: ecrire, set: async (k, v) => ecrire(k, v), removeSync: (k) => cles.delete(k), keysSync: () => [...cles.keys()]
    };
    win = chargerScript('js/partage-schemas.js', { db });
    ['js/tableau-blanc-signes.js', 'js/date-en-lettres.js', 'js/tableau-blanc-rangement.js', 'js/tableau-blanc-contenu.js', 'js/tableau-blanc-tableaux.js',
        'js/tableau-blanc-exemples.js', 'js/tableau-blanc-bibliotheque.js', 'js/tableau-blanc-partage.js'].forEach((f) => chargerScript(f, { db }, win));
    win.db = db;
    win.travauxStockage = { stockerBlob: async () => {}, supprimerBlob: async () => {} };
    E = win.TableauBlancExemples; S = win.TableauBlancSignes; C = win.TableauBlancContenu; T = win.TableauBlancTableaux; B = win.TableauBlancBibliotheque; P = win.TableauBlancPartage;
});

const IDS = ['TX_cinema', 'TX_chimie', 'TX_physique', 'TX_genie', 'TX_circulation', 'TX_ecosysteme'];
const TRIM = 'h2031';
const GROUPE = { id: 'GC_A', coursId: 'C1', groupeNum: '00001' };
const signes = (id) => E.contenu(id).objets.filter((o) => o.k === 'signe');
const schemaDe = (id, nom) => signes(id).filter((o) => o.bloc && o.nom === nom)[0];
const toutes = (o, L = []) => { (o.pieces || []).forEach((p) => { L.push(p); toutes(p, L); }); return L; };
const instantane = () => JSON.stringify([...cles.entries()].sort());

describe('exemples · les six tableaux', () => {
    it('six fiches, dans l\'ordre, de source « luciole », sans date ni fichier', () => {
        const F = E.fiches();
        expect(F.map((f) => f.id)).toEqual(IDS);
        expect(F.map((f) => f.nom)).toEqual(['Cinéma : plan de tournage', 'Chimie : atomes et molécules', 'Physique : forces et plan incliné',
            'Génie mécanique : transmission', 'Biologie : circulation sanguine', 'Biologie : écosystème']);
        F.forEach((f) => { expect(f.source).toBe('luciole'); expect(f.exemple).toBe(true); expect(f.images).toBeUndefined(); expect(f.vue).toBeUndefined(); });
        expect(E.estExemple('TX_cinema')).toBe(true);
        expect([E.estExemple('TM_abc'), E.contenu('TM_abc')]).toEqual([false, null]);
    });

    it('⭐ chaque tableau : une collection, au moins un schéma, des titres en texte ordinaire, rien d\'autre', () => {
        IDS.forEach((id) => {
            const O = E.contenu(id).objets;
            expect(O.every((o) => C.estSigne(o) || C.estTexte(o)), id).toBe(true);
            expect(O.filter((o) => C.estSigne(o) && !o.bloc).length, id).toBeGreaterThanOrEqual(10);
            expect(O.filter((o) => o.bloc).length, id).toBeGreaterThanOrEqual(1);
            expect(O.filter((o) => C.estTexte(o)).length, id).toBeGreaterThanOrEqual(4);
            expect(O.every((o) => C.estConnu(o)), id).toBe(true);
        });
    });

    it('⭐ chaque signe est sain selon les bornes d\'un signe REÇU, et le tableau entier passerait au partage', () => {
        IDS.forEach((id) => {
            signes(id).forEach((s) => expect(S.refus(s), id + ' · ' + s.nom).toBeNull());
            expect(P.verifierContenu(E.contenu(id)), id).toEqual([]);
        });
    });

    it('⭐ les ids : uniques dans un tableau, objets et pièces ensemble, et les mêmes à chaque lecture', () => {
        IDS.forEach((id) => {
            const c = E.contenu(id), ids = [];
            c.objets.forEach((o) => { ids.push(o.id); toutes(o).forEach((p) => ids.push(p.id)); });
            expect(new Set(ids).size, id).toBe(ids.length);
            expect(JSON.stringify(E.contenu(id))).toBe(JSON.stringify(c));
        });
        // Lire un tableau avant un autre ne change pas ses ids (chacun compte les siens).
        const seul = chargerScript('js/tableau-blanc-exemples.js', {}).TableauBlancExemples;
        expect(JSON.stringify(seul.contenu('TX_ecosysteme'))).toBe(JSON.stringify(E.contenu('TX_ecosysteme')));
    });

    it('une lecture rend une COPIE : la changer ne change pas l\'exemple', () => {
        const a = E.contenu('TX_chimie');
        a.objets.length = 0;
        expect(E.contenu('TX_chimie').objets.length).toBeGreaterThan(10);
    });

    it('⭐ aucune image, aucun fichier, aucune adresse : que des formes, des lignes et du texte', () => {
        const brut = IDS.map((id) => JSON.stringify(E.contenu(id))).join('');
        expect(brut).not.toMatch(/data:|https?:|\.(png|jpe?g|svg|webp)|"k":"(image|video|tampon)"/i);
        expect(readFileSync(path.join(racine, 'js/tableau-blanc-exemples.js'), 'utf8')).not.toMatch(/data:image|https?:\/\//);
    });

    it('le poids : les six ensemble sous 150 Ko, chacun sous 40 Ko', () => {
        const poids = IDS.map((id) => JSON.stringify(E.contenu(id)).length);
        poids.forEach((p) => expect(p).toBeLessThan(40000));
        expect(poids.reduce((s, p) => s + p, 0)).toBeLessThan(150000);
    });

    it('la réaction de l\'eau à plat montre l\'avant et l\'après, sans étape du milieu', () => {
        const r = schemaDe('TX_chimie', 'Réaction : formation de l\'eau');
        expect(JSON.stringify(r)).not.toMatch(/se d\u00e9font|"ne"|"etapes"/);
        const atomes = toutes(r).filter((p) => p.t === 'texte' && p.ro === 'Symbole').map((p) => p.txt).sort().join('');
        expect(atomes).toBe('HHHHHHHHOOOO');   // quatre H et deux O avant, les mêmes après
    });

    // Lot E2-c : deux schémas se jouent en trois étapes.
    const aLEtape = (s, j) => S.aLEtape(s, j);
    const visibles = (s) => s.pieces.filter((p) => !p.cache);

    it('⭐ le travelling du cinéma a trois étapes : chariot, caméra et personnage avancent ensemble, l\'étiquette ne paraît qu\'à la fin', () => {
        const t = schemaDe('TX_cinema', 'Travelling en trois étapes');
        expect([t.bloc, t.etapes, t.et]).toEqual([1, 3, 0]);
        expect(S.refus(t)).toBeNull();
        const x = (j, nom) => aLEtape(t, j).pieces.filter((p) => p.nom === nom)[0].x;
        [0, 1, 2].forEach((j) => {
            expect([x(j, 'Chariot'), x(j, 'Caméra'), x(j, 'Personnage')]).toEqual([[-230, -230, -230], [-60, -60, -60], [100, 100, 100]][j]);
            expect(x(j, 'Rail')).toBe(0);
            expect(visibles(aLEtape(t, j)).some((p) => p.nom === 'Étiquette')).toBe(j === 2);
        });
        // L'axe des regards suit le personnage qui avance : il part de lui à chaque étape.
        expect([0, 1, 2].map((j) => aLEtape(t, j).pieces.filter((p) => p.nom === 'Axe des regards')[0].p[0])).toEqual([-230, -60, 100]);
        // Le schéma tel qu'il est rangé EST sa première étape.
        expect(JSON.stringify(aLEtape(t, 0).pieces)).toBe(JSON.stringify(t.pieces));
    });

    it('⭐ la formation de l\'eau en trois étapes : les six mêmes atomes à chaque étape, seules les liaisons changent', () => {
        const r = schemaDe('TX_chimie', 'Formation de l\'eau en trois étapes');
        expect([r.bloc, r.etapes, r.et]).toEqual([1, 3, 0]);
        expect(S.refus(r)).toBeNull();
        const a = (j) => visibles(aLEtape(r, j));
        [0, 1, 2].forEach((j) => {
            expect(a(j).filter((p) => p.t === 'groupe').map((p) => p.nom).sort()).toEqual(['Hydrogène', 'Hydrogène', 'Hydrogène', 'Hydrogène', 'Oxygène', 'Oxygène']);
            expect(a(j).filter((p) => p.nom === 'Légende').map((p) => p.txt)).toEqual([['2 H\u2082 + O\u2082', 'Les liaisons se défont', '2 H\u2082O'][j]]);
        });
        const liaisons = (j) => a(j).filter((p) => p.nom === 'Liaison').map((p) => p.mu);
        expect([liaisons(0), liaisons(1), liaisons(2)]).toEqual([[1, 1, 2], [], [1, 1, 1, 1]]);
        // À la dernière étape, chaque liaison va bien d'un oxygène à un hydrogène.
        const fin = a(2), atomes = fin.filter((p) => p.t === 'groupe');
        const au = (x, y) => atomes.filter((g) => Math.hypot(g.x - x, g.y - y) < 1).map((g) => g.nom)[0];
        fin.filter((p) => p.nom === 'Liaison').forEach((l) => {
            expect([au(l.x + l.p[0], l.y + l.p[1]), au(l.x + l.p[2], l.y + l.p[3])]).toEqual(['Oxygène', 'Hydrogène']);
        });
    });

    it('⭐ l\'étape du milieu est dite pour ce qu\'elle est, sur le tableau', () => {
        const textes = E.contenu('TX_chimie').objets.filter((o) => o.k === 'texte').map((o) => o.text).join(' ');
        expect(textes).toMatch(/L'étape du milieu est une image/);
    });

    it('les mentions prudentes des planches sont sur les tableaux', () => {
        const textes = (id) => E.contenu(id).objets.filter((o) => o.k === 'texte').map((o) => o.text).join(' ');
        expect(textes('TX_chimie')).toMatch(/à plat/);
        expect(textes('TX_chimie')).toMatch(/L'eau fait exception/);
        expect(textes('TX_physique')).toMatch(/partent du centre du bloc, une simplification/);
        expect(textes('TX_circulation')).toMatch(/vu de face/);
        expect(textes('TX_ecosysteme')).toMatch(/indicative/);
        expect(textes('TX_ecosysteme')).toMatch(/autour de 10\u00a0%, avec de grands écarts/);
    });
});

describe('exemples · ce qu\'ils disent de juste', () => {
    const vecteur = (g) => { const l = g.t === 'ligne' ? g : g.pieces.filter((p) => p.t === 'ligne')[0]; return [l.p[2] - l.p[0], l.p[3] - l.p[1]]; };
    const longueur = (v) => Math.hypot(v[0], v[1]);

    it('⭐ plan incliné à 30° : les trois forces s\'annulent, N = P·cos 30°, f = P·sin 30°, N perpendiculaire au plan', () => {
        const s = schemaDe('TX_physique', 'Bloc sur un plan incliné');
        const [P_, N, f] = ['Poids', 'Normale', 'Frottement'].map((n) => vecteur(s.pieces.filter((p) => p.nom === n)[0]));
        expect(Math.abs(P_[0] + N[0] + f[0])).toBeLessThan(0.15);
        expect(Math.abs(P_[1] + N[1] + f[1])).toBeLessThan(0.15);
        expect(P_[0]).toBe(0);
        expect(P_[1]).toBeGreaterThan(0);                                             // le poids tire vers le bas de l'écran
        expect(longueur(N) / longueur(P_)).toBeCloseTo(Math.cos(Math.PI / 6), 2);     // 87 %
        expect(longueur(f) / longueur(P_)).toBeCloseTo(0.5, 2);                       // 50 %
        expect(Math.abs(N[0] * f[0] + N[1] * f[1]) / (longueur(N) * longueur(f))).toBeLessThan(0.002);   // N ⟂ f, à un dixième de degré
        expect(Math.atan2(-f[1], f[0]) * 180 / Math.PI).toBeCloseTo(30, 0);           // f monte le long du plan
        const bloc = s.pieces.filter((p) => p.nom === 'Bloc')[0];
        expect(bloc.a).toBe(-30);
        // Les trois flèches partent du même point : le centre du bloc.
        ['Poids', 'Normale', 'Frottement'].forEach((n) => {
            const l = s.pieces.filter((p) => p.nom === n)[0].pieces.filter((p) => p.t === 'ligne')[0];
            expect(Math.abs(l.p[0] - bloc.x)).toBeLessThan(0.11);
            expect(Math.abs(l.p[1] - bloc.y)).toBeLessThan(0.11);
        });
    });

    it('⭐ train d\'engrenages : cercles primitifs de rayons 50 et 100 (20 et 40 dents), tangents', () => {
        const s = schemaDe('TX_genie', 'Train de deux engrenages');
        const roues = s.pieces.filter((p) => p.nom === 'Engrenage');
        const rayon = (g) => g.pieces.filter((p) => p.ro === 'Cercle primitif')[0].w / 2;
        expect(roues.map(rayon)).toEqual([50, 100]);
        expect(roues[1].x - roues[0].x).toBe(150);                                    // la somme des rayons : ils se touchent
        expect(roues[0].y).toBe(roues[1].y);
        const sens = s.pieces.filter((p) => /^Sens/.test(p.nom)).map((p) => p.nom);
        expect(sens).toEqual(['Sens horaire', 'Sens antihoraire']);                   // elles tournent en sens contraires
    });

    it('double circulation : deux vaisseaux bleus, deux rouges, et le pont blanc sous l\'artère pulmonaire', () => {
        const s = schemaDe('TX_circulation', 'Double circulation');
        const coul = (nom) => s.pieces.filter((p) => p.nom === nom)[0].pieces.filter((p) => p.t === 'dessin' && p.tr).map((p) => p.c);
        expect(coul('Veines caves')).toEqual(['#2f5fd0']);
        expect(coul('Artère pulmonaire')).toEqual(['#ffffff', '#2f5fd0']);
        expect(coul('Veines pulmonaires')).toEqual(['#d8322a']);
        expect(coul('Aorte')).toEqual(['#d8322a']);
        const ordre = s.pieces.map((p) => p.nom);
        expect(ordre.indexOf('Veines caves')).toBeLessThan(ordre.indexOf('Artère pulmonaire'));   // le pont passe PAR-DESSUS
    });

    it('réseau alimentaire : dix liens « est mangé par », tous vers le haut (vers celui qui mange)', () => {
        const s = schemaDe('TX_ecosysteme', 'Réseau alimentaire');
        const liens = s.pieces.filter((p) => p.t === 'ligne' && p.nom === 'Est mangé par');
        expect(liens.length).toBe(10);
        liens.forEach((l) => expect(l.p[3]).toBeLessThan(l.p[1]));
    });
});

describe('exemples · ⛔ jamais dans la base', () => {
    const semerUnModele = () => {
        cles.set('bibliothequeTableaux', [{ id: 'TM_1', nom: 'Le mien', fond: 'vierge', source: 'personnel', dateCreation: '2031-01-10T10:00:00Z' }]);
        cles.set('bibliothequeTableau_TM_1', { version: 1, objets: [] });
    };

    it('⭐ `lireFiches` (la liste de la base) n\'a jamais un exemple ; `lireExemples` les donne à part', () => {
        semerUnModele();
        expect(B.lireFiches().map((f) => f.id)).toEqual(['TM_1']);
        expect(B.lireExemples().map((f) => f.id)).toEqual(IDS);
        expect(Object.keys(B.fichiersDesModeles())).toEqual([]);
    });

    it('la fiche et le contenu d\'un exemple se lisent par la bibliothèque, comme ceux d\'un modèle', async () => {
        expect(B.ficheDe('TX_genie').nom).toBe('Génie mécanique : transmission');
        expect(B.ficheDe('TX_inconnu')).toBeNull();
        const c = await B.lireContenu('TX_genie');
        expect(JSON.stringify(c)).toBe(JSON.stringify(E.contenu('TX_genie')));
    });

    it('⭐ lire les six exemples n\'écrit RIEN', async () => {
        semerUnModele();
        const avant = instantane();
        B.lireExemples();
        for (const id of IDS) { B.ficheDe(id); await B.lireContenu(id); }
        expect(instantane()).toBe(avant);
    });

    it('⭐ « Utiliser » : une copie ordinaire dans le trimestre, et rien sous les clés de la bibliothèque', async () => {
        const fiche = await B.utiliser('TX_physique', TRIM, { groupeActif: GROUPE });
        expect([fiche.nom, fiche.modele, fiche.groupeCoursId]).toEqual(['Physique : forces et plan incliné', 'TX_physique', 'GC_A']);
        expect(JSON.stringify(cles.get(TRIM + '_tableauBlanc_' + fiche.id))).toBe(JSON.stringify(E.contenu('TX_physique')));
        expect([...cles.keys()].filter((k) => /^bibliotheque|^imagesTableauxBibliotheque/.test(k))).toEqual([]);
        expect([...cles.keys()].every((k) => k.indexOf(TRIM + '_') === 0)).toBe(true);
        // Une seconde fois : un autre tableau, « (2) ».
        expect((await B.utiliser('TX_physique', TRIM, { groupeActif: GROUPE })).nom).toBe('Physique : forces et plan incliné (2)');
    });

    it('⭐ S2 — le tableau tiré est une copie : le changer ne change pas l\'exemple', async () => {
        const fiche = await B.utiliser('TX_cinema', TRIM, { groupeActif: GROUPE });
        const copie = cles.get(TRIM + '_tableauBlanc_' + fiche.id);
        copie.objets.length = 1;
        expect((await B.lireContenu('TX_cinema')).objets.length).toBeGreaterThan(20);
    });

    it('⭐ renommer, supprimer, remplacer un exemple : refusés, rien d\'écrit', async () => {
        const fiche = await B.utiliser('TX_cinema', TRIM, { groupeActif: GROUPE });
        const avant = instantane();
        expect(B.renommer('TX_cinema', 'Autre nom')).toBeNull();
        expect(await B.supprimer('TX_cinema')).toBe(false);
        expect(await B.garder({ trimestreId: TRIM, id: fiche.id }, { remplacer: 'TX_cinema' })).toBeNull();
        expect(instantane()).toBe(avant);
        expect(B.ficheDe('TX_cinema').nom).toBe('Cinéma : plan de tournage');
    });

    it('⭐ un tableau REÇU qui dit remplacer un exemple devient un modèle neuf : rien ne s\'écrit sous l\'id d\'un exemple', async () => {
        const m = await B.recevoir({ nom: 'Reçu', fond: 'vierge', contenu: { version: 1, objets: [] }, images: [], origine: { auteur: 'Collègue fictive' } }, { remplacer: 'TX_cinema' });
        expect(m.id).toMatch(/^TM_/);
        expect([...cles.keys()].filter((k) => /TX_/.test(k))).toEqual([]);
        expect(B.ficheDe('TX_cinema').nom).toBe('Cinéma : plan de tournage');
    });

    it('garder un tableau tiré d\'un exemple : un modèle PERSONNEL neuf, l\'exemple reste à part', async () => {
        const fiche = await B.utiliser('TX_chimie', TRIM, { groupeActif: GROUPE });
        const m = await B.garder({ trimestreId: TRIM, id: fiche.id }, {});
        expect(m.id).toMatch(/^TM_/);
        expect(m.source).toBe('personnel');
        expect(B.lireFiches().map((f) => f.id)).toEqual([m.id]);
        expect(cles.has('bibliothequeTableau_TX_chimie')).toBe(false);
        expect(B.modelesDuTableau(B.lireFiches(), fiche).map((x) => x.id)).toEqual([m.id]);
    });

    it('sans le fichier des exemples, la bibliothèque lit comme avant', () => {
        delete win.TableauBlancExemples;
        expect(B.lireExemples()).toEqual([]);
        expect(B.ficheDe('TX_cinema')).toBeNull();
    });
});
