/**
 * BANC (1er déc. 2026) — RETOUCHES DE LA 1.262 (mise à jour du 3 décembre).
 *
 * Rapport : plans de travail/RAPPORT-2026-12-01-retouches-1.262.md. Le chemin à l'écran, dans la vraie page :
 * tests/integration/retouches-1262-2026-12-01.spec.js.
 *
 *   R1  « Hybride (démo) » s'ouvrait sans son type : le pack ne le range que sous `configuration.type`, et la fiche ne
 *       le lisait qu'au premier niveau (`pratique.type`). Le pack n'est pas touché (un fichier à jeton de build ne change
 *       pas sans release, sentinelle #825 ; et une démo déjà entrée garde la forme de son pack, quoi qu'on y change).
 *       R1.a les trois pratiques du pack, telles qu'il les range, se lisent avec leur type ;
 *       R1.b la lecture de la fiche suit l'ordre du moteur (`type`, puis `configuration.type`).
 *   R2  après « Dupliquer pour créer ma pratique », la copie est dans le menu « Pratique ouverte », sans recharger : le
 *       rafraîchissement redessine CE menu (il visait l'ancienne barre latérale, absente de la page).
 *   R3  la case « Notes finalisées » s'appelle « Notes finales » : les mots affichés seulement ; la clé de stockage
 *       (`configuration.notesFinales`), l'id du champ, la clé du glossaire et celle du Comparateur ne changent pas.
 *
 * Données fictives. BREAK-TEST : journal en fin de fichier.
 */
import { describe, it, expect } from 'vitest';
import { JSDOM } from 'jsdom';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');
const clone = (x) => JSON.parse(JSON.stringify(x));

/** La lecture de la fiche, prise dans le vrai fichier (elle n'est pas exportée : la fiche seule la lit). */
function lecteurDeLaFiche() {
    const source = lire('js/pratiques-gestion.js');
    const debut = source.indexOf('function typeEnregistreDeLaPratique(pratique) {');
    return new Function(source.substring(debut, source.indexOf('\n}\n', debut) + 2) + '\nreturn typeEnregistreDeLaPratique;')();
}

function pack() {
    const w = {};
    new Function('window', lire('js/pack-demo-10.js'))(w);
    return w.PACK_DEMARRAGE;
}

/** pratiques-gestion.js, réel, sur un magasin témoin. `capture` reçoit ce que la fiche passe à la duplication. */
function monterGestion(store, capture) {
    const dom = new JSDOM('<!doctype html><html><body><div id="selectionPratiques"></div>'
        + '<div id="conteneurEditionPratique" class="u-hide"></div></body></html>');
    const db = {
        getSync: (k, d) => (k in store ? clone(store[k]) : (d !== undefined ? d : null)),
        setSync: (k, v) => { store[k] = clone(v); }, get: async () => null, set: async () => {}, modifier: async () => undefined
    };
    const BibliothequeUI = {
        obtenirAuteurActif: () => 'banc', filtrerParModeDemo: (l) => l, filtrerParMaquette: (l) => l, repertoires: { rendre() {} },
        dupliquerEtEditerItem: async (d) => { capture.d = d; }
    };
    const commun = { db, cle: (k) => 'demo_' + k, document: dom.window.document, echapperHtml: (t) => String(t == null ? '' : t),
        notifications: { succes() {}, erreur() {}, info() {}, avertissement() {}, warning() {} }, BibliothequeUI,
        alert() {}, confirm: () => true, genererIdUnique: (p) => (p || '') + 'X', obtenirIdPratiqueActive: () => 'demo-std-litt' };
    return { G: chargerScript('js/pratiques-gestion.js', commun), document: dom.window.document };
}

