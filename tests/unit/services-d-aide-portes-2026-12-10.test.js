/**
 * BANC (10 déc. 2026) — LES SERVICES D'AIDE : LES MOTS DES PORTES D'ENTRÉE.
 *
 * Rapport : plans de travail/RAPPORT-2026-12-10-services-d-aide.md. Quatre phrases validées par Grégoire le 10 déc. :
 *   S1  la carte de l'accueil demande « Tu offres un service d’aide ? » ;
 *   S2  le sous-onglet de Suivi s'appelle « Services d’aide » ;
 *   S3  la ligne du menu dit « Vue des services d’aide » tant qu'aucun service n'est actif ;
 *   S4  le choix du type dit « Services adaptés », avec une spécialité, « Orthopédagogie », seule pour l'instant.
 * Et ce qui ne change pas : un service d'orthopédagogie existant garde son nom ; rien ne s'écrit pour la spécialité.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');
const mots = () => chargerScript('js/mots-nature.js', {}, { addEventListener() {} });

describe('les mots des portes, au point unique', () => {
    it('`motsNature(\'services-aide\')` rend les quatre phrases validées', () => {
        const m = mots().motsNature('services-aide');
        expect(m.question).toBe('Tu offres un service d’aide ?');
        expect(m.parapluie).toBe('Services d’aide');
        expect(m.nomVue).toBe('Vue des services d’aide');
        expect(m.typeAdaptes).toBe('Services adaptés');
        expect(m.specialiteOrtho).toBe('Orthopédagogie');
    });
    it('un service d\'orthopédagogie existant garde son nom ; un cours reste un cours', () => {
        const w = mots();
        expect(w.motNature({ nature: 'service' })).toBe('Orthopédagogie');
        expect(w.motNature('service')).toBe('Orthopédagogie');
        expect(w.motsNature('service').nomVue).toBeUndefined();   // ↻ 30 déc. 2026 : service actif, la vue s'appelle « Vue concise » (js/vues-ecrans.js)
        expect(w.motNature('cours')).toBe('Enseignement');
        expect(w.motNature({ nature: 'services-aide' })).toBe('Enseignement');   // la clé des portes n'est pas une nature de fiche
    });
});

describe('les portes lisent le point unique, aucune ne recopie les mots', () => {
    it('S1 : l\'accueil ; S2 : le titre de la page, le chemin de la tâche, le codex ; `config.js` porte le libellé', () => {
        expect(lire('js/accueil.js')).toMatch(/const QUESTION_SERVICE_AIDE = motsNature\('services-aide'\)\.question;/);
        expect(lire('js/accueil.js')).not.toMatch(/Tu es orthopédagogue/);
        expect(lire('js/accueil.js')).toMatch(/chemin: 'Suivi › ' \+ motsNature\('services-aide'\)\.parapluie/);
        expect(lire('js/rencontres.js')).toMatch(/titre\.textContent = motsNature\('services-aide'\)\.parapluie;/);
        expect(lire('js/codex.js')).toMatch(/return 'Suivi › ' \+ motsNature\('services-aide'\)\.parapluie;/);
        const libelle = lire('js/config.js').match(/\{ id: 'rencontres', label: '([^']+)' \}/)[1];
        expect(libelle).toBe(mots().motsNature('services-aide').parapluie);   // la zone protégée et le point unique disent le même mot
    });
    it('aucun module de js/ n\'écrit les mots des portes en dur hors du point unique et de config.js', () => {
        const m = mots().motsNature('services-aide');
        for (const f of ['js/accueil.js', 'js/rencontres.js', 'js/codex.js', 'js/trimestre-v2-cours.js', 'js/orthopedagogie/hote-orthopedagogie.js']) {
            const code = lire(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
            for (const mot of [m.question, m.parapluie, m.nomVue, m.typeAdaptes]) expect(code, f + ' : ' + mot).not.toContain(mot);
        }
    });
    it('S3 : l\'hôte dit la vue des services d\'aide tant qu\'aucun service n\'est actif, puis celle du type', () => {
        const hote = lire('js/orthopedagogie/hote-orthopedagogie.js');
        expect(hote).toMatch(/const nomVue = _estService\(\) \? window\.VuesEcrans\.MOTS\.concise : motsNature\('services-aide'\)\.nomVue;/);
        expect(hote).toMatch(/sousNomVueSansService: 'Crée ton ' \+ motsNature\('services-aide'\)\.objetLong,/);
    });
    it('S4 : les trois questions offrent « Services adaptés » et « Centre d’aide », et la spécialité ne paraît que pour le premier', () => {
        const r = lire('js/rencontres.js');
        expect(r).toMatch(/value="" checked data-on-change="changerTypeServiceTroisQuestions"> \$\{echapperHtml\(motsNature\('services-aide'\)\.typeAdaptes\)\}/);
        expect(r).toMatch(/specialite\.hidden = _typeServiceTroisQuestions\(\) === 'centre-aide';/);
        expect(r).toMatch(/<option value="orthopedagogie" selected>\$\{echapperHtml\(m\.specialiteOrtho\)\}<\/option>/);
    });
    it('S4 : rien ne s\'écrit pour la spécialité (ni la fiche du cours, ni la création du service ne la lisent)', () => {
        expect(lire('js/entites/cours-entite.js')).not.toMatch(/specialite/i);
        expect(lire('js/rencontres.js')).not.toMatch(/getElementById\('rencontres-specialite'\)/);
        expect(lire('js/trimestre-v2-cours.js')).not.toMatch(/getElementById\('v2-specialiteService'\)/);
    });
});
