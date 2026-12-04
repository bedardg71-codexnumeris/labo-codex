/**
 * LA FICHE D'UNE PRATIQUE OFFRE CE QUE L'ÉCRAN « TA PRATIQUE DE NOTATION » SAIT RÉGLER (2 déc. 2026).
 * Rapport : plans de travail/RAPPORT-2026-12-02-fiche-complete.md ; inventaire : INVENTAIRE-2026-12-02-reglages-vue-simple-et-fiche.md.
 * Le chemin dans la vraie page : tests/integration/fiche-complete-2026-12-02.spec.js.
 *
 *   A  un réglage = un champ : l'écrivain du champ de l'inscription, le verrou de l'écran simple, lus par la fiche ;
 *   B  la composition de la carte de la fiche, selon le type, les points, les jetons (fonction pure) ;
 *   C  les mots : la fiche ne recopie aucun mot de l'écran simple ; les deux messages nomment le geste par ses mots ;
 *   D  ce que le lot garde : la règle d'une cumulative mise en points se lit « tout compte ».
 * Noms fictifs.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { chargerScript } from './_helpers/charger-script.js';
import { RACINE, chargerAvecInterne } from './_helpers/bac-suivi.js';
import { tranche } from './_helpers/tranche.js';

const lire = (chemin) => readFileSync(path.join(RACINE, chemin), 'utf8');
const D = chargerScript('js/vue-simple-donnees.js', {}).VueSimpleDonnees;

const CUMULATIVE = () => ({ id: 'P1', nom: 'Modèle cumulatif', type: 'sommative', pratiques: ['SOM'], jetons: { actif: false }, configuration: { methodeCalcul: 'moyenne-ponderee' } });
const GROUPES = [{ id: 'GC1', coursId: 'C1', pratiqueId: 'P1' }, { id: 'GC2', coursId: 'C2', pratiqueId: 'P2' }];

/* ================================================================ A */
describe('A · un réglage, un champ : l\'écran simple et la fiche passent par les mêmes fonctions', () => {
    it('A1 le champ de l\'inscription : « points », ou absent ; rien d\'autre ne bouge', () => {
        const c = { methodeCalcul: 'moyenne-ponderee', type: 'sommative' };
        expect(D.ecrireInscription(c, 'points')).toEqual({ methodeCalcul: 'moyenne-ponderee', type: 'sommative', inscription: 'points' });
        expect(D.enPoints({ configuration: c })).toBe(true);
        expect(D.ecrireInscription(c, 'niveaux')).toEqual({ methodeCalcul: 'moyenne-ponderee', type: 'sommative' });
        expect(D.enPoints({ configuration: c })).toBe(false);
    });
    it('A2 l\'écran simple écrit le MÊME champ (et pose en plus le type, faute de menu)', () => {
        const hybride = { id: 'P9', type: 'standards', configuration: { type: 'standards', portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 3 } } };
        const enPoints = D.poserInscription(hybride, 'points');
        expect(enPoints.configuration.inscription).toBe('points');
        expect(D.poserInscription(enPoints, 'niveaux').configuration.inscription).toBeUndefined();
        expect(hybride.configuration.inscription).toBeUndefined();   // pure
    });
    it('A3 le verrou : un résultat dans un groupe qui a la pratique, avec ou sans grille, par le groupe sinon par le cours', () => {
        const p = CUMULATIVE();
        expect(D.aDesResultats(p, GROUPES, [])).toBe(false);
        expect(D.aDesResultats(p, GROUPES, [{ groupeCoursId: 'GC2', coursId: 'C2' }])).toBe(false);   // le résultat d'un autre groupe
        expect(D.aDesResultats(p, GROUPES, [{ groupeCoursId: 'GC1', criteres: [{}] }])).toBe(true);   // avec une grille
        expect(D.aDesResultats(p, GROUPES, [{ groupeCoursId: 'GC1', sansGrille: true, criteres: [] }])).toBe(true);
        expect(D.aDesResultats(p, GROUPES, [{ coursId: 'C1' }])).toBe(true);                          // sans groupe : par son cours
        expect(D.aDesResultats(p, [], [{ groupeCoursId: 'GC1' }])).toBe(false);                       // une pratique qu'aucun groupe n'a
    });
    it('A4 une cumulative qui n\'inscrit pas en points se reconnaît à son type, jamais à son nom', () => {
        expect(D.cumulativeSansPoints(CUMULATIVE())).toBe(true);
        expect(D.cumulativeSansPoints({ configuration: { type: 'sommative', inscription: 'points' } })).toBe(false);
        expect(D.cumulativeSansPoints({ nom: 'Cumulative', type: 'standards', configuration: {} })).toBe(false);
        expect(D.cumulativeSansPoints({ type: 'denotation', configuration: {} })).toBe(false);
        expect(D.cumulativeSansPoints(null)).toBe(false);
    });
    it('A5 « Quel résultat compte après une reprise ? » : le champ de l\'écran simple, absent pour « le meilleur »', () => {
        const p = CUMULATIVE();
        expect(D.repriseCompte(p)).toBe('meilleur');
        const reprise = D.poserRepriseCompte(p, 'reprise');
        expect(reprise.configuration.repriseCompte).toBe('reprise');
        expect(D.poserRepriseCompte(reprise, 'meilleur').configuration.repriseCompte).toBeUndefined();
    });
});

