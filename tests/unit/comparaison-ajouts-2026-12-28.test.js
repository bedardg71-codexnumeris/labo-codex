/**
 * CE QUE L'ENSEIGNANT·E AJOUTE À LA COMPARAISON DES TRIMESTRES (28 déc. 2026) — js/comparaison-ajouts.js et les
 * seuils posés de js/pratiques/resume-cohorte.js, les modules RÉELS.
 *
 * Consigne : plans de travail/CONSIGNE-2026-12-28-ecran-comparaison-des-trimestres.md (§ 1, point 6).
 * Décisions de Grégoire (28 déc. 2026) : D9 (seuils posés), D10 (paires), D12 (notes), D13 (gardé hors des trimestres).
 *
 * Données fictives seulement. CONTRE-ÉPREUVES : journal en fin de fichier.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { chargerScript } from './_helpers/charger-script.js';

const RACINE = path.resolve(__dirname, '..', '..');
const lireSource = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');

/** Charge le module devant un faux stockage ; `refuse` fait échouer l'écriture. */
function charger(o) {
    const q = o || {};
    const store = Object.assign({}, q.store);
    const ecrits = [];
    const fenetre = chargerScript('js/comparaison-ajouts.js');
    fenetre.db = { getSync: (k, d) => (k in store ? store[k] : d) };
    fenetre.sauvegarderDonneesSelonMode = (k, v, options) => {
        if (q.refuse) return false;
        store[k] = JSON.parse(JSON.stringify(v));
        ecrits.push([k, options && options.geste]);
        return true;
    };
    return { A: fenetre.ComparaisonAjouts, store, ecrits };
}

const R = chargerScript('js/pratiques/resume-cohorte.js').ResumeCohorte;

