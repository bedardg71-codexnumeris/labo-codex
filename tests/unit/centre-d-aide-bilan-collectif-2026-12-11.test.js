/**
 * BANC (11 déc. 2026) — CENTRE D'AIDE, LOT G : LE BILAN DU TRIMESTRE.
 *
 * Plan : plans de travail/PLAN-2026-12-10-centre-d-aide.md (lot G). Rapport et textes :
 * plans de travail/RAPPORT-2026-12-11-centre-d-aide-bilan-collectif.md, TEXTES-2026-12-11-centre-d-aide-bilan-collectif.md.
 * Décisions de Grégoire (11 déc. 2026) : six chiffres, aucun nom d'élève, un tableau à copier-coller.
 *
 * Sur les modules RÉELS (`dossiers-service.js`, `bilan-centre-aide.js`, `vue-orthopedagogie.js`), un service écrit par
 * les gestes du magasin :
 *   G1  les six chiffres d'un trimestre : élèves rencontrés (au moins une séance), séances, élèves par nombre de
 *       séances (« 6 et plus »), par cours (« non précisé » en dernier), besoins et interventions par fréquence ;
 *   G2  ce qui n'y entre pas : un dossier sans séance (même avec une intervention), les séances d'un autre trimestre ;
 *   G3  une intervention sans besoin rattaché se compte à part ; deux noms qui ne diffèrent que par la casse n'en font qu'un ;
 *   G4  le texte à coller : des lignes et des tabulations, le trimestre et le service en tête, AUCUN nom d'élève ;
 *   G5  un service vide, un trimestre sans séance, aucun trimestre : rien à compter, et l'écran le dit ;
 *   V1  la vue : l'onglet « Bilan » au centre d'aide seulement ; ses tableaux ; tout texte échappé ; rien n'est écrit ;
 *   V2  « Copier le bilan » : le texte va au presse-papiers ; sans presse-papiers, il se montre à sélectionner.
 *
 * Élèves, cours, besoins et interventions fictifs. BREAK-TEST : journal au rapport.
 */
import { describe, it, expect } from 'vitest';
import { JSDOM } from 'jsdom';
import { chargerScript } from './_helpers/charger-script.js';
import { dbBanc } from './_helpers/bac-suivi.js';
import { fonctionsDeLEchelle } from './_helpers/moteur-cibles.js';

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
        'js/orthopedagogie/bilan-centre-aide.js']) chargerScript(f, globaux, win);
    return { win, DS: win.DossiersService, B: win.BilanCentreAide, store, journal, globaux };
}
const range = (m) => m.DS.lireService(COURS);
const figer = (m) => JSON.stringify(m.store.dossiersService);

/** Le service de l'essai : cinq dossiers, deux besoins, deux cours, quatre noms d'interventions. */
async function peupler(m) {
    const { DS } = m;
    const seances = async (d, n, calage) => { for (let k = 0; k < n; k++) await DS.inscrireSeance(COURS, d.id, { date: AUJOURDHUI, description: 'Rencontre fictive ' + (k + 1) + '.' }, calage); };
    const ouvrir = async (e, calage) => (await DS.ouvrirDossier(COURS, e, calage)).dossier;
    const zoe = await ouvrir(eleve(1, 'Zoé'), A26);
    const p1 = (await DS.enregistrerProcessus(COURS, { etiquette: 'Comprendre le texte (fictif)', criteres: '' })).processus;
    const p2 = (await DS.enregistrerProcessus(COURS, { etiquette: 'Organiser ses idées (fictif)', criteres: '' })).processus;
    const c101 = (await DS.enregistrerCoursEleve(COURS, { nom: '101 (fictif)' })).cours;
    await DS.enregistrerCoursEleve(COURS, { nom: '102 (fictif)' });
    const intervention = (d, nom, besoinsIds, besoin, calage) => DS.ajouterIntervention(COURS, d.id, { nom, besoin: besoin || '', besoinsIds, debut: AUJOURDHUI, fin: '' }, calage || A26);

    // Zoé : cours 101, deux séances, deux interventions du même nom à la casse près.
    await DS.poserCoursEleve(COURS, zoe.id, c101.id, A26);
    await seances(zoe, 2, A26);
    await intervention(zoe, 'Lecture guidée (fictif)', [p1.id, p2.id]);
    await intervention(zoe, 'lecture guidée (FICTIF)', [p1.id]);
    // Yan : cours 101, sept séances, une intervention rattachée et une sans besoin rattaché.
    const yan = await ouvrir(eleve(2, 'Yan'), A26);
    await DS.poserCoursEleve(COURS, yan.id, c101.id, A26);
    await seances(yan, 7, A26);
    await intervention(yan, 'Plan (fictif)', [p2.id]);
    await intervention(yan, 'Atelier libre (fictif)', [], 'Besoin écrit à la main (fictif).');
    // Léa : aucun cours choisi, une séance, aucune intervention.
    const lea = await ouvrir(eleve(3, 'Léa'), A26);
    await seances(lea, 1, A26);
    // Max : un dossier et une intervention, AUCUNE séance. N'entre dans aucun chiffre.
    const max = await ouvrir(eleve(4, 'Max'), A26);
    await intervention(max, 'Plan (fictif)', [p2.id]);
    // Noé : trois séances à l'HIVER 2027. N'entre pas dans l'automne.
    const noe = await ouvrir(eleve(5, 'Noé'), H27);
    await seances(noe, 3, H27);
    await intervention(noe, 'Plan (fictif)', [p1.id], '', H27);
    return { p1, p2, c101 };
}

