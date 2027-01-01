// =====================================================================
// TABLEAU BLANC, lot E2-a (31 déc. 2026) — LES COLLECTIONS DE SIGNES (js/tableau-blanc-collections.js)
// =====================================================================
// Jugé ici :
//   1. les collections fournies sont tirées des six tableaux d'exemple, une seule source, et ne sont écrites nulle part ;
//   2. ce que la palette montre pour une collection, dans son ordre ; « Mes signes » et « Schémas » partout ;
//   3. « Garder » : une copie vérifiée, ramenée à l'origine ; un signe abîmé est refusé ;
//   4. ⛔ supprimer une catégorie ou une collection ne perd aucun signe ; un signe fourni retiré peut être remis ;
//   5. en démo, rien n'entre ; la surface de l'atelier a sa clé à elle.
import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';
import { chargerCodex } from './_helpers/charger-codex.js';
import { tranche } from './_helpers/tranche.js';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const source = (f) => readFileSync(path.join(racine, f), 'utf8');
const Codex = chargerCodex().Codex;

let win, cles, K, E, S;
let trimestreActif;

beforeEach(() => {
    cles = new Map();
    trimestreActif = 'h2031';
    const ecrire = (k, v) => { cles.set(k, JSON.parse(JSON.stringify(v))); };
    const db = {
        getSync: (k, d = null) => (k === 'trimestreActif' ? trimestreActif : (cles.has(k) ? JSON.parse(JSON.stringify(cles.get(k))) : d)),
        get: async (k, d = null) => (cles.has(k) ? cles.get(k) : d),
        setSync: ecrire, set: async (k, v) => ecrire(k, v), removeSync: (k) => cles.delete(k), keysSync: () => [...cles.keys()]
    };
    win = chargerScript('js/partage-schemas.js', { db });
    ['js/tableau-blanc-signes.js', 'js/date-en-lettres.js', 'js/tableau-blanc-rangement.js', 'js/tableau-blanc-contenu.js', 'js/tableau-blanc-tableaux.js',
        'js/tableau-blanc-exemples.js', 'js/tableau-blanc-bibliotheque.js', 'js/tableau-blanc-collections.js'].forEach((f) => chargerScript(f, { db }, win));
    win.db = db;
    K = win.TableauBlancCollections; E = win.TableauBlancExemples; S = win.TableauBlancSignes;
});

const carre = (plus) => Object.assign({ id: 'a', k: 'signe', nom: 'Carré', x: 400, y: 300, a: 0, s: 1, m: 1, pieces: [{ id: 'a1', t: 'rect', w: 120, h: 60, c: '#d8322a' }] }, plus);
const noms = (collection, options) => K.palette(collection, options).map((c) => c.nom);
const categorie = (collection, id, options) => K.palette(collection, options).filter((c) => c.id === id)[0];
const idDe = (collection, nom) => K.palette(collection, { toutes: true }).flatMap((c) => c.signes).filter((x) => x.nom === nom)[0].id;
const instantane = () => JSON.stringify([...cles.entries()].sort());

