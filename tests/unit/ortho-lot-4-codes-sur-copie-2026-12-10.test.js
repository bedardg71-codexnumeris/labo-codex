/**
 * BANC (10 déc. 2026) — ORTHOPÉDAGOGIE, LOT 4 : LES CODES D'UNE COPIE ET LE DIAGNOSTIC ERREURS-MOTS, SANS NOTE.
 *
 * Plan : plans de travail/PLAN-2026-12-10-ortho-lot-4-codes-sur-une-copie.md. Rapport : RAPPORT-2026-12-10-ortho-lot-4…
 * Schéma : docs/orthopedagogie/SCHEMA-dossiers-service.md, § 2 ter.
 *
 * Sur les modules RÉELS (`dossiers-service.js`, `vue-orthopedagogie.js`, les modules de cibles) :
 *   C1  la grille de codes du service : vide au départ ; un code (4 caractères au plus, sans espace, unique sans égard à la
 *       casse) et un nom, une famille facultative ; ses refus ; un code garde son identité quand on change son nom ;
 *   C2  le seuil : 30 mots par erreur d'office ; réglable ; ses refus ;
 *   C3  un code déjà compté dans un relevé ne se retire pas et ne change pas de lettres ; son nom et sa famille, oui ;
 *   C4  le relevé d'une copie : la date, le nombre de mots, le compte de chaque code, une séance facultative ; ses refus ;
 *       rattaché au dossier par son identité, à l'épisode en cours (sans séance) ou à sa séance ;
 *   C5  le diagnostic, vérifié à la main sur deux copies de longueurs différentes : au total, par code, par famille ;
 *       zéro erreur ; aucune note, aucun niveau, aucun pourcentage ;
 *   C6  annuler un relevé : il reste, marqué ; rien ne s'efface ;
 *   C7  le stock reste à la version 2 ; un geste du lot 2 garde les codes et les relevés tels quels ; un stock du lot 2 se
 *       lit sans codes ni relevés, et rien n'y est écrit à la lecture ;
 *   C8  la vue : l'écran « Codes » sous « Réglages du service » ; le dossier montre ses relevés et leur diagnostic ; tout
 *       texte est échappé ; aucune note ; aucun gestionnaire en ligne.
 *
 * Données fictives : Zoé Tremblay-Fictif ; codes « ACC » (Accord, fictif), « SYN » (Syntaxe, fictif), « PO » (Ponctuation,
 * fictif) — inventés, ce ne sont pas ceux d'une orthopédagogue. BREAK-TEST : journal au rapport, § « Break-test ».
 */
import { describe, it, expect } from 'vitest';
import { JSDOM } from 'jsdom';
import { chargerScript } from './_helpers/charger-script.js';
import { dbBanc } from './_helpers/bac-suivi.js';
import { fonctionsDeLEchelle } from './_helpers/moteur-cibles.js';

const clone = (x) => JSON.parse(JSON.stringify(x));
const COURS = 'COURS_service_fictif';
const ZOE = { da: '9000001', nom: 'Tremblay-Fictif', prenom: 'Zoé' };
const AUJOURDHUI = (() => { const d = new Date(); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; })();
const GRILLE = [
    { code: 'ACC', nom: 'Accord (fictif)', famille: 'Grammaire (fictive)' },
    { code: 'SYN', nom: 'Syntaxe (fictive)', famille: 'Grammaire (fictive)' },
    { code: 'PO', nom: 'Ponctuation (fictive)', famille: '' }
];

function monter({ store = {} } = {}) {
    const journal = [];
    const db = dbBanc(store, journal);
    const win = { estEnModeDemo: () => false };
    const globaux = { db, cle: (k) => (k === 'dossiersService' ? k : 'a2026_' + k), ...fonctionsDeLEchelle() };
    for (const f of ['js/pratiques/ensembles-cibles.js', 'js/pratiques/inscriptions-cibles.js', 'js/pratiques/note-cibles.js', 'js/orthopedagogie/dossiers-service.js']) chargerScript(f, globaux, win);
    return { win, DS: win.DossiersService, store, journal, globaux };
}
const service = (m) => m.store.dossiersService.services[COURS];
const idsDe = (m) => Object.fromEntries(service(m).codes.map((c) => [c.code, c.id]));

