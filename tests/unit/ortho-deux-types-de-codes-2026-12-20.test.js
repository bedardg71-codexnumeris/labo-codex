/**
 * BANC (20 déc. 2026) — ORTHOPÉDAGOGIE : DEUX TYPES DE CODES (ERREUR DE LANGUE, PROCESSUS OBSERVÉ).
 *
 * Décision de Grégoire (20 déc. 2026) : l'orthopédagogue pose des erreurs de langue, qui entrent dans le rapport
 * erreurs-mots, et des processus observés, comptés à part. Rapport : plans de travail/RAPPORT-2026-12-20-ortho-deux-types…
 *
 * Sur les modules RÉELS (`dossiers-service.js`, `vue-orthopedagogie.js`) :
 *   D1  la grille : `type` absent = erreur ; un processus porte `type: 'processus'` ; une erreur ne porte PAS le champ
 *       (une grille d'avant se range telle quelle) ; refus d'un type inconnu, et rien n'est écrit ;
 *   D2  un stock SANS `type` (celui d'avant) donne exactement le diagnostic d'avant, `processus` vide en plus ;
 *   D3  le rapport ignore les processus : total, par code, par famille ; les processus sont comptés sans rapport ;
 *   D4  retyper un code déjà compté est permis ; l'ancien relevé se relit autrement, et il n'est PAS réécrit ;
 *       un code disparu de la grille se lit comme une erreur ;
 *   D5  la vue : le menu du type dans « Codes » ; « Processus observés » dans « Copies relevées » seulement s'il y en a ;
 *       le formulaire en deux groupes titrés seulement si la grille porte les deux types ; tout échappé.
 *
 * Données fictives : Zoé Tremblay-Fictif ; codes « ACC », « SYN », « PLA » (Planifie, fictif), « REL » (Se relit, fictif)
 * — inventés, ce ne sont pas ceux d'une orthopédagogue. BREAK-TEST : journal au rapport, § « Break-test ».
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
const ERREURS = [
    { code: 'ACC', nom: 'Accord (fictif)', famille: 'Grammaire (fictive)' },
    { code: 'SYN', nom: 'Syntaxe (fictive)', famille: 'Grammaire (fictive)' }
];
const MIXTE = [
    ...ERREURS,
    { code: 'PLA', nom: 'Planifie (fictif)', famille: 'Grammaire (fictive)', type: 'processus' },
    { code: 'REL', nom: 'Se relit (fictif)', famille: '', type: 'processus' }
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

async function depart(m, grille) {
    const dossier = (await m.DS.ouvrirDossier(COURS, ZOE)).dossier;
    expect((await m.DS.enregistrerCodes(COURS, grille, 30)).ok).toBe(true);
    return { dossier, ids: idsDe(m) };
}

/* ================================================================ D1 */
describe('D1 · le type d\'un code, dans la grille', () => {
    it('absent, vide ou « erreur » : le champ n\'est pas écrit ; « processus » : écrit ; `typeDuCode` lit les deux', async () => {
        const m = monter();
        await depart(m, [...MIXTE, { code: 'PO', nom: 'Ponctuation (fictive)', famille: '', type: 'erreur' }, { code: 'VO', nom: 'Vocabulaire (fictif)', famille: '', type: '' }]);
        const codes = service(m).codes;
        expect(codes.map((c) => [c.code, 'type' in c, m.DS.typeDuCode(c)])).toEqual([
            ['ACC', false, 'erreur'], ['SYN', false, 'erreur'], ['PLA', true, 'processus'], ['REL', true, 'processus'], ['PO', false, 'erreur'], ['VO', false, 'erreur']]);
        expect(Object.keys(codes[0]).sort()).toEqual(['code', 'famille', 'id', 'nom']);
        expect(m.DS.typeDuCode(null)).toBe('erreur');
        expect(m.DS.typeDuCode({ type: 'autre' })).toBe('erreur');
        expect(service(m).version === undefined && m.store.dossiersService.version).toBe(2);
    });
    it('une grille d\'avant (sans `type`), réenregistrée sans rien changer, se range exactement comme avant', async () => {
        const m = monter();
        await depart(m, ERREURS);
        const avant = clone(service(m).codes);
        const lignes = m.DS.codesDuService(m.DS.lireService(COURS)).map((c) => ({ ...c, type: m.DS.typeDuCode(c) }));   // ce que la vue envoie
        expect((await m.DS.enregistrerCodes(COURS, lignes, 30)).ok).toBe(true);
        expect(service(m).codes).toEqual(avant);
    });
    it('refus d\'un type inconnu, et rien n\'est écrit', async () => {
        const m = monter();
        await depart(m, ERREURS);
        const avant = clone(m.store);
        const saisis = [...ERREURS, { code: 'X', nom: 'Inconnu (fictif)', famille: '', type: 'observation' }];
        expect(m.DS.motifsRefusCodes(saisis)).toEqual([m.DS.MOTIFS.CODE_COPIE_TYPE('X')]);
        const r = await m.DS.enregistrerCodes(COURS, saisis, 30);
        expect(r).toMatchObject({ ok: false, motif: m.DS.MOTIFS.CODE_COPIE_TYPE('X') });
        expect(m.store).toEqual(avant);
    });
});