describe('collections · ce qui est fourni', () => {
    it('⭐ cinq collections de Luciole, dans l\'ordre du menu ; les deux tableaux de biologie n\'en font qu\'une', () => {
        expect(K.collections()).toEqual([
            { id: 'cinema', nom: 'Cinéma', fournie: true }, { id: 'chimie', nom: 'Chimie', fournie: true }, { id: 'physique', nom: 'Physique', fournie: true },
            { id: 'genie', nom: 'Génie mécanique', fournie: true }, { id: 'biologie', nom: 'Biologie', fournie: true }]);
        expect(noms('biologie').slice(0, 8)).toEqual(['Les objets (circulation)', 'Les liens (circulation)', 'Les marques (circulation)', 'Les assemblages courants (circulation)',
            'Les objets (écosystème)', 'Les liens (écosystème)', 'Les marques (écosystème)', 'Les assemblages courants (écosystème)']);
    });

    it('⭐ UNE SEULE SOURCE : chaque signe d\'une collection est, tel quel, un signe de son tableau d\'exemple', () => {
        const duTableau = {};
        E.fiches().forEach((f) => E.contenu(f.id).objets.forEach((o) => { if (o.k === 'signe') duTableau[o.id] = JSON.stringify(o); }));
        let vus = 0;
        E.collections().forEach((c) => {
            c.categories.forEach((k) => k.signes.forEach((s) => { expect(JSON.stringify(s), s.nom).toBe(duTableau[s.id]); expect(s.bloc).toBeUndefined(); vus++; }));
            c.schemas.forEach((s) => { expect(JSON.stringify(s)).toBe(duTableau[s.id]); expect(s.bloc).toBe(1); vus++; });
        });
        // Aucun signe d'un tableau n'est laissé hors des collections.
        expect(vus).toBe(Object.keys(duTableau).length);
    });

    it('la palette du cinéma : ses quatre catégories, « Mes signes », puis « Schémas » avec ses quatre schémas', () => {
        expect(noms('cinema')).toEqual(['Plateau', 'Décor', 'Éclairage', 'Repères', 'Mes signes', 'Schémas']);
        expect(categorie('cinema', K.SCHEMAS).signes.map((s) => [s.nom, s.schema, s.fourni])).toEqual([
            ['Restaurant, trois caméras', true, true], ['Éclairage en trois points', true, true], ['Règle du 180°', true, true], ['Travelling en trois étapes', true, true]]);
        expect(categorie('cinema', 'CF_cin-2').signes.map((s) => s.nom)).toEqual(['Personnage', 'Caméra', 'Position', 'Déplacement']);
    });

    it('⭐ lire les collections et la palette n\'écrit RIEN ; `signeDe` rend une copie', () => {
        K.collections(); K.palette('chimie'); K.palette('chimie', { toutes: true }); K.retiresDe('chimie'); K.lireReglages(); K.lireSignes(); K.lireAtelier();
        expect([...cles.keys()]).toEqual([]);
        const id = idDe('cinema', 'Personnage');
        const un = K.signeDe(id);
        un.pieces.length = 0;
        expect(K.signeDe(id).pieces.length).toBeGreaterThan(0);
        expect(K.signeDe('rien')).toBeNull();
    });
});

