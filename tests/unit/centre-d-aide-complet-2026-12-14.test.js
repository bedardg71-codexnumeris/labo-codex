/**
 * BANC (14 déc. 2026) — CENTRE D'AIDE COMPLET : LA RENCONTRE PONCTUELLE, LA LIGNE « RENCONTRES SANS NOM », LE BILAN
 * INDIVIDUEL (LOT F).
 *
 * Décisions de Grégoire (11 déc. 2026, 9 h 22-9 h 23, 9 h 47, 12 h 13) ; lot de nuit validé le 13 déc. à 22 h 08.
 * Rapport et textes : plans de travail/RAPPORT-2026-12-14-centre-d-aide-complet.md, TEXTES-2026-12-14-centre-d-aide-complet.md.
 *
 * Sur les modules RÉELS (`dossiers-service.js`, `bilan-centre-aide.js`, `bilan-individuel.js`, `vue-orthopedagogie.js`) :
 *   P1  la rencontre ponctuelle s'inscrit SANS DOSSIER : date, nom facultatif, cours, besoins, intervention, horodatage ;
 *       aucun dossier ouvert ni touché ; la version du stock ne change pas ; refusée sans trimestre, à une date invalide,
 *       avec un cours ou un besoin inconnu (et rien n'est écrit) ;
 *   P2  l'annulation : la rencontre reste, marquée ; elle ne se lit plus au trimestre ; une seconde annulation est refusée ;
 *   B1  le bilan collectif : les rencontres sans nom sur leur ligne, hors des étudiant·es ; les nommées comptent leur
 *       étudiant·e (avec son dossier s'il porte le même nom) ; séances, besoins et interventions les comptent ;
 *   B2  sans rencontre ponctuelle, le bilan du 11 déc. est inchangé (la ligne ne paraît pas) ;
 *   F1  le bilan individuel d'un épisode : séances, interventions, dernier niveau DE L'ÉPISODE, remarques ; texte à coller ;
 *   V1  la vue : la section au centre d'aide avec trimestre seulement ; inscrire, lister, annuler ; anonymisation ;
 *   V2  « Copier le bilan » d'un épisode, aux deux types ; sans presse-papiers, le texte à sélectionner.
 *
 * Élèves, cours, besoins et interventions fictifs. BREAK-TEST : journal au rapport.
 */
import { describe, it, expect } from 'vitest';
import { JSDOM } from 'jsdom';
import { chargerScript } from './_helpers/charger-script.js';
import { dbBanc } from './_helpers/bac-suivi.js';
import { fonctionsDeLEchelle } from './_helpers/moteur-cibles.js';
import { vraieRemplacerPrenomEntier } from './_helpers/remplacer-prenom.js';

const COURS = 'COURS_centre_fictif';
const AUJOURDHUI = (() => { const d = new Date(); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; })();
const A26 = { trimestreId: 'a2026', finDe: () => '' };
const H27 = { trimestreId: 'h2027', finDe: () => '' };
const eleve = (n, prenom) => ({ da: '900000' + n, nom: 'Tremblay-Fictif', prenom });

function monter() {
    const store = {};
    const journal = [];
    const win = { estEnModeDemo: () => false };
    const globaux = { db: dbBanc(store, journal), cle: (k) => (k === 'dossiersService' ? k : 'a2026_' + k), ...fonctionsDeLEchelle() };
    for (const f of ['js/pratiques/ensembles-cibles.js', 'js/pratiques/inscriptions-cibles.js', 'js/pratiques/note-cibles.js', 'js/orthopedagogie/dossiers-service.js',
        'js/orthopedagogie/bilan-centre-aide.js', 'js/orthopedagogie/bilan-individuel.js']) chargerScript(f, globaux, win);
    return { win, DS: win.DossiersService, B: win.BilanCentreAide, BI: win.BilanIndividuel, store, journal, globaux };
}
const range = (m) => m.DS.lireService(COURS);
const figer = (m) => JSON.stringify(m.store.dossiersService);

