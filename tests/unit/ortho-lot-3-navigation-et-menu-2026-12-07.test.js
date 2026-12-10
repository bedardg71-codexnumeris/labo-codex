/**
 * BANC (7 déc. 2026) — ORTHOPÉDAGOGIE, LOT 3 : LA NAVIGATION ET LE MENU DE LA VUE.
 *
 * Rapport : plans de travail/RAPPORT-2026-12-07-ortho-navigation-et-menu.md.
 *
 * Sur les modules RÉELS (`dossiers-service.js`, `vue-orthopedagogie.js`, les modules de cibles) :
 *   N1  la banque avec son usage : chaque nom, le nombre d'interventions qui le portent et de dossiers où il paraît ;
 *   N2  corriger un nom : réécrit le nom de CHAQUE intervention qui le porte (tous dossiers, épisodes fermés compris),
 *       rien d'autre (ni id, ni besoin, ni dates, ni séances rattachées) ; refus : nom vide, nom inconnu, nom déjà pris
 *       par une autre entrée (aucune fusion) ; la casse seule se corrige ; un refus n'écrit rien ;
 *   N3  la navigation : deux onglets, « Dossiers » actif sur un dossier ouvert (aria-current), la deuxième rangée sous
 *       « Réglages du service » seulement, avec aria-current sur l'écran affiché ; hors de la vue (l'Aide), aucun actif ;
 *   N4  le nom provisoire du second onglet vit en UN point : les textes qui le citent le lisent là ;
 *   N5  l'écran « Interventions » : la banque, « Corriger le nom », aucun geste qui retire ; tout texte échappé.
 *
 * Données fictives : Zoé Tremblay-Fictif, Yan Inventé ; interventions « Atelier de relecture guidée (fictif) », « Plan en
 * trois temps (fictif) ». BREAK-TEST : journal au rapport, § « Break-test ».
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { chargerScript } from './_helpers/charger-script.js';
import { dbBanc } from './_helpers/bac-suivi.js';
import { fonctionsDeLEchelle } from './_helpers/moteur-cibles.js';

const RACINE = path.resolve(__dirname, '..', '..');
const clone = (x) => JSON.parse(JSON.stringify(x));
const COURS = 'COURS_service_fictif';
const ZOE = { da: '9000001', nom: 'Tremblay-Fictif', prenom: 'Zoé' };
const YAN = { da: '9000002', nom: 'Inventé', prenom: 'Yan' };
const RELECTURE = { nom: 'Atelier de relecture guidée (fictif)', besoin: 'Relire son texte sans aide (besoin fictif).', debut: '2026-11-10', fin: '' };
const PLAN = { nom: 'Plan en trois temps (fictif)', besoin: 'Organiser ses idées (besoin fictif).', debut: '2026-11-17', fin: '' };

function monter() {
    const store = {};
    const journal = [];
    const db = dbBanc(store, journal);
    const win = { estEnModeDemo: () => false };
    const globaux = { db, cle: (k) => (k === 'dossiersService' ? k : 'a2026_' + k), ...fonctionsDeLEchelle() };
    for (const f of ['js/pratiques/ensembles-cibles.js', 'js/pratiques/inscriptions-cibles.js', 'js/pratiques/note-cibles.js', 'js/orthopedagogie/dossiers-service.js']) chargerScript(f, globaux, win);
    return { win, DS: win.DossiersService, store, journal, globaux };
}

/**
 * Deux dossiers. Zoé : un premier épisode FERMÉ avec « Atelier de relecture guidée (fictif) » et une séance rattachée,
 * puis un épisode en cours avec la même intervention (autre casse) et le plan. Yan : l'atelier.
 */