/** Le dossier de Zoé et la grille de trois codes. */
async function depart(m) {
    const dossier = (await m.DS.ouvrirDossier(COURS, ZOE)).dossier;
    const r = await m.DS.enregistrerCodes(COURS, GRILLE, 30);
    expect(r.ok).toBe(true);
    return { dossier, ids: idsDe(m) };
}

/* ================================================================ C1 */
describe('C1 · la grille de codes du service', () => {
    it('vide au départ, sans rien écrire ; enregistrée, chaque code a son identité, son code, son nom, sa famille', async () => {
        const m = monter();
        const propose = m.DS.lireService(COURS);
        expect(m.DS.codesDuService(propose)).toEqual([]);
        expect(m.store.dossiersService).toBeUndefined();
        await depart(m);
        const codes = m.DS.codesDuService(m.DS.lireService(COURS));
        expect(codes.map((c) => [c.code, c.nom, c.famille])).toEqual(GRILLE.map((c) => [c.code, c.nom, c.famille]));
        expect(codes.every((c) => /^COD_/.test(c.id))).toBe(true);
        expect(Object.keys(codes[0]).sort()).toEqual(['code', 'famille', 'id', 'nom']);
    });
    it('refus : un code vide, un nom vide, plus de 4 caractères, une espace, deux fois le même code sans égard à la casse', () => {
        const m = monter();
        const M = m.DS.MOTIFS;
        expect(m.DS.motifsRefusCodes([{ code: '', nom: 'x' }])).toEqual([M.CODE_COPIE_INCOMPLET]);
        expect(m.DS.motifsRefusCodes([{ code: 'AB', nom: '  ' }])).toEqual([M.CODE_COPIE_INCOMPLET]);
        expect(m.DS.motifsRefusCodes([{ code: 'ABCDE', nom: 'x' }])).toEqual([M.CODE_COPIE_LONG('ABCDE')]);
        expect(m.DS.motifsRefusCodes([{ code: 'A B', nom: 'x' }])).toEqual([M.CODE_COPIE_ESPACE('A B')]);
        expect(m.DS.motifsRefusCodes([{ code: 'acc', nom: 'x' }, { code: 'ACC', nom: 'y' }])).toEqual([M.CODE_COPIE_DOUBLE('ACC')]);
        expect(m.DS.motifsRefusCodes([{ code: 'P-G', nom: 'x' }, { code: 'é', nom: 'y' }])).toEqual([]);
        expect(m.DS.motifsRefusCodes([])).toEqual([]);   // une grille vide s'enregistre : on peut tout retirer avant le premier relevé
    });
    it('une ligne entièrement vide est ignorée ; un code dont on change le nom garde son identité ; un refus n\'écrit rien', async () => {
        const m = monter();
        const { ids } = await depart(m);
        const avant = clone(m.store.dossiersService);
        const r = await m.DS.enregistrerCodes(COURS, [...GRILLE, { code: 'ACC', nom: 'Doublon' }], 30);
        expect(r.ok).toBe(false);
        expect(m.store.dossiersService).toEqual(avant);
        const lignes = m.DS.codesDuService(m.DS.lireService(COURS)).map((c) => ({ id: c.id, code: c.code, nom: c.nom, famille: c.famille }));
        lignes[0].nom = 'Accord dans le groupe (fictif)';
        expect((await m.DS.enregistrerCodes(COURS, [...lignes, { code: '', nom: '', famille: '' }], 30)).ok).toBe(true);
        const apres = m.DS.codesDuService(m.DS.lireService(COURS));
        expect(apres).toHaveLength(3);
        expect(apres[0]).toEqual({ id: ids.ACC, code: 'ACC', nom: 'Accord dans le groupe (fictif)', famille: 'Grammaire (fictive)' });
    });
});