/** Un service : deux besoins, deux cours, un dossier (Zoé, cours 101, deux séances, une intervention). */
async function peupler(m) {
    const { DS } = m;
    const zoe = (await DS.ouvrirDossier(COURS, eleve(1, 'Zoé'), A26)).dossier;
    const p1 = (await DS.enregistrerProcessus(COURS, { etiquette: 'Comprendre le texte (fictif)', criteres: '' })).processus;
    const p2 = (await DS.enregistrerProcessus(COURS, { etiquette: 'Organiser ses idées (fictif)', criteres: '' })).processus;
    const c101 = (await DS.enregistrerCoursEleve(COURS, { nom: '101 (fictif)' })).cours;
    const c102 = (await DS.enregistrerCoursEleve(COURS, { nom: '102 (fictif)' })).cours;
    await DS.poserCoursEleve(COURS, zoe.id, c101.id, A26);
    for (let k = 0; k < 2; k++) await DS.inscrireSeance(COURS, zoe.id, { date: AUJOURDHUI, description: 'Rencontre fictive ' + (k + 1) + '.' }, A26);
    await DS.ajouterIntervention(COURS, zoe.id, { nom: 'Plan (fictif)', besoin: '', besoinsIds: [p2.id], debut: AUJOURDHUI, fin: '' }, A26);
    return { zoe, p1, p2, c101, c102 };
}
const ponctuelle = (m, saisie, calage) => m.DS.inscrireRencontrePonctuelle(COURS, Object.assign({ date: AUJOURDHUI }, saisie), calage === undefined ? A26 : calage);

describe('P1 · la rencontre ponctuelle, sans dossier', () => {
    it('s\'inscrit avec tous ses champs, sans ouvrir ni toucher aucun dossier', async () => {
        const m = monter();
        const { p1, c102 } = await peupler(m);
        const dossiersAvant = JSON.stringify(range(m).dossiers);
        const r = await ponctuelle(m, { nom: '  Iris   Fictive ', coursEleveId: c102.id, besoinsIds: [p1.id, p1.id], intervention: ' Lecture guidée (fictif) ' });
        expect(r.ok).toBe(true);
        const rangee = range(m).rencontresPonctuelles;
        expect(rangee).toHaveLength(1);
        expect(rangee[0]).toMatchObject({ date: AUJOURDHUI, trimestreId: 'a2026', nom: 'Iris   Fictive', coursEleveId: c102.id, besoinsIds: [p1.id],
            intervention: 'Lecture guidée (fictif)', annulation: null });
        expect(rangee[0].id).toMatch(/^RPO_/);
        expect(Number.isNaN(Date.parse(rangee[0].horodatage))).toBe(false);
        expect(JSON.stringify(range(m).dossiers)).toBe(dossiersAvant);
        expect(m.store.dossiersService.version).toBe(2);
    });
    it('sans nom, sans cours, sans besoin, sans intervention : la date suffit', async () => {
        const m = monter();
        const r = await ponctuelle(m, {});
        expect(r.ok).toBe(true);
        expect(r.rencontre).toMatchObject({ nom: '', coursEleveId: null, intervention: '' });
        expect('besoinsIds' in r.rencontre).toBe(false);
        expect(range(m).dossiers).toEqual([]);
    });
    it('refusée sans trimestre, à une date invalide, avec un cours ou un besoin inconnu : rien n\'est écrit', async () => {
        const m = monter();
        await peupler(m);
        const avant = figer(m);
        expect(await ponctuelle(m, {}, null)).toEqual({ ok: false, motif: m.DS.MOTIFS.SANS_TRIMESTRE });
        expect(await ponctuelle(m, {}, { trimestreId: '' })).toEqual({ ok: false, motif: m.DS.MOTIFS.SANS_TRIMESTRE });
        expect(await ponctuelle(m, { date: '2026-02-30' })).toEqual({ ok: false, motif: m.DS.MOTIFS.DATE });
        expect(await ponctuelle(m, { coursEleveId: 'CRSE_inconnu' })).toEqual({ ok: false, motif: m.DS.MOTIFS.COURS_ELEVE_INCONNU });
        expect(await ponctuelle(m, { besoinsIds: ['CIB_inconnu'] })).toEqual({ ok: false, motif: m.DS.MOTIFS.BESOIN_INTROUVABLE });
        expect(figer(m)).toBe(avant);
    });
    it('un stock de la 1.273 (sans le champ) se lit vide, et le champ ne s\'écrit qu\'au premier geste', async () => {
        const m = monter();
        await peupler(m);
        expect('rencontresPonctuelles' in m.store.dossiersService.services[COURS]).toBe(false);
        expect(m.DS.rencontresDuTrimestre(range(m), 'a2026')).toEqual([]);
        await ponctuelle(m, {});
        expect(m.store.dossiersService.services[COURS].rencontresPonctuelles).toHaveLength(1);
    });
    it('rencontresDuTrimestre : ce trimestre seulement, la plus récente d\'abord', async () => {
        const m = monter();
        await ponctuelle(m, { date: '2026-09-02', nom: 'A' });
        await ponctuelle(m, { date: '2026-10-02', nom: 'B' });
        await ponctuelle(m, { date: '2027-01-20', nom: 'C' }, H27);
        expect(m.DS.rencontresDuTrimestre(range(m), 'a2026').map((r) => r.nom)).toEqual(['B', 'A']);
        expect(m.DS.rencontresDuTrimestre(range(m), 'h2027').map((r) => r.nom)).toEqual(['C']);
        expect(m.DS.rencontresDuTrimestre(range(m), '')).toEqual([]);
    });
});

