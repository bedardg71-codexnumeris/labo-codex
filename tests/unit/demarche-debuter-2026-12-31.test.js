/** @vitest-environment node */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

// « DÉBUTER AVEC LUCIOLE » (31 déc. 2026, js/demarche-debuter.js) : les fonctions pures, ce qui se range et la démarche de départ.
// L'interface a son banc Playwright (integration/demarche-debuter-2026-12-31.spec.js).
//
// Contre-épreuves (31 déc. 2026) : `depart` rendu à « toujours NOTE » → « la toute première ouverture » rouge ; `aRanger` sans
// `debut` → « un geste se range une fois » et « ajouter ou retirer une démarche garde les gestes » rouges.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');

function charger(range = null) {
    const store = { demarchesAccueil: range };
    const ecritures = [];
    const defaire = [];
    const window = {
        addEventListener: () => {},
        scrollBy: () => {}, matchMedia: () => ({ matches: true }),
        VueSimple: { MOTS: {}, etapes: () => [] },
        sauvegarderDonneesSelonMode: (k, v, o) => { ecritures.push([k, v, o]); store[k] = v; return true; },
        redessinerAccueilSiVisible: () => {},
        AccueilOutils: { enReglage: () => false, noterPourAnnuler: (f) => defaire.push(f), avis: () => {}, banqueChoisie: () => [{ nom: 'Suivi', cartes: [{ id: 'a', la: true }, { id: 'b', la: false }] }] }
    };
    const document = { readyState: 'complete', querySelector: () => ({ focus: () => {}, getBoundingClientRect: () => ({ top: 0 }), querySelector: () => ({ focus: () => {} }), previousElementSibling: null, parentElement: { scrollIntoView: () => {} } }), getElementById: () => null, querySelectorAll: () => [] };
    chargerScript('js/accueil-demarches.js', { db: { getSync: (k, d) => store[k] ?? d }, echapperHtml: String, document }, window);
    for (const f of ['js/demarche-cadre.js', 'js/demarche-debuter.js']) chargerScript(f, { echapperHtml: String, document }, window);
    return { A: window.AccueilDemarches, D: window.DemarcheDebuter, ecritures, defaire, store };
}

describe('les quatre étapes', () => {
    const { D } = charger();
    const faites = (gestes, demarches) => D.pur.etapesSelon(gestes, demarches, 3).map((e) => e.faite);

    it('chacune est faite par son geste, dans n’importe quel ordre', () => {
        expect(faites([], 0)).toEqual([false, false, false, false]);
        expect(faites(['aide'], 0)).toEqual([false, false, false, true]);
        expect(faites(['raccourcis', 'demo'], 0)).toEqual([true, false, true, false]);
        expect(faites([], 2)).toEqual([false, true, false, false]);
        expect(faites(['demo', 'raccourcis', 'aide'], 1)).toEqual([true, true, true, true]);
    });

    it('une étape faite le dit, et son bouton change de mot', () => {
        const [demo, commencer, raccourcis] = D.pur.etapesSelon(['demo', 'raccourcis'], 2, 1);
        expect([demo.etat, commencer.etat, raccourcis.etat]).toEqual(['démo explorée', '2 démarches ajoutées', '1 raccourci']);
        expect(demo.lien).toBe('Revoir la démo');
        expect(D.pur.etapesSelon([], 0, 5).map((e) => e.etat)).toEqual(['', '', '', '']);
    });

    it('lues dans ce qui est rangé : la démarche elle-même ne compte pas comme « une démarche ajoutée »', () => {
        expect(charger({ version: 1, cartes: ['debuter-avec-luciole'] }).D.etapes()[1].faite).toBe(false);
        const avec = charger({ version: 1, cartes: ['debuter-avec-luciole', 'construire-une-grille'], debut: ['raccourcis'] }).D.etapes();
        expect(avec.map((e) => e.faite)).toEqual([false, true, true, false]);
        expect(avec[2].etat).toBe('1 raccourci');
    });
});