/* ================================================================ C2 */
describe('C2 · le seuil, en mots par erreur', () => {
    it('30 d\'office, sans rien écrire ; réglable ; refus : vide, zéro, négatif, illisible, plus de 1000', async () => {
        const m = monter();
        expect(m.DS.SEUIL_DEPART).toBe(30);
        expect(m.DS.seuilDuService(m.DS.lireService(COURS))).toBe(30);
        await depart(m);
        expect(service(m).seuilMotsParErreur).toBe(30);
        expect((await m.DS.enregistrerCodes(COURS, GRILLE, '45')).ok).toBe(true);
        expect(m.DS.seuilDuService(m.DS.lireService(COURS))).toBe(45);
        for (const mauvais of ['', '0', '-3', 'trente', '1001', '12,5']) {
            const r = await m.DS.enregistrerCodes(COURS, GRILLE, mauvais);
            expect(r).toEqual({ ok: false, motif: m.DS.MOTIFS.SEUIL });
        }
        expect(m.DS.seuilDuService(m.DS.lireService(COURS))).toBe(45);
    });
});

/* ================================================================ C3 */
describe('C3 · un code déjà compté', () => {
    it('ne se retire pas, ne change pas de lettres ; son nom et sa famille changent', async () => {
        const m = monter();
        const { dossier, ids } = await depart(m);
        await m.DS.releverCopie(COURS, { dossierId: dossier.id, date: AUJOURDHUI, mots: 300, comptes: { [ids.ACC]: 2, [ids.SYN]: 0, [ids.PO]: 0 } });
        const lignes = m.DS.codesDuService(m.DS.lireService(COURS)).map((c) => ({ ...c }));
        const M = m.DS.MOTIFS;
        // ACC est compté (2) ; SYN et PO valent 0 dans ce relevé : ils n'ont rien compté, ils se retirent.
        expect((await m.DS.enregistrerCodes(COURS, lignes.slice(1), 30)).motif).toBe(M.CODE_COPIE_COMPTE('ACC'));
        expect((await m.DS.enregistrerCodes(COURS, [{ ...lignes[0], code: 'ACD' }, ...lignes.slice(1)], 30)).motif).toBe(M.CODE_COPIE_COMPTE('ACC'));
        expect((await m.DS.enregistrerCodes(COURS, [{ ...lignes[0], code: 'acc', nom: 'Accord, renommé (fictif)', famille: '' }], 30)).ok).toBe(true);
        const restants = m.DS.codesDuService(m.DS.lireService(COURS));
        expect(restants).toEqual([{ id: ids.ACC, code: 'acc', nom: 'Accord, renommé (fictif)', famille: '' }]);
        // Le relevé garde le code et le nom DE SON MOMENT.
        const releve = service(m).releves[0];
        expect(releve.comptes.find((c) => c.codeId === ids.ACC)).toMatchObject({ code: 'ACC', nom: 'Accord (fictif)', famille: 'Grammaire (fictive)', nombre: 2 });
    });
    it('un relevé annulé compte encore : son code ne se retire pas (on ne supprime rien, ses traces doivent se lire)', async () => {
        const m = monter();
        const { dossier, ids } = await depart(m);
        const r = await m.DS.releverCopie(COURS, { dossierId: dossier.id, date: AUJOURDHUI, mots: 300, comptes: { [ids.PO]: 1 } });
        await m.DS.annulerReleve(COURS, r.releve.id);
        const lignes = m.DS.codesDuService(m.DS.lireService(COURS)).filter((c) => c.code !== 'PO');
        expect((await m.DS.enregistrerCodes(COURS, lignes, 30)).motif).toBe(m.DS.MOTIFS.CODE_COPIE_COMPTE('PO'));
    });
});