describe('P2 · annuler une rencontre ponctuelle', () => {
    it('elle reste, marquée, et ne se lit plus au trimestre ; une seconde annulation est refusée', async () => {
        const m = monter();
        const { rencontre } = await ponctuelle(m, { nom: 'Iris Fictive' });
        expect((await m.DS.annulerRencontrePonctuelle(COURS, rencontre.id)).ok).toBe(true);
        const rangee = range(m).rencontresPonctuelles;
        expect(rangee).toHaveLength(1);
        expect(rangee[0].annulation).toMatchObject({ horodatage: expect.any(String) });
        expect(m.DS.rencontresDuTrimestre(range(m), 'a2026')).toEqual([]);
        expect(await m.DS.annulerRencontrePonctuelle(COURS, rencontre.id)).toEqual({ ok: false, motif: m.DS.MOTIFS.RENCONTRE_DEJA_ANNULEE });
        expect(await m.DS.annulerRencontrePonctuelle(COURS, 'RPO_inconnue')).toEqual({ ok: false, motif: m.DS.MOTIFS.RENCONTRE_INTROUVABLE });
    });
});

describe('B1 et B2 · le bilan collectif et les rencontres ponctuelles', () => {
    it('sans nom : leur ligne ; nommées : leur étudiant·e ; au nom d\'un dossier : le même ; annulée : nulle part', async () => {
        const m = monter();
        const { p1, p2, c101, c102 } = await peupler(m);
        // Deux rencontres sans nom (une en 102 avec un besoin et une intervention, une vide).
        await ponctuelle(m, { coursEleveId: c102.id, besoinsIds: [p1.id], intervention: 'Lecture guidée (fictif)' });
        await ponctuelle(m, { nom: '   ' });
        // Iris, deux rencontres (casse et espaces différents : la même personne), cours 102 puis aucun.
        await ponctuelle(m, { nom: 'Iris Fictive', coursEleveId: c102.id, intervention: 'lecture guidée (FICTIF)' });
        await ponctuelle(m, { nom: '  iris   fictive' });
        // Zoé, au nom de son dossier (« Prénom Nom ») : elle reste UNE étudiante, sa séance s'ajoute, son cours du dossier prime.
        await ponctuelle(m, { nom: 'zoé tremblay-fictif', coursEleveId: c102.id, besoinsIds: [p2.id], intervention: 'Plan (fictif)' });
        // Une rencontre annulée et une d'un autre trimestre : nulle part.
        const annulee = (await ponctuelle(m, { nom: 'Annulée Fictive', intervention: 'Plan (fictif)' })).rencontre;
        await m.DS.annulerRencontrePonctuelle(COURS, annulee.id);
        await ponctuelle(m, { nom: 'Hiver Fictif' }, H27);

        const b = m.B.calculer(range(m), 'a2026');
        expect(b.eleves).toBe(2);              // Zoé, Iris
        expect(b.sansNom).toBe(2);
        expect(b.seances).toBe(2 + 1 + 2 + 2);   // Zoé : 2 séances + 1 ponctuelle ; Iris : 2 ; sans nom : 2
        expect(b.parSeances.filter((p) => p.eleves).map((p) => [p.seances, p.eleves])).toEqual([[2, 1], [3, 1]]);
        expect(b.parSeances.reduce((n, p) => n + p.eleves, 0)).toBe(b.eleves);
        expect(b.parCours).toEqual([{ nom: '101 (fictif)', eleves: 1 }, { nom: '102 (fictif)', eleves: 1 }]);
        expect(b.besoins).toEqual([
            { nom: 'Organiser ses idées (fictif)', eleves: 1, interventions: 2 },
            { nom: 'Comprendre le texte (fictif)', eleves: 0, interventions: 1 }]);
        expect(b.sansBesoin).toBe(1);          // la rencontre d'Iris avec une intervention sans besoin
        expect(b.interventions).toEqual([
            { nom: 'Lecture guidée (fictif)', eleves: 1, interventions: 2 },
            { nom: 'Plan (fictif)', eleves: 1, interventions: 2 }]);
        expect(m.B.calculer(range(m), 'h2027')).toMatchObject({ eleves: 1, sansNom: 0, seances: 1 });

        const t = m.B.enTexte(b, { nomService: 'Aide (fictif)', nomTrimestre: 'Automne 2026' });
        expect(t).toContain('En bref\nÉtudiant·es rencontré·es\t2\nRencontres sans nom\t2\nSéances\t7\n');
        for (const nom of ['Iris', 'Zoé', 'Tremblay', 'Annulée', '900000']) expect(t).not.toContain(nom);
    });
    it('seulement des rencontres sans nom : le bilan paraît quand même', async () => {
        const m = monter();
        await ponctuelle(m, {});
        const b = m.B.calculer(range(m), 'a2026');
        expect(b).toMatchObject({ eleves: 0, sansNom: 1, seances: 1, parCours: [] });
        expect(m.B.tableaux(b).map((x) => x.cle)).toEqual(['ensemble', 'seances']);
        const html = m.B.construire({ nom: 'Aide', trimestreId: 'a2026', nomDuTrimestre: 'Automne 2026' }, range(m), { esc: (x) => String(x) });
        expect(html).toContain('Rencontres sans nom');
        expect(html).not.toContain(m.B.MOTS.vide);
    });
    it('B2 · sans rencontre ponctuelle, ni la ligne ni aucun chiffre ne change', async () => {
        const m = monter();
        await peupler(m);
        const b = m.B.calculer(range(m), 'a2026');
        expect(b).toMatchObject({ eleves: 1, sansNom: 0, seances: 2 });
        expect(m.B.enTexte(b, {})).not.toContain('Rencontres sans nom');
    });
});