describe('G1 à G3 · les six chiffres d\'un trimestre', () => {
    it('automne 2026 : trois élèves rencontrés, dix séances, et chaque tableau', async () => {
        const m = monter();
        await peupler(m);
        const b = m.B.calculer(range(m), 'a2026');
        expect(b.eleves).toBe(3);
        expect(b.seances).toBe(10);
        expect(b.parSeances).toEqual([
            { seances: 1, etPlus: false, eleves: 1 }, { seances: 2, etPlus: false, eleves: 1 }, { seances: 3, etPlus: false, eleves: 0 },
            { seances: 4, etPlus: false, eleves: 0 }, { seances: 5, etPlus: false, eleves: 0 }, { seances: 6, etPlus: true, eleves: 1 }]);
        // La somme des élèves par nombre de séances redonne les élèves rencontrés.
        expect(b.parSeances.reduce((n, p) => n + p.eleves, 0)).toBe(b.eleves);
        // Le cours non précisé ('') vient en dernier, même s'il comptait plus d'élèves ; un cours sans élève ne paraît pas.
        expect(b.parCours).toEqual([{ nom: '101 (fictif)', eleves: 2 }, { nom: '', eleves: 1 }]);
        expect(b.parCours.reduce((n, c) => n + c.eleves, 0)).toBe(b.eleves);
        // G3 : par élèves d'abord. « Organiser » touche deux élèves, « Comprendre » un seul (deux interventions de Zoé).
        expect(b.besoins).toEqual([
            { nom: 'Organiser ses idées (fictif)', eleves: 2, interventions: 2 },
            { nom: 'Comprendre le texte (fictif)', eleves: 1, interventions: 2 }]);
        expect(b.sansBesoin).toBe(1);
        // La casse ne sépare pas deux interventions ; le premier nom écrit est gardé ; à égalité d'élèves, le plus de fois, puis l'alphabet.
        expect(b.interventions).toEqual([
            { nom: 'Lecture guidée (fictif)', eleves: 1, interventions: 2 },
            { nom: 'Atelier libre (fictif)', eleves: 1, interventions: 1 },
            { nom: 'Plan (fictif)', eleves: 1, interventions: 1 }]);
    });
    it('G2 · hiver 2027 : seul Noé y est ; le dossier sans séance n\'entre nulle part', async () => {
        const m = monter();
        await peupler(m);
        const h = m.B.calculer(range(m), 'h2027');
        expect([h.eleves, h.seances]).toEqual([1, 3]);
        expect(h.parSeances.filter((p) => p.eleves).map((p) => p.seances)).toEqual([3]);
        expect(h.besoins).toEqual([{ nom: 'Comprendre le texte (fictif)', eleves: 1, interventions: 1 }]);
        // Max (une intervention « Plan », aucune séance) : « Plan » ne compte qu'une fois à l'automne, celle de Yan.
        const a = m.B.calculer(range(m), 'a2026');
        expect(a.interventions.find((i) => i.nom === 'Plan (fictif)')).toEqual({ nom: 'Plan (fictif)', eleves: 1, interventions: 1 });
    });
    it('« Cours non précisé » reste en dernier, même quand il compte le plus d\'élèves', async () => {
        const m = monter();
        await peupler(m);
        for (const [n, prenom] of [[6, 'Ève'], [7, 'Tom']]) {
            const d = (await m.DS.ouvrirDossier(COURS, eleve(n, prenom), A26)).dossier;
            await m.DS.inscrireSeance(COURS, d.id, { date: AUJOURDHUI, description: 'Rencontre fictive.' }, A26);
        }
        expect(m.B.calculer(range(m), 'a2026').parCours).toEqual([{ nom: '101 (fictif)', eleves: 2 }, { nom: '', eleves: 3 }]);
    });
    it('G5 · rien à compter : service vide, trimestre inconnu, aucun trimestre', async () => {
        const m = monter();
        const vide = { eleves: 0, seances: 0, parCours: [], besoins: [], sansBesoin: 0, interventions: [] };
        expect(m.B.calculer(range(m), 'a2026')).toMatchObject(vide);
        await peupler(m);
        expect(m.B.calculer(range(m), 'e2031')).toMatchObject(vide);
        expect(m.B.calculer(range(m), '')).toMatchObject(vide);
        expect(m.B.calculer(range(m), null)).toMatchObject(vide);
        expect(m.B.calculer(null, 'a2026')).toMatchObject(vide);
    });
    it('calculer ne change rien au service rangé', async () => {
        const m = monter();
        await peupler(m);
        const avant = figer(m);
        const ecritures = m.journal.length;
        m.B.calculer(range(m), 'a2026');
        m.B.enTexte(m.B.calculer(range(m), 'a2026'), {});
        expect(figer(m)).toBe(avant);
        expect(m.journal.length).toBe(ecritures);
    });
});