/* ================================================================ C4 */
describe('C4 · le relevé d\'une copie', () => {
    it('sans séance : rattaché au dossier (jamais au DA) et à l\'épisode en cours ; chaque code de la grille y paraît, 0 compris', async () => {
        const m = monter();
        const { dossier, ids } = await depart(m);
        const r = await m.DS.releverCopie(COURS, { dossierId: dossier.id, date: '2026-11-20', mots: '450', comptes: { [ids.ACC]: '3', [ids.SYN]: 1 }, remarque: '  Copie fictive.  ' });
        expect(r.ok).toBe(true);
        const releve = service(m).releves[0];
        expect(Object.keys(releve).sort()).toEqual(['annulation', 'comptes', 'date', 'dossierId', 'episodeId', 'horodatage', 'id', 'mots', 'remarque', 'seanceId']);
        expect(releve).toMatchObject({ dossierId: dossier.id, seanceId: null, episodeId: dossier.episodes[0].id, date: '2026-11-20', mots: 450, remarque: 'Copie fictive.', annulation: null });
        expect(/^REL_/.test(releve.id)).toBe(true);
        expect(JSON.stringify(releve)).not.toContain('9000001');
        expect(releve.comptes.map((c) => [c.code, c.nombre])).toEqual([['ACC', 3], ['SYN', 1], ['PO', 0]]);
    });
    it('dans une séance du dossier : `seanceId`, et pas d\'`episodeId` (la séance dit son épisode)', async () => {
        const m = monter();
        const { dossier, ids } = await depart(m);
        const seance = (await m.DS.inscrireSeance(COURS, dossier.id, { date: AUJOURDHUI, description: 'Séance fictive.' })).seance;
        const r = await m.DS.releverCopie(COURS, { dossierId: dossier.id, seanceId: seance.id, date: 'ignorée', mots: 200, comptes: { [ids.PO]: 4 } });
        expect(r.ok).toBe(true);
        const releve = service(m).releves[0];
        expect(releve.seanceId).toBe(seance.id);
        expect(releve.episodeId).toBeNull();
        expect(releve.date).toBe(AUJOURDHUI);   // la date de la séance
    });
    it('refus, et rien n\'est écrit : dossier introuvable, date, mots absents ou nuls, compte négatif ou fractionnaire, code inconnu, grille vide, séance introuvable', async () => {
        const m = monter();
        const M = m.DS.MOTIFS;
        const zoe = (await m.DS.ouvrirDossier(COURS, ZOE)).dossier;
        expect((await m.DS.releverCopie(COURS, { dossierId: zoe.id, date: AUJOURDHUI, mots: 100, comptes: {} })).motif).toBe(M.SANS_CODES);
        await m.DS.enregistrerCodes(COURS, GRILLE, 30);
        const ids = idsDe(m);
        const avant = clone(m.store.dossiersService);
        const base = { dossierId: zoe.id, date: AUJOURDHUI, mots: 100, comptes: { [ids.ACC]: 1 } };
        const cas = [
            [{ ...base, dossierId: 'DOS_inconnu' }, M.DOSSIER_INTROUVABLE],
            [{ ...base, date: '2026-02-31' }, M.DATE],
            [{ ...base, mots: '' }, M.MOTS_COPIE],
            [{ ...base, mots: 0 }, M.MOTS_COPIE],
            [{ ...base, mots: 12.5 }, M.MOTS_COPIE],
            [{ ...base, comptes: { [ids.ACC]: -1 } }, M.COMPTE_CODE('ACC')],
            [{ ...base, comptes: { [ids.ACC]: 1.5 } }, M.COMPTE_CODE('ACC')],
            [{ ...base, comptes: { COD_inconnu: 2 } }, M.CODE_COPIE_INCONNU],
            [{ ...base, seanceId: 'SEA_inconnue' }, M.SEANCE_INTROUVABLE]
        ];
        for (const [saisie, motif] of cas) expect(await m.DS.releverCopie(COURS, saisie)).toEqual({ ok: false, motif });
        expect(m.store.dossiersService).toEqual(avant);
    });
    it('aucune erreur est un relevé valide', async () => {
        const m = monter();
        const { dossier } = await depart(m);
        expect((await m.DS.releverCopie(COURS, { dossierId: dossier.id, date: AUJOURDHUI, mots: 250, comptes: {} })).ok).toBe(true);
    });
});