describe('collections · garder un signe', () => {
    it('⭐ une copie ramenée à l\'origine, sous un id neuf, dans « Mes signes » de TOUTES les collections', () => {
        const source = carre();
        const fiche = K.garder(source, { nom: '  Mon   carré ' });
        expect(fiche.id).toMatch(/^SG_/);
        expect([fiche.nom, fiche.signe.nom, fiche.categorie, fiche.schema]).toEqual(['Mon carré', 'Mon carré', K.MES_SIGNES, undefined]);
        expect(S.centre(fiche.signe).map(Math.round)).toEqual([0, 0]);
        expect([source.x, source.y]).toEqual([400, 300]);   // l'original n'est pas touché
        ['cinema', 'chimie', 'biologie'].forEach((c) => expect(categorie(c, K.MES_SIGNES).signes.map((s) => s.nom)).toEqual(['Mon carré']));
        expect([...cles.keys()]).toEqual([K.CLE_SIGNES]);
    });

    it('un schéma gardé va aux schémas, d\'un bloc ; un signe libéré d\'un schéma oublie d\'où il vient', () => {
        const fiche = K.garder(carre({ b: 'm', bn: 'Montage' }), { schema: true, nom: 'Mon montage' });
        expect([fiche.schema, fiche.signe.bloc, fiche.signe.b, fiche.signe.bn]).toEqual([true, 1, undefined, undefined]);
        expect(categorie('physique', K.SCHEMAS).signes.map((s) => s.nom)).toEqual(['Bloc sur un plan incliné', 'Mon montage']);
        expect(categorie('physique', K.MES_SIGNES).signes).toEqual([]);
        expect(K.garder(carre({ bloc: 1 }), {}).signe.bloc).toBeUndefined();
    });

    it('⭐ refusés : ce qui n\'est pas un signe, un signe abîmé ; rien n\'est écrit', () => {
        expect(K.garder({ id: 'x', k: 'texte', x: 0, y: 0, text: 'a' })).toBeNull();
        expect(K.garder(carre({ pieces: [{ id: 'p', t: 'script' }] }))).toBeNull();
        expect(K.garder(carre({ x: Infinity }))).toBeNull();
        expect([...cles.keys()]).toEqual([]);
    });

    it('remplacer : le même id, la même date, le dessin neuf ; un id inconnu ajoute', () => {
        const un = K.garder(carre(), { nom: 'Un' });
        const deux = K.garder(carre({ pieces: [{ id: 'z', t: 'ellipse', w: 10, h: 10 }] }), { nom: 'Deux', remplacer: un.id });
        expect([deux.id, deux.dateCreation, deux.signe.pieces[0].t]).toEqual([un.id, un.dateCreation, 'ellipse']);
        expect(K.lireSignes().length).toBe(1);
        K.garder(carre(), { remplacer: 'SG_inconnu' });
        expect(K.lireSignes().length).toBe(2);
    });

    it('renommer, monter et descendre parmi les siens', () => {
        const a = K.garder(carre(), { nom: 'A' }), b = K.garder(carre(), { nom: 'B' }), s = K.garder(carre(), { nom: 'S', schema: true }), c = K.garder(carre(), { nom: 'C' });
        expect(K.renommerSigne(a.id, 'Alpha').signe.nom).toBe('Alpha');
        expect(K.renommerSigne(a.id, '   ')).toBeNull();
        K.deplacerSigne(c.id, -1);   // saute le schéma, qui n'est pas des siens
        expect(categorie('cinema', K.MES_SIGNES).signes.map((x) => x.nom)).toEqual(['Alpha', 'C', 'B']);
        expect(K.deplacerSigne(a.id, -1)).toBeNull();
        expect([b.id, s.id].every(Boolean)).toBe(true);
    });
});