describe('G4 · le texte à coller', () => {
    it('des lignes et des tabulations, le trimestre et le service en tête, aucun nom d\'élève', async () => {
        const m = monter();
        await peupler(m);
        const t = m.B.enTexte(m.B.calculer(range(m), 'a2026'), { nomService: 'Aide en lecture (fictif)', nomTrimestre: 'Automne 2026' });
        expect(t).toBe([
            'Bilan du trimestre : Automne 2026',
            'Aide en lecture (fictif)',
            '',
            'En bref',
            'Étudiant·es rencontré·es\t3',
            'Séances\t10',
            '',
            'Étudiant·es selon le nombre de séances',
            'Nombre de séances\tÉtudiant·es',
            '1\t1', '2\t1', '3\t0', '4\t0', '5\t0', '6 et plus\t1',
            '',
            'Étudiant·es par cours',
            'Cours\tÉtudiant·es',
            '101 (fictif)\t2',
            'Cours non précisé\t1',
            '',
            'Besoins, du plus fréquent au moins fréquent',
            'Besoin\tÉtudiant·es\tInterventions',
            'Organiser ses idées (fictif)\t2\t2',
            'Comprendre le texte (fictif)\t1\t2',
            'Sans besoin rattaché\t\t1',
            '',
            'Interventions, de la plus fréquente à la moins fréquente',
            'Intervention\tÉtudiant·es\tFois',
            'Lecture guidée (fictif)\t1\t2',
            'Atelier libre (fictif)\t1\t1',
            'Plan (fictif)\t1\t1',
            ''
        ].join('\n'));
        for (const nom of ['Tremblay', 'Zoé', 'Yan', 'Léa', 'Max', 'Noé', '900000']) expect(t).not.toContain(nom);
    });
    it('une tabulation ou un saut de ligne dans un nom ne décale pas les colonnes ; sans trimestre ni service, le titre seul', () => {
        const m = monter();
        const bilan = { eleves: 1, seances: 1, parSeances: [], parCours: [{ nom: 'Cours\tavec\ntabulation', eleves: 1 }], besoins: [], sansBesoin: 0, interventions: [] };
        const t = m.B.enTexte(bilan, {});
        expect(t.split('\n')[0]).toBe('Bilan du trimestre');
        expect(t).toContain('\nCours avec tabulation\t1\n');
        // Un tableau sans ligne ne paraît pas (ni son titre).
        expect(t).not.toContain('Besoins, du plus');
        expect(t).not.toContain('Étudiant·es selon le nombre');
    });
});