async function depart(m) {
    const zoe = (await m.DS.ouvrirDossier(COURS, ZOE)).dossier;
    const yan = (await m.DS.ouvrirDossier(COURS, YAN)).dossier;
    const ancienne = (await m.DS.ajouterIntervention(COURS, zoe.id, RELECTURE)).intervention;
    const seance = (await m.DS.inscrireSeance(COURS, zoe.id, { date: zoe.episodes[0].debut, description: 'Séance fictive.', interventionId: ancienne.id })).seance;
    await m.DS.fermerEpisode(COURS, zoe.id, zoe.episodes[0].id, zoe.episodes[0].debut);
    await m.DS.ouvrirEpisode(COURS, zoe.id, zoe.episodes[0].debut);
    await m.DS.ajouterIntervention(COURS, zoe.id, { ...RELECTURE, nom: 'atelier de relecture guidée (fictif)' });
    await m.DS.ajouterIntervention(COURS, zoe.id, PLAN);
    await m.DS.ajouterIntervention(COURS, yan.id, RELECTURE);
    return { zoe, yan, ancienne, seance };
}

const toutesLesInterventions = (m) => m.store.dossiersService.services[COURS].dossiers.flatMap((d) => d.episodes.flatMap((e) => e.interventions));

/* ================================================================ N1 */
describe('N1 · la banque avec son usage', () => {
    it('chaque nom une fois (sans égard à la casse), avec le nombre d\'interventions et de dossiers ; vide au départ', async () => {
        const m = monter();
        expect(m.DS.usagesBanque(m.DS.lireService(COURS))).toEqual([]);
        await depart(m);
        expect(m.DS.usagesBanque(m.DS.lireService(COURS))).toEqual([
            { nom: 'Atelier de relecture guidée (fictif)', interventions: 3, dossiers: 2 },
            { nom: 'Plan en trois temps (fictif)', interventions: 1, dossiers: 1 }
        ]);
    });
});

/* ================================================================ N2 */
describe('N2 · corriger un nom de la banque', () => {
    it('réécrit le nom de chaque intervention qui le porte, épisodes fermés compris, et rien d\'autre', async () => {
        const m = monter();
        const s = await depart(m);
        const avant = clone(m.store.dossiersService);
        const r = await m.DS.corrigerNomIntervention(COURS, 'ATELIER de relecture guidée (fictif)', '  Atelier de relecture ciblée (fictif) ');
        expect(r).toEqual({ ok: true, corrigees: 3 });
        const apres = m.store.dossiersService;
        // Les trois interventions portent le nom corrigé (taillé) ; le plan est intact.
        expect(toutesLesInterventions(m).map((i) => i.nom)).toEqual(['Atelier de relecture ciblée (fictif)', 'Atelier de relecture ciblée (fictif)', 'Plan en trois temps (fictif)', 'Atelier de relecture ciblée (fictif)']);
        // Rien d'autre ne change : remettre les anciens noms redonne le stock d'avant (hors horodatage du service).
        const remis = clone(apres);
        const anciens = avant.services[COURS].dossiers.flatMap((d) => d.episodes.flatMap((e) => e.interventions.map((i) => i.nom)));
        let k = 0;
        remis.services[COURS].dossiers.forEach((d) => d.episodes.forEach((e) => e.interventions.forEach((i) => { i.nom = anciens[k++]; })));
        remis.services[COURS].dateModification = avant.services[COURS].dateModification;
        expect(remis).toEqual(avant);
        // La séance de l'épisode fermé reste rattachée à son intervention (par l'id).
        const lu = m.DS.relireDossier(m.DS.lireService(COURS), s.zoe.id);
        const ferme = lu.episodes.find((e) => !e.enCours);
        expect(ferme.interventions[0].intervention.nom).toBe('Atelier de relecture ciblée (fictif)');
        expect(ferme.interventions[0].seances.map((x) => x.seance.id)).toEqual([s.seance.id]);
    });
    it('la casse seule se corrige ; le nom se retrouve ensuite une seule fois dans la banque', async () => {
        const m = monter();
        await depart(m);
        const r = await m.DS.corrigerNomIntervention(COURS, 'Atelier de relecture guidée (fictif)', 'Atelier de relecture guidée (FICTIF)');
        expect(r.ok).toBe(true);
        expect(m.DS.banqueInterventions(m.DS.lireService(COURS))).toEqual(['Atelier de relecture guidée (FICTIF)', 'Plan en trois temps (fictif)']);
    });
    it('refus : nom vide, nom inconnu, nom déjà porté par une autre entrée (aucune fusion) ; un refus n\'écrit rien', async () => {
        const m = monter();
        await depart(m);
        const avant = clone(m.store.dossiersService);
        const ecritures = m.journal.length;
        expect(await m.DS.corrigerNomIntervention(COURS, 'Plan en trois temps (fictif)', '   ')).toEqual({ ok: false, motif: m.DS.MOTIFS.INTERVENTION_SANS_NOM });
        expect(await m.DS.corrigerNomIntervention(COURS, 'Inconnue (fictif)', 'Autre')).toEqual({ ok: false, motif: m.DS.MOTIFS.INTERVENTION_NOM_INCONNU });
        expect(await m.DS.corrigerNomIntervention(COURS, 'Plan en trois temps (fictif)', 'atelier de relecture guidée (fictif)')).toEqual({ ok: false, motif: m.DS.MOTIFS.INTERVENTION_NOM_PRIS });
        expect(m.store.dossiersService).toEqual(avant);
        expect(m.journal.length).toBe(ecritures);
    });
});