describe('F1 · le bilan individuel d\'un épisode', () => {
    async function dossierComplet(m) {
        const { zoe, p1, p2 } = await peupler(m);
        const r = range(m);
        const episode = r.dossiers[0].episodes[0];
        const plan = episode.interventions[0];
        await m.DS.inscrireSeance(COURS, zoe.id, { date: AUJOURDHUI, description: 'Plan revu\tà deux.', interventionId: plan.id }, A26);
        const obs = (cible, niveau, date, note) => m.DS.inscrireObservation(COURS, { dossierId: zoe.id, cibleId: cible.id, niveau, date, noteBreve: note || '' }, A26);
        await obs(p1, '1', '2026-09-10', '');
        await obs(p1, '3', '2026-10-10', 'Lit mieux (fictif).');
        await obs(p1, null, '2026-10-20', 'Simple remarque (fictif).');
        await obs(p2, '2', '2026-09-15', '');
        return { zoe, p1, p2, episode: range(m).dossiers[0].episodes[0] };
    }
    it('séances, interventions, dernier niveau par besoin, remarques', async () => {
        const m = monter();
        const { zoe, episode } = await dossierComplet(m);
        const b = m.BI.calculer(range(m), zoe.id, episode.id, 'a2026');
        expect(b.coursEleve).toBe('101 (fictif)');
        expect(b.seances.map((s) => s.intervention)).toEqual(['', '', 'Plan (fictif)']);
        expect(b.interventions).toEqual([{ nom: 'Plan (fictif)', besoins: ['Organiser ses idées (fictif)'], precision: '', debut: AUJOURDHUI, fin: null, seances: 1 }]);
        // Le dernier NIVEAU : la simple remarque du 20 oct. n'en est pas un.
        expect(b.niveaux).toEqual([
            { besoin: 'Comprendre le texte (fictif)', niveau: expect.any(String), date: '2026-10-10' },
            { besoin: 'Organiser ses idées (fictif)', niveau: expect.any(String), date: '2026-09-15' }]);
        expect(b.niveaux[0].niveau).toBe(m.DS.nomDuNiveau(m.DS.echelleDuService(range(m)), '3'));
        expect(b.remarques.map((r) => r.texte)).toEqual(['Lit mieux (fictif).', 'Simple remarque (fictif).']);
        expect(m.BI.calculer(range(m), zoe.id, 'EPI_inconnu', 'a2026')).toBe(null);
        expect(m.BI.calculer(range(m), 'DOS_inconnu', episode.id, 'a2026')).toBe(null);
    });
    it('une observation annulée ne compte ni comme niveau ni comme remarque', async () => {
        const m = monter();
        const { zoe, episode } = await dossierComplet(m);
        const derniere = range(m).observations.find((o) => o.noteBreve === 'Lit mieux (fictif).');
        await m.DS.annulerObservation(COURS, derniere.id);
        const b = m.BI.calculer(range(m), zoe.id, episode.id, 'a2026');
        expect(b.niveaux[0].date).toBe('2026-09-10');
        expect(b.remarques.map((r) => r.texte)).toEqual(['Simple remarque (fictif).']);
    });
    it('le niveau d\'un autre épisode ne compte pas dans celui-ci', async () => {
        const m = monter();
        const { zoe, p1 } = await peupler(m);
        await m.DS.inscrireObservation(COURS, { dossierId: zoe.id, cibleId: p1.id, niveau: '3', date: AUJOURDHUI, noteBreve: '' }, A26);
        await m.DS.inscrireSeance(COURS, zoe.id, { date: AUJOURDHUI, description: 'Hiver (fictif).' }, H27);
        const hiver = range(m).dossiers[0].episodes.find((e) => e.trimestreId === 'h2027');
        const b = m.BI.calculer(range(m), zoe.id, hiver.id, 'h2027');
        expect(b.niveaux.map((n) => n.niveau)).toEqual([null, null]);
        expect(b.seances).toHaveLength(1);
    });
    it('le texte : le nom donné, la période, le cours, puis des tableaux à tabulations', async () => {
        const m = monter();
        const { zoe, episode } = await dossierComplet(m);
        const b = m.BI.calculer(range(m), zoe.id, episode.id, 'a2026');
        const t = m.BI.enTexte(b, { nom: 'Dossier 1', nomService: 'Aide (fictif)', date: (d) => 'le-' + d, besoin: 'Besoin', besoins: 'Besoins' });
        const lignes = t.split('\n');
        expect(lignes.slice(0, 5)).toEqual(['Bilan de Dossier 1', 'Aide (fictif)', 'Depuis le le-' + AUJOURDHUI, 'Cours\t101 (fictif)', 'Séances\t3']);
        expect(t).toContain('\nSéances\nDate\tCe qui s\'est fait\tIntervention\n');
        expect(t).toContain('\tPlan revu à deux.\tPlan (fictif)\n');   // la tabulation de la description ne décale rien
        expect(t).toContain('\nInterventions\nIntervention\tBesoins\tPrécision\tDébut\tFin\tSéances\nPlan (fictif)\tOrganiser ses idées (fictif)\t\tle-' + AUJOURDHUI + '\t\t1\n');
        expect(t).toContain('\nDernier niveau inscrit\nBesoin\tNiveau\tDate\n');
        expect(t).toContain('\nRemarques\nDate\tBesoin\tRemarque\nle-2026-10-10\tComprendre le texte (fictif)\tLit mieux (fictif).\n');
        expect(t).not.toContain('Zoé');
        expect(t.endsWith('\n')).toBe(true);
    });
    it('calculer et enTexte n\'écrivent rien', async () => {
        const m = monter();
        const { zoe, episode } = await dossierComplet(m);
        const avant = figer(m);
        const n = m.journal.length;
        m.BI.enTexte(m.BI.calculer(range(m), zoe.id, episode.id, 'a2026'), { nom: 'x' });
        expect(figer(m)).toBe(avant);
        expect(m.journal.length).toBe(n);
    });
});

