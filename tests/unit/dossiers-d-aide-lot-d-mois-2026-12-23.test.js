/**
 * BANC (23 déc. 2026) — LE MOIS DES SÉANCES, LOT D (1.290).
 *
 * Demande de Grégoire (23 déc. 2026, 14 h 35), emplacement tranché sur la carte (14 h 36) : dans l'Accueil de la vue des
 * services d'aide, un choix « Semaine » / « Mois », sans onglet de plus. Consigne :
 * /mnt/project-files/plan-1.290/CONSIGNE-2026-12-22-dossiers-d-aide.md, lot D.
 *
 * Sur les modules RÉELS (`mois-seances.js`, `accueil-ortho.js`, `vue-orthopedagogie.js`, `dossiers-service.js`) :
 *   G1  la grille (pure) : des semaines entières de dimanche à samedi ; mois de 28, 29, 30 et 31 jours ; un mois qui
 *       commence un dimanche, un autre un samedi ; aujourd'hui marqué ; décembre + 1 = janvier de l'année suivante ;
 *   M1  « Semaine » au départ, et l'agenda de la semaine est le MÊME qu'avant, hors le choix ajouté ;
 *   M2  « Mois » : une séance un samedi y paraît ; une case qui déborde dit « et N autres » ; toucher un jour donne sa
 *       liste sous le mois, avec « Voir le dossier » ; un jour vide n'est pas un bouton ; rien n'est écrit ;
 *   M3  une séance retirée n'y paraît pas ; au centre d'aide, une rencontre ponctuelle y paraît, annulée elle n'y paraît plus ;
 *   M4  en mode anonymisé, aucun nom réel dans le HTML du mois ni de la liste du jour ;
 *   M5  les flèches changent de mois, et le choix repart du mois en cours.
 *
 * Élèves, besoins et interventions fictifs. BREAK-TEST : journal au rapport (/mnt/project-files/plan-1.290/RAPPORT-2026-12-23-dossiers-d-aide.md).
 */
import { describe, it, expect } from 'vitest';
import { JSDOM } from 'jsdom';
import { chargerScript } from './_helpers/charger-script.js';
import { dbBanc } from './_helpers/bac-suivi.js';
import { fonctionsDeLEchelle } from './_helpers/moteur-cibles.js';
import { vraieRemplacerPrenomEntier } from './_helpers/remplacer-prenom.js';

const COURS = 'COURS_service_fictif';
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const MAINTENANT = new Date();
const AUJOURDHUI = iso(MAINTENANT);
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
/** Le premier jour du mois en cours qui tombe ce jour de la semaine (0 = dimanche). */
const premierDuMois = (jourSemaine) => { const d = new Date(MAINTENANT.getFullYear(), MAINTENANT.getMonth(), 1); while (d.getDay() !== jourSemaine) d.setDate(d.getDate() + 1); return iso(d); };
const SAMEDI = premierDuMois(6);
const MERCREDI = premierDuMois(3);
const A26 = { trimestreId: 'a2026', finDe: () => '' };
const ELEVES = [
    { da: '2412345', nom: 'Tremblay-Fictif', prenom: 'Zoé' }, { da: '2412346', nom: 'Gagnon-Fictif', prenom: 'Louis' },
    { da: '2412347', nom: 'Roy-Fictif', prenom: 'Maya' }, { da: '2412348', nom: 'Côté-Fictif', prenom: 'Noah' }
];

function monter({ avecMois = true } = {}) {
    const store = {};
    const win = { estEnModeDemo: () => false };
    const globaux = { db: dbBanc(store, []), cle: (k) => (k === 'dossiersService' ? k : 'a2026_' + k), ...fonctionsDeLEchelle() };
    const fichiers = ['js/pratiques/ensembles-cibles.js', 'js/pratiques/inscriptions-cibles.js', 'js/pratiques/note-cibles.js', 'js/orthopedagogie/dossiers-service.js']
        .concat(avecMois ? ['js/orthopedagogie/mois-seances.js'] : [], ['js/orthopedagogie/accueil-ortho.js']);
    fichiers.forEach(f => chargerScript(f, globaux, win));
    return { win, DS: win.DossiersService, store, globaux };
}