function monterVue(m, typeService, trimestreId, presse) {
    const dom = new JSDOM('<body><div id="hote"></div></body>');
    const hote = dom.window.document.getElementById('hote');
    m.win.echapperHtml = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    m.win.dateEnLettres = (d) => d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate();
    m.win.scrollTo = () => {};
    chargerScript('js/orthopedagogie/vue-orthopedagogie.js', { ...m.globaux, navigator: presse === undefined ? {} : { clipboard: presse } }, m.win);
    const etat = { typeService, trimestreId };
    m.win.VueOrthopedagogie.afficherDans(hote, { service: () => ({ coursId: COURS, nom: 'Aide en <b>lecture</b> (fictif)', eleves: [], typeService: etat.typeService, trimestreId: etat.trimestreId,
        nomDuTrimestre: etat.trimestreId ? 'Automne 2026' : '', finDuTrimestre: () => '' }), anonyme: () => false });
    return { hote, etat, V: m.win.VueOrthopedagogie, q: (sel) => hote.querySelector(sel), tous: (sel) => Array.from(hote.querySelectorAll(sel)) };
}

describe('V1 · l\'écran « Bilan »', () => {
    it('au centre d\'aide : l\'onglet, le titre au nom du trimestre, les cinq tableaux, et rien d\'écrit', async () => {
        const m = monter();
        await peupler(m);
        const avant = figer(m);
        const v = monterVue(m, 'centre-aide', 'a2026');
        expect(v.V.construireNavigationHTML()).toContain('data-param="bilan"');
        expect(v.V.ongletDe('bilan')).toBe('bilan');
        v.V.aller('bilan');
        expect(v.q('.ortho-page').getAttribute('data-ortho-ecran')).toBe('bilan');
        expect(v.V.construireNavigationHTML()).toMatch(/data-param="bilan" class="actif" aria-current="page">Bilan</);
        expect(v.V.construireSousNavigationHTML()).toBe('');
        expect(v.q('#ortho-t-bilan').textContent).toBe('Bilan du trimestre : Automne 2026');
        expect(v.tous('[data-bilan]').map((s) => s.getAttribute('data-bilan'))).toEqual(['ensemble', 'seances', 'cours', 'besoins', 'interventions']);
        expect(v.tous('[data-bilan="ensemble"] tbody tr').map((r) => r.textContent)).toEqual(['Étudiant·es rencontré·es3', 'Séances10']);
        expect(v.tous('[data-bilan="cours"] tbody th').map((c) => c.textContent)).toEqual(['101 (fictif)', 'Cours non précisé']);
        expect(v.q('#ortho-btn-copier-bilan').getAttribute('data-action')).toBe('VueOrthopedagogie.copierBilan');
        expect(v.q('#ortho-bilan-texte')).toBe(null);
        expect(v.hote.innerHTML).not.toMatch(/Tremblay|Zoé|900000/);
        expect(figer(m)).toBe(avant);
    });
    it('tout texte de l\'accompagnatrice est échappé', async () => {
        const m = monter();
        const d = (await m.DS.ouvrirDossier(COURS, eleve(1, 'Zoé'), A26)).dossier;
        const p = (await m.DS.enregistrerProcessus(COURS, { etiquette: 'Besoin <i>penché</i> (fictif)', criteres: '' })).processus;
        const c = (await m.DS.enregistrerCoursEleve(COURS, { nom: '<b>101</b> (fictif)' })).cours;
        await m.DS.poserCoursEleve(COURS, d.id, c.id, A26);
        await m.DS.inscrireSeance(COURS, d.id, { date: AUJOURDHUI, description: 'Rencontre fictive.' }, A26);
        await m.DS.ajouterIntervention(COURS, d.id, { nom: '<u>Atelier</u> (fictif)', besoin: '', besoinsIds: [p.id], debut: AUJOURDHUI, fin: '' }, A26);
        const v = monterVue(m, 'centre-aide', 'a2026');
        v.V.aller('bilan');
        expect(v.q('[data-bilan] b, [data-bilan] i, [data-bilan] u')).toBe(null);
        expect(v.q('[data-bilan="cours"] tbody th').textContent).toBe('<b>101</b> (fictif)');
        expect(v.q('[data-bilan="besoins"] tbody th').textContent).toBe('Besoin <i>penché</i> (fictif)');
        expect(v.q('[data-bilan="interventions"] tbody th').textContent).toBe('<u>Atelier</u> (fictif)');
    });
    it('G5 · sans séance ce trimestre, puis sans trimestre : l\'écran le dit, sans tableau ni bouton', async () => {
        const m = monter();
        await m.DS.ouvrirDossier(COURS, eleve(1, 'Zoé'), A26);
        const v = monterVue(m, 'centre-aide', 'a2026');
        v.V.aller('bilan');
        expect(v.q('.ortho-vide').textContent).toBe(m.B.MOTS.vide);
        expect(v.q('[data-bilan]')).toBe(null);
        expect(v.q('#ortho-btn-copier-bilan')).toBe(null);
        v.etat.trimestreId = null;
        v.V.rendre();
        expect(v.q('.ortho-vide').textContent).toBe(m.B.MOTS.sansTrimestre);
    });
    it('aux services adaptés : ni onglet « Bilan », ni écran (on retombe sur « Dossiers »)', async () => {
        const m = monter();
        await m.DS.ouvrirDossier(COURS, eleve(1, 'Zoé'));
        const v = monterVue(m, 'services-adaptes', 'a2026');
        expect(v.V.construireNavigationHTML()).not.toContain('data-param="bilan"');
        v.V.aller('bilan');
        expect(v.q('.ortho-page').getAttribute('data-ortho-ecran')).toBe('dossiers');
        // Un centre d'aide redevenu service adapté pendant qu'on est sur « Bilan » : même retour.
        v.etat.typeService = 'centre-aide';
        v.V.aller('bilan');
        expect(v.q('.ortho-page').getAttribute('data-ortho-ecran')).toBe('bilan');
        v.etat.typeService = 'services-adaptes';
        v.V.rendre();
        expect(v.q('.ortho-page').getAttribute('data-ortho-ecran')).toBe('dossiers');
    });
});

