/**
 * SENTINELLE — les icônes « i » de la Conception qui désignent une clé du CATALOGUE.
 *
 * Relecture de Cowork du 17 oct. 2026 (VERDICT-RELECTURE-2026-10-17-apporter-mon-materiel-6-et-5b.md, C3) :
 * `gererClicPrimo` (accompagnement.js) ne cherchait que `document.getElementById(data-target)`. Six
 * cibles (`grille-type-critere-detail`, `grille-niveau-solo`, `echelle-valeur-ponctuelle`,
 * `echelle-plage-notes`, `retroaction-grille-descriptive`, `categories-selection-obligatoires`) ne
 * sont l'identifiant d'aucun élément : ce sont des clés de accompagnement-contenu-popup.js. Dix
 * icônes n'ouvraient rien. Repli : la clé au catalogue → `afficherAideContextuelle(clé)`.
 *
 * Le VRAI module et le VRAI catalogue, dans une fenêtre jsdom ; un vrai clic.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');

// ↻ Lot « points i » (2 déc. 2026) : les six clés sont parties, fiches et icônes (quatre devenues des infobulles :
// `cn-grille-solo`, `cn-echelle-plage`, `cn-echelle-valeur-ponctuelle`, `cn-cartouche-matrice`). Plus aucune icône
// « primo-aide » ne désigne une clé du catalogue : le banc tient maintenant CELA, sur le code réel, et que le chemin
// ordinaire (un élément présent) est inchangé. Break-test (3 déc. 2026) : une icône `data-target="conception-materiel"`
// ajoutée aux sources lues → rouge.
let win;
beforeEach(() => {
    const dom = new JSDOM('<!doctype html><html><body>' +
        '<div id="une-note"><p>Note locale.</p></div><span class="primo-aide" data-target="une-note">i</span>' +
        '<span class="primo-aide" data-target="ni-element-ni-cle">i</span></body></html>', { runScripts: 'outside-only' });
    win = dom.window;
    win.console.warn = () => {};
    win.eval(lire('js/accompagnement.js'));
    win.eval(lire('js/accompagnement-contenu-popup.js'));
});

const cliquer = (cible) => win.document.querySelector('.primo-aide[data-target="' + cible + '"]')
    .dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
const modale = () => win.document.querySelector('.aide-contextuelle-modal.active');

describe('C3 — les icônes « i » de type primo-aide visent un élément de la page', () => {
    it('plus aucune icône « primo-aide » ne désigne une clé du catalogue : chacune vise un élément de la page', () => {
        const html = lire('index.html');
        const sources = [html].concat(readdirSync(path.join(racine, 'js')).filter((f) => f.endsWith('.js')).map((f) => lire('js/' + f))).join('\n');
        const cibles = [...new Set([...sources.matchAll(/class="primo-aide" data-target="([a-z0-9-]+)"/g)].map((m) => m[1]))];
        // ↻ 8 déc. 2026 : les « i » statiques tranchés par Grégoire sont partis ; il en reste un (Suivi, besoins d'intervention).
        expect(cibles.length, 'des icônes doivent être trouvées, sinon cet essai ne prouve rien').toBeGreaterThan(0);
        const catalogue = Object.keys(win.accompagnement.catalogue).filter((k) => win.accompagnement.catalogue[k].popup);
        expect(catalogue.length).toBeGreaterThan(0);
        expect(cibles.filter((c) => catalogue.includes(c)), 'icônes qui visent une fiche du catalogue').toEqual([]);
        expect(cibles.filter((c) => !sources.includes('id="' + c + '"')), 'icônes sans élément de ce nom').toEqual([]);
    });

    it('le reste est inchangé : un élément présent ouvre la popup Primo ; ni élément ni clé n’ouvre rien', () => {
        cliquer('une-note');
        expect(win.document.querySelector('#primo-popup.active .primo-popup-body').textContent).toContain('Note locale.');
        expect(modale()).toBeNull();
        win.fermerPopupPrimo();
        cliquer('ni-element-ni-cle');
        expect(modale()).toBeNull();
        expect(win.document.querySelector('#primo-popup.active')).toBeNull();
    });
});