describe('collections · catégories et collections à soi', () => {
    it('une catégorie rangée dans une collection ne paraît que là ; sans collection, partout ; avant « Mes signes »', () => {
        const ici = K.creerCategorie('Mes caméras', 'cinema'), partout = K.creerCategorie('Flèches');
        K.rangerSigne(K.garder(carre(), { nom: 'Grue' }).id, ici.id);
        expect(noms('cinema')).toEqual(['Plateau', 'Décor', 'Éclairage', 'Repères', 'Mes caméras', 'Flèches', 'Mes signes', 'Schémas']);
        expect(noms('chimie').slice(-3)).toEqual(['Flèches', 'Mes signes', 'Schémas']);
        expect(categorie('cinema', ici.id).signes.map((s) => s.nom)).toEqual(['Grue']);
        K.placerCategorie(ici.id, null);
        expect(noms('chimie')).toContain('Mes caméras');
        expect([partout.collection, K.creerCategorie('  ')]).toEqual([null, null]);
    });

    it('⭐ SUPPRIMER UNE CATÉGORIE NE PERD AUCUN SIGNE : les siens paraissent dans « Mes signes »', () => {
        const cat = K.creerCategorie('À moi', 'cinema');
        const fiche = K.garder(carre(), { nom: 'Grue', categorie: cat.id });
        K.supprimerCategorie(cat.id);
        expect(noms('cinema')).not.toContain('À moi');
        expect(categorie('cinema', K.MES_SIGNES).signes.map((s) => s.id)).toEqual([fiche.id]);
        expect(K.lireSignes().length).toBe(1);
        expect(K.supprimerCategorie('CT_inconnue')).toBeNull();
    });

    it('⭐ SUPPRIMER UNE COLLECTION À SOI : ses catégories et leurs signes restent, visibles partout', () => {
        const co = K.creerCollection('Théâtre');
        expect(K.collections().slice(-1)[0]).toEqual({ id: co.id, nom: 'Théâtre', fournie: false });
        const cat = K.creerCategorie('Scène', co.id);
        K.garder(carre(), { nom: 'Rideau', categorie: cat.id });
        expect(noms(co.id)).toEqual(['Scène', 'Mes signes', 'Schémas']);
        K.renommerCollection(co.id, 'Arts de la scène');
        expect(K.collections().slice(-1)[0].nom).toBe('Arts de la scène');
        K.supprimerCollection(co.id);
        expect(K.collections().length).toBe(5);
        expect(categorie('chimie', cat.id).signes.map((s) => s.nom)).toEqual(['Rideau']);
    });

    it('cacher une catégorie, fournie ou à soi : elle sort de la palette, pas de la fenêtre de rangement', () => {
        K.montrerCategorie('CF_cin-16', false);
        K.montrerCategorie(K.SCHEMAS, false);
        expect(noms('cinema')).toEqual(['Plateau', 'Éclairage', 'Repères', 'Mes signes']);
        expect(noms('cinema', { toutes: true })).toEqual(['Plateau', 'Décor', 'Éclairage', 'Repères', 'Mes signes', 'Schémas']);
        expect(categorie('cinema', 'CF_cin-16', { toutes: true }).cachee).toBe(true);
        K.montrerCategorie('CF_cin-16', true);
        expect(noms('cinema')).toContain('Décor');
    });

    it('monter et descendre une catégorie à soi ; renommer', () => {
        const a = K.creerCategorie('A'), b = K.creerCategorie('B');
        K.deplacerCategorie(b.id, -1);
        expect(noms('genie').slice(-4)).toEqual(['B', 'A', 'Mes signes', 'Schémas']);
        expect(K.deplacerCategorie(b.id, -1)).toBeNull();
        K.renommerCategorie(a.id, 'Alpha');
        expect(noms('genie')).toContain('Alpha');
    });
});

describe('collections · retirer et remettre', () => {
    it('⭐ un signe FOURNI retiré sort de la palette, n\'efface rien, et se remet', () => {
        const perso = idDe('cinema', 'Personnage');
        expect(K.retirerSigne(perso)).toBe('retire');
        expect(categorie('cinema', 'CF_cin-2').signes.map((s) => s.nom)).toEqual(['Caméra', 'Position', 'Déplacement']);
        expect(K.retiresDe('cinema').map((s) => s.nom)).toEqual(['Personnage']);
        expect(K.retiresDe('chimie')).toEqual([]);
        expect(E.contenu('TX_cinema').objets.some((o) => o.id === perso)).toBe(true);   // le tableau d'exemple garde le sien
        expect([...cles.keys()]).toEqual([K.CLE_REGLAGES]);
        K.remettreSigne(perso);
        expect(categorie('cinema', 'CF_cin-2').signes.map((s) => s.nom)[0]).toBe('Personnage');
        expect(K.remettreSigne(perso)).toBeNull();
    });

    it('un signe créé retiré est supprimé ; un id inconnu ne fait rien', () => {
        const f = K.garder(carre(), {});
        expect(K.retirerSigne(f.id)).toBe('supprime');
        expect(K.lireSignes()).toEqual([]);
        expect(K.retirerSigne('rien')).toBeNull();
    });
});

