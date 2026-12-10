// =======================================================================
// #1063 — UN `infoCours` RÉÉCRIT PAR LE CADRE GARDE LE GROUPE-COURS ACTIF
// =======================================================================
// Observé (entrées 7.46, 6.19 de l'observation) et lu au code : `obtenirIdContexteActif` (modes.js) rend
// `infoCours._groupeCoursId || infoCours.id`. Modifier le cours actif dans le Cadre (`_resyncInfoCoursSiActif`)
// réécrivait `infoCours` avec la seule fiche du cours : `_groupeCoursId` perdu, l'intervention s'estampillait au cours
// (visible dans ses deux groupes, ce qui défait #746) et les captures prenaient la clé du cours (C et P vides).
// Correctif (js/trimestre-v2-cours.js, `_avecLeGroupeCoursActif`) : les champs du groupe (`_groupeCoursId`, `_source`,
// `_modeCours`, `groupe`) restent tant que le groupe-cours actif appartient à ce cours. Même règle pour « Activer ce cours ».
// Ce banc charge le vrai js/trimestre-v2-cours.js, puis le vrai js/modes.js pour lire le contexte.
// Témoin : la règle retirée, le contexte redevient l'id du cours (rouge attendu). Noms et codes fictifs.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const clone = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));

function dbBanc(store) {
    return {
        getSync: (k, d) => (k in store ? clone(store[k]) : (d !== undefined ? d : null)),
        setSync: (k, v) => { store[k] = clone(v); },
        removeSync: (k) => { delete store[k]; },
        get: async (k, d) => (k in store ? clone(store[k]) : (d !== undefined ? d : null)),
        set: async (k, v) => { store[k] = clone(v); },
        modifier: async (k, f, d) => { store[k] = clone(f(k in store ? clone(store[k]) : d)); }
    };
}

const COURS = { id: 'COURS_A', codeCours: '601-901-ZZ', nomCours: 'Cours fictif' };
const MIROIR = { id: 'COURS_A', codeCours: '601-901-ZZ', nomCours: 'Cours fictif', groupe: '00002', _modeCours: false, _source: 'groupe-cours', _groupeCoursId: 'GC_A2' };

function monter(store, muter) {
    const win = { addEventListener() {} };
    const document = { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, createElement: () => ({ style: {}, classList: { add() {}, remove() {} } }) };
    const base = { document, db: dbBanc(store), notifications: { succes() {}, erreur() {}, info() {}, warning() {} }, echapperHtml: (s) => String(s) };
    if (muter) {
        const src = readFileSync(path.join(racine, 'js/trimestre-v2-cours.js'), 'utf8');
        const code = muter(src);
        if (code === src) throw new Error('Témoin inerte');
        new Function('window', 'document', 'db', 'notifications', 'echapperHtml', code)(win, document, base.db, base.notifications, base.echapperHtml);
    } else {
        chargerScript('js/trimestre-v2-cours.js', base, win);
    }
    return win;
}

describe('#1063 · le Cadre modifie le cours actif : le contexte reste le groupe-cours', () => {
    it('_resyncInfoCoursSiActif garde _groupeCoursId, _source, _modeCours et groupe ; le reste vient de la fiche', () => {
        const store = { infoCours: MIROIR, groupeCoursActif: { id: 'GC_A2', coursId: 'COURS_A' } };
        const win = monter(store);
        win._resyncInfoCoursSiActif({ ...COURS, nomCours: 'Cours fictif renommé' });
        expect(store.infoCours).toEqual({ ...COURS, nomCours: 'Cours fictif renommé', _groupeCoursId: 'GC_A2', _source: 'groupe-cours', _modeCours: false, groupe: '00002' });
    });

    it('le contexte lu par modes.js reste le groupe-cours', () => {
        const store = { infoCours: MIROIR, groupeCoursActif: { id: 'GC_A2', coursId: 'COURS_A' } };
        const win = monter(store);
        win._resyncInfoCoursSiActif(COURS);
        // La fonction réelle de modes.js, extraite (le fichier entier touche le DOM au chargement).
        const modes = readFileSync(path.join(racine, 'js/modes.js'), 'utf8');
        const debut = modes.indexOf('function obtenirIdContexteActif(infoCours) {');
        const fin = modes.indexOf('\n}\n', debut) + 3;
        const lire = new Function('db', modes.slice(debut, fin) + '\nreturn obtenirIdContexteActif;')(dbBanc(store));
        expect(lire()).toBe('GC_A2');
    });

    it('un groupe-cours actif d\'un AUTRE cours : le miroir est celui du cours seul (comme avant)', () => {
        const store = { infoCours: MIROIR, groupeCoursActif: { id: 'GC_B1', coursId: 'COURS_B' } };
        const win = monter(store);
        win._resyncInfoCoursSiActif(COURS);
        expect(store.infoCours).toEqual(COURS);
    });

    it('sans groupe-cours actif (mode cours) : rien n\'est ajouté', () => {
        const store = { infoCours: { ...COURS }, groupeCoursActif: null };
        const win = monter(store);
        win._resyncInfoCoursSiActif({ ...COURS, nomCours: 'Autre' });
        expect(store.infoCours).toEqual({ ...COURS, nomCours: 'Autre' });
    });

    it('break-test : sans la règle, _groupeCoursId est perdu (rouge attendu)', () => {
        const store = { infoCours: MIROIR, groupeCoursActif: { id: 'GC_A2', coursId: 'COURS_A' } };
        const win = monter(store, (s) => s.replace("db.setSync('infoCours', _avecLeGroupeCoursActif(coursSauve, info));", "db.setSync('infoCours', coursSauve);"));
        win._resyncInfoCoursSiActif(COURS);
        expect(store.infoCours._groupeCoursId).toBeUndefined();
    });
});