/* ================================================================ La vue */
function monterVue(m, service) {
    const hote = { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
    const haut = { innerHTML: '', attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } };
    const bas = { innerHTML: '', hidden: true, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } };
    m.win.echapperHtml = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    m.win.dateEnLettres = (d) => 'le-' + d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    m.win.scrollTo = () => {};
    chargerScript('js/orthopedagogie/vue-orthopedagogie.js', m.globaux, m.win);
    m.win.VueOrthopedagogie.afficherDans(hote, { service: () => service, anonyme: () => false, barres: () => ({ haut, bas }), montrer() {} });
    return { hote, haut, bas, V: m.win.VueOrthopedagogie };
}
const lire = (html) => new JSDOM('<body>' + html + '</body>').window.document;
const SERVICE = { coursId: COURS, nom: 'Aide en français (fictif)', eleves: [ZOE, YAN] };

/* ================================================================ N3 */
describe('N3 · la navigation de la vue, dans le bandeau', () => {
    it('deux onglets ; « Dossiers » reste actif sur un dossier ouvert ; la deuxième rangée sous « Réglages du service » seulement', async () => {
        const m = monter();
        const s = await depart(m);
        const { haut, bas, V } = monterVue(m, SERVICE);
        const onglets = () => Array.from(lire(haut.innerHTML).querySelectorAll('button')).map((b) => [b.textContent, b.classList.contains('actif'), b.getAttribute('aria-current')]);
        const rangee = () => Array.from(lire(bas.innerHTML).querySelectorAll('button')).map((b) => [b.textContent, b.classList.contains('actif'), b.getAttribute('aria-current')]);
        expect(haut.attrs['aria-label']).toBe(V.MOTS.navigation);
        expect(onglets()).toEqual([['Dossiers', true, 'page'], ['Réglages du service', false, null]]);
        expect(bas.hidden).toBe(true);
        expect(rangee()).toEqual([]);
        V.relire(s.zoe.id);
        expect(onglets()).toEqual([['Dossiers', true, 'true'], ['Réglages du service', false, null]]);
        expect(bas.hidden).toBe(true);
        V.aller('processus');
        expect(onglets()).toEqual([['Dossiers', false, null], ['Réglages du service', true, 'true']]);
        expect(bas.hidden).toBe(false);
        expect(bas.attrs['aria-label']).toBe('Réglages du service');
        expect(rangee()).toEqual([['Processus', true, 'page'], ['Échelle', false, null], ['Codes', false, null], ['Interventions', false, null]]);   // ↻ 10 déc. 2026, ortho lot 4 : « Codes »
        V.aller('echelle');
        expect(rangee()).toEqual([['Processus', false, null], ['Échelle', true, 'page'], ['Codes', false, null], ['Interventions', false, null]]);   // ↻ 10 déc. 2026, ortho lot 4 : « Codes »
        V.aller('interventions');
        expect(rangee().map((x) => x[2])).toEqual([null, null, null, 'page']);   // ↻ 10 déc. 2026, ortho lot 4 : « Codes »
        // Hors de la vue (l'Aide, ouverte par le menu) : les onglets restent, aucun n'est actif ; la deuxième rangée se cache.
        V.horsDeLaVue();
        expect(onglets()).toEqual([['Dossiers', false, null], ['Réglages du service', false, null]]);
        expect(bas.hidden).toBe(true);
        // Un écran inconnu ramène aux dossiers.
        V.aller('reglages');
        expect(onglets()[0]).toEqual(['Dossiers', true, 'page']);
    });
    it('chaque bouton des deux rangées passe par `data-action`, sans gestionnaire en ligne', async () => {
        const m = monter();
        const { haut, bas, V } = monterVue(m, SERVICE);
        V.aller('echelle');
        const doc = lire(haut.innerHTML + bas.innerHTML);
        const boutons = Array.from(doc.querySelectorAll('button'));
        expect(boutons).toHaveLength(6);   // ↻ 10 déc. 2026, ortho lot 4 : « Codes »
        expect(boutons.every((b) => b.getAttribute('data-action') === 'VueOrthopedagogie.aller')).toBe(true);
        expect(boutons.map((b) => b.getAttribute('data-param'))).toEqual(['dossiers', 'processus', 'processus', 'echelle', 'codes', 'interventions']);   // ↻ 10 déc. 2026, ortho lot 4 : « Codes »
        expect(Array.from(doc.querySelectorAll('*')).some((el) => Array.from(el.attributes).some((a) => /^on/i.test(a.name)))).toBe(false);
    });
});

