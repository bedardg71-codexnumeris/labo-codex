/**
 * LES QUESTIONS D'UNE PRATIQUE : UNE SEULE SOURCE (31 déc. 2026, js/questions-pratique.js). Grégoire : « Il faudrait que les
 * questions soient les mêmes dans les deux et que les conséquences soient les mêmes dans les deux » ; « on ne doit rien
 * coder en dur, évidemment. C'est l'utilisateur qui fait le choix des paramètres. »
 *   A. Tant que l'assistant garde ses propres textes (jusqu'à la 1.320), ils restent ÉGAUX à ceux d'ici.
 *   B. Une nouvelle pratique n'a aucune réponse d'avance ; ce qui manque se nomme.
 *   C. Ce qui s'écrit est ce qui a été répondu, aux champs que l'assistant écrit ; une pratique existante se lit telle quelle.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { chargerScript } from './_helpers/charger-script.js';
import { RACINE } from './_helpers/bac-suivi.js';
import { tranche } from './_helpers/tranche.js';

const copie = (x) => JSON.parse(JSON.stringify(x));
const lireFichier = (f) => readFileSync(path.join(RACINE, f), 'utf8');
const globaux = { db: { getSync: (k, d) => d }, cle: (k) => k, echapperHtml: String, document: { readyState: 'loading', addEventListener() {} } };
const win = chargerScript('js/evaluation-jetons.js', globaux);
for (const f of ['js/pratiques/pratique-registre.js', 'js/pratiques/note-cibles.js', 'js/vue-simple-donnees.js', 'js/vue-simple.js', 'js/questions-pratique.js']) chargerScript(f, globaux, win);
const Q = win.QuestionsPratique;
const ASSISTANT = lireFichier('js/wizard-pratique-v2.js');
const q = (cle, type) => Q.question(cle, type);
const FAMILLES = ['cumulative', 'hybride', 'specifications', 'standards'];

describe('A · les mots de l\'assistant et ceux de la démarche sont les mêmes', () => {
    it('la production non recevable : la question, et l\'effet de chaque réponse selon le type', () => {
        const options = new Function(tranche(ASSISTANT, 'function optionsSortCopieNonRecevable(famille) {', '\n}') + '\n}\nreturn optionsSortCopieNonRecevable;')();
        for (const type of ['sommative', 'standards', 'specifications']) {
            expect(q('sortCopieNonRecevable', type).choix.map((c) => [c.valeur, c.libelle, c.description]), type).toEqual(options(type).map((o) => [o.value, o.label, o.description]));
        }
        const etape = tranche(ASSISTANT, '\'copie-non-recevable\': {', 'getChampsDynamiques');
        expect(etape.replace(/\\'/g, '\'').replace(/\\u00a0/g, '\u00a0')).toContain(q('sortCopieNonRecevable', 'sommative').question);
        expect(etape).toContain(`titre: '${q('sortCopieNonRecevable', 'sommative').titre}'`);
    });
    it('le travail non remis', () => {
        const etape = tranche(ASSISTANT, '\'non-remis-cumulative\': {', 'infoSortNonRemis').replace(/\\'/g, '\'').replace(/\\u00a0/g, '\u00a0');
        const question = q('sortNonRemis', 'sommative');
        expect(etape).toContain(question.question);
        expect(etape).toContain(`titre: '${question.titre}'`);
        question.choix.forEach((c) => expect(etape).toContain(`{ value: '${c.valeur}', label: '${c.libelle}', description: '${c.description}' }`));
    });
    it('l\'évaluation à réussir et les seuils du suivi : les mêmes intitulés, les mêmes bornes pour une production acceptable', () => {
        for (const cle of ['seuilVerrou', 'plafondVerrou', 'seuilReussiteSpe', 'seuilExcellenceSpe']) expect(ASSISTANT).toContain(`label: '${q(cle, 'sommative').question}'`);
        const acceptable = tranche(ASSISTANT, 'id: \'seuilAcceptabilite\',', 'required');
        expect([q('seuilAcceptabilite').min, q('seuilAcceptabilite').max].map((n) => acceptable.includes(`: ${n},`))).toEqual([true, true]);
    });
});

describe('B · aucune réponse d\'avance', () => {
    it('sans réponse, chaque question qui change la note manque, dans les quatre familles', () => {
        for (const f of FAMILLES) {
            const cles = Q.aPoser(f, {});
            const manque = Q.manquantes(cles, {}, Q.typeDe(f, {})).map((x) => x.cle);
            expect(manque, f).toEqual(cles.filter((c) => c !== 'repriseOfferte'));   // une case décochée dit non
            expect(manque.length, f).toBeGreaterThan(0);
        }
    });
    it('chaque question qui peut manquer porte le nom que l\'écran dira', () => {
        const r = { resultatsQuiComptent: 'recents', repriseOfferte: 'oui', inscription: 'niveaux', evaluationAReussir: 'oui', echelleId: 'E', poidsEgaux: 'non' };
        const toutes = new Set(FAMILLES.flatMap((f) => Q.aPoser(f, r)).concat(Q.reglesDuType('sommative', r)));
        toutes.delete('repriseOfferte');
        for (const c of toutes) expect(q(c, 'sommative').court, c).not.toBe('');
    });
    it('les questions suivent les réponses', () => {
        expect(Q.aPoser('cumulative', { inscription: 'points' })).toEqual(['inscription', 'sortCopieNonRecevable', 'sortNonRemis', 'evaluationAReussir']);
        expect(Q.aPoser('cumulative', { inscription: 'points', evaluationAReussir: 'oui' }).slice(-3)).toEqual(['nomEvalVerrouillee', 'seuilVerrou', 'plafondVerrou']);
        expect(Q.aPoser('cumulative', { inscription: 'niveaux' })).toEqual(['inscription', 'echelleId', 'sortCopieNonRecevable']);
        expect(Q.aPoser('hybride', { resultatsQuiComptent: 'meilleurs', repriseOfferte: 'oui', inscription: 'points' })).toEqual(['repriseOfferte', 'resultatsQuiComptent', 'nbArtefactsRetenus', 'repriseCompte', 'inscription', 'sortCopieNonRecevable']);
        expect(Q.aPoser('standards', { echelleId: 'E', poidsEgaux: 'non' })).toEqual(['echelleId', 'niveauSansDonnee', 'niveauRetenuCibles', 'poidsEgaux', 'poidsCibles']);
    });
    it('un nombre hors bornes, une décimale ou un texte ne répondent pas', () => {
        const repond = (v) => Q.repondue(q('seuilAcceptabilite'), { seuilAcceptabilite: v });
        expect(['', '49', '101', '75,5', 'abc', undefined].map(repond)).toEqual([false, false, false, false, false, false]);
        expect(['50', ' 75 ', '100'].map(repond)).toEqual([true, true, true]);
        const poids = (v) => Q.repondue(q('poidsCibles'), { poidsCibles: v }, { cibles: ['A', 'B'] });
        expect([poids(['1', '2,5']), poids(['1', '0']), poids(['1']), poids(undefined)]).toEqual([true, false, false, false]);
    });
});

describe('C · écrire et relire', () => {
    const base = () => ({ id: 'P', type: 'sommative', reglesSpeciales: ['aucune'], configuration: { type: 'sommative' } });
    it('l\'évaluation à réussir : la forme de l\'assistant ; retirée, il n\'en reste rien', () => {
        const r = { evaluationAReussir: 'oui', nomEvalVerrouillee: ' Examen ', seuilVerrou: '50', plafondVerrou: '45', sortNonRemis: 'ecarter', sortCopieNonRecevable: 'zero' };
        const p = Q.poser(base(), r);
        expect(p.configuration).toEqual({ type: 'sommative', sortNonRemis: 'ecarter', sortCopieNonRecevable: 'zero',
            conditions_speciales: [{ type: 'double_verrou', condition: { evaluation: 'Examen', comparateur: '<', seuil: 50 }, consequence: { action: 'echec', note_max: 45 } }] });
        expect(p.reglesSpeciales).toEqual(['double_verrou']);
        expect(Q.lire(p, 'sommative')).toMatchObject({ evaluationAReussir: 'oui', nomEvalVerrouillee: 'Examen', seuilVerrou: '50', plafondVerrou: '45', sortNonRemis: 'ecarter', sortCopieNonRecevable: 'zero' });
        const sans = Q.poser(p, { evaluationAReussir: 'non' });
        expect(sans.configuration.conditions_speciales).toBeUndefined();
        expect(sans.reglesSpeciales).toEqual(['aucune']);
    });
    it('sans réponse reçue, rien ne s\'écrit ; la pratique reçue n\'est pas mutée', () => {
        const p = base(), avant = copie(p);
        expect(Q.poser(p, {})).toEqual(avant);
        Q.poser(p, { sortNonRemis: 'zero' });
        expect(p).toEqual(avant);
    });
    it('une pratique d\'avant se lit comme le calcul la fait déjà', () => {
        expect(Q.lire(base(), 'sommative')).toMatchObject({ sortNonRemis: win.sortNonRemisDeLaPratique({}, 'sommative'), sortCopieNonRecevable: win.sortCopieNonRecevableDeLaPratique({}, 'sommative'), evaluationAReussir: 'non' });
        const spe = { configuration: { type: 'specifications' } };
        expect(Q.lire(spe, 'specifications')).toMatchObject({ seuilAcceptabilite: '100', seuilReussiteSpe: '60', seuilExcellenceSpe: '80' });
        const moteur = lireFichier('js/pratiques/pratique-pan-specifications.js');
        for (const defaut of ['100', '60', '80']) expect(moteur).toMatch(new RegExp(`(?::|\\|\\||\\?\\?|return|=)\\s*${defaut}\\b`));
    });
    it('par spécifications : un seul nom écrit, celui que le moteur lit (#935)', () => {
        const p = Q.poser({ configuration: { type: 'specifications' } }, { seuilAcceptabilite: '85', seuilReussiteSpe: '55', seuilExcellenceSpe: '75' });
        expect(p.configuration).toEqual({ type: 'specifications', seuilAcceptable: 85, seuilReussite: 55, seuilExcellence: 75 });
    });
    it('deux évaluations à réussir : la démarche ne les règle pas, elle les laisse à la vue détaillée', () => {
        const deux = base();
        deux.configuration.conditions_speciales = [{ type: 'double_verrou' }, { type: 'double_verrou' }];
        expect([Q.verrouReglable(base()), Q.verrouReglable(deux)]).toEqual([true, false]);
    });
});
