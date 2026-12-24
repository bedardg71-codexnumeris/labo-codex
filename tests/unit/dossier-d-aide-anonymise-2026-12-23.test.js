/**
 * BANC (23 déc. 2026) — LE FICHIER ANONYMISÉ D'UN DOSSIER D'AIDE, offert avant de le détruire.
 * Décisions de Grégoire (23 déc. 2026) : comme à la clôture d'un trimestre ; un fichier par dossier ; les dates restent.
 *
 * Sur les modules RÉELS (`codex-data-anonyme.js`, `dossier-anonyme.js`, `vue-orthopedagogie.js`) :
 *   A1  ni le nom, ni le prénom, ni le DA, ni un identifiant du stock ne sortent ; le surnom les remplace dans les textes ;
 *   A2  les dates réelles restent ; les liens sont des rangs ;
 *   A3  ce qui est annulé ou retiré ne part pas ; ce qui est à un AUTRE dossier non plus ;
 *   A4  un nom écrit en minuscules devient un passage à relire ; le sceau refuse un nom laissé sans décision ;
 *   A5  un courriel, le nom de l'intervenant·e et de l'établissement sont remplacés ;
 *   C1  la conversation : refus exprès → 'sans' ; annulation → null (rien n'est détruit) ; fichier → scellé, téléchargé ;
 *   X1  la vue demande l'offre AVANT la saisie de destruction, et s'arrête sur null.
 * Personnes fictives. BREAK-TESTS (« RUPTURE ») : joués et vus rouges, journal dans la demande de fusion.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { chargerScript } from './_helpers/charger-script.js';

const RACINE = path.resolve(__dirname, '../..');
const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');
const PSEUDO = 'Harfang du Nord';
const DA = '2412345';
const PROFIL = { prenom: 'Camille', nom: 'Bergeron-Fictif', courriel: 'camille@exemple.test', institution: 'Cégep des Érables-Fictif' };

function monter(dialogues) {
    const telecharges = [];
    const win = { VERSION_MAJEURE: 'banc', uiDialogues: dialogues, FichierSortant: { telecharger: (blob, nom) => telecharges.push({ blob, nom }) } };
    const globaux = { db: { getSync: (k, d) => (k === 'profilEnseignant' ? PROFIL : d) } };
    chargerScript('js/codex-data-anonyme.js', globaux, win);
    chargerScript('js/orthopedagogie/dossier-anonyme.js', globaux, win);
    return { win, M: win.CodexDataAnonyme, DA: win.DossierAnonyme, telecharges };
}

/** Un service fictif : le dossier de Zoé (deux épisodes), celui de Louis, des observations et des relevés. */
function service() {
    const zoe = { id: 'DOS_zoe', da: DA, nom: 'Tremblay-Fictif', prenom: 'Zoé', dateOuverture: '2026-09-02', episodes: [
        { id: 'EPI_1', debut: '2026-09-02', fin: '2026-10-30',
            interventions: [{ id: 'INT_1', nom: 'Plan de relecture', besoin: 'Zoé perd le fil de son texte. Écrire à zoe@exemple.test.', debut: '2026-09-09', fin: null }],
            seances: [
                { id: 'SEA_1', date: '2026-09-09', description: 'Zoé Tremblay-Fictif relit avec Camille. DA ' + DA + '.', interventionId: 'INT_1' },
                { id: 'SEA_2', date: '2026-09-16', description: 'Séance retirée (fictif).', interventionId: null, retrait: { horodatage: 'x' } }] },
        { id: 'EPI_2', debut: '2026-11-04', fin: '2026-12-10', interventions: [],
            seances: [{ id: 'SEA_3', date: '2026-11-11', description: 'Note sur tremblay, au Cégep des Érables-Fictif.', interventionId: null }] }] };
    const louis = { id: 'DOS_louis', da: '2412346', nom: 'Gagnon-Fictif', prenom: 'Louis', dateOuverture: '2026-09-03', episodes: [{ id: 'EPI_L', debut: '2026-09-03', fin: '2026-10-01', interventions: [], seances: [] }] };
    return { zoe, louis, s: {
        ensemble: { cibles: [{ id: 'PROC_1', etiquette: 'Réviser son texte' }] },
        dossiers: [zoe, louis],
        observations: [
            { id: 'INSC_1', type: 'inscription', dossierId: 'DOS_zoe', seanceId: 'SEA_1', cibleId: 'PROC_1', niveau: '2', date: '2026-09-09', noteBreve: 'Bon début.', criteres: [{ id: 'CRIT_1', texte: 'secret', respecte: true }] },
            { id: 'INSC_2', type: 'inscription', dossierId: 'DOS_zoe', seanceId: null, episodeId: 'EPI_2', cibleId: 'PROC_1', niveau: '3', date: '2026-11-12', noteBreve: 'Observation annulée (fictif).' },
            { id: 'INSC_3', type: 'annulation', inscriptionId: 'INSC_2', dossierId: 'DOS_zoe', date: '2026-11-12', raison: 'erreur' },
            { id: 'INSC_4', type: 'inscription', dossierId: 'DOS_zoe', seanceId: 'SEA_2', cibleId: 'PROC_1', niveau: '1', date: '2026-09-16', noteBreve: 'Dans la séance retirée.' },
            { id: 'INSC_5', type: 'inscription', dossierId: 'DOS_louis', seanceId: null, episodeId: 'EPI_L', cibleId: 'PROC_1', niveau: '4', date: '2026-09-10', noteBreve: 'Celle de Louis.' }],
        releves: [
            { id: 'REL_1', dossierId: 'DOS_zoe', seanceId: 'SEA_3', date: '2026-11-11', mots: 250, comptes: [{ codeId: 'C1', code: 'S', nom: 'Syntaxe', famille: '', nombre: 5 }], remarque: '', annulation: null },
            { id: 'REL_2', dossierId: 'DOS_zoe', seanceId: null, episodeId: 'EPI_2', date: '2026-11-20', mots: 100, comptes: [], remarque: 'annulé', annulation: { horodatage: 'x' } }]
    } };
}
const construire = (m, x) => m.M.construireDossier({ dossier: x.zoe, observations: x.s.observations, releves: x.s.releves, processus: x.s.ensemble.cibles, typeService: 'services-adaptes' },
    { pseudonyme: PSEUDO, profilEnseignant: PROFIL });

