/**
 * BANC (26 déc. 2026) — SUIVI LONGITUDINAL BORNÉ, LOT C : LA RÉUNION DE DEUX CODEX.
 *
 * Reformulation approuvée par Grégoire le 26 déc. 2026, 9 h 14. Avant : `registreLongitudinal` venait d'un bloc dans la
 * fusion (« ici » ou « l'autre ») ; les règles par cours d'origine, la trace des fermetures et les suivis de l'autre
 * appareil se perdaient.
 *
 * Sur les modules RÉELS (`registre-longitudinal.js`, `codex.js`), registres FICTIFS écrits à la main :
 *   U1  chacun inscrit de son côté : les deux suivis y sont, les entrées ne sont pas modifiées, rejouer n'apporte rien ;
 *   U2  le même élève des deux côtés : dossiers réunis (la copie la plus récente d'un même trimestre-cours), résultats
 *       sans doublon, modèles du dossier venu repris, la plus ancienne date d'inscription ;
 *   U3  les règles : celle d'ici tient, l'autre apporte celles qu'ici n'a pas, la différence est comptée ;
 *   U4  la trace des fermetures se réunit sans doublon ;
 *   U5  UN SUIVI FERMÉ RESTE FERMÉ : l'élève que seul l'autre codex porte, inscrit avant la dernière fermeture d'ici,
 *       est une question ; sans choix il ne revient pas, avec le choix il revient ; inscrit APRÈS, il vient sans question ;
 *   U6  l'inverse ne retire rien : un suivi d'ici peut-être fermé là-bas reste, et c'est compté ;
 *   U7  ce qui ne se lit pas comme un registre (format, version plus récente) : null, la règle générale s'applique ;
 *   A1  le rappel de l'accueil : rien tant qu'aucun suivi n'est à fermer ; un nombre accordé, aucun nom, aucun DA, un
 *       bouton vers Labo › Suivi longitudinal par le dispatcher ; `accueil.js` le pose en tête ;
 *   X1  dans `codex.js` : la rangée du suivi peut-être fermé, ce qui vient est compté, l'écriture se calcule sur la valeur
 *       LUE, la clé du démo n'entre pas ; TÉMOIN : sans l'écrivain de la clé, la fusion retombe sur le bloc.
 */
import { describe, it, expect } from 'vitest';
import { monter, storeBase } from './_helpers/bac-suivi.js';
import { chargerCodex } from './_helpers/charger-codex.js';

const CLE = 'registreLongitudinal';
const clone = (x) => JSON.parse(JSON.stringify(x));

function api() {
    const store = storeBase();
    const b = monter(store, {
        modules: ['js/registre-longitudinal.js'], objetsExportes: ['registreLongitudinal'],
        globaux: { cle: (k) => 'a2024_' + k, cleSource: (k, t) => t + '_' + k, obtenirTrimestres: () => [] }
    });
    return b.win.registreLongitudinal;
}
const RL = api();

const dossier = (trimestre, capteLe, plus) => Object.assign({ capteLe, trimestre, coursId: 'C101', coursCode: '601-101-MQ', evaluations: [], grillesIds: [], echellesIds: [] }, plus || {});
const eleve = (da, prenom, nom, inscritLe, plus) => Object.assign({ da, nom, prenom, inscritLe, dossiers: [dossier('a2024', inscritLe + 'T10:00:00.000Z')], resultatsUlterieurs: [] }, plus || {});
const registre = (eleves, plus) => Object.assign({
    format: 'registre-longitudinal', version: 1, modeles: { grilles: {}, echelles: {} }, regles: {},
    eleves: Object.fromEntries(eleves.map((e) => [e.da, e]))
}, plus || {});
const ALICE = eleve('2000001', 'Alice', 'Assidu-Fictif', '2026-01-10');
const BOREAL = eleve('2000002', 'Boréal', 'Absent-Fictif', '2026-02-01');
const CHLOE = eleve('2000003', 'Chloé', 'Cadre-Fictif', '2026-09-15');
const REGLE = { coursVises: ['601-102-MQ'], trimestresDAttente: 2 };

