/**
 * « CONSTRUIRE UNE NOTE » : LE RÉSUMÉ COLLÉ ET LES JETONS (31 déc. 2026). Maquette acceptée par Grégoire à 12 h 15.
 *   A. Le résumé du skill de la pratique : le gabarit, ses variantes d'IA, ce qui n'est pas reconnu.
 *   B. L'échelle du résumé, comparée à celles de la personne.
 *   C. Les jetons : ce que les champs disent est ce qui s'écrit ; un délai seul ne rend jamais une pratique hybride.
 */
import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

const copie = (x) => JSON.parse(JSON.stringify(x));
const globaux = { db: { getSync: (k, d) => d }, cle: (k) => k, echapperHtml: String, document: { readyState: 'loading', addEventListener() {} } };
const win = chargerScript('js/evaluation-jetons.js', globaux);
chargerScript('js/pratiques/pratique-registre.js', globaux, win);
chargerScript('js/vue-simple-donnees.js', globaux, win);
chargerScript('js/pratique-resume.js', globaux, win);
const D = win.VueSimpleDonnees;
const { lire, echelleReconnue } = win.ResumePratique.pur;

const RESUME = `COURS : Cours fictif (000-000)
COMPÉTENCE : 000 : Expliquer des textes fictifs
NIVEAU DE COLLABORATION : A
ÉCHELLE : I-D-M-E | RÉUSSITE : D (60 %) | MAÎTRISE : M (75 %)

CIBLE 1 : Analyser un texte
  CRITÈRE : 1.1 Procédés : relève les procédés du texte | TYPE : holistique | SOMMATIF
    NIVEAU I : rien n'est relevé
  CRITÈRE : 1.2 Langue | TYPE : algorithmique | FORMATIF
    COMPTE : fautes par 500 mots | I : 10 | D : 5
CIBLE 2 : Construire une argumentation

ALIGNEMENT : aucun écart relevé
CONFORMITÉ : non vérifiée
FAMILLE CHOISIE : Alternative, Par standards | RAISON : la note dit ce qui est démontré, sans cumul hybride
À RÉGLER DANS L'ASSISTANT DE LUCIOLE : deux jetons de délai
À DÉCIDER : le poids de la cible 2`;