describe('A · le fichier d\'un dossier', () => {
    it('A1, A5 · ni nom, ni prénom en majuscule, ni DA, ni courriel, ni identifiant du stock ; le surnom dans les textes', () => {
        const m = monter(); const x = service();
        const session = construire(m, x);
        const brut = JSON.stringify(session.document.dossier_aide);
        // RUPTURE : rien de nominatif.
        for (const interdit of [DA, 'Tremblay', 'Zoé', 'Camille', 'Bergeron', 'Érables', 'exemple.test', 'DOS_', 'EPI_', 'SEA_', 'INT_', 'INSC_', 'REL_', 'PROC_', 'CRIT_', 'secret'])
            expect(brut, interdit).not.toContain(interdit);
        const d = session.document.dossier_aide;
        expect(d.id).toMatch(/^E-[A-Z]{8}$/);
        expect(d.episodes[0].seances[0].description).toContain(d.surnom);
        expect(d.episodes[0].seances[0].description).toContain(PSEUDO);
        expect(session.document.format).toBe('dossier-aide-anonyme');
        expect(session.document.metadata.auteur).toBe(PSEUDO);
        expect(m.M.controler(session).das).toBe(0);
    });

    it('A2 · les dates réelles restent, et les liens sont des rangs', () => {
        const m = monter(); const x = service();
        const d = construire(m, x).document.dossier_aide;
        expect(d.date_ouverture).toBe('2026-09-02');
        expect(d.episodes.map(e => [e.rang, e.debut, e.fin])).toEqual([[1, '2026-09-02', '2026-10-30'], [2, '2026-11-04', '2026-12-10']]);
        expect(d.episodes[0].seances.map(s => [s.date, s.intervention])).toEqual([['2026-09-09', 1]]);
        expect(d.observations).toMatchObject([{ date: '2026-09-09', episode: 1, seance: 1, niveau: '2', processus: 'Réviser son texte', remarque: 'Bon début.' }]);
        expect(d.releves).toMatchObject([{ date: '2026-11-11', episode: 2, seance: 1, mots: 250, comptes: [{ code: 'S', nom: 'Syntaxe', nombre: 5 }] }]);
    });

    it('A3 · l\'annulé, le retiré et ce qui est à Louis ne partent pas', () => {
        const m = monter(); const x = service();
        const brut = JSON.stringify(construire(m, x).document.dossier_aide);
        for (const absent of ['retirée', 'annulée', 'annulé', 'Louis', 'Gagnon', 'erreur']) expect(brut, absent).not.toContain(absent);
    });

    it('A4 · un nom en minuscules se relit ; laissé avec une majuscule sans décision, le sceau refuse', async () => {
        const m = monter(); const x = service();
        const session = construire(m, x);
        const p = session.rapport.passages.find(q => /^tremblay/.test(q.mot));
        expect(p).toBeTruthy();
        expect(p.choix).toBe('original');
        m.M.appliquerRelecture(session, { [p.id]: 'remplace' });
        expect(JSON.stringify(session.document.dossier_aide).toLowerCase()).not.toContain('tremblay');
        const doc = await m.M.sceller(session);
        expect(doc.integrite.algorithme).toBe('SHA-256');
        // RUPTURE : un nom remis à la main dans le document n'est pas scellé.
        const autre = construire(m, x);
        autre.document.dossier_aide.episodes[0].seances[0].description = 'Zoé est revenue.';
        await expect(m.M.sceller(autre)).rejects.toMatchObject({ code: 'fuite' });
    });
});