describe('U · la réunion des deux registres (fonction pure)', () => {
    it('U1 · chacun inscrit de son côté : les deux suivis y sont, rien n\'est modifié, rejouer n\'apporte rien', () => {
        const ici = registre([ALICE]);
        const autre = registre([BOREAL]);
        const [a, b] = [JSON.stringify(ici), JSON.stringify(autre)];
        const f = RL.fusionner(ici, autre);
        expect(Object.keys(f.valeur.eleves).sort()).toEqual(['2000001', '2000002']);
        expect(f).toMatchObject({ etat: 'fusion', change: true, conflits: [], apport: { eleves: 1, dossiers: 0, resultats: 0, regles: 0 } });
        expect([JSON.stringify(ici), JSON.stringify(autre)]).toEqual([a, b]);
        const rejouee = RL.fusionner(f.valeur, autre);
        expect(rejouee.change).toBe(false);
        expect(rejouee.apport).toEqual({ eleves: 0, dossiers: 0, resultats: 0, regles: 0 });
        expect(RL.fusionner(ici, clone(ici)).etat).toBe('identique');
    });

    it('U2 · le même élève des deux côtés : dossiers, résultats et modèles réunis', () => {
        const ici = registre([Object.assign(clone(ALICE), {
            inscritLe: '2026-03-01', resultatsUlterieurs: [{ cours: '601-102-MQ', trimestre: 'A2026', note: 78 }],
            dossiers: [dossier('a2024', '2026-03-01T10:00:00.000Z', { marque: 'ici' })]
        })]);
        const autre = registre([Object.assign(clone(ALICE), {
            resultatsUlterieurs: [{ cours: '601-102-mq', trimestre: 'a2026', note: 78 }, { cours: '601-103-MQ', trimestre: 'H2027', note: 81 }],
            dossiers: [dossier('a2024', '2026-01-10T10:00:00.000Z', { marque: 'autre, plus ancien' }), dossier('h2026', '2026-06-01T10:00:00.000Z', { grillesIds: ['G9'] })]
        })], { modeles: { grilles: { 'h2026:G9': { id: 'G9', nom: 'Grille fictive' }, 'h2026:ORPHELINE': { id: 'X' } }, echelles: {} } });
        const f = RL.fusionner(ici, autre);
        const alice = f.valeur.eleves['2000001'];
        expect(alice.dossiers.map((d) => d.trimestre)).toEqual(['a2024', 'h2026']);
        expect(alice.dossiers[0].marque).toBe('ici');                       // la copie la plus récente du même trimestre-cours
        expect(alice.resultatsUlterieurs).toHaveLength(2);                   // « 601-102-mq a2026 78 » est le même résultat
        expect(alice.inscritLe).toBe('2026-01-10');
        expect(Object.keys(f.valeur.modeles.grilles)).toEqual(['h2026:G9']);
        expect(f.apport).toEqual({ eleves: 0, dossiers: 1, resultats: 1, regles: 0 });
    });

    it('U3 · les règles : celle d\'ici tient, l\'autre apporte celles qu\'ici n\'a pas', () => {
        const ici = registre([ALICE], { regles: { '601-101-MQ': REGLE } });
        const autre = registre([ALICE], { regles: { '601-101-MQ': { coursVises: ['601-103-MQ'], trimestresDAttente: 4 }, '109-101-MQ': REGLE, 'ABIMEE': { coursVises: [] } } });
        const f = RL.fusionner(ici, autre);
        expect(f.valeur.regles).toEqual({ '601-101-MQ': REGLE, '109-101-MQ': REGLE });
        expect(f.apport.regles).toBe(1);
        expect(f.aDire.reglesGardees).toBe(1);
    });

    it('U4 · la trace des fermetures se réunit sans doublon, en ordre de date', () => {
        const t1 = { le: '2026-06-20', nombre: 2, fichier: true };
        const t2 = { le: '2026-12-20', nombre: 1, fichier: false };
        const f = RL.fusionner(registre([ALICE], { suivisFermes: [t2] }), registre([ALICE], { suivisFermes: [t1, clone(t2)] }));
        expect(f.valeur.suivisFermes).toEqual([t1, t2]);
        expect(f.aDire.fermeturesVenues).toBe(1);
    });

    it('U5 · un suivi fermé reste fermé : une question pour qui a pu être fermé ici, rien pour qui s\'est inscrit après', () => {
        const ici = registre([ALICE], { suivisFermes: [{ le: '2026-06-20', nombre: 1, fichier: true }] });
        const autre = registre([ALICE, BOREAL, CHLOE]);   // Boréal : inscrit en février, peut-être fermé en juin ; Chloé : inscrite en septembre
        const f = RL.fusionner(ici, autre);
        expect(f.conflits).toEqual([{ id: '2000002', nom: 'Absent-Fictif', prenom: 'Boréal', inscritLe: '2026-02-01', fermeLe: '2026-06-20' }]);
        expect(Object.keys(f.valeur.eleves).sort()).toEqual(['2000001', '2000003']);
        expect(f.apport.eleves).toBe(1);
        const repris = RL.fusionner(ici, autre, { '2000002': 'externe' });
        expect(Object.keys(repris.valeur.eleves).sort()).toEqual(['2000001', '2000002', '2000003']);
        // Le jour même de la fermeture compte comme « avant ».
        const leJourMeme = RL.fusionner(ici, registre([eleve('2000009', 'Zoé', 'Jour-Fictif', '2026-06-20')]));
        expect(leJourMeme.conflits.map((c) => c.id)).toEqual(['2000009']);
    });

    it('U6 · l\'inverse ne retire rien : un suivi d\'ici peut-être fermé dans l\'autre codex reste, et c\'est compté', () => {
        const f = RL.fusionner(registre([ALICE, CHLOE]), registre([], { suivisFermes: [{ le: '2026-06-20', nombre: 1, fichier: false }] }));
        expect(Object.keys(f.valeur.eleves).sort()).toEqual(['2000001', '2000003']);
        expect(f.aDire.peutEtreFermesLaBas).toBe(1);   // Alice (janvier) ; Chloé s'est inscrite après
        expect(f.conflits).toEqual([]);
    });

    it('U7 · ce qui ne se lit pas comme un registre : null ; rien ici : tout vient', () => {
        expect(RL.fusionner(registre([ALICE]), { format: 'autre-chose', eleves: {} })).toBe(null);
        expect(RL.fusionner(registre([ALICE]), Object.assign(registre([BOREAL]), { version: 99 }))).toBe(null);
        expect(RL.fusionner('abîmé', registre([BOREAL]))).toBe(null);
        const f = RL.fusionner(undefined, registre([BOREAL], { regles: { '601-101-MQ': REGLE } }));
        expect(Object.keys(f.valeur.eleves)).toEqual(['2000002']);
        expect(f.valeur.regles).toEqual({ '601-101-MQ': REGLE });
    });
});