describe('V2 · « Copier le bilan »', () => {
    it('le texte du bilan va au presse-papiers, et la vue le dit', async () => {
        const m = monter();
        await peupler(m);
        const recus = [];
        const v = monterVue(m, 'centre-aide', 'a2026', { writeText: async (t) => { recus.push(t); } });
        v.V.aller('bilan');
        await v.V.copierBilan();
        expect(recus).toEqual([m.B.enTexte(m.B.calculer(range(m), 'a2026'), { nomService: 'Aide en <b>lecture</b> (fictif)', nomTrimestre: 'Automne 2026' })]);
        expect(recus[0].split('\n').slice(0, 2)).toEqual(['Bilan du trimestre : Automne 2026', 'Aide en <b>lecture</b> (fictif)']);   // du texte brut : rien à échapper
        expect(v.q('.ortho-succes').textContent).toBe(m.B.MOTS.copie);
        expect(v.q('#ortho-bilan-texte')).toBe(null);
    });
    it('presse-papiers refusé, puis absent : le texte se montre à sélectionner, avec le mot de l\'échec', async () => {
        for (const presse of [{ writeText: async () => { throw new Error('refusé'); } }, undefined]) {
            const m = monter();
            await peupler(m);
            const v = monterVue(m, 'centre-aide', 'a2026', presse);
            v.V.aller('bilan');
            await v.V.copierBilan();
            expect(v.q('.ortho-erreur').textContent).toBe(m.B.MOTS.echecCopie);
            const zone = v.q('#ortho-bilan-texte');
            expect(zone.hasAttribute('readonly')).toBe(true);
            expect(zone.value).toBe(m.B.enTexte(m.B.calculer(range(m), 'a2026'), { nomService: 'Aide en <b>lecture</b> (fictif)', nomTrimestre: 'Automne 2026' }));
            // Quitter l'écran et y revenir : le texte de secours ne reste pas.
            v.V.aller('dossiers');
            v.V.aller('bilan');
            expect(v.q('#ortho-bilan-texte')).toBe(null);
        }
    });
    it('hors du centre d\'aide, « Copier le bilan » ne fait rien', async () => {
        const m = monter();
        await m.DS.ouvrirDossier(COURS, eleve(1, 'Zoé'));
        const recus = [];
        const v = monterVue(m, 'services-adaptes', 'a2026', { writeText: async (t) => { recus.push(t); } });
        await v.V.copierBilan();
        expect(recus).toEqual([]);
    });
});