describe('collections · la démo et l\'atelier', () => {
    it('⭐ en démo, RIEN n\'entre : ni signe, ni catégorie, ni retrait, ni surface', () => {
        trimestreActif = 'demo';
        expect(win.TableauBlancBibliotheque.estDeLaDemo(trimestreActif)).toBe(true);
        const avant = instantane();
        expect([K.garder(carre(), {}), K.creerCategorie('X'), K.creerCollection('Y'), K.retirerSigne(idDe('cinema', 'Personnage')), K.montrerCategorie(K.SCHEMAS, false),
            K.enregistrerAtelier({ objets: [carre()] })]).toEqual([null, null, null, null, null, null]);
        expect(instantane()).toBe(avant);
        expect(noms('cinema').length).toBe(6);   // la palette, elle, se lit
    });

    it('la surface de l\'atelier : sa clé à elle, relue telle quelle, un objet d\'une sorte future gardé', () => {
        expect(K.lireAtelier().objets).toEqual([]);
        expect(K.enregistrerAtelier({ version: 1, objets: [carre(), { id: 'f', k: 'futur', z: 1 }] })).toBe(true);
        expect(K.lireAtelier().objets.map((o) => o.k)).toEqual(['signe', 'futur']);
        expect([...cles.keys()]).toEqual([K.CLE_ATELIER]);
    });

    it('des réglages abîmés se lisent comme vides, sans rien casser', () => {
        cles.set(K.CLE_REGLAGES, { collections: 'x', categories: [null, { nom: 'sans id' }], cachees: [3], retires: null });
        cles.set(K.CLE_SIGNES, [null, { id: 'SG_1' }, { id: 'SG_2', nom: 'Bon', signe: carre() }]);
        expect(K.lireReglages()).toEqual({ version: 1, collections: [], categories: [], cachees: [], retires: [] });
        expect(categorie('cinema', K.MES_SIGNES).signes.map((s) => s.nom)).toEqual(['Bon']);
    });
});

describe('collections · les bornes', () => {
    it('⛔ une palette pleine refuse un signe de plus, sans rien écrire ; remplacer un signe y reste permis', () => {
        const pleine = Array.from({ length: K.SIGNES_MAX }, (_, i) => ({ id: 'SG_' + i, nom: 'n' + i, categorie: K.MES_SIGNES, signe: carre({ id: 'SG_' + i }), dateCreation: '2031-01-10T10:00:00Z' }));
        cles.set(K.CLE_SIGNES, pleine);
        const avant = instantane();
        expect(K.garder(carre(), { nom: 'De trop' })).toBeNull();
        expect(instantane()).toBe(avant);
        expect(K.garder(carre(), { nom: 'À la place', remplacer: 'SG_7' }).id).toBe('SG_7');
        expect(K.lireSignes().length).toBe(K.SIGNES_MAX);
    });

    it('⛔ un schéma ne se range pas dans une catégorie de signes : il reste aux schémas', () => {
        const schema = K.garder(carre(), { nom: 'Montage', schema: true });
        const cat = K.creerCategorie('Verrerie');
        const avant = instantane();
        expect(K.rangerSigne(schema.id, cat.id)).toBeNull();
        expect(instantane()).toBe(avant);
        expect(categorie('cinema', K.SCHEMAS).signes.map((x) => x.nom)).toContain('Montage');
    });
});