describe('X1 · dans la fusion de deux codex', () => {
    function codex(avecLEcrivain) {
        const Codex = chargerCodex();
        if (avecLEcrivain !== false) Codex.registreLongitudinal = RL;
        const local = { [CLE]: registre([ALICE], { suivisFermes: [{ le: '2026-06-20', nombre: 1, fichier: true }], regles: { '601-101-MQ': REGLE } }) };
        const externe = { [CLE]: registre([ALICE, BOREAL, CHLOE], { regles: { '109-101-MQ': REGLE } }) };
        return { C: Codex.Codex, local, externe, rangee: CLE + '\n2000002' };
    }

    it('la rangée du suivi peut-être fermé ici, ce qui vient est compté, et la clé s\'écrit', () => {
        const x = codex();
        const analyse = x.C._analyserFusion(x.local, x.externe);
        expect(analyse.conflits).toEqual([{ cle: CLE, id: '2000002' }]);
        const m = x.C._modeleDeLaFenetre(analyse, x.local, x.externe, {});
        expect(m.conflits[0]).toMatchObject({ cle: x.rangee, titre: 'Cheminement', qui: 'Boréal Absent-Fictif' });   // ↻ 27 déc. 2026 : le nom de la page (Grégoire, 19 h 11)
        expect(m.conflits[0].ici.detail).toContain('2026-06-20');
        expect(m.conflits[0].autre.detail).toContain('2026-02-01');
        expect(m.phrases.fort).toContain('1 suivi longitudinal');
        expect(m.phrases.fort).toContain('1 règle de suivi');
        expect(x.C._clesAEcrire(analyse, {})).toContain(CLE);
    });

    it('l\'écriture se calcule sur la valeur LUE : une inscription faite pendant que la fenêtre attend n\'est pas écrasée', () => {
        const x = codex();
        const analyse = x.C._analyserFusion(x.local, x.externe);
        const lue = clone(x.local[CLE]);
        lue.eleves['2000007'] = eleve('2000007', 'Maya', 'Roy-Fictif', '2026-12-26');
        const sansChoix = x.C._valeurApresFusion(CLE, lue, x.externe, analyse, {});
        expect(Object.keys(sansChoix.eleves).sort()).toEqual(['2000001', '2000003', '2000007']);
        expect(sansChoix.regles).toEqual({ '601-101-MQ': REGLE, '109-101-MQ': REGLE });
        expect(sansChoix.suivisFermes).toEqual(x.local[CLE].suivisFermes);
        const repris = x.C._valeurApresFusion(CLE, lue, x.externe, analyse, { [x.rangee]: 'externe' });
        expect(Object.keys(repris.eleves).sort()).toEqual(['2000001', '2000002', '2000003', '2000007']);
        expect(x.C._valeurApresFusion(CLE, sansChoix, x.externe, analyse, {})).toBeUndefined();
    });

    it('la clé de la démonstration n\'entre pas dans la fusion ; un registre plus récent retombe sur la règle générale', () => {
        const x = codex();
        const demo = x.C._analyserFusion({ ['demo_' + CLE]: x.local[CLE] }, { ['demo_' + CLE]: x.externe[CLE] });
        expect(demo.registre).toBe(null);
        expect(x.C._clesAEcrire(demo, {})).toEqual([]);
        const recent = x.C._analyserFusion(x.local, { [CLE]: Object.assign(clone(x.externe[CLE]), { version: 99 }) });
        expect(recent.registre).toBe(null);
        expect(recent.conflits).toEqual([{ cle: CLE }]);
    });

    it('TÉMOIN : sans l\'écrivain de la clé, la fusion retombe sur le bloc (« ici » ou « l\'autre »)', () => {
        const x = codex(false);
        const analyse = x.C._analyserFusion(x.local, x.externe);
        expect(analyse.registre).toBe(null);
        expect(analyse.conflits).toEqual([{ cle: CLE }]);
    });
});

