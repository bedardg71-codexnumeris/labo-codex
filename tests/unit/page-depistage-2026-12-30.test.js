/**
 * LA PAGE SUIVI › DÉPISTAGE (30 déc. 2026, dépistage lot 7, #1424).
 * Consigne : plans de travail/CONSIGNE-2026-12-30-lot-7-page-depistage.md. Données fictives.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { tranche } from './_helpers/tranche.js';
import { chargerScript } from './_helpers/charger-script.js';
import { clone, ECHELLE, BOREAL, prod, copie, I, banc } from './_helpers/banc-profil-familles.js';

const lire = (f) => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const html = lire('index.html');
const doc = new JSDOM('<body>' + tranche(html, '<div id="suivi-depistage"', 'FIN sous-section suivi-depistage', { longueurMin: 5000 }) + '--></body>').window.document;
const dit = (el) => el.textContent.replace(/[\s\u00A0]+/g, ' ').trim();

/** Le panneau RÉEL sur les champs de la page réelle (sa copie), et les seuils réels. */
function panneau(seuils, { enParStandards = false } = {}) {
    const store = seuils ? { seuilsInterpretation: clone(seuils) } : {};
    const db = { getSync: (k, d) => (k in store ? clone(store[k]) : (d !== undefined ? d : null)), setSync: (k, v) => { store[k] = clone(v); }, removeSync() {} };
    const page = new JSDOM('<body>' + doc.body.innerHTML + '</body>').window.document;
    const win = { addEventListener() {}, removeEventListener() {}, dbReady: false, obtenirTrimestreId: () => 'test', listeEnParStandards: () => enParStandards };
    const globaux = { db, document: page, cle: (k) => k, obtenirDonneesSelonMode: () => [], obtenirPreference: () => null, definirPreference: () => true, notifications: { succes() {}, erreur() {}, info() {} },
        sauvegarderDonneesSelonMode: (k, v) => { store[k] = clone(v); return true; } };
    chargerScript('js/interpretation-config.js', globaux, win);
    Object.assign(globaux, { obtenirSeuil: win.obtenirSeuil, chargerSeuilsInterpretation: win.chargerSeuilsInterpretation });
    chargerScript('js/profil-etudiant-helpers.js', globaux, win);
    chargerScript('js/preferences-v2.js', globaux, win);
    win.initialiserPreferencesV2();
    const champ = (id) => page.getElementById(id);
    return { win, store, champ, lu: () => win.Constats.nombresRegles(), choix: () => store.seuilsInterpretation.constats,
        taper: (id, valeur) => { champ(id).value = valeur; return win.sauvegarderSeuilsV2(); } };
}
const DEPART = { travauxNonRemis: 1, travauxTousRemis: 1, resultatsRegardes: 3, resultatsConcernes: 2, resultatsPrecedents: 2, ecartEnPoints: 5, seancesRegardees: 5, absences: 2, seancesSansTrace: 3 };
const CHAMPS = { 'v2-constat-travaux': '1', 'v2-constat-resultats': '2', 'v2-pref-fenetre-patterns': '3', 'v2-constat-ecart': '5', 'v2-constat-absences': '2', 'v2-constat-seances': '5', 'v2-constat-sans-trace': '3' };
const montres = (p) => Object.fromEntries(Object.keys(CHAMPS).map((id) => [id, p.champ(id).value]));