describe('A · le résumé lu', () => {
    it('le gabarit : famille, échelle, cibles et critères, ce qui reste à régler et à décider', () => {
        expect(lire(RESUME)).toEqual({
            famille: 'standards', nommee: true,
            echelle: { codes: ['I', 'D', 'M', 'E'], reussite: { code: 'D', valeur: '60 %' }, maitrise: { code: 'M', valeur: '75 %' } },
            cibles: [{ etiquette: 'Analyser un texte', enonce: '', criteres: ['Procédés : relève les procédés du texte', 'Langue (formatif)'] }, { etiquette: 'Construire une argumentation', enonce: '', criteres: [] }],
            regler: 'deux jetons de délai', decider: 'le poids de la cible 2', descriptions: true
        });
    });
    it('le même, rendu en gras, en liste ou en bloc de code, avec des espaces insécables, des accents décomposés ou des fins de ligne Windows', () => {
        const attendu = lire(RESUME);
        const gras = '```\n' + RESUME.replace(/^(\s*)([A-ZÀ-Ú' ]+\d*) :/gm, '$1- **$2 :**') + '\n```';
        for (const variante of [gras, RESUME.replace(/ :/g, '\u00a0:'), RESUME.normalize('NFD'), RESUME.replace(/\n/g, '\r\n'), RESUME.replace(/'/g, '’')]) {
            const lu = lire(variante);
            expect([lu.famille, lu.echelle.codes, lu.cibles.map((c) => c.criteres.length), lu.regler]).toEqual([attendu.famille, attendu.echelle.codes, [2, 0], attendu.regler]);
        }
    });
    it('la famille : une seule nommée, sinon à choisir ; la Dénotation n\'est pas offerte ici', () => {
        const famille = (f) => lire(`FAMILLE CHOISIE : ${f}`).famille;
        expect(['Cumulative', 'HYBRIDE | RAISON : plus cumulative', 'Alternative, Par spécifications', 'Alternative, Dénotation', 'À décider', 'Hybride ou cumulative'].map(famille)).toEqual(['cumulative', 'hybride', 'specifications', '', '', '']);
    });
    it('un texte sans le gabarit n\'est pas un résumé ; « aucun » n\'est pas un réglage', () => {
        for (const t of ['', 'Bonjour', 'COURS : Cours fictif', null]) expect(lire(t)).toBeNull();
        expect(lire('FAMILLE CHOISIE : Cumulative\nÀ DÉCIDER : aucun').decider).toBe('');
    });
    it('un énoncé long : le nom est coupé à un mot, l\'énoncé complet reste', () => {
        const long = 'Expliquer les représentations du monde contenues dans des textes littéraires de genres et d\'époques variés';
        const [c] = lire(`CIBLE 1 : ${long}`).cibles;
        expect(c.enonce).toBe(long);
        expect(c.etiquette.length).toBeLessThanOrEqual(80);
        expect(long.startsWith(c.etiquette + ' ')).toBe(true);
    });
});

describe('B · l\'échelle', () => {
    const echelle = (codes, s, m) => ({ id: codes.join(''), niveaux: codes.map((code) => ({ code })), seuilSuffisance: s, seuilMaitrise: m });
    it('mêmes niveaux, même ordre, mêmes seuils quand elle en dit ; le « 0 » de l\'IDME ne départage pas', () => {
        const lue = lire(RESUME).echelle;
        const idme = echelle(['0', 'I', 'D', 'M', 'E'], 'D', 'M');
        expect(echelleReconnue(lue, [echelle(['E', 'M', 'D', 'I']), idme])).toBe(idme);
        expect(echelleReconnue(lue, [echelle(['i', 'd', 'm', 'e'])])).not.toBeNull();
        expect(echelleReconnue(lue, [echelle(['I', 'D', 'M', 'E'], 'I', 'M')])).toBeNull();
        expect(echelleReconnue({ codes: ['1', '2'], reussite: {}, maitrise: {} }, [echelle(['0', '1', '2'])])).toBeNull();
        expect(echelleReconnue(null, [idme])).toBeNull();
    });
});

describe('C · les jetons', () => {
    const cumulative = { id: 'P', type: 'standards', configuration: { type: 'standards', portfolio: { methodeSelection: 'tous' } }, jetons: { actif: false } };
    const config = (p) => win.configJetonsResolueDeLaPratique(p);
    const hybride = (p) => win.familleDeduiteDeLaPratique(p).cle === 'standards';
    const lus = (p) => D.jetonsAuBrouillon(config(p), hybride(p));
    const poser = (p, j) => D.poserJetons(p, Object.assign({ offerte: hybride(p) }, lus(p), j), config(p));

    it('un délai seul : écrit, relu, et la pratique reste cumulative', () => {
        const p = poser(cumulative, { delai: '2', duree: '3' });
        expect([config(p).actif, config(p).delai.nombre, config(p).delai.dureeJours, config(p).reprise.nombre, config(p).repriseCiblee.actif]).toEqual([true, 2, 3, 0, false]);
        expect(hybride(p)).toBe(false);
        expect(lus(p)).toEqual({ delai: '2', duree: '3', surReprise: false, reprise: false, nombre: '' });
        expect(cumulative.jetons).toEqual({ actif: false });
    });
    it('des reprises : comptées, ou sans compter ; la pratique devient hybride ; retirées, le délai reste', () => {
        const sans = poser(cumulative, { reprise: true });
        expect([win.repriseSansMaximum(config(sans)), config(sans).delai.nombre, hybride(sans)]).toEqual([true, 0, true]);
        const deux = poser(poser(cumulative, { delai: '1' }), { reprise: true, nombre: '2' });
        expect([config(deux).reprise.nombre, config(deux).delai.nombre, hybride(deux)]).toEqual([2, 1, true]);
        const retirees = poser(deux, { reprise: false });
        expect([config(retirees).reprise.nombre, config(retirees).delai.nombre, hybride(retirees)]).toEqual([0, 1, false]);
        expect(config(poser(retirees, { delai: '' })).actif).toBe(false);
    });
    it('sans changement, la pratique est rendue telle quelle, un ancien bloc compris ; changé, il garde ce que l\'écran ne montre pas', () => {
        const ancien = Object.assign(copie(cumulative), { jetons: { actif: true, nombre: 3, delaiDuree: 2, delaiSurReprise: true, repriseOriginale: 'supprimer', cibleeActif: true, cibleePlafond: '80' } });
        expect(poser(ancien, {})).toBe(ancien);
        expect(poser(ancien, { delai: '1' }).jetons).toEqual({ actif: true, nombreDelai: 1, nombreReprise: 3, delaiDuree: 2, delaiSurReprise: true, repriseOriginale: 'supprimer', cibleeActif: true, cibleePlafond: '80' });
    });
    it('« Par standards » ne règle que le délai : ce que la fiche dit des reprises reste', () => {
        const p = { id: 'C', type: 'cibles', configuration: { type: 'cibles' }, jetons: { actif: true, nombreDelai: 0, nombreReprise: 2, delaiDuree: 2, cibleeActif: false } };
        const posee = D.poserJetons(p, { delai: '2', duree: '2', offerte: true, reprise: undefined, nombre: '2' }, config(p));
        expect([config(posee).delai.nombre, config(posee).reprise.nombre]).toEqual([2, 2]);
    });
    it('les refus : un nombre entier, de 0 à 20 ; une durée quand il y a un délai', () => {
        const refus = (j) => (D.refusDesJetons(Object.assign({ delai: '', duree: '2', reprise: false, nombre: '' }, j)) || {}).refus;
        expect([refus({}), refus({ delai: '2,5' }), refus({ delai: '21' }), refus({ delai: '2', duree: '' }), refus({ delai: '2', duree: '0' }), refus({ duree: '' }), refus({ reprise: true }), refus({ reprise: true, nombre: '-1' }), refus({ nombre: 'x' })])
            .toEqual([undefined, 'nombreDeJetons', 'nombreDeJetons', 'dureeDuDelai', 'dureeDuDelai', undefined, undefined, 'nombreDeJetons', undefined]);
    });
});