/* ================================================================ D2 */
describe('D2 · un stock sans `type` se lit comme avant', () => {
    it('le diagnostic est celui d\'avant, champ pour champ, avec `processus` vide ; avec ou sans la grille en 3e argument', async () => {
        const m = monter();
        const { dossier, ids } = await depart(m, ERREURS);
        const r = await m.DS.releverCopie(COURS, { dossierId: dossier.id, date: AUJOURDHUI, mots: 450, comptes: { [ids.ACC]: 3, [ids.SYN]: 2 } });
        const attendu = {
            mots: 450, erreurs: 5, motsParErreur: 90, seuil: 30,
            parCode: [
                { codeId: ids.ACC, code: 'ACC', nom: 'Accord (fictif)', famille: 'Grammaire (fictive)', nombre: 3, motsParErreur: 150 },
                { codeId: ids.SYN, code: 'SYN', nom: 'Syntaxe (fictive)', famille: 'Grammaire (fictive)', nombre: 2, motsParErreur: 225 }],
            parFamille: [{ famille: 'Grammaire (fictive)', nombre: 5, motsParErreur: 90 }],
            processus: []
        };
        expect(m.DS.diagnostic(r.releve, 30)).toEqual(attendu);
        expect(m.DS.diagnostic(r.releve, 30, service(m).codes)).toEqual(attendu);
        expect(m.DS.relevesDuDossier(m.DS.lireService(COURS), dossier.id)[0].diagnostic).toEqual(attendu);
        // Le relevé ne porte aucun type : il se lit dans la grille.
        expect(r.releve.comptes.every((c) => !('type' in c))).toBe(true);
    });
});

/* ================================================================ D3 */
describe('D3 · le rapport erreurs-mots ignore les processus', () => {
    it('450 mots, ACC 3, SYN 2, PLA 4, REL 0 → 5 erreurs, 1 aux 90 mots ; la famille ne compte pas PLA ; processus : PLA 4, REL 0', async () => {
        const m = monter();
        const { dossier, ids } = await depart(m, MIXTE);
        await m.DS.releverCopie(COURS, { dossierId: dossier.id, date: AUJOURDHUI, mots: 450, comptes: { [ids.ACC]: 3, [ids.SYN]: 2, [ids.PLA]: 4 } });
        const d = m.DS.relevesDuDossier(m.DS.lireService(COURS), dossier.id)[0].diagnostic;
        expect(d).toMatchObject({ mots: 450, erreurs: 5, motsParErreur: 90 });
        expect(d.parCode.map((c) => [c.code, c.nombre, c.motsParErreur])).toEqual([['ACC', 3, 150], ['SYN', 2, 225]]);
        expect(d.parFamille).toEqual([{ famille: 'Grammaire (fictive)', nombre: 5, motsParErreur: 90 }]);
        expect(d.processus).toEqual([{ codeId: ids.PLA, code: 'PLA', nom: 'Planifie (fictif)', nombre: 4 }, { codeId: ids.REL, code: 'REL', nom: 'Se relit (fictif)', nombre: 0 }]);
    });
    it('des processus seulement : aucune erreur, rapport null', async () => {
        const m = monter();
        const { dossier, ids } = await depart(m, MIXTE);
        await m.DS.releverCopie(COURS, { dossierId: dossier.id, date: AUJOURDHUI, mots: 200, comptes: { [ids.PLA]: 6, [ids.REL]: 1 } });
        const d = m.DS.relevesDuDossier(m.DS.lireService(COURS), dossier.id)[0].diagnostic;
        expect(d.erreurs).toBe(0);
        expect(d.motsParErreur).toBeNull();
        expect(d.processus.map((c) => c.nombre)).toEqual([6, 1]);
    });
});