function monterVue(m, { typeService, trimestreId, anonyme } = {}) {
    const dom = new JSDOM('<body><div id="hote"></div></body>');
    const hote = dom.window.document.getElementById('hote');
    m.win.echapperHtml = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    m.win.dateEnLettres = Object.assign((d) => d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate(), { jourEnLettres: (n) => String(n) });
    m.win.scrollTo = () => {};
    m.win._remplacerPrenomEntier = vraieRemplacerPrenomEntier();
    chargerScript('js/orthopedagogie/vue-orthopedagogie.js', { ...m.globaux, navigator: {} }, m.win);
    m.win.VueOrthopedagogie.afficherDans(hote, { service: () => ({ coursId: COURS, nom: 'Service (fictif)', eleves: [], typeService, trimestreId: trimestreId || null,
        nomDuTrimestre: trimestreId ? 'Automne 2026' : '', finDuTrimestre: () => '' }), anonyme: () => !!anonyme });
    return { hote, V: m.win.VueOrthopedagogie, q: (sel) => hote.querySelector(sel), tous: (sel) => Array.from(hote.querySelectorAll(sel)) };
}

/**
 * Quatre dossiers, une séance chacun. Les dates sont posées dans le stock (geste de banc) : Zoé un SAMEDI ; les quatre
 * élèves ont aussi une séance le même MERCREDI (la case déborde).
 */
async function depart(m, calage) {
    const dossiers = [];
    for (const e of ELEVES) dossiers.push((await m.DS.ouvrirDossier(COURS, e, calage)).dossier);
    const seances = [];
    for (const d of dossiers) seances.push((await m.DS.inscrireSeance(COURS, d.id, { date: AUJOURDHUI, description: 'Séance de ' + d.prenom + ' (fictif).' }, calage)).seance);
    const samedi = (await m.DS.inscrireSeance(COURS, dossiers[0].id, { date: AUJOURDHUI, description: 'Zoé, un samedi (fictif).' }, calage)).seance;
    const service = m.store.dossiersService.services[COURS];
    service.dossiers.forEach(d => d.episodes.forEach(ep => { ep.debut = premierDuMois(0) < ep.debut ? premierDuMois(0) : ep.debut; ep.seances.forEach(s => { s.date = s.id === samedi.id ? SAMEDI : MERCREDI; }); }));
    return { dossiers, seances, samedi };
}
const figer = (m) => JSON.stringify(m.store);
const caseDu = (v, jour) => v.q('.auj-mois [data-param="' + jour + '"]');

describe('G1 · la grille du mois (fonction pure)', () => {
    const { win } = monter();
    const G = win.MoisSeances;
    const duMois = (g) => g.flat().filter(j => j.duMois);

    it.each([[2026, 1, 28], [2028, 1, 29], [2026, 3, 30], [2026, 11, 31], [2027, 0, 31]])('%i-%i : %i jours, des semaines entières de dimanche à samedi', (annee, mois, n) => {
        const g = G.grille(annee, mois, '');
        expect(duMois(g).length).toBe(n);
        expect(duMois(g).map(j => j.jour)).toEqual(Array.from({ length: n }, (_, i) => i + 1));
        g.forEach(semaine => {
            expect(semaine.length).toBe(7);
            expect(new Date(semaine[0].iso + 'T12:00:00').getDay()).toBe(0);
            expect(new Date(semaine[6].iso + 'T12:00:00').getDay()).toBe(6);
        });
        expect(g[0].some(j => j.duMois) && g[g.length - 1].some(j => j.duMois)).toBe(true);   // aucune semaine vide
    });

    it('février 2026 commence un dimanche : quatre semaines pleines ; août 2026 commence un samedi : six semaines', () => {
        const fevrier = G.grille(2026, 1, '');
        expect(fevrier.length).toBe(4);
        expect(fevrier.flat().every(j => j.duMois)).toBe(true);
        const aout = G.grille(2026, 7, '');
        expect(aout.length).toBe(6);
        expect(aout[0].map(j => j.duMois)).toEqual([false, false, false, false, false, false, true]);
        expect(aout[0][0].iso).toBe('2026-07-26');
        expect(aout[5][6].iso).toBe('2026-09-05');
    });

    it('aujourd\'hui est marqué, une fois ; décembre + 1 est janvier de l\'année suivante', () => {
        expect(G.grille(2026, 11, '2026-12-23').flat().filter(j => j.aujourdhui).map(j => j.iso)).toEqual(['2026-12-23']);
        expect(G.grille(2026, 10, '2026-12-23').flat().filter(j => j.aujourdhui)).toEqual([]);
        expect(G.moisAffiche(new Date(2026, 11, 31), 1)).toEqual({ annee: 2027, mois: 0 });
        expect(G.moisAffiche(new Date(2026, 0, 31), 1)).toEqual({ annee: 2026, mois: 1 });   // le 31 janvier + 1 mois : février, pas mars
        expect(G.moisAffiche(new Date(2027, 0, 5), -1)).toEqual({ annee: 2026, mois: 11 });
    });
});