describe('collections · les registres et le codex', () => {
    const fiche = (id, nom, plus) => Object.assign({ id, nom, categorie: 'CT_mes', signe: carre({ id, nom, x: 0, y: 0 }), dateCreation: '2031-01-10T10:00:00Z' }, plus);

    function reunir(local, externe, choix = {}) {
        const analyse = Codex._analyserFusion(local, externe, {});
        const apres = JSON.parse(JSON.stringify(local));
        Codex._clesAEcrire(analyse, choix).forEach((k) => {
            const v = Codex._valeurApresFusion(k, local[k] === undefined ? null : local[k], externe, analyse, choix, {});
            if (v !== undefined) apres[k] = v;
        });
        return { analyse, apres };
    }

    it('⭐ les trois clés sont GLOBALES : les boucles du démarrage ne les versent dans aucun trimestre', () => {
        const globales = tranche(source('js/trimestres.js'), 'const CLES_GLOBALES = [', '];');
        [K.CLE_SIGNES, K.CLE_REGLAGES, K.CLE_ATELIER].forEach((k) => expect(globales, k).toContain("'" + k + "'"));
        expect([K.CLE_SIGNES, K.CLE_REGLAGES, K.CLE_ATELIER]).toEqual(['signesTableauBlanc', 'signesReglages', 'signesAtelier']);
    });

    it('le registre des données nomme les trois clés et leur seul point d\'accès', () => {
        const doc = source('docs/DATA-OWNERSHIP.md');
        ['signesTableauBlanc', 'signesReglages', 'signesAtelier'].forEach((k) => {
            const ligne = doc.split('\n').filter((l) => l.indexOf('| `' + k + '` |') === 0)[0];
            expect(ligne, k).toBeTruthy();
            expect(ligne).toContain('tableau-blanc-collections.js');
        });
    });

    it('⭐ réunion de deux codex : un signe seulement dans l\'autre vient ; ceux d\'ici restent ; aucun doublon', () => {
        const local = { signesTableauBlanc: [fiche('SG_ici', 'Ici')] };
        const externe = { signesTableauBlanc: [fiche('SG_ici', 'Ici'), fiche('SG_labas', 'Là-bas')] };
        const { analyse, apres } = reunir(local, externe);
        expect(analyse.conflits).toEqual([]);
        expect(apres.signesTableauBlanc.map((f) => f.id)).toEqual(['SG_ici', 'SG_labas']);
        expect(apres.signesTableauBlanc[1].signe.pieces).toEqual(externe.signesTableauBlanc[1].signe.pieces);
    });

    it('⭐ le même signe changé des deux côtés : UNE différence montrée ; « garder ici » ne change rien, « prendre l\'autre » prend le sien', () => {
        const local = { signesTableauBlanc: [fiche('SG_1', 'Ici')] };
        const externe = { signesTableauBlanc: [fiche('SG_1', 'Renommé là-bas')] };
        const garde = reunir(local, externe, {});
        expect(garde.analyse.conflits).toEqual([{ cle: 'signesTableauBlanc', id: 'SG_1' }]);
        expect(garde.apres).toEqual(local);
        expect(reunir(local, externe, { 'signesTableauBlanc\nSG_1': 'externe' }).apres.signesTableauBlanc[0].nom).toBe('Renommé là-bas');
    });

    it('⭐ le rangement et la surface de l\'atelier se réunissent d\'un bloc : sans choix, ceux d\'ici restent ; absents ici, ceux de l\'autre viennent', () => {
        const ici = { version: 1, collections: [], categories: [{ id: 'CT_a', nom: 'Ici', collection: null }], cachees: [], retires: [] };
        const labas = { version: 1, collections: [], categories: [{ id: 'CT_b', nom: 'Là-bas', collection: null }], cachees: [], retires: ['cin-3'] };
        const surface = { version: 1, objets: [carre()] };
        expect(reunir({ signesReglages: ici }, { signesReglages: labas }).apres.signesReglages).toEqual(ici);
        const venu = reunir({}, { signesReglages: labas, signesAtelier: surface }).apres;
        expect(venu.signesReglages).toEqual(labas);
        expect(venu.signesAtelier).toEqual(surface);
    });

    it('le codex sait nommer les trois clés (aucune ne paraît sous son nom de code dans la fenêtre de réunion)', () => {
        const s = source('js/codex.js');
        ['signesTableauBlanc: { nom:', 'signesReglages: { nom:', 'signesAtelier: { nom:'].forEach((t) => expect(s, t).toContain(t));
        const partagees = tranche(s, 'function _estBiblioPartagee(cle)', '\n}');
        expect(partagees).toContain("'signesTableauBlanc'");
    });
});