/* ================================================================ R1 — le type */
describe('R1.a · les trois pratiques du pack, telles qu\'il les range, se lisent avec leur type', () => {
    const pratiques = pack().pratiquesConfigurables.concat([pack().groupeParStandards.pratique]);
    const typeEnregistreDeLaPratique = lecteurDeLaFiche();

    it('la forme du pack : deux pratiques sans `type` au premier niveau (celle qui vit dans les démos déjà entrées)', () => {
        expect(pratiques.map(p => [p.id, p.type, p.configuration.type])).toEqual([
            ['demo-std-litt', undefined, 'standards'],
            ['demo-spe-litt', undefined, 'specifications'],
            ['demo-cib-litt', 'cibles', 'cibles']
        ]);
    });

    it('la fiche lit le type des trois', () => {
        expect(pratiques.map(p => [p.id, typeEnregistreDeLaPratique(p)])).toEqual([
            ['demo-std-litt', 'standards'], ['demo-spe-litt', 'specifications'], ['demo-cib-litt', 'cibles']
        ]);
    });

    it('« Hybride (démo) » : sa configuration n\'a pas bougé (« 6 meilleures », minimum 7, notes finales cochées)', () => {
        const std = pratiques.find(p => p.id === 'demo-std-litt');
        expect(std.configuration.portfolio).toEqual({ nombreARetenir: 6, minimumCompletion: 7, methodeSelection: 'meilleurs',
            reglesConformite: { actif: false } });
        expect(std.configuration.notesFinales).toBe(true);
    });
});

describe('R1.b · LECTURE : la fiche lit le type là où le moteur le lit', () => {
    const G = { typeEnregistreDeLaPratique: lecteurDeLaFiche() };

    it('`type` d\'abord, puis `configuration.type` ; rien : chaîne vide', () => {
        expect(G.typeEnregistreDeLaPratique({ type: 'standards', configuration: { type: 'standards' } })).toBe('standards');
        // La démo, et la copie qui en a été faite : le type sous `configuration` seulement.
        expect(G.typeEnregistreDeLaPratique({ configuration: { type: 'standards' } })).toBe('standards');
        expect(G.typeEnregistreDeLaPratique({ configuration: { type: 'specifications' } })).toBe('specifications');
        // Le premier niveau l'emporte (l'ordre de `PratiqueConfigurable._typeFamille`).
        expect(G.typeEnregistreDeLaPratique({ type: 'sommative', configuration: { type: 'standards' } })).toBe('sommative');
        expect(G.typeEnregistreDeLaPratique({ configuration: {} })).toBe('');
        expect(G.typeEnregistreDeLaPratique(null)).toBe('');
    });

    it('le même ordre que le moteur (`PratiqueConfigurable._typeFamille`)', () => {
        expect(lire('js/pratiques/pratique-configurable.js'))
            .toContain('_typeFamille() { return this.config.type || this.config.configuration?.type; }');
    });

    it('la fiche ne lit plus `pratique.type` seul pour poser le menu, ses sections et le verrou « Par standards »', () => {
        const source = lire('js/pratiques-gestion.js');
        const debut = source.indexOf('function remplirFormulairePratique(pratique) {');
        const corps = source.substring(debut, source.indexOf('\n}\n', debut));
        expect(corps).toContain('const typeLu = typeEnregistreDeLaPratique(pratique);');
        expect(corps).not.toMatch(/normaliserIdPratique\(pratique\.type\)|afficher\w+Mat\(pratique\.type\)/);
        const verrou = source.substring(source.indexOf('function estParStandardsMat(pratique) {'));
        expect(verrou.substring(0, verrou.indexOf('\n}\n'))).toContain('typeEnregistreDeLaPratique(pratique)');
    });
});

/* ================================================================ R2 — le menu après la duplication */
describe('R2 · après « Dupliquer pour créer ma pratique », la copie est dans le menu « Pratique ouverte »', () => {
    it('le rafraîchissement de la duplication redessine le menu, avec la copie parmi ses options', async () => {
        const copie = { id: 'pratique_X', nom: 'Hybride (démo) (copie)', type: 'standards', configuration: { type: 'standards' } };
        const store = { demo_pratiquesConfigurables: pack().pratiquesConfigurables.concat([copie]) };
        const capture = {};
        const { G, document } = monterGestion(store, capture);
        await G.dupliquerEtEditerPratique('demo-std-litt');
        expect(typeof capture.d.rafraichirListe).toBe('function');
        expect(document.getElementById('menuPratiques'), 'aucun menu avant le rafraîchissement').toBeNull();
        await capture.d.rafraichirListe();
        const menu = document.getElementById('menuPratiques');
        expect(menu, 'le menu « Pratique ouverte » est dessiné').not.toBeNull();
        expect([...menu.options].map(o => [o.value, o.textContent.trim()])).toContainEqual(['pratique_X', 'Hybride (démo) (copie)']);
    });
});