function monterVue(m, typeService, trimestreId, presse, anonyme) {
    const dom = new JSDOM('<body><div id="hote"></div></body>');
    const hote = dom.window.document.getElementById('hote');
    m.win.echapperHtml = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    m.win.dateEnLettres = (d) => d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate();
    m.win.scrollTo = () => {};
    m.win._remplacerPrenomEntier = vraieRemplacerPrenomEntier();   // ↻ 1.290, lot A : le masque des textes libres, en mode anonymisé
    chargerScript('js/orthopedagogie/vue-orthopedagogie.js', { ...m.globaux, navigator: presse === undefined ? {} : { clipboard: presse } }, m.win);
    const etat = { typeService, trimestreId, anonyme: !!anonyme };
    m.win.VueOrthopedagogie.afficherDans(hote, { service: () => ({ coursId: COURS, nom: 'Aide (fictif)', eleves: [], typeService: etat.typeService, trimestreId: etat.trimestreId,
        nomDuTrimestre: etat.trimestreId ? 'Automne 2026' : '', finDuTrimestre: () => '' }), anonyme: () => etat.anonyme });
    return { hote, etat, V: m.win.VueOrthopedagogie, q: (sel) => hote.querySelector(sel), tous: (sel) => Array.from(hote.querySelectorAll(sel)) };
}