/* ================================================================ B */
describe('B · la carte de la fiche se compose selon le type, les points et les jetons', () => {
    const etat = (() => {
        const win = {};
        const db = { getSync: (k, d) => (d !== undefined ? d : null), setSync() {} };
        const echapperHtml = (t) => String(t);
        chargerAvecInterne('js/pratiques-gestion.js', { db, cle: (k) => k, echapperHtml, BibliothequeUI: { formaterInspireDe: () => '' },
            document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {} } }, win, ['etatInscriptionMat']);
        return win.__audit['pratiques-gestion.js'].etatInscriptionMat;
    })();
    const lu = (plus) => Object.assign({ typeCanon: 'sommative', enPoints: false, figee: false, repriseOfferte: false, jetonsAilleurs: false, lectureSeule: false }, plus);

    it('B1 type « Cumulative » : la seule case « En points », libre ; pas de reprise', () => {
        expect(etat(lu())).toEqual({ offerte: true, caseSeule: true, figee: false, inscriptionVerrouillee: false, repriseCompte: false, repriseCompteVerrouillee: false });
    });
    it('B2 type « Hybride » : deux choix', () => {
        expect(etat(lu({ typeCanon: 'standards' })).caseSeule).toBe(false);
        expect(etat(lu({ typeCanon: 'standards' })).offerte).toBe(true);
    });
    it('B3 les autres types : la carte ne paraît pas', () => {
        ['specifications', 'denotation', 'cibles', ''].forEach((typeCanon) => {
            const e = etat(lu({ typeCanon, enPoints: true, repriseOfferte: true, figee: true }));
            expect([typeCanon, e.offerte, e.repriseCompte, e.figee]).toEqual([typeCanon, false, false, false]);
        });
    });
    it('B4 le verrou de l\'écran simple : un résultat existe, l\'inscription est figée et le dit', () => {
        const e = etat(lu({ figee: true }));
        expect([e.figee, e.inscriptionVerrouillee]).toEqual([true, true]);
    });
    it('B5 la reprise ne paraît que si elle est offerte ET que le tableau reçoit la pratique', () => {
        expect(etat(lu({ repriseOfferte: true })).repriseCompte).toBe(false);                     // cumulative avec grilles : le tableau la refuse
        expect(etat(lu({ repriseOfferte: true, enPoints: true })).repriseCompte).toBe(true);      // cumulative en points
        expect(etat(lu({ typeCanon: 'standards', repriseOfferte: true })).repriseCompte).toBe(true);
        expect(etat(lu({ typeCanon: 'standards' })).repriseCompte).toBe(false);                   // aucune reprise offerte
    });
    it('B6 jetons réglés ailleurs : la reprise se lit, elle ne se règle pas (le verrou de l\'écran simple) ; la démo verrouille tout', () => {
        const e = etat(lu({ typeCanon: 'standards', repriseOfferte: true, jetonsAilleurs: true }));
        expect([e.repriseCompte, e.repriseCompteVerrouillee, e.inscriptionVerrouillee]).toEqual([true, true, false]);
        const demo = etat(lu({ typeCanon: 'standards', repriseOfferte: true, lectureSeule: true }));
        expect([demo.repriseCompteVerrouillee, demo.inscriptionVerrouillee, demo.figee]).toEqual([true, true, false]);
    });
});