describe('la clé gardée (D13)', () => {
    it('sans rien de gardé : quatre familles vides', () => {
        expect(charger().A.lire()).toEqual({ version: 1, echelles: {}, seuils: {}, notes: {}, paires: {} });
    });
    it('un état abîmé se relit sans rien casser, et ce qui n’a pas la forme est écarté', () => {
        const { A } = charger({ store: { comparaisonTrimestresAjouts: { seuils: 'x', notes: { a: 'texte nu', b: { texte: 'ok', date: '2026-12-28' } }, autre: 1 } } });
        expect(A.lire()).toEqual({ version: 1, echelles: {}, seuils: {}, notes: { b: { texte: 'ok', date: '2026-12-28' } }, paires: {} });
    });
    it('garder écrit UNE clé, hors de tout trimestre, et date l’ajout du jour', () => {
        const m = charger();
        expect(m.A.garder('seuils', m.A.cleDeSeuils('trimestre:a2030', 'ECH1'), { suffisance: 'D', maitrise: 'M' })).toBe(true);
        expect(m.ecrits).toEqual([['comparaisonTrimestresAjouts', 'Comparaison des trimestres']]);
        expect(Object.keys(m.store)).toEqual(['comparaisonTrimestresAjouts']);
        const pose = m.store.comparaisonTrimestresAjouts.seuils['trimestre:a2030|ECH1'];
        expect(pose.suffisance).toBe('D');
        expect(pose.maitrise).toBe('M');
        expect(pose.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        const d = new Date();
        expect(Number(pose.date.slice(0, 4))).toBe(d.getFullYear());
    });
    it('un second ajout ne retire pas le premier', () => {
        const m = charger();
        m.A.garder('notes', m.A.cleDeNote('fichier:abc', 'agentivite'), { texte: 'Choix du sujet laissé aux élèves.' });
        m.A.garder('paires', 'x = y', {});
        expect(m.A.lire().notes['fichier:abc|agentivite'].texte).toBe('Choix du sujet laissé aux élèves.');
        expect(Object.keys(m.A.lire().paires)).toEqual(['x = y']);
    });
    it('oublier retire l’ajout ; oublier ce qui n’existe pas n’écrit rien', () => {
        const m = charger();
        m.A.garder('paires', 'x = y', {});
        expect(m.A.oublier('paires', 'x = y')).toBe(true);
        expect(m.A.lire().paires).toEqual({});
        const avant = m.ecrits.length;
        expect(m.A.oublier('paires', 'jamais posée')).toBe(true);
        expect(m.ecrits.length).toBe(avant);
    });
    it('une écriture refusée se dit (faux), et rien n’est gardé', () => {
        const m = charger({ refuse: true });
        expect(m.A.garder('paires', 'x = y', {})).toBe(false);
        expect(m.A.lire().paires).toEqual({});
    });
    it('une famille inconnue ne s’écrit nulle part', () => {
        expect(charger().A.poser(null, 'evaluations', 'k', { a: 1 })).toEqual({ version: 1, echelles: {}, seuils: {}, notes: {}, paires: {} });
    });
    it('poser est pur : l’état reçu n’est pas touché', () => {
        const { A } = charger();
        const avant = A.nettoyer(null);
        A.poser(avant, 'paires', 'k', {}, '2026-12-28');
        expect(avant.paires).toEqual({});
    });
    it('la clé d’une échelle choisie ne dépend pas de l’ordre où les groupes sont cochés', () => {
        const { A } = charger();
        expect(A.cleDEchelle(['t#b', 't#a'])).toBe(A.cleDEchelle(['t#a', 't#b']));
    });
    it('la date se dit en mots ; la note est ramenée à une ligne courte', () => {
        const { A } = charger();
        expect(A.dateLisible('2026-12-28')).toBe('28 décembre 2026');
        expect(A.dateLisible('2027-03-01')).toBe('1er mars 2027');
        expect(A.dateLisible('hier')).toBe('hier');
        expect(A.texteDeNote('  deux\n lignes  ')).toBe('deux lignes');
        expect(A.texteDeNote('x'.repeat(400)).length).toBe(A.NOTE_MAX);
    });
});

describe('où la clé vit', () => {
    const liste = (source, nom) => {
        const debut = source.indexOf(nom + ' = [');
        return source.slice(debut, source.indexOf('];', debut));
    };
    it('elle est globale (CLES_GLOBALES) : elle ne porte le préfixe d’aucun trimestre', () => {
        expect(liste(lireSource('js/trimestres.js'), 'const CLES_GLOBALES')).toContain("'comparaisonTrimestresAjouts'");
    });
    it('à la fusion de deux codex, elle n’est PAS un réglage de l’appareil : rien ne s’y perd en silence', () => {
        expect(liste(lireSource('js/codex.js'), 'var REGLAGES_DE_L_APPAREIL')).not.toContain('comparaisonTrimestresAjouts');
    });
    it('un seul écrivain, et l’inventaire la porte', () => {
        expect(lireSource('docs/DATA-OWNERSHIP.md')).toContain('`comparaisonTrimestresAjouts`');
        expect(lireSource('js/comparaison-ajouts.js')).toContain('sauvegarderDonneesSelonMode(CLE, ');
        expect(lireSource('js/comparateur-trimestres.js').includes('comparaisonTrimestresAjouts')).toBe(false);
        expect(/setSync|setItem/.test(lireSource('js/comparateur-trimestres.js'))).toBe(false);
    });
});

describe('les seuils posés (D9)', () => {
    const niveaux = [{ code: 'I', nom: 'Insuffisant', min: 0 }, { code: 'D', nom: 'En développement', min: 60 }, { code: 'M', nom: 'Maîtrisé', min: 75 }];
    const document = () => ({ metadata: { anonymise: true }, bibliotheques: { echelles: [{ id: 'SANS', niveaux }, { id: 'AVEC', niveaux, seuilSuffisance: 'D', seuilMaitrise: 'M' }], grilles: [] } });

    it('une échelle sans seuils reçoit ceux qui sont posés, sur une COPIE : le document reçu ne bouge pas', () => {
        const doc = document();
        const avant = JSON.stringify(doc);
        const rendu = R.avecSeuilsPoses(doc, { SANS: { suffisance: 'D', maitrise: 'M' } });
        expect(JSON.stringify(doc)).toBe(avant);
        expect(rendu).not.toBe(doc);
        expect(R.seuilsDeLEchelle(rendu.bibliotheques.echelles[0])).toEqual({ suffisance: { code: 'D', nom: 'En développement', min: 60 }, maitrise: { code: 'M', nom: 'Maîtrisé', min: 75 } });
        expect(rendu.bibliotheques.grilles).toBe(doc.bibliotheques.grilles);
    });
    it('une échelle qui porte déjà ses seuils garde les siens', () => {
        const doc = document();
        expect(R.avecSeuilsPoses(doc, { AVEC: { suffisance: 'I', maitrise: 'D' } })).toBe(doc);
    });
    it('rien de posé : le document lui-même est rendu', () => {
        const doc = document();
        expect(R.avecSeuilsPoses(doc, {})).toBe(doc);
        expect(R.avecSeuilsPoses(doc, null)).toBe(doc);
    });
    it('un seuil de maîtrise sous le seuil minimal de réussite est reconnu avant d’être posé', () => {
        expect(R.seuilsInverses(R.seuilsDesCodes(niveaux, 'M', 'D'))).toBe(true);
        expect(R.seuilsInverses(R.seuilsDesCodes(niveaux, 'D', 'M'))).toBe(false);
        expect(R.seuilsInverses(R.seuilsDesCodes(niveaux, 'D', 'D'))).toBe(false);
    });
});

/*
 * CONTRE-ÉPREUVES (28 déc. 2026, jouées puis défaites)
 * 1. `avecSeuilsPoses` sans sa garde « l'échelle porte déjà ses seuils » : « une échelle qui porte déjà ses seuils
 *    garde les siens » rougit.
 * 2. `oublier` sans son retour quand rien n'est à retirer : « oublier ce qui n'existe pas n'écrit rien » rougit.
 */