describe('V1 · les rencontres ponctuelles à l\'écran', () => {
    it('au centre d\'aide avec un trimestre, même sans aucun·e étudiant·e : inscrire, lister, annuler en deux gestes', async () => {
        const m = monter();
        const p = (await m.DS.enregistrerProcessus(COURS, { etiquette: 'Comprendre (fictif)', criteres: '' })).processus;
        const c = (await m.DS.enregistrerCoursEleve(COURS, { nom: '102 (fictif)' })).cours;
        const v = monterVue(m, 'centre-aide', 'a2026');
        v.V.aller('dossiers');
        expect(v.q('#ortho-rencontres-ponctuelles')).not.toBe(null);
        expect(v.q('.ortho-vide').textContent).toContain('aucun');   // la phrase « aucun·e élève » reste ; la section suit
        v.V.ouvrirRencontre();
        expect(v.q('#ortho-rencontre-date').value).toBe(AUJOURDHUI);
        v.q('#ortho-rencontre-nom').value = '<b>Iris</b> Fictive';
        v.q('#ortho-rencontre-cours').value = c.id;
        v.q(`#ortho-rencontre-besoins input[data-ortho-besoin="${p.id}"]`).checked = true;
        v.q('#ortho-rencontre-intervention').value = 'Lecture (fictif)';
        await v.V.inscrireRencontre();
        expect(v.q('.ortho-succes').textContent).toBe(m.win.VueOrthopedagogie.MOTS_CENTRE_AIDE.faitRencontre);
        expect(v.q('#ortho-form-rencontre')).toBe(null);
        const ligne = v.q('#ortho-rencontres .ortho-rencontre');
        expect(ligne.textContent).toContain('<b>Iris</b> Fictive');   // échappé
        expect(v.q('#ortho-rencontres b')).toBe(null);
        expect(ligne.textContent).toContain('102 (fictif)');
        expect(ligne.textContent).toContain('Comprendre (fictif)');
        expect(range(m).dossiers).toEqual([]);
        const id = ligne.getAttribute('data-rencontre');
        v.V.demanderAnnulation(id);
        expect(range(m).rencontresPonctuelles[0].annulation).toBe(null);
        await v.V.confirmerAnnulationRencontre(id);
        expect(range(m).rencontresPonctuelles[0].annulation).not.toBe(null);
        expect(v.q('#ortho-rencontres')).toBe(null);
        expect(v.q('.ortho-succes').textContent).toBe(m.win.VueOrthopedagogie.MOTS_CENTRE_AIDE.faitAnnulationRencontre);
    });
    it('un refus se dit et garde le formulaire ; « Renoncer » le ferme', async () => {
        const m = monter();
        const v = monterVue(m, 'centre-aide', 'a2026');
        v.V.aller('dossiers');
        v.V.ouvrirRencontre();
        v.q('#ortho-rencontre-date').value = '';
        await v.V.inscrireRencontre();
        expect(v.q('.ortho-erreur').textContent).toBe(m.DS.MOTIFS.DATE);
        expect(v.q('#ortho-form-rencontre')).not.toBe(null);
        expect(range(m).rencontresPonctuelles || []).toEqual([]);
        v.V.fermerFormulaire();
        expect(v.q('#ortho-form-rencontre')).toBe(null);
        expect(v.q('#ortho-btn-rencontre')).not.toBe(null);
    });
    it('sans nom : « Sans nom » ; en anonymisation, un nom écrit devient « Nom masqué »', async () => {
        const m = monter();
        await ponctuelle(m, { nom: 'Iris Fictive' });
        await ponctuelle(m, {});
        const v = monterVue(m, 'centre-aide', 'a2026', undefined, true);
        v.V.aller('dossiers');
        const textes = v.tous('#ortho-rencontres .ortho-ligne-nom').map((x) => x.textContent);
        expect(textes.some((x) => x.includes('Nom masqué'))).toBe(true);
        expect(textes.some((x) => x.includes('Sans nom'))).toBe(true);
        expect(v.hote.innerHTML).not.toContain('Iris');
    });
    it('ni aux services adaptés, ni sans trimestre actif', async () => {
        const m = monter();
        await m.DS.ouvrirDossier(COURS, eleve(1, 'Zoé'));
        const v = monterVue(m, 'services-adaptes', 'a2026');
        v.V.aller('dossiers');
        expect(v.q('#ortho-rencontres-ponctuelles')).toBe(null);
        v.etat.typeService = 'centre-aide';
        v.etat.trimestreId = null;
        v.V.rendre();
        expect(v.q('#ortho-rencontres-ponctuelles')).toBe(null);
        v.etat.trimestreId = 'a2026';
        v.V.rendre();
        expect(v.q('#ortho-rencontres-ponctuelles')).not.toBe(null);
    });
});

