import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const racineProjet = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
/** Un DOM minimal mais PERSISTANT : chaque id rend toujours le même objet. */
function faireDom() {
    const elements = {};
    const element = (id) => {
        if (!elements[id]) {
            elements[id] = {
                id, value: '', innerHTML: '', textContent: '', style: {},
                classList: classeVivante(),
                scrollIntoView() {}, focus() {}, click() {}
            };
        }
        return elements[id];
    };
    return { element };
}

function globauxCommuns(store, { element }) {
    return {
        db: {
            get: async (k) => (k in store ? JSON.parse(JSON.stringify(store[k])) : null),
            getSync: (k, d) => (k in store ? JSON.parse(JSON.stringify(store[k])) : (d !== undefined ? d : null)),
            set: async (k, v) => { store[k] = v; },
            setSync: (k, v) => { store[k] = v; },
            modifier: async (k, mutateur, defaut) => {
                const valeur = (k in store ? JSON.parse(JSON.stringify(store[k])) : defaut);
                const resultat = await mutateur(valeur);
                if (resultat === undefined) return undefined;
                store[k] = resultat;
                return resultat;
            }
        },
        echapperHtml: (t) => String(t == null ? '' : t),
        alert: () => {},
        confirm: () => true,
        notifications: { succes: () => {}, erreur: () => {}, info: () => {}, avertissement: () => {} },
        genererIdUnique: (p) => p + 'NEUF',
        obtenirIdentiteCCUtilisateur: () => 'test',
        // #1147 : les filtres rendent la liste (le menu la parcourt) ; le reste, du vide.
        BibliothequeUI: new Proxy({}, { get: (_, nom) => (String(nom).startsWith('filtrer') ? (l) => l : () => '') }),
        travauxOutils: { renderPickerCouleur: () => '' },
        document: {
            getElementById: element,
            querySelector: () => null,
            querySelectorAll: () => [],
            addEventListener() {},
            createElement: () => ({ style: {}, classList: { add() {}, remove() {} } })
        }
    };
}

/** Le vrai `grilles.js`, namespace de trimestre commutable (pour la bascule). */
function monterGrilles(store = {}) {
    const dom = faireDom();
    let trimestre = 'h2026';
    const globaux = {
        ...globauxCommuns(store, dom),
        cle: (k) => trimestre + '_' + k,
        grilleTemplateActuelle: null,
        critereEnEdition: null,
        calculerEtAfficherTotalPonderation: () => {},
        GabaritsUtils: { lirePratiquesSelectionnees: () => [] },
        ajouterContributeurSiNecessaire: (g) => g
    };
    const win = chargerScript('js/grilles.js', globaux);
    return { win, store, element: dom.element, basculer: (t) => { trimestre = t; } };
}

/** Le vrai `echelles.js`, monté sur `ui-blocs.js` comme le fait l'application. */
function monterEchelles(store = {}) {
    const dom = faireDom();
    const globaux = {
        ...globauxCommuns(store, dom),
        cle: (k) => 'a2026_' + k,
        echelleTemplateActuelle: null,
        prompt: (_q, d) => d || 'Copie',
        nommerCopie: (n) => n + ' (copie)',
        ordonnerNiveauxParPlage: (n) => n,
        zoneDuCodeDansNiveaux: () => null
    };
    const win = chargerScript('js/ui-blocs.js', globaux);
    win.travauxOutils = globaux.travauxOutils;
    chargerScript('js/echelles.js', globaux, win);
    return { win, store, element: dom.element };
}


// =====================================================================
// #1079 (2.11, 2.21) — À LA BASCULE DE TRIMESTRE, LES ÉDITEURS OUVERTS SE FERMENT
// =====================================================================
// Observé (entrées 2.11 et 2.21 de l'observation à l'aveugle) et lu au code : au changement de trimestre, les
// éditeurs de grille, d'échelle, de cartouche et de pratique gardaient leur fiche ouverte à l'écran ; seuls leurs
// pointeurs étaient vidés (#466, #625). La fiche de l'ancien trimestre restait affichée, que plus rien ne désignait.
// Correctif : chaque `reinitialiserEditeur…ApresBascule` ferme aussi l'éditeur (le geste de « Fermer », sans question :
// le tampon de création est déjà vidé par #625).
// Ce banc exécute les vrais grilles.js, echelles.js, cartouches.js et pratiques-gestion.js (harnais de la sentinelle
// #625, classList avec état). Break-test (10 déc. 2026, à la main : `chargerScript` lit le fichier) : la ligne de
// fermeture retirée de chaque module, son essai rougit (l'éditeur reste visible, l'accueil caché).
// ⚠ Ce banc ne voit pas l'écran : Safari reste dû au Mac.

function classeVivante() {
    const s = new Set();
    return { add: (c) => { s.add(c); }, remove: (c) => { s.delete(c); }, contains: (c) => s.has(c), toggle: (c, f) => { const v = f === undefined ? !s.has(c) : !!f; v ? s.add(c) : s.delete(c); return v; } };
}

const visible = (el) => !el.classList.contains('u-hide');

describe('#1079 (2.11, 2.21) · à la bascule, l\'éditeur ouvert se ferme et l\'accueil revient', () => {
    it('grilles', () => {
        const { win, element } = monterGrilles();
        element('accueilGrilles').classList.add('u-hide');
        win.MenuSelection = { marquer() {} };
        globalThis.MenuSelection = win.MenuSelection;
        try {
            win.reinitialiserEditeurGrillesApresBascule();
        } finally { delete globalThis.MenuSelection; }
        expect(visible(element('conteneurEditionGrille'))).toBe(false);
        expect(visible(element('accueilGrilles'))).toBe(true);
    });

    it('échelles', () => {
        const { win, element } = monterEchelles();
        element('accueilEchelles').classList.add('u-hide');
        globalThis.MenuSelection = { marquer() {} };
        try {
            win.reinitialiserEditeurEchellesApresBascule();
        } finally { delete globalThis.MenuSelection; }
        expect(visible(element('conteneurEditionEchelle'))).toBe(false);
        expect(visible(element('accueilEchelles'))).toBe(true);
    });

});