describe('1 · quatre cartes, aucun réglage perdu', () => {
    it('les titres, le sommaire et les réglages de chaque carte', () => {
        const cartes = [...doc.querySelectorAll('.carte-pilier')];
        expect(cartes.map((c) => c.querySelector('h3').firstChild.textContent.trim())).toEqual(['Les constats', 'Les forces et les défis', 'L\'intervention', 'L\'affichage']);
        expect([...doc.querySelectorAll('.sommaire-page a')].map((a) => a.getAttribute('href'))).toEqual(cartes.map((c) => '#' + c.id));
        const ids = (id) => [...doc.getElementById(id).querySelectorAll('input[id], select[id]')].map((e) => e.id).filter((i) => i.startsWith('v2-')).sort();
        expect(ids('depistage-constats')).toEqual([...Object.keys(CHAMPS), 'v2-seuil-acceptable', 'v2-seuil-bon', 'v2-seuil-fragile'].sort());
        expect(ids('depistage-forces-defis')).toEqual(['v2-pref-developpement-habiletes', 'v2-pref-grille-reference', 'v2-pref-solo', 'v2-seuil-risque']);
        expect(ids('depistage-intervention')).toEqual(['v2-pref-rai', 'v2-pref-reponse-groupe']);
        expect(ids('depistage-affichage')).toEqual(['v2-axe-barres-deux-segments', 'v2-axe-barres-proportionnel', 'v2-pref-depistage-acp', 'v2-pref-moyenne-groupe', 'v2-pref-note-differee', 'v2-pref-seuils-visuels']);
        expect(doc.querySelector('#depistage-affichage [data-exemple-axe]')).toBeTruthy();
    });
    it('chaque guide suit son sujet ; chaque champ a un nom et un seul identifiant dans l’app', () => {
        const guide = (id) => [...doc.querySelectorAll(`#${id} [data-action="ouvrirGuidePedagogique"]`)].map((b) => b.dataset.param);
        expect(['depistage-constats', 'depistage-forces-defis', 'depistage-intervention', 'depistage-affichage'].map(guide)).toEqual([[], ['solo'], ['rai'], ['acp']]);
        for (const el of doc.querySelectorAll('[id]')) expect(html.split(`id="${el.id}"`).length, el.id).toBe(2);
        for (const id of Object.keys(CHAMPS)) expect(doc.getElementById(id).getAttribute('aria-label'), id).toBeTruthy();
    });
    it('les phrases de la consigne, mot pour mot', () => {
        const phrase = (id) => { const li = doc.getElementById(id).closest('li').cloneNode(true); li.querySelectorAll('input').forEach((i) => i.replaceWith('[ ]')); return dit(li); };
        expect(phrase('v2-constat-travaux')).toBe('Travaux non remis : à partir de [ ]');
        expect(phrase('v2-constat-resultats')).toBe('Sous le seuil minimal de réussite : [ ] des [ ] derniers résultats Ce nombre de résultats sert aussi à la RàI et au profil.');
        expect(phrase('v2-constat-ecart')).toBe('Dernier résultat plus bas : d\'au moins [ ] points que chacun des deux précédents');
        expect(phrase('v2-constat-absences')).toBe('Absences récentes : [ ] des [ ] dernières séances');
        expect(phrase('v2-constat-sans-trace')).toBe('Aucune trace depuis [ ] séances, malgré la présence');
        expect(dit(doc.getElementById('depistage-constats'))).toContain('Les forces suivent les mêmes nombres.');
    });
    it('les deux « cinq points » se distinguent, et la RàI ne renvoie plus au « bloc SOLO »', () => {
        expect(dit(doc.getElementById('v2-seuil-risque').closest('.groupe-form'))).toContain('les points du dernier résultat, dans la carte « Les constats », comparent des résultats');
        expect(dit(doc.body)).not.toContain('bloc SOLO');
        expect(dit(doc.getElementById('depistage-intervention'))).toContain('dans la carte « Les constats »');
    });
    it('« Graphiques d’évolution ACP » n’a plus ni case, ni défaut, ni lecteur, ni bulle', () => {
        const sources = [...html.matchAll(/<script[^>]+src="(js\/[^"?]+)/g)].map((m) => m[1]).filter((f) => !/changelog|pack-demo/.test(f));
        for (const f of ['index.html', ...sources]) expect(lire(f), f).not.toMatch(/afficherGraphiques\b|pref-graphiques|pref-affichage-graphiques|Graphiques d['’]évolution/);
    });
    it('« Montrer l’onglet Engagement ACP » : le même nom à la page et au parcours', () => {
        const nom = dit(doc.getElementById('v2-pref-depistage-acp').closest('label'));
        expect(nom).toBe('Montrer l\'onglet Engagement ACP');
        expect(lire('js/parcours-lire-ta-classe.js')).toContain(`coche « ${nom} »`);
    });
});

describe('1 bis · la liste : les en-têtes A, C et P sans parenthèse (point 6)', () => {
    it('le mot est dans le nom accessible et dans l’aide, plus à l’écran', () => {
        const liste = new JSDOM(tranche(html, '<div id="tableEtudiantsListe"', '</table>', { longueurMin: 500 })).window.document;
        for (const [cle, mot, lettre] of [['assiduite', 'Assiduité', 'A'], ['completion', 'Complétion', 'C'], ['performance', 'Performance', 'P']]) {
            const th = liste.querySelector(`[data-param="${cle}"]`);
            expect([th.getAttribute('aria-label'), th.title, th.textContent.trim()[0]]).toEqual([`${mot} (${lettre})`, `${mot} – cliquer pour trier`, lettre]);
            expect(th.textContent.toLowerCase()).not.toContain(mot.toLowerCase());
        }
    });
});