/* ================================================================ C5 */
describe('C5 · le diagnostic erreurs-mots, vérifié à la main', () => {
    it('copie 1 : 450 mots, ACC 3, SYN 2, PO 5 → 10 erreurs, 1 aux 45 mots ; par code 150, 225, 90 ; famille Grammaire 5, 1 aux 90', async () => {
        const m = monter();
        const { dossier, ids } = await depart(m);
        const r = await m.DS.releverCopie(COURS, { dossierId: dossier.id, date: AUJOURDHUI, mots: 450, comptes: { [ids.ACC]: 3, [ids.SYN]: 2, [ids.PO]: 5 } });
        const d = m.DS.diagnostic(r.releve, 30);
        expect(d).toMatchObject({ mots: 450, erreurs: 10, motsParErreur: 45, seuil: 30 });
        expect(d.parCode.map((c) => [c.code, c.nombre, c.motsParErreur])).toEqual([['ACC', 3, 150], ['SYN', 2, 225], ['PO', 5, 90]]);
        expect(d.parFamille).toEqual([{ famille: 'Grammaire (fictive)', nombre: 5, motsParErreur: 90 }]);
    });
    it('copie 2 : 180 mots, ACC 7, SYN 0, PO 2 → 9 erreurs, 1 aux 20 mots ; un code à 0 n\'a pas de rapport (null)', async () => {
        const m = monter();
        const { dossier, ids } = await depart(m);
        const r = await m.DS.releverCopie(COURS, { dossierId: dossier.id, date: AUJOURDHUI, mots: 180, comptes: { [ids.ACC]: 7, [ids.PO]: 2 } });
        const d = m.DS.diagnostic(r.releve, 30);
        expect(d).toMatchObject({ mots: 180, erreurs: 9, motsParErreur: 20 });
        expect(d.parCode.map((c) => [c.code, c.nombre, c.motsParErreur])).toEqual([['ACC', 7, 180 / 7], ['SYN', 0, null], ['PO', 2, 90]]);
    });
    it('zéro erreur : `motsParErreur` est null ; le diagnostic ne rend ni note, ni niveau, ni pourcentage', async () => {
        const m = monter();
        const { dossier } = await depart(m);
        const r = await m.DS.releverCopie(COURS, { dossierId: dossier.id, date: AUJOURDHUI, mots: 250, comptes: {} });
        const d = m.DS.diagnostic(r.releve, 30);
        expect(d.erreurs).toBe(0);
        expect(d.motsParErreur).toBeNull();
        // `processus` : deux types de codes (20 déc. 2026), banc ortho-deux-types-de-codes-2026-12-20.
        expect(Object.keys(d).sort()).toEqual(['erreurs', 'mots', 'motsParErreur', 'parCode', 'parFamille', 'processus', 'seuil']);
    });
    it('les relevés du dossier, du plus récent au plus ancien, chacun avec son diagnostic au seuil du service', async () => {
        const m = monter();
        const { dossier, ids } = await depart(m);
        await m.DS.releverCopie(COURS, { dossierId: dossier.id, date: '2026-11-01', mots: 300, comptes: { [ids.ACC]: 6 } });
        await m.DS.releverCopie(COURS, { dossierId: dossier.id, date: '2026-11-29', mots: 300, comptes: { [ids.ACC]: 3 } });
        await m.DS.releverCopie(COURS, { dossierId: dossier.id, date: '2026-11-15', mots: 300, comptes: { [ids.ACC]: 4 } });
        const lus = m.DS.relevesDuDossier(m.DS.lireService(COURS), dossier.id);
        expect(lus.map((x) => [x.releve.date, x.diagnostic.motsParErreur])).toEqual([['2026-11-29', 100], ['2026-11-15', 75], ['2026-11-01', 50]]);
        expect(m.DS.relevesDuDossier(m.DS.lireService(COURS), 'DOS_autre')).toEqual([]);
    });
});

/* ================================================================ C6 */
describe('C6 · annuler un relevé', () => {
    it('il reste, marqué ; on ne l\'annule pas deux fois ; un relevé inconnu est refusé', async () => {
        const m = monter();
        const { dossier, ids } = await depart(m);
        const r = await m.DS.releverCopie(COURS, { dossierId: dossier.id, date: AUJOURDHUI, mots: 300, comptes: { [ids.ACC]: 1 } });
        expect((await m.DS.annulerReleve(COURS, r.releve.id)).ok).toBe(true);
        expect(service(m).releves).toHaveLength(1);
        expect(typeof service(m).releves[0].annulation.horodatage).toBe('string');
        expect(service(m).releves[0].mots).toBe(300);
        expect((await m.DS.annulerReleve(COURS, r.releve.id)).motif).toBe(m.DS.MOTIFS.RELEVE_DEJA_ANNULE);
        expect((await m.DS.annulerReleve(COURS, 'REL_inconnu')).motif).toBe(m.DS.MOTIFS.RELEVE_INTROUVABLE);
        expect(m.DS.relevesDuDossier(m.DS.lireService(COURS), dossier.id)[0].annule).toBe(true);
    });
});

