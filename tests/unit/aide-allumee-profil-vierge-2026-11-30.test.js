import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

// =======================================================================
// L'AIDE DANS LES PAGES DÉMARRE ALLUMÉE CHEZ UNE PERSONNE NOUVELLE (30 nov. 2026)
// =======================================================================
// Audit des fenêtres d'aide (plans de travail/AUDIT-2026-11-30-fenetres-aide.md, premier défaut en ligne) : sur un
// profil vierge, `preferencesUtilisateur` valait `{"accompagnementActif":false}` après le premier chargement, et
// aucun « i » ne paraissait. Né le 8 août 2026 avec eda8b9060 (#414, la migration V3 réveillée) : mesuré au
// navigateur sur ce commit et sur son parent. `migrerPreferencesV3` écrit `{}` au portillon db-ready, AVANT que
// `migrerPrefAccompagnement` (accompagnement.js) ne lise ; celle-ci prenait ce `{}` pour un ancien profil et
// calculait `false`.
//
// Le banc rejoue le premier chargement dans l'ordre de index.html : preferences.js (sa migration au portillon,
// rendu immédiat comme quand la base est prête), puis accompagnement.js (sa migration et la classe du body). Le
// `db` du banc écrit dans le localStorage de la page, comme db.js le fait pour une petite clé : c'est ce qui fait
// voir le `{}` à la seconde migration. Un `db` qui garderait ses valeurs à part rendrait le défaut invisible.
//
// Break-test (30 nov. 2026) : la condition `&& porteUneAnciennePrefAide(stored)` retirée de
// migrerPrefAccompagnement → ROUGE sur le premier cas (`false` au lieu de `true`) ; rétablie → vert.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(__dirname, '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');

/** Un premier chargement, sur un stockage déjà rempli de `avant` (clé → chaîne brute). Les deux scripts posent leur
 *  migration sur DOMContentLoaded (le document est encore « loading » quand ils s'évaluent) : on l'attend. */
async function premierChargement(avant = {}) {
    const win = new JSDOM('<!doctype html><html><body></body></html>', {
        url: 'http://localhost/', runScripts: 'outside-only'
    }).window;
    Object.entries(avant).forEach(([k, v]) => win.localStorage.setItem(k, v));
    win.db = {
        getSync: (cle, defaut) => {
            const brut = win.localStorage.getItem(cle);
            if (brut === null) return defaut;
            try { return JSON.parse(brut); } catch (e) { return brut; }
        },
        setSync: (cle, valeur) => { win.localStorage.setItem(cle, JSON.stringify(valeur)); return true; },
        removeSync: (cle) => { win.localStorage.removeItem(cle); }
    };
    win.auDbPret = (fn) => fn();
    win.eval(lire('js/preferences.js'));
    win.eval(lire('js/accompagnement.js'));
    if (win.document.readyState === 'loading') {
        await new Promise((fin) => win.document.addEventListener('DOMContentLoaded', () => setTimeout(fin, 0)));
    }
    return {
        prefs: () => JSON.parse(win.localStorage.getItem('preferencesUtilisateur') || 'null'),
        actif: () => win.obtenirPreference('accompagnementActif'),
        classeDuBody: () => win.document.body.classList.contains('aide-contextuelle-active')
    };
}

describe('L’aide dans les pages au premier chargement', () => {
    it('⭐ stockage vide : l’aide est allumée, et rien n’écrit un `false` à la place du défaut', async () => {
        const page = await premierChargement();
        expect(page.actif(), 'une personne nouvelle trouve l’aide éteinte').toBe(true);
        expect(page.classeDuBody(), 'les « i » sont cachés : la classe du body manque').toBe(true);
        expect(page.prefs()?.accompagnementActif, 'un `false` né du défaut a été écrit').not.toBe(false);
    });

    it('un vrai choix « éteinte » est gardé', async () => {
        const page = await premierChargement({ preferencesUtilisateur: JSON.stringify({ accompagnementActif: false }) });
        expect(page.actif()).toBe(false);
        expect(page.classeDuBody()).toBe(false);
    });

    it('un vrai choix « allumée » est gardé, même sur un profil dont la migration n’a jamais tourné', async () => {
        const page = await premierChargement({
            preferencesUtilisateur: JSON.stringify({ accompagnementActif: true, tourGuide: false })
        });
        expect(page.actif()).toBe(true);
    });

    it('un ancien profil (avant le 20 avril 2026) garde la formule de la migration : visite guidée éteinte, aide éteinte', async () => {
        const page = await premierChargement({ preferencesUtilisateur: JSON.stringify({ tourGuide: false, modeClair: true }) });
        expect(page.actif()).toBe(false);
        expect(page.prefs().accompagnementActif).toBe(false);
    });

    it('un ancien profil où les quatre étaient actifs donne l’aide allumée', async () => {
        const page = await premierChargement({
            preferencesUtilisateur: JSON.stringify({ tourGuide: true, tooltips: true, aideContextuelle: true }),
            flechesDidactiquesActives: '1'
        });
        expect(page.actif()).toBe(true);
    });

    it('un profil déjà migré n’est pas recalculé (le drapeau tient)', async () => {
        const page = await premierChargement({
            preferencesUtilisateur: JSON.stringify({ tourGuide: false }),
            'accompagnement-pref-migration-v2': '1'
        });
        expect(page.prefs().accompagnementActif, 'la migration a tourné une seconde fois').toBeUndefined();
    });
});