describe('2 · les nombres des constats se règlent', () => {
    it('sans choix, les nombres de départ, à l’écran et dans le calcul ; les enregistrer n’ajoute aucune clé', () => {
        const p = panneau();
        expect(p.lu()).toEqual(DEPART);
        expect(montres(p)).toEqual(CHAMPS);
        p.win.sauvegarderSeuilsV2();
        expect('constats' in p.store.seuilsInterpretation).toBe(false);
        expect(p.store.seuilsInterpretation.nombreProductionsAnalyse).toBe(3);
    });
    it('un nombre tapé est lu par les constats, tient à la réouverture, et seul son écart au départ s’enregistre', () => {
        const p = panneau();
        p.taper('v2-constat-travaux', '4'); p.taper('v2-constat-absences', '3'); p.taper('v2-constat-ecart', '12'); p.taper('v2-constat-sans-trace', '6');
        expect(p.choix()).toEqual({ travauxNonRemis: 4, ecartEnPoints: 12, absences: 3, seancesSansTrace: 6 });
        const q = panneau(p.store.seuilsInterpretation);
        expect(montres(q)).toEqual({ ...CHAMPS, 'v2-constat-travaux': '4', 'v2-constat-ecart': '12', 'v2-constat-absences': '3', 'v2-constat-sans-trace': '6' });
        expect(q.lu()).toEqual({ ...DEPART, travauxNonRemis: 4, ecartEnPoints: 12, absences: 3, seancesSansTrace: 6 });
        q.taper('v2-constat-travaux', '1');
        expect('travauxNonRemis' in q.choix()).toBe(false);
    });
    it('les bornes : hors d’elles, la borne la plus proche, montrée au champ ; vide, le départ', () => {
        const bornes = { 'v2-constat-travaux': ['1', '10'], 'v2-constat-resultats': ['1', '3'], 'v2-pref-fenetre-patterns': ['3', '12'], 'v2-constat-ecart': ['1', '30'], 'v2-constat-absences': ['1', '5'], 'v2-constat-seances': ['3', '15'], 'v2-constat-sans-trace': ['1', '15'] };
        for (const [id, [min, max]] of Object.entries(bornes)) {
            expect([doc.getElementById(id).min, doc.getElementById(id).max], id).toEqual([min, max]);
            const p = panneau();
            p.taper(id, '-4'); expect(p.champ(id).value, id).toBe(min);
            p.taper(id, '99'); expect(p.champ(id).value, id).toBe(max);
            p.taper(id, ''); expect(p.champ(id).value, id).toBe(CHAMPS[id]);
        }
    });
    it('le concerné ne dépasse jamais le regardé : baisser le regardé le ramène, à l’écran aussi', () => {
        const p = panneau({ nombreProductionsAnalyse: 8, constats: { resultatsConcernes: 6, seancesRegardees: 10, absences: 9 } });
        expect([p.champ('v2-constat-resultats').max, p.champ('v2-constat-absences').max]).toEqual(['8', '10']);
        p.taper('v2-pref-fenetre-patterns', '4');
        expect([p.champ('v2-constat-resultats').value, p.champ('v2-constat-resultats').max]).toEqual(['4', '4']);
        p.taper('v2-constat-seances', '3');
        expect([p.champ('v2-constat-absences').value, p.champ('v2-constat-absences').max]).toEqual(['3', '3']);
        expect(p.choix()).toEqual({ resultatsConcernes: 4, seancesRegardees: 3, absences: 3 });
    });
    it('« Remettre les valeurs par défaut » : toute la carte, sans les flèches ; et l’inverse', () => {
        const p = panneau({ nombreProductionsAnalyse: 8, directionRisque: 0.09, interpretation: { acceptable: 0.5, bon: 0.6, excellent: 0.7 }, constats: { travauxNonRemis: 3 }, inconnue: 1 });
        p.win.restaurerConstatsDefautV2();
        expect(montres(p)).toEqual(CHAMPS);
        const s = p.store.seuilsInterpretation;
        expect([s.nombreProductionsAnalyse, s.directionRisque, s.interpretation, 'constats' in s, s.inconnue]).toEqual([3, 0.09, { acceptable: 0.85, bon: 0.9, excellent: 0.95 }, false, 1]);
        p.taper('v2-constat-travaux', '3');
        p.win.restaurerSensibiliteFlechesDefautV2();
        expect([p.store.seuilsInterpretation.directionRisque, p.choix()]).toEqual([0.05, { travauxNonRemis: 3 }]);
    });
    it('une fenêtre hors bornes déjà enregistrée : les constats la lisent comme la RàI, tant qu’on ne touche à rien', () => {
        const p = panneau({ nombreProductionsAnalyse: 2 });
        expect(p.lu()).toMatchObject({ resultatsRegardes: 2, resultatsConcernes: 2 });
        expect(p.win.obtenirNombreProductionsPourPatterns()).toBe(2);
        expect(panneau({ nombreProductionsAnalyse: 1 }).lu().resultatsConcernes).toBe(1);
    });
    it('« Par standards » : l’écart se compte en niveaux, le champ des points n’est pas montré', () => {
        const caches = (p) => [p.champ('v2-constat-ecart-en-points').hidden, p.champ('v2-constat-ecart-en-niveaux').hidden];
        expect(caches(panneau())).toEqual([false, true]);
        expect(caches(panneau(null, { enParStandards: true }))).toEqual([true, false]);
    });
});