/* ================================================================ R3 — « Notes finales » */
describe('R3 · la case « Notes finalisées » s\'appelle « Notes finales » (le mot affiché seulement)', () => {
    const html = lire('index.html');

    it('la fiche de la pratique : la case, son id et sa clé inchangés', () => {
        expect(html).toMatch(/<input type="checkbox" id="mat-notes-finales" data-on-change="sauvegarderConfigPratiqueMat">\s*<span class="u-texte-gras">Notes finales<\/span>/);
        expect(lire('js/pratiques-gestion.js')).toContain("setCheckbox('mat-notes-finales', pratique.configuration?.notesFinales === true);");
    });

    it('l\'Aide, le glossaire, le Comparateur, le tableau des cibles, la vue simple, le profil : « Notes finales »', () => {
        expect(html).toContain('Quand «&nbsp;Notes finales&nbsp;» est cochée, une cible sans donnée compte pour 0&nbsp;%.');
        expect(html).toContain('puis vaut 0 une fois «&nbsp;Notes finales&nbsp;» cochée.');
        expect(lire('js/accompagnement-contenu-terme.js')).toMatch(/'notes-finalisees': \{\s*cle: 'notes-finalisees',\s*terme: 'Notes finales',/);
        expect(lire('js/pratiques/construction-attributs.js')).toContain("out.push(_row('notesFinalisees', 'Notes finales',");
        expect(lire('js/tableau-cibles.js')).toContain("'Note : la moyenne pondérée des niveaux retenus. Notes finales : une cible sans donnée compte pour 0\\u00a0%.'");
        expect(lire('js/vue-simple.js')).toContain("noteCiblesFinales: 'Notes finales (vue détaillée) : une cible sans niveau compte pour 0\\u00a0%.'");
        expect(lire('js/profil-cibles.js')).toContain("à l’arrêt des notes (« Notes finales »)");
        expect(lire('js/profil-cibles.js')).toContain("zeroArret: '0\\u00a0% (sans donnée, notes finales)'");
    });

    it('plus aucun « Notes finalisées » dans ce que l\'application affiche (les Nouvelles d\'une version passée exceptées)', () => {
        const fichiers = ['index.html', 'js/accompagnement-contenu-terme.js', 'js/accompagnement-contenu-popup.js',
            'js/accompagnement-contenu-hover.js', 'js/guides-pedagogiques.js', 'js/pratiques/construction-attributs.js',
            'js/tableau-cibles.js', 'js/vue-simple.js', 'js/profil-cibles.js', 'js/pratiques-gestion.js'];
        for (const f of fichiers) expect([f, /notes finalisées/i.test(lire(f))]).toEqual([f, false]);
        // Les Nouvelles de la version qui a livré la case gardent son nom d'alors (mandat : ni bump ni Nouvelles), et un
        // commentaire du pack de la démo (un fichier à jeton de build : il ne change pas sans release, sentinelle #825).
        expect(lire('js/changelog-data.js')).toContain('tant que «&nbsp;Notes finalisées&nbsp;» n’est pas cochée');
        expect(lire('js/pack-demo-10.js')).toContain('ni « Notes finalisées », ni cible terminale');
    });
});

/*
 * BREAK-TEST (1er déc. 2026, fait avant le commit) :
 *   · R1 — `typeEnregistreDeLaPratique` réduit à `pratique.type || ''` → 2 rouges (R1.a : les deux pratiques du pack
 *     rendent '' ; R1.b : la démo rend '') ; remis → vert.
 *   · R2 — `rafraichirListe` rendu à `afficherListePratiquesSidebar` → rouge (le menu reste à null) ; remis → vert.
 *   · R3 — le libellé de la case remis à « Notes finalisées » dans index.html → rouge (deux essais) ; remis → vert.
 */