describe('C1 · la conversation avant de détruire', () => {
    const dialogues = (reponses) => {
        const vus = [];
        const suivant = (genre) => (o) => { vus.push({ genre, titre: o.titre }); const r = reponses.length > 1 ? reponses.shift() : reponses[0]; return Promise.resolve(typeof r === 'function' ? r(o) : r); };
        return { vus, demanderChoix: suivant('choix'), demanderSaisie: suivant('saisie'), informer: suivant('informer') };
    };
    it('un refus exprès rend « sans » ; une annulation rend null ; rien n\'est téléchargé', async () => {
        const x = service();
        let m = monter(dialogues(['sans']));
        expect(await m.DA.offrir(x.s, x.zoe, 'services-adaptes')).toBe('sans');
        m = monter(dialogues([null]));
        expect(await m.DA.offrir(x.s, x.zoe, 'services-adaptes')).toBe(null);
        m = monter(dialogues(['fichier', null]));   // annule au pseudonyme
        expect(await m.DA.offrir(x.s, x.zoe, 'services-adaptes')).toBe(null);
        m = monter(dialogues(['fichier', PSEUDO, null]));   // annule à la relecture
        expect(await m.DA.offrir(x.s, x.zoe, 'services-adaptes')).toBe(null);
        expect(m.telecharges).toEqual([]);
    });
    it('le fichier : pseudonyme, relecture de chaque passage, sceau, téléchargement sous un nom sans rien de nominatif', async () => {
        const x = service();
        const d = dialogues(['fichier', PSEUDO, (o) => (o.choix.some(c => c.valeur === 'remplace') ? 'remplace' : 'masque')]);   // la dernière réponse vaut pour chaque passage
        const m = monter(d);
        expect(await m.DA.offrir(x.s, x.zoe, 'services-adaptes')).toBe('fichier');
        expect(m.telecharges.length).toBe(1);
        expect(m.telecharges[0].nom).toMatch(/^dossier-aide-anonyme-E-[A-Z]{8}-\d{4}-\d{2}-\d{2}\.json$/);
        const texte = await m.telecharges[0].blob.text();
        expect(JSON.parse(texte).integrite.contenu_sha256).toMatch(/^[0-9a-f]{64}$/);
        for (const interdit of [DA, 'Tremblay', 'tremblay', 'Zoé', 'Bergeron']) expect(texte, interdit).not.toContain(interdit);
        expect(d.vus.filter(v => /^Passage à relire/.test(v.titre)).length).toBeGreaterThanOrEqual(1);
    });
});

describe('X1 · la vue offre le fichier AVANT la saisie de destruction', () => {
    it('`offrir` d\'abord ; sur null, rien d\'autre ne se passe', () => {
        const vue = lire('js/orthopedagogie/vue-orthopedagogie.js');
        expect(vue).toMatch(/async function detruireDossier\(\) \{[\s\S]*?DossierAnonyme\.offrir\([\s\S]*?=== null\) return;[\s\S]*?demanderSaisie\(\{[\s\S]*?DS\(\)\.detruireDossier\(/);
        expect(lire('index.html')).toMatch(/js\/orthopedagogie\/dossier-anonyme\.js\?v=/);
    });
});