describe('3 · une seule fenêtre, dans la chaîne réelle', () => {
    const lus = (b, seuils) => { b.store.seuilsInterpretation = seuils; const c = b.win.Constats.lire(BOREAL); return [...c.defis, ...c.forces].flatMap((x) => x.phrases); };
    it('par résultats : la fenêtre à 4 et le nombre concerné suivent', () => {
        const neuf = (seuils) => lus(banc('sommative', { productions: [1, 2, 3, 4].map((i) => prod(i)), copies: [20, 20, 90, 90].map((n, i) => copie(BOREAL, i + 1, n)) }), seuils);
        expect(neuf({})).not.toContain('2 des 3 derniers résultats sous le seuil minimal de réussite.');
        expect(neuf({ nombreProductionsAnalyse: 4 })).toContain('2 des 4 derniers résultats sous le seuil minimal de réussite.');
        expect(neuf({ nombreProductionsAnalyse: 4, constats: { resultatsConcernes: 3 } }).join()).not.toContain('sous le seuil minimal');
    });
    it('par cibles : le constat ET la difficulté persistante de la RàI lisent la fenêtre ; le nombre concerné ne règle que le constat', () => {
        const suite = ['1', '1', '3', '3'].map((n, i) => I(BOREAL, 'cib-a', n, { date: `2026-03-0${i + 1}`, horodatage: `2026-03-0${i + 1}T12:00:00.000Z` }));
        const neuf = (seuils) => { const b = banc('cibles', { inscriptions: suite, echelle: ECHELLE }); const phrases = lus(b, seuils); return { phrases, rai: b.win.determinerNiveauRaiPedagogique(BOREAL).pattern }; };
        const attendue = 'La lecture analytique : 2 des 4 derniers niveaux sous le seuil minimal de réussite.';
        const depart = neuf({});
        expect(depart.phrases.join()).not.toContain('sous le seuil minimal');
        expect(depart.rai).not.toBe('Difficulté persistante');
        const quatre = neuf({ nombreProductionsAnalyse: 4 });
        expect(quatre.phrases).toContain(attendue);
        expect(quatre.rai).toBe('Difficulté persistante');
        const trois = neuf({ nombreProductionsAnalyse: 4, constats: { resultatsConcernes: 3 } });
        expect(trois.phrases.join()).not.toContain('sous le seuil minimal');
        expect(trois.rai).toBe('Difficulté persistante');
    });
    it('par cibles, un seul niveau concerné suffit quand l’enseignant·e le règle ainsi', () => {
        const b = banc('cibles', { inscriptions: [I(BOREAL, 'cib-a', '1')] });
        expect(lus(b, {}).join()).not.toContain('sous le seuil minimal');
        expect(lus(banc('cibles', { inscriptions: [I(BOREAL, 'cib-a', '1')] }), { constats: { resultatsConcernes: 1 } })).toContain('La lecture analytique : dernier niveau sous le seuil minimal de réussite.');
    });
    it('réglés à un, les nombres s’accordent au singulier', () => {
        const b = banc('sommative');
        const faits = { travaux: null, resultats: [{ date: '2026-02-01', valeur: 40 }], cibles: null, seuils: { reussite: 60, maitrise: 75 }, seancesSansTrace: 1, mots: {},
            seances: [0, 2, 2].map((periodesPresentes, i) => ({ date: '2026-02-0' + (i + 1), periodesSeance: 2, periodesPresentes })) };
        const v = { ...DEPART, resultatsConcernes: 1, absences: 1, seancesRegardees: 3, seancesSansTrace: 1 };
        expect(b.win.Constats.calculer(faits, v).defis.flatMap((c) => c.phrases)).toEqual(['Dernier résultat sous le seuil minimal de réussite.',
            'Absence à 1 des 3 dernières séances.', 'Aucune trace depuis 1 séance, malgré sa présence.']);
    });
    it('les forces suivent les mêmes nombres', () => {
        const b = () => banc('sommative', { productions: [1, 2, 3].map((i) => prod(i)), copies: [50, 80, 90].map((n, i) => copie(BOREAL, i + 1, n)) });
        expect(lus(b(), {})).toContain('2 des 3 derniers résultats au seuil de maîtrise ou au-dessus.');
        expect(lus(b(), { constats: { resultatsConcernes: 3 } }).join()).not.toContain('au seuil de maîtrise');
        expect(lus(b(), {}).join()).toContain('Dernier résultat : 90.');
        expect(lus(b(), { constats: { ecartEnPoints: 11 } }).join()).not.toContain('Dernier résultat : 90.');
    });
});