/* ================================================================ C7 */
describe('C7 · le stock reste à la version 2, et voyage avec le code de la 1.270', () => {
    it('la version reste 2 ; un service sans grille garde exactement les champs du lot 2', async () => {
        const m = monter();
        await m.DS.ouvrirDossier(COURS, ZOE);
        expect(m.DS.VERSION).toBe(2);
        expect(m.store.dossiersService.version).toBe(2);
        expect(Object.keys(service(m)).sort()).toEqual(['coursId', 'dateCreation', 'dateModification', 'dossiers', 'echelleId', 'echelles', 'ensemble', 'observations']);
    });
    it('un geste ancien (inscrire une séance, fermer l\'épisode) garde la grille, le seuil et les relevés tels quels', async () => {
        const m = monter();
        const { dossier, ids } = await depart(m);
        await m.DS.releverCopie(COURS, { dossierId: dossier.id, date: AUJOURDHUI, mots: 300, comptes: { [ids.ACC]: 1 } });
        const avant = clone({ codes: service(m).codes, seuil: service(m).seuilMotsParErreur, releves: service(m).releves });
        await m.DS.inscrireSeance(COURS, dossier.id, { date: AUJOURDHUI, description: 'Séance fictive.' });
        await m.DS.fermerEpisode(COURS, dossier.id, dossier.episodes[0].id, AUJOURDHUI);
        expect({ codes: service(m).codes, seuil: service(m).seuilMotsParErreur, releves: service(m).releves }).toEqual(avant);
    });
    it('lire un stock du lot 2 n\'écrit rien et le rend sans codes ni relevés', () => {
        const lot2 = { format: 'dossiers-service', version: 2, services: { [COURS]: { coursId: COURS, echelleId: 'ECHS_1', echelles: [], ensemble: { id: 'ENSS_1', cibles: [] }, dossiers: [], observations: [] } } };
        const m = monter({ store: { dossiersService: clone(lot2) } });
        const s = m.DS.lireService(COURS);
        expect(m.DS.codesDuService(s)).toEqual([]);
        expect(m.DS.seuilDuService(s)).toBe(30);
        expect(m.DS.relevesDuDossier(s, 'DOS_x')).toEqual([]);
        expect(m.store.dossiersService).toEqual(lot2);
        expect(m.journal).toEqual([]);
    });
});

/* ================================================================ C8 */
function monterVue(m, svc) {
    const hote = { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
    const haut = { innerHTML: '', attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } };
    const bas = { innerHTML: '', hidden: true, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } };
    m.win.echapperHtml = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    m.win.dateEnLettres = (d) => 'le-' + d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    m.win.scrollTo = () => {};
    chargerScript('js/orthopedagogie/vue-orthopedagogie.js', m.globaux, m.win);
    m.win.VueOrthopedagogie.afficherDans(hote, { service: () => svc, anonyme: () => false, barres: () => ({ haut, bas }), montrer() {} });
    return { hote, haut, bas, V: m.win.VueOrthopedagogie };
}
const lire = (html) => new JSDOM('<body>' + html + '</body>').window.document;
const SERVICE = { coursId: COURS, nom: 'Aide en français (fictif)', eleves: [ZOE] };
const sansGestionnaireEnLigne = (doc) => !Array.from(doc.querySelectorAll('*')).some((el) => Array.from(el.attributes).some((a) => /^on/i.test(a.name)));