describe('V2 · « Copier le bilan » d\'un épisode', () => {
    it('au centre d\'aide : le bouton du trimestre ; le texte au presse-papiers, au nom à l\'écran', async () => {
        const m = monter();
        const { zoe } = await peupler(m);
        const recus = [];
        const v = monterVue(m, 'centre-aide', 'a2026', { writeText: async (t) => { recus.push(t); } });
        v.V.relire(zoe.id);
        const ep = range(m).dossiers[0].episodes[0];
        const bouton = v.q('#ortho-btn-bilan-' + ep.id);
        expect(bouton.textContent).toBe(m.BI.MOTS.copierTrimestre);
        expect(bouton.getAttribute('data-action')).toBe('VueOrthopedagogie.copierBilanIndividuel');
        await v.V.copierBilanIndividuel(ep.id);
        expect(recus).toHaveLength(1);
        expect(recus[0].split('\n')[0]).toBe('Bilan de Zoé Tremblay-Fictif');
        expect(recus[0]).toContain('\nCours\t101 (fictif)\n');
        expect(v.q('.ortho-succes').textContent).toBe(m.BI.MOTS.copie);
    });
    it('aux services adaptés : épisode en cours et épisode fermé ont chacun le leur ; en anonymisation, « Dossier 1 »', async () => {
        const m = monter();
        const zoe = (await m.DS.ouvrirDossier(COURS, eleve(1, 'Zoé'))).dossier;
        await m.DS.inscrireSeance(COURS, zoe.id, { date: AUJOURDHUI, description: 'Premier (fictif).' });
        const premier = range(m).dossiers[0].episodes[0];
        await m.DS.fermerEpisode(COURS, zoe.id, premier.id, AUJOURDHUI);
        await m.DS.ouvrirEpisode(COURS, zoe.id, AUJOURDHUI);
        const second = range(m).dossiers[0].episodes[1];
        const recus = [];
        const v = monterVue(m, 'services-adaptes', 'a2026', { writeText: async (t) => { recus.push(t); } }, true);
        v.V.relire(zoe.id);
        expect(v.q('#ortho-btn-bilan-' + second.id).textContent).toBe(m.BI.MOTS.copierEnCours);
        expect(v.q('#ortho-btn-bilan-' + premier.id).textContent).toBe(m.BI.MOTS.copierEpisode);
        await v.V.copierBilanIndividuel(premier.id);
        expect(recus[0].split('\n')[0]).toBe('Bilan de Dossier 1');
        expect(recus[0]).toContain('Premier (fictif).');
        expect(recus[0]).not.toContain('Zoé');
        expect(recus[0]).toContain('\nSéances\t1\n');
    });
    it('presse-papiers refusé : le texte se montre sous le bouton, à sélectionner ; rien n\'est écrit', async () => {
        const m = monter();
        const { zoe } = await peupler(m);
        const avant = figer(m);
        const v = monterVue(m, 'centre-aide', 'a2026', { writeText: async () => { throw new Error('refusé'); } });
        v.V.relire(zoe.id);
        const ep = range(m).dossiers[0].episodes[0];
        await v.V.copierBilanIndividuel(ep.id);
        expect(v.q('.ortho-erreur').textContent).toBe(m.BI.MOTS.echecCopie);
        const zone = v.q('#ortho-bilan-individuel-texte');
        expect(zone.hasAttribute('readonly')).toBe(true);
        expect(zone.value.split('\n')[0]).toBe('Bilan de Zoé Tremblay-Fictif');
        expect(figer(m)).toBe(avant);
        v.V.relire(zoe.id);
        expect(v.q('#ortho-bilan-individuel-texte')).toBe(null);
    });
});