/* ================================================================ N4 */
describe('N4 · le nom provisoire du second onglet, en un point', () => {
    it('« Réglages du service » n\'est écrit qu\'une fois dans le source de la vue ; T17 le lit', () => {
        const source = readFileSync(path.join(RACINE, 'js/orthopedagogie/vue-orthopedagogie.js'), 'utf8');
        expect(source.match(/Réglages du service'/g)).toHaveLength(1);
        expect(source).not.toMatch(/Processus et échelle'/);
        const m = monter();
        const { V } = monterVue(m, SERVICE);
        expect(V.MOTS.ongletReglages).toBe('Réglages du service');
        expect(V.MOTS.aucunProcessus).toContain('« Réglages du service »');
    });
});

/* ================================================================ N5 */
describe('N5 · l\'écran « Interventions »', () => {
    it('la banque, son usage, « Corriger le nom » ; aucun geste qui retire ; le nom corrigé à l\'écran ; tout est échappé', async () => {
        const m = monter();
        await depart(m);
        const PIEGE = '<img src=x onerror="alert(1)">';
        await m.DS.ajouterIntervention(COURS, (m.store.dossiersService.services[COURS].dossiers[1]).id, { ...PLAN, nom: 'Piège ' + PIEGE });
        const { hote, V } = monterVue(m, SERVICE);
        V.aller('interventions');
        let doc = lire(hote.innerHTML);
        expect(doc.querySelector('.ortho-page').getAttribute('data-ortho-ecran')).toBe('interventions');
        expect(Array.from(doc.querySelectorAll('#ortho-banque .ortho-ligne-nom')).map((x) => x.textContent)).toEqual(['Atelier de relecture guidée (fictif)', 'Piège ' + PIEGE, 'Plan en trois temps (fictif)']);
        expect(doc.querySelector('#ortho-banque .ortho-ligne-detail').textContent).toBe('3 interventions, 2 dossiers');
        expect(doc.querySelectorAll('img, script').length).toBe(0);
        const actions = Array.from(doc.querySelectorAll('[data-action]')).map((b) => b.getAttribute('data-action'));
        expect(new Set(actions)).toEqual(new Set(['VueOrthopedagogie.ouvrirNom']));
        expect(hote.innerHTML).not.toMatch(/Retirer|Supprimer|Effacer/);
        // Le formulaire s'ouvre à sa ligne ; son champ part du nom actuel.
        V.ouvrirNom('n2');
        doc = lire(hote.innerHTML);
        expect(doc.querySelector('.ortho-page').getAttribute('data-ortho-formulaire')).toBe('nom');
        expect(doc.querySelector('#ortho-nom-corrige').getAttribute('value')).toBe('Plan en trois temps (fictif)');
        expect(doc.querySelector('label[for="ortho-nom-corrige"]').textContent).toBe('Nouveau nom pour « Plan en trois temps (fictif) »');
    });
});