describe('C8 · la vue', () => {
    it('« Codes » est un écran de « Réglages du service », entre « Échelle » et « Interventions »', () => {
        const m = monter();
        const { bas, V } = monterVue(m, SERVICE);
        expect(V.ECRANS_REGLAGES).toEqual(['processus', 'echelle', 'codes', 'interventions']);
        V.aller('codes');
        const rangee = Array.from(lire(bas.innerHTML).querySelectorAll('button')).map((b) => [b.textContent, b.getAttribute('aria-current')]);
        expect(rangee).toEqual([['Processus', null], ['Échelle', null], ['Codes', 'page'], ['Interventions', null]]);
        expect(V.ongletDe('codes')).toBe('reglages');
    });
    // Assemblage de la 1.272.0 (10 déc. 2026) : les outils de codes sont propres aux services adaptés (lot B du centre d'aide).
    it('au centre d\'aide, « Codes » ne paraît pas et son écran ne s\'ouvre pas', () => {
        const m = monter();
        const { hote, bas, V } = monterVue(m, Object.assign({}, SERVICE, { typeService: 'centre-aide' }));
        V.aller('processus');
        const mots = Array.from(lire(bas.innerHTML).querySelectorAll('button')).map((b) => b.getAttribute('data-param'));
        expect(mots).toEqual(['processus', 'echelle', 'interventions', 'cours']);
        V.aller('codes');
        expect(Array.from(lire(bas.innerHTML).querySelectorAll('button')).some((b) => b.getAttribute('aria-current') === 'page')).toBe(false);
        expect(hote.innerHTML).not.toMatch(/Grille de codes/);
    });
    it('l\'écran « Codes » : les lignes de la grille, le seuil, tout échappé, aucun gestionnaire en ligne', async () => {
        const m = monter();
        const PIEGE = '<img src=x onerror="alert(1)">';
        await m.DS.enregistrerCodes(COURS, [...GRILLE, { code: 'X', nom: 'Piège ' + PIEGE, famille: PIEGE }], 30);
        const { hote, V } = monterVue(m, SERVICE);
        V.aller('codes');
        const doc = lire(hote.innerHTML);
        expect(doc.querySelector('img')).toBeNull();
        expect(sansGestionnaireEnLigne(doc)).toBe(true);
        expect(Array.from(doc.querySelectorAll('[data-ortho-code-copie]')).map((i) => i.value)).toEqual(['ACC', 'SYN', 'PO', 'X']);
        expect(Array.from(doc.querySelectorAll('[data-ortho-code-copie]')).every((i) => i.getAttribute('maxlength') === '4')).toBe(true);
        expect(doc.querySelector('#ortho-seuil').value).toBe('30');
        // Aucune note : l'intro le DIT (« Aucun code ne devient une note », comme l'échelle) ; rien d'autre n'en parle.
        doc.querySelectorAll('.ortho-intro').forEach((p) => p.remove());
        expect(doc.body.textContent).not.toMatch(/%|\bnote\b/i);
    });
    it('le dossier : « Copies relevées », du plus récent au plus ancien, le rapport au total à côté du seuil, le détail par code ; aucune note', async () => {
        const m = monter();
        const { dossier, ids } = await depart(m);
        await m.DS.releverCopie(COURS, { dossierId: dossier.id, date: '2026-11-01', mots: 450, comptes: { [ids.ACC]: 3, [ids.SYN]: 2, [ids.PO]: 5 }, remarque: 'Remarque <b>fictive</b>' });
        await m.DS.releverCopie(COURS, { dossierId: dossier.id, date: '2026-11-29', mots: 250, comptes: {} });
        const { hote, V } = monterVue(m, SERVICE);
        V.relire(dossier.id);
        const doc = lire(hote.innerHTML);
        const lignes = Array.from(doc.querySelectorAll('[data-releve]'));
        expect(lignes).toHaveLength(2);
        expect(lignes[0].textContent).toContain(V.MOTS.aucuneErreur(250));
        expect(lignes[1].textContent).toContain(V.MOTS.unErreurAux(45));
        expect(lignes[1].textContent).toContain(V.MOTS.seuil(30));
        expect(lignes[1].querySelectorAll('[data-code-compte]')).toHaveLength(3);
        expect(doc.querySelector('b')).toBeNull();
        expect(sansGestionnaireEnLigne(doc)).toBe(true);
        expect(doc.querySelector('#ortho-releves').textContent).not.toMatch(/%|\bnote\b/i);
        expect(doc.querySelector('#ortho-btn-releve')).not.toBeNull();
    });
    it('les mots du rapport : l\'arrondi à l\'unité, et le singulier', () => {
        const m = monter();
        const { V } = monterVue(m, SERVICE);
        expect(V.MOTS.unErreurAux(45)).toBe('1 erreur aux 45 mots');
        expect(V.MOTS.unErreurAux(180 / 7)).toBe('1 erreur aux 26 mots');
        expect(V.MOTS.unErreurAux(1)).toBe('1 erreur par mot');
        expect(V.MOTS.seuil(30)).toBe('Seuil : 1 erreur aux 30 mots');
    });
});