describe('ce qui est rangé', () => {
    it('un geste se range une fois, sans toucher aux démarches', () => {
        const { A, ecritures } = charger({ version: 1, cartes: ['debuter-avec-luciole'] });
        A.noterDebut('demo'); A.noterDebut('demo'); A.noterDebut('aide');
        expect(ecritures.map((e) => e[1])).toEqual([
            { version: 1, cartes: ['debuter-avec-luciole'], debut: ['demo'] },
            { version: 1, cartes: ['debuter-avec-luciole'], debut: ['demo', 'aide'] }]);
        expect(ecritures.every((e) => e[2].discret)).toBe(true);
    });

    it('ajouter ou retirer une démarche garde les gestes ; « Annuler » aussi', () => {
        const { A, ecritures, defaire } = charger({ version: 1, cartes: ['debuter-avec-luciole'], debut: ['demo'] });
        A.basculerHorsAccueil('construire-une-note');
        expect(ecritures.at(-1)[1]).toEqual({ version: 1, cartes: ['debuter-avec-luciole', 'construire-une-note'], debut: ['demo'] });
        A.basculerHorsAccueil('inconnue');
        expect(ecritures).toHaveLength(1);
        A.retirer('debuter-avec-luciole');
        expect(ecritures.at(-1)[1]).toEqual({ version: 1, cartes: ['construire-une-note'], debut: ['demo'] });
        defaire.at(-1)();
        expect(ecritures.at(-1)[1]).toEqual({ version: 1, cartes: ['debuter-avec-luciole', 'construire-une-note'], debut: ['demo'] });
    });

    it('sans geste, la forme d’avant ; une valeur abîmée ne donne aucun geste', () => {
        const { A } = charger();
        expect(A.pur.avecOuSans(null, 'construire-une-note')).toEqual({ version: 1, cartes: ['construire-une-note'] });
        for (const v of [null, 'x', { debut: 'demo' }, { debut: [3, '', null] }]) expect(A.pur.gestes(v)).toEqual([]);
        expect(A.pur.gestes({ debut: ['demo', 'demo', 'aide'] })).toEqual(['demo', 'aide']);
    });
});

describe('la démarche de départ', () => {
    const { A } = charger();
    it('la toute première ouverture : « Débuter avec Luciole », seule', () => {
        expect(A.pur.depart({ choix: null, marque: null, vide: true })).toBe('debuter-avec-luciole');
    });
    it('qui vivait dans l’ancienne vue simple garde « Construire une note »', () => {
        expect(A.pur.depart({ choix: 'simple', marque: null, vide: true })).toBe('construire-une-note');
        expect(A.pur.depart({ choix: null, marque: 'simple', vide: true })).toBe('construire-une-note');
        expect(A.pur.depart({ choix: 'simple', marque: null, vide: false })).toBe('construire-une-note');
    });
    it('finie, elle se replie sous « Ton accueil est prêt » et offre de se retirer, sans attendre les dates', () => {
        const { A: B } = charger({ version: 1, cartes: ['debuter-avec-luciole', 'construire-une-note'], debut: ['demo', 'raccourcis', 'aide'] });
        const { html } = B.generer(false);
        expect(html).toContain('aud-demarche--repliee');
        expect(html).toContain('Ton accueil est prêt');
        expect(html).toMatch(/class="btn btn-neutre aud-bouton" data-action="AccueilDemarches\.retirer" data-param="debuter-avec-luciole">Retirer cette démarche</);
    });
});

describe('où elle est branchée', () => {
    it('son écran, son script après le cadre, et le registre des données', () => {
        const html = lire('index.html');
        expect(html).toContain('<section id="section-demarche-debuter" class="section section-vue-simple"><div id="demarche-debuter-contenu" class="vs-page"></div></section>');
        expect(html.indexOf('js/demarche-cadre.js?v=')).toBeLessThan(html.indexOf('js/demarche-debuter.js?v='));
        expect(lire('docs/DATA-OWNERSHIP.md')).toContain("`debut: ['demo', 'raccourcis', 'aide']`");
    });
    it('aucun gestionnaire en ligne, aucun `console.log`', () => {
        const source = lire('js/demarche-debuter.js');
        expect(source).not.toMatch(/\son[a-z]+=|console\.log/);
    });
});