/* ================================================================ D4 */
describe('D4 · retyper un code déjà compté', () => {
    it('permis ; l\'ancien relevé se relit avec le type du moment ; le relevé n\'est pas réécrit ; retour possible', async () => {
        const m = monter();
        const { dossier, ids } = await depart(m, ERREURS);
        await m.DS.releverCopie(COURS, { dossierId: dossier.id, date: AUJOURDHUI, mots: 300, comptes: { [ids.ACC]: 2, [ids.SYN]: 4 } });
        const relevesAvant = clone(service(m).releves);
        const lire = () => m.DS.relevesDuDossier(m.DS.lireService(COURS), dossier.id)[0].diagnostic;
        expect(lire()).toMatchObject({ erreurs: 6, motsParErreur: 50, processus: [] });

        const lignes = m.DS.codesDuService(m.DS.lireService(COURS)).map((c) => ({ ...c }));
        expect((await m.DS.enregistrerCodes(COURS, [lignes[0], { ...lignes[1], type: 'processus' }], 30)).ok).toBe(true);
        expect(lire()).toMatchObject({ erreurs: 2, motsParErreur: 150, processus: [{ codeId: ids.SYN, code: 'SYN', nom: 'Syntaxe (fictive)', nombre: 4 }] });
        expect(lire().parFamille).toEqual([{ famille: 'Grammaire (fictive)', nombre: 2, motsParErreur: 150 }]);
        expect(service(m).releves).toEqual(relevesAvant);
        expect(m.store.dossiersService.version).toBe(2);

        expect((await m.DS.enregistrerCodes(COURS, [lignes[0], { ...lignes[1], type: 'erreur' }], 30)).ok).toBe(true);
        expect(lire()).toMatchObject({ erreurs: 6, motsParErreur: 50, processus: [] });
        expect('type' in service(m).codes[1]).toBe(false);
        expect(service(m).releves).toEqual(relevesAvant);
    });
    it('un code compté à 0 puis retiré de la grille : son compte se lit comme une erreur', async () => {
        const m = monter();
        const { dossier, ids } = await depart(m, MIXTE);
        await m.DS.releverCopie(COURS, { dossierId: dossier.id, date: AUJOURDHUI, mots: 300, comptes: { [ids.ACC]: 3 } });
        const lignes = m.DS.codesDuService(m.DS.lireService(COURS)).map((c) => ({ ...c }));
        expect((await m.DS.enregistrerCodes(COURS, lignes.filter((c) => c.code !== 'REL'), 30)).ok).toBe(true);
        const d = m.DS.relevesDuDossier(m.DS.lireService(COURS), dossier.id)[0].diagnostic;
        expect(d.parCode.map((c) => c.code)).toEqual(['ACC', 'SYN', 'REL']);
        expect(d.processus.map((c) => c.code)).toEqual(['PLA']);
        expect(d.erreurs).toBe(3);
    });
});

/* ================================================================ D5 */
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