describe('A1 · le rappel de l\'accueil', () => {
    function banc(eleves, regles) {
        const store = storeBase();
        store[CLE] = registre(eleves, { regles: regles || {} });
        const b = monter(store, {
            modules: ['js/registre-longitudinal.js'], objetsExportes: ['registreLongitudinal'],
            globaux: { cle: (k) => 'a2024_' + k, cleSource: (k, t) => t + '_' + k, obtenirTrimestres: () => [] }
        });
        return b.win.registreLongitudinal;
    }
    const resultat = (cours) => ({ cours, trimestre: 'A2026', note: 80 });
    const complet = (e) => Object.assign(clone(e), { resultatsUlterieurs: [resultat('601-102-MQ')] });

    it('rien à rappeler : sans règle, ou tant que la note manque et que le délai court', () => {
        expect(banc([ALICE]).genererRappel()).toBe('');
        expect(banc([eleve('2000003', 'Chloé', 'Cadre-Fictif', new Date().toISOString().slice(0, 10))], { '601-101-MQ': REGLE }).genererRappel()).toBe('');
    });

    it('un suivi à fermer : le nombre accordé, aucun nom ni DA, le bouton vers le Suivi longitudinal', () => {
        const un = banc([complet(ALICE)], { '601-101-MQ': REGLE }).genererRappel();
        expect(un).toContain('1 suivi est à fermer : son dossier est encore gardé sous son nom.');
        expect(un).toContain('data-action="naviguerAccueilCarte" data-param="suivi|suivi-longitudinal"');
        expect(un).not.toMatch(/onclick|Alice|Assidu|2000001/);
        const deux = banc([complet(ALICE), complet(BOREAL)], { '601-101-MQ': REGLE }).genererRappel();
        expect(deux).toContain('2 suivis sont à fermer : leurs dossiers sont encore gardés sous leur nom.');
    });

    it('accueil.js pose le rappel en tête, et se tait si le registre n\'est pas chargé', async () => {
        const { readFileSync } = await import('node:fs');
        const { RACINE } = await import('./_helpers/bac-suivi.js');
        const source = readFileSync(RACINE + '/js/accueil.js', 'utf-8');
        expect(source).toMatch(/window\.registreLongitudinal \? window\.registreLongitudinal\.genererRappel\(\) : ''/);
        expect(source).toMatch(/\$\{arrivee\}\s+\$\{rappelCloture\}\s+\$\{rappelSuivis\}/);   // 1.303, assemblage : le rappel de la clôture définitive vient d'abord
    });
});