describe('M1 · « Semaine » au départ, la même qu\'avant', () => {
    it('le choix est au-dessus de l\'agenda, « Semaine » pressée ; l\'agenda de la semaine est identique à celui d\'avant', async () => {
        const avant = monter({ avecMois: false });
        await depart(avant);
        const vAvant = monterVue(avant);
        const m = monter();
        await depart(m);
        const v = monterVue(m);
        expect(vAvant.q('.auj-choix')).toBe(null);
        expect(v.tous('.auj-choix button').map(b => [b.textContent, b.getAttribute('aria-pressed')])).toEqual([['Semaine', 'true'], ['Mois', 'false']]);
        expect(v.q('.auj-mois')).toBe(null);
        const sansIds = (html) => html.replace(/DOS_[A-Za-z0-9_]+/g, 'DOS');
        expect(sansIds(v.q('.auj-agenda').outerHTML)).toBe(sansIds(vAvant.q('.auj-agenda').outerHTML));
    });
});

describe('M2 · le mois', () => {
    it('une séance un samedi y paraît ; la case qui déborde dit « et 2 autres » ; un jour vide n\'est pas un bouton', async () => {
        const m = monter();
        await depart(m);
        const v = monterVue(m);
        v.V.agenda('mois');
        expect(v.tous('.auj-choix button').map(b => b.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
        expect(v.q('#ortho-auj-semaine strong').textContent.toLowerCase()).toBe(MOIS[MAINTENANT.getMonth()] + ' ' + MAINTENANT.getFullYear());
        expect(v.tous('.auj-mois thead th').map(th => th.textContent)).toEqual(['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.']);
        expect(caseDu(v, SAMEDI).textContent).toContain('Zoé Tremblay-Fictif');
        const mercredi = caseDu(v, MERCREDI);
        expect(mercredi.querySelectorAll('.auj-mois-nom').length).toBe(2);
        expect(mercredi.querySelector('.auj-mois-reste').textContent).toBe('et 2 autres');
        expect(v.tous('.auj-mois button').length).toBe(2);                       // deux jours ont des séances, pas un de plus
        expect(v.tous('.auj-mois [aria-current="date"]').length).toBe(1);
    });

    it('toucher un jour donne sa liste sous le mois, avec « Voir le dossier » ; le toucher de nouveau la referme ; rien n\'est écrit', async () => {
        const m = monter();
        const s = await depart(m);
        const v = monterVue(m);
        const fige = figer(m);
        v.V.agenda('mois');
        expect(v.q('#ortho-auj-jour')).toBe(null);
        v.V.jourDuMois(MERCREDI);
        expect(caseDu(v, MERCREDI).getAttribute('aria-pressed')).toBe('true');
        const lignes = v.tous('#ortho-auj-jour .auj-ligne');
        expect(lignes.length).toBe(4);
        expect(lignes.map(l => l.querySelector('button').getAttribute('data-param')).sort()).toEqual(s.dossiers.map(d => d.id).sort());
        expect(lignes.every(l => l.querySelector('button').textContent === 'Voir le dossier' && l.querySelector('button').getAttribute('data-action') === 'VueOrthopedagogie.relire')).toBe(true);
        expect(v.q('#ortho-auj-jour').textContent).toContain('Séance de Louis (fictif).');
        v.V.jourDuMois(MERCREDI);
        expect(v.q('#ortho-auj-jour')).toBe(null);
        v.V.jourDuMois('pas-une-date');
        expect(v.q('#ortho-auj-jour')).toBe(null);
        expect(figer(m)).toBe(fige);
    });
});

describe('M3 · ce qui ne compte plus n\'y paraît pas ; les rencontres ponctuelles du centre d\'aide y paraissent', () => {
    it('une séance retirée disparaît du mois, et revient quand elle est reprise', async () => {
        const m = monter();
        const s = await depart(m);
        const v = monterVue(m);
        v.V.agenda('mois');
        expect(caseDu(v, SAMEDI)).not.toBe(null);
        await m.DS.retirerSeance(COURS, s.dossiers[0].id, s.samedi.id);
        v.V.mois(1); v.V.mois(-1);                                               // redessiner
        expect(caseDu(v, SAMEDI)).toBe(null);
        await m.DS.reprendreSeance(COURS, s.dossiers[0].id, s.samedi.id);
        v.V.mois(1); v.V.mois(-1);
        expect(caseDu(v, SAMEDI)).not.toBe(null);
    });

    it('au centre d\'aide, une rencontre ponctuelle paraît au mois, sans « Voir le dossier » ; annulée, elle n\'y paraît plus', async () => {
        const m = monter();
        await depart(m, A26);
        const r = (await m.DS.inscrireRencontrePonctuelle(COURS, { date: AUJOURDHUI, nom: '', intervention: 'Dépannage (fictif)' }, A26)).rencontre;
        const jour = premierDuMois(1);                                           // un lundi, où il n'y a aucune séance
        m.store.dossiersService.services[COURS].rencontresPonctuelles[0].date = jour;
        const v = monterVue(m, { typeService: 'centre-aide', trimestreId: 'a2026' });
        v.V.agenda('mois');
        expect(caseDu(v, jour).textContent).toContain('Sans nom');
        v.V.jourDuMois(jour);
        expect(v.q('#ortho-auj-jour').textContent).toContain('Rencontre ponctuelle · Dépannage (fictif)');
        expect(v.q('#ortho-auj-jour button')).toBe(null);
        await m.DS.annulerRencontrePonctuelle(COURS, r.id);
        v.V.mois(1); v.V.mois(-1);
        expect(caseDu(v, jour)).toBe(null);
    });
});

describe('M4 · en mode anonymisé', () => {
    it('aucun nom réel dans le mois ni dans la liste du jour, et la description est filtrée', async () => {
        const m = monter();
        await depart(m);
        const v = monterVue(m, { anonyme: true });
        v.V.agenda('mois');
        v.V.jourDuMois(MERCREDI);
        const html = v.q('.auj-agenda-bloc').innerHTML;
        ELEVES.forEach(e => { expect(html).not.toContain(e.prenom); expect(html).not.toContain(e.nom); });
        expect(caseDu(v, MERCREDI).textContent).toContain('Dossier');
        expect(v.tous('#ortho-auj-jour .auj-ligne').length).toBe(4);
    });
});

describe('M5 · les flèches', () => {
    it('« Mois suivant » puis « Mois précédent » ; revenir au choix repart du mois en cours', async () => {
        const m = monter();
        await depart(m);
        const v = monterVue(m);
        v.V.agenda('mois');
        expect(v.tous('.auj-fleche').map(b => b.getAttribute('aria-label'))).toEqual(['Mois précédent', 'Mois suivant']);
        const titre = () => v.q('#ortho-auj-semaine strong').textContent.toLowerCase();
        const attendu = (n) => { const d = new Date(MAINTENANT.getFullYear(), MAINTENANT.getMonth() + n, 1); return MOIS[d.getMonth()] + ' ' + d.getFullYear(); };
        v.V.mois(1);
        expect(titre()).toBe(attendu(1));
        v.V.mois(-1); v.V.mois(-1);
        expect(titre()).toBe(attendu(-1));
        v.V.agenda('semaine');
        expect(v.q('.auj-mois')).toBe(null);
        v.V.agenda('mois');
        expect(titre()).toBe(attendu(0));
    });
});