describe('D5 · la vue', () => {
    it('« Codes » : un menu « Type » par ligne, « Erreur de langue » d\'office, « Processus observé » choisi pour un processus', async () => {
        const m = monter();
        await depart(m, MIXTE);
        const { hote, V } = monterVue(m, SERVICE);
        V.aller('codes');
        const doc = lire(hote.innerHTML);
        const menus = Array.from(doc.querySelectorAll('select[data-ortho-type]'));
        expect(menus.map((s) => s.value)).toEqual(['erreur', 'erreur', 'processus', 'processus']);
        expect(Array.from(menus[0].options).map((o) => [o.value, o.textContent])).toEqual([['erreur', 'Erreur de langue'], ['processus', 'Processus observé']]);
        expect(menus[0].closest('label').querySelector('span').textContent).toBe('Type');
        expect(doc.querySelector('.ortho-intro').textContent).toBe(V.MOTS.introCodes);
        expect(V.MOTS.introCodes).toContain('un processus observé est compté à part');
    });
    it('« Copies relevées » : la ligne ne compte que les erreurs ; « Processus observés » liste les processus, sans rapport aux mots, échappés', async () => {
        const m = monter();
        const PIEGE = '<img src=x onerror="alert(1)">';
        const { dossier, ids } = await depart(m, [...MIXTE, { code: 'X', nom: 'Piège ' + PIEGE, famille: '', type: 'processus' }]);
        await m.DS.releverCopie(COURS, { dossierId: dossier.id, date: '2026-11-01', mots: 450, comptes: { [ids.ACC]: 3, [ids.SYN]: 2, [ids.PLA]: 4, [ids.X]: 1 } });
        const { hote, V } = monterVue(m, SERVICE);
        V.relire(dossier.id);
        const doc = lire(hote.innerHTML);
        const releve = doc.querySelector('[data-releve]');
        expect(releve.textContent).toContain(V.MOTS.motsEtErreurs(450, 5));
        expect(releve.querySelector('.ortho-rapport-total').textContent).toBe('1 erreur aux 90 mots');
        expect(releve.querySelectorAll('[data-code-compte]')).toHaveLength(2);
        const bloc = releve.querySelector('.ortho-table-processus');
        expect(bloc.querySelector('th[scope="rowgroup"]').textContent).toBe('Processus observés');
        const lignes = Array.from(bloc.querySelectorAll('[data-processus-compte]'));
        expect(lignes.map((l) => l.getAttribute('data-processus-compte'))).toEqual([ids.PLA, ids.REL, ids.X]);
        expect(lignes[0].textContent).toContain('4 fois');
        expect(lignes[1].textContent).toContain('aucune');
        expect(bloc.textContent).not.toMatch(/erreur|mots/);
        expect(doc.querySelector('img')).toBeNull();
    });
    it('une grille sans processus : ni « Processus observés » au dossier, ni titres au formulaire (l\'écran d\'avant)', async () => {
        const m = monter();
        const { dossier, ids } = await depart(m, ERREURS);
        await m.DS.releverCopie(COURS, { dossierId: dossier.id, date: '2026-11-01', mots: 450, comptes: { [ids.ACC]: 3 } });
        const { hote, V } = monterVue(m, SERVICE);
        V.relire(dossier.id);
        expect(hote.innerHTML).not.toContain('Processus observés');
        V.ouvrirReleve();
        const doc = lire(hote.innerHTML);
        expect(doc.querySelectorAll('[data-ortho-groupe]')).toHaveLength(0);
        expect(doc.querySelectorAll('.ortho-comptes > label [data-ortho-compte]')).toHaveLength(2);
        expect(doc.querySelector('#ortho-form-releve').textContent).not.toMatch(/Erreurs de langue|Processus observés/);
    });
    it('une grille aux deux types : le formulaire range les codes en « Erreurs de langue » et « Processus observés », un champ par code', async () => {
        const m = monter();
        const { dossier, ids } = await depart(m, MIXTE);
        const { hote, V } = monterVue(m, SERVICE);
        V.relire(dossier.id);
        V.ouvrirReleve();
        const doc = lire(hote.innerHTML);
        const groupes = Array.from(doc.querySelectorAll('[data-ortho-groupe]'));
        expect(groupes.map((g) => [g.getAttribute('data-ortho-groupe'), g.querySelector('p').textContent, Array.from(g.querySelectorAll('[data-ortho-compte]')).map((i) => i.getAttribute('data-ortho-compte'))]))
            .toEqual([['erreur', 'Erreurs de langue', [ids.ACC, ids.SYN]], ['processus', 'Processus observés', [ids.PLA, ids.REL]]]);
        expect(groupes.every((g) => doc.getElementById(g.getAttribute('aria-labelledby')) === g.querySelector('p'))).toBe(true);
        expect(doc.querySelectorAll('[data-ortho-compte]')).toHaveLength(4);
    });
});