/* ================================================================ C */
describe('C · les mots : une seule source, l\'écran simple', () => {
    const MOTS_DE_L_ECRAN = ['En points', 'En niveaux', 'L’inscription des résultats', 'Comment inscris-tu', 'Quel résultat compte', 'Le meilleur des deux', 'Le résultat de la reprise', 'la façon d’inscrire un résultat'];
    const carte = (() => {
        const html = lire('index.html');
        const debut = html.indexOf('id="mat-carte-inscription"');
        // Les commentaires du gabarit ne s'affichent pas : seul ce que l'écran montre est jugé.
        return html.slice(debut, html.indexOf('<!-- Accordéon : Système de jetons -->', debut)).replace(/<!--[\s\S]*?-->/g, '');
    })();

    // Suite des retouches (4 déc. 2026) : la question de reprise a quitté la carte ; elle vit sous « Jetons de reprise ».
    const blocReprise = (() => {
        const html = lire('index.html');
        const debut = html.indexOf('<!-- Jetons reprise -->');
        return html.slice(debut, html.indexOf('<!-- Jetons reprise ciblée', debut)).replace(/<!--[\s\S]*?-->/g, '');
    })();

    it('C1 la carte de la fiche pose chaque mot par `data-vs-mot`, et n\'en écrit aucun', () => {
        ['inscription.titre', 'inscription.question', 'inscription.points', 'inscription.niveaux', 'inscription.figee']
            .forEach((mot) => expect(carte, mot).toContain(`data-vs-mot="${mot}"`));
        ['repriseCompte.question', 'repriseCompte.meilleur', 'repriseCompte.reprise']
            .forEach((mot) => expect(blocReprise, mot).toContain(`data-vs-mot="${mot}"`));
        MOTS_DE_L_ECRAN.forEach((mot) => { expect(carte, mot).not.toContain(mot); expect(blocReprise, mot).not.toContain(mot); });
        expect(carte + blocReprise).not.toMatch(/\son(click|change|input)=/);   // aucun gestionnaire en ligne
    });
    it('C1 ter la reprise vit chez les jetons : rien de la reprise dans la carte de l\'inscription, les deux réglages sous « Jetons de reprise », chacun avec sa phrase', () => {
        expect(carte).not.toMatch(/reprise/i);
        const rang = (texte) => { const i = blocReprise.indexOf(texte); expect(i, texte).toBeGreaterThan(-1); return i; };
        const ordre = ['<strong>Jetons de reprise</strong>', 'id="mat-reprise-compte"', 'data-vs-mot="repriseCompte.question"', 'Ce réglage vaut pour les reprises inscrites au tableau.',
            'name="mat-reprise-compte"', 'Évaluation originale :', 'Ce réglage vaut pour les reprises accordées par un jeton, sur une évaluation avec une grille.', 'name="mat-reprise-originale"'].map(rang);
        expect(ordre).toEqual([...ordre].sort((a, b) => a - b));
        expect(lire('index.html').split('id="mat-reprise-compte"').length - 1).toBe(1);
        // La question se compose AVANT la sortie « carte absente » : elle ne dépend plus de la carte de l'inscription.
        const corps = tranche(lire('js/pratiques-gestion.js'), 'function _composerInscriptionMat() {', '\n}\n', { longueurMin: 200 });
        expect(corps.split("getElementById('mat-reprise-compte')")[0]).not.toContain('if (!etat.offerte) return;');
        expect(lire('js/vue-simple.js')).not.toContain('accordées par un jeton');   // l'écran de la vue simple ne change pas
    });
    it('C1 bis la portée du réglage de reprise : la phrase acceptée le 2 déc. (11 h 20), mot pour mot, sous la question, dans la fiche seulement', () => {
        const PHRASE = 'Ce réglage vaut pour les reprises inscrites au tableau.';
        expect(blocReprise).toMatch(new RegExp('<legend data-vs-mot="repriseCompte\\.question"></legend>\\s*<p class="deux-blocs-aide" id="mat-reprise-compte-portee">' + PHRASE.replace(/\./g, '\\.') + '</p>'));
        expect(lire('index.html').split(PHRASE).length - 1).toBe(1);   // une seule fois dans la page
        expect(lire('js/vue-simple.js')).not.toContain(PHRASE);         // l'écran de la vue simple ne change pas
        expect(lire('js/vue-simple.js')).not.toContain('reprises inscrites au tableau');
    });
    it('C2 chaque mot posé existe dans les mots de l\'écran simple', () => {
        const source = lire('js/vue-simple.js');
        expect(source).toMatch(/inscription: \{\s*titre: 'L’inscription des résultats',\s*question: [^\n]+\s*points: 'En points',\s*niveaux: 'En niveaux',\s*figee: /);
        expect(source).toMatch(/repriseCompte: \{\s*question: 'Quel résultat compte après une reprise \?',\s*meilleur: [^\n]+\s*reprise: /);
        expect(source).toContain("document.querySelectorAll('[data-vs-mot]')");   // posés sur toute la page, la fiche comprise
    });
    it('C3 ni la fiche ni le tableau ne recopient ces mots : les deux messages les lisent', () => {
        const fiche = lire('js/pratiques-gestion.js').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
        const tableau = lire('js/tableau-notation.js').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
        MOTS_DE_L_ECRAN.forEach((mot) => { expect(fiche, mot).not.toContain(mot); expect(tableau, mot).not.toContain(mot); });
        expect(tableau).toContain('modele(I.points, I.titre)');
        expect(lire('js/vue-simple.js')).toContain('MOTS.pratiqueSansPointsGeste(I.points, I.titre)');
    });
});

/* ================================================================ D */
describe('D · une cumulative mise en points dans la fiche se lit comme celle de l\'écran simple', () => {
    it('D1 sans méthode écrite, sa règle se lit « tout compte » ; une pratique par sélection garde « les meilleures »', () => {
        const enPoints = CUMULATIVE();
        D.ecrireInscription(enPoints.configuration, 'points');
        expect(D.regleStd(enPoints).methode).toBe('tous');
        expect(D.familleDeLaPratique(enPoints)).toBe('standards');   // l'écran simple la suit, avec ses écrans des pratiques qui cumulent
        expect(D.regleStd({ type: 'standards', configuration: { type: 'standards' } }).methode).toBe('meilleurs');
        expect(D.regleStd({ type: 'sommative', configuration: { type: 'sommative', portfolio: { methodeSelection: 'recents' } } }).methode).toBe('recents');
    });
});
