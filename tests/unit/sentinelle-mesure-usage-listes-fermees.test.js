import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// SENTINELLE DU COMPTEUR DE PAGES (1.278, 16 déc. 2026) — les listes fermées restent fermées, et à jour.
//
// LE RISQUE. js/mesure-usage.js est le seul endroit d'où quelque chose part de l'application sans un geste de
// l'enseignant·e. La promesse faite dans l'Aide (« le nom de la page que tu ouvres ou du geste que tu fais, jamais ce
// qu'elle contient ») tient par trois listes fermées. Elle casserait de deux façons : un appel qui fabrique un nom
// (une variable, une concaténation), ou un envoi fait ailleurs que dans ce fichier.
//
// CE QUI EST VERROUILLÉ ICI :
//   1. tout appel `mesurerGeste` ou `mesurerGesteSi` de js/ porte un nom ÉCRIT EN DUR, pris dans la liste ;
//   2. chacun des 26 gestes a au moins un point d'appel (un objectif déclaré dans Plausible qui ne peut jamais compter
//      se lirait « personne ne le fait ») ;
//   3. la table des pages suit l'application : chaque sous-section d'index.html, chaque écran de la vue simple et de la
//      vue du service y est (un écran neuf oublié se lirait « jamais ouvert »), et la table ne nomme rien qui n'existe pas ;
//   4. la liste des parcours suit les `ID` de js/parcours-*.js ;
//   5. aucun autre fichier de js/ n'envoie au relais ni ne nomme Plausible ; aucun script externe ; la CSP n'a pas bougé ;
//   6. netlify.toml relaie `/lc/e`, et lui seul, vers l'API d'événements.
//
// BREAK-TESTS (16 déc. 2026), arbre restauré après chacun : un appel `window.mesurerGeste?.('Élève ' + nom)` ajouté dans
// js/accueil.js → (1) rouge ; l'appel de « Synthèse CSV exportée » retiré → (2) rouge ; une ligne de PAGES retirée
// (suivi-animation, devenue labo-animation le 23 déc. 2026) → (3) rouge ; « cibles » retiré de PARCOURS → (4) rouge ; `fetch('/lc/e')` ajouté dans js/main.js → (5) rouge.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (...p) => readFileSync(path.join(racine, ...p), 'utf8');

function fichiersJs(dossier) {
    return readdirSync(dossier).flatMap((nom) => {
        const chemin = path.join(dossier, nom);
        if (statSync(chemin).isDirectory()) return fichiersJs(chemin);
        return nom.endsWith('.js') ? [chemin] : [];
    });
}
const SOURCES = fichiersJs(path.join(racine, 'js')).map((chemin) => ({ nom: path.relative(racine, chemin).split(path.sep).join('/'), texte: readFileSync(chemin, 'utf8') }));
const AUTRES = SOURCES.filter((s) => s.nom !== 'js/mesure-usage.js');

const window = {};
new Function('window', 'location', 'localStorage', 'fetch', 'document', 'console', lire('js', 'mesure-usage.js'))(
    window, { hostname: 'localhost' }, { getItem: () => null }, undefined, undefined, { warn: () => {} });
const M = window.MesureUsage;
const html = lire('index.html');

/** Les appels `mesurerGeste(…)` hors du module : le fichier et le premier argument, tel qu'écrit. */
// Deux formes : `mesurerGeste?.('Nom'…)` et `mesurerGesteSi?.(condition, 'Nom'…)`. La condition, qui ne part pas, est
// retirée ; ce qui reste doit commencer par le nom en dur.
const APPELS = AUTRES.flatMap((s) => [...s.texte.matchAll(/\bmesurerGeste(Si)?(?:\?\.)?\(([^;\n]*)/g)].map((m) => {
    const condition = m[1] ? /^[^',]+, /.exec(m[2]) : null;
    return { nom: s.nom, arg: m[1] ? (condition ? m[2].slice(condition[0].length) : '(condition illisible) ' + m[2]) : m[2] };
}));
const EN_DUR = /^'([^']+)'(?:\)|, )/;

describe('1 · tout appel porte un nom écrit en dur, pris dans la liste', () => {
    it('la sentinelle voit les appels (témoin)', () => {
        expect(APPELS.length).toBeGreaterThanOrEqual(24);
        expect(APPELS.filter((a) => a.arg.startsWith('(condition illisible)'))).toEqual([]);
    });

    it('chaque appel : une chaîne en dur, prise dans la liste', () => {
        const fautes = [];
        for (const a of APPELS) {
            const m = EN_DUR.exec(a.arg);
            if (!m || !M.GESTES.includes(m[1])) fautes.push(a.nom + ' : mesurerGeste(' + a.arg);
        }
        expect(fautes).toEqual([]);
    });

    it('le second argument, quand il y en a un, n’accompagne que les deux gestes à compter une fois par objet', () => {
        const avecCle = APPELS.filter((a) => /^'[^']+', /.test(a.arg)).map((a) => EN_DUR.exec(a.arg)[1]).sort();
        expect(avecCle).toEqual(['Copie annotée', 'Présences saisies']);
    });
});

describe('2 · chacun des 26 gestes a un point d’appel', () => {
    it('24 par `mesurerGeste`, les deux des parcours par `mesurerParcours` (js/assistance.js)', () => {
        const appeles = new Set(APPELS.map((a) => (EN_DUR.exec(a.arg) || [])[1]).filter(Boolean));
        const assistance = lire('js', 'assistance.js');
        expect(assistance).toMatch(/window\.MesureUsage\.mesurerParcours\(id, 'lance'\)/);
        expect(assistance).toMatch(/window\.MesureUsage\.mesurerParcours\(id, 'termine'\)/);
        appeles.add('Parcours lancé');
        appeles.add('Parcours terminé');
        expect([...M.GESTES].filter((g) => !appeles.has(g))).toEqual([]);
        expect(M.GESTES).toHaveLength(26);   // 31 déc. 2026 : +2, « Démarche ouverte » et « Démarche ajoutée »
    });

    it('un parcours compte au passage d’état, pas à chaque étape', () => {
        const assistance = lire('js', 'assistance.js');
        const corps = /function compterParcours\(avant, apres, id\) \{([\s\S]*?)\n    \}/.exec(assistance)[1];
        const appels = [];
        const compter = new Function('window', 'avant', 'apres', 'id', corps);
        const w = { MesureUsage: { mesurerParcours: (id, moment) => appels.push(id + ':' + moment) } };
        compter(w, 'a-faire', 'en-cours', 'classe');   // lancé
        compter(w, 'en-cours', 'en-cours', 'classe');  // une étape de plus : rien
        compter(w, 'en-cours', 'fait', 'classe');      // terminé
        compter(w, 'fait', 'fait', 'classe');          // redit : rien
        compter(w, 'fait', 'en-cours', 'classe');      // refait : lancé de nouveau
        expect(appels).toEqual(['classe:lance', 'classe:termine', 'classe:lance']);
        expect(() => compter({}, 'a-faire', 'fait', 'classe')).not.toThrow();   // sans le module (un banc), rien
        // Les deux écrivains d'état l'appellent AVANT d'écrire, avec l'état d'avant.
        expect(assistance).toMatch(/function definirEtat\(id, etatParcours, etape\) \{\n\s+compterParcours\(etatDe\(id\)\.etat, etatParcours, id\);/);
        expect(assistance).toMatch(/function definirEtatModele\(id, etatParcours, etape\) \{\n\s+compterParcours\(etatModeleDe\(id\)\.etat, etatParcours, id\);/);
    });

    it('les pages partent du lecteur d’écran de js/rapport-bug.js, et de lui seul', () => {
        expect(lire('js', 'rapport-bug.js')).toMatch(/enregistrerAction\('écran', ecran\);\n[^\n]*\n\s+window\.MesureUsage\?\.pageOuverte\(ecran\);/);
        expect(AUTRES.filter((s) => /\bpageOuverte\(/.test(s.texte)).map((s) => s.nom)).toEqual(['js/rapport-bug.js']);
    });
});

describe('3 · la table des pages suit l’application', () => {
    const cles = Object.keys(M.PAGES);

    it('vue étendue : chaque sous-section d’index.html est dans la table, et la table ne nomme que celles-là (plus l’accueil)', () => {
        const sections = [...html.matchAll(/<(?:section|div) id="section-([a-z-]+)" class="section"/g)].map((m) => m[1]);
        expect(sections).toEqual(expect.arrayContaining(['accueil', 'conception', 'calendrier', 'animation', 'suivi', 'evaluations', 'labo', 'reglages', 'aide']));
        const attendues = ['etendue|accueil'];
        for (const m of html.matchAll(/<div id="([a-z-]+)" class="sous-section"/g)) {
            const section = sections.filter((s) => m[1].startsWith(s + '-')).sort((a, b) => b.length - a.length)[0];
            expect(section, m[1]).toBeTruthy();
            attendues.push('etendue|' + section + '|' + m[1]);
        }
        expect(attendues.length).toBe(43);   // 42 sous-sections et l'accueil (27 déc. 2026 : +3, la page Labo › Animation devient quatre écrans de l'onglet Animation ; 22 déc. 2026 : +1, Conception › Skills IA ; 23 déc. 2026 : -1, Modélisation devient un outil de Labo › Animation)
        expect(cles.filter((c) => c.startsWith('etendue|')).sort()).toEqual(attendues.sort());
    });

    it('les quatre écrans allégés d’index.html', () => {
        const ecrans = [...html.matchAll(/id="section-simple-([a-z]+)" class="section section-vue-simple"/g)].map((m) => 'simple|' + m[1]);
        expect(ecrans).toHaveLength(4);   // ↻ 30 déc. 2026 : l'accueil de la vue simple est retiré (accueil unique)
        expect(cles.filter((c) => c.startsWith('simple|')).sort()).toEqual(ecrans.sort());
    });

    it('vue du service : les écrans de ECRANS_ORTHO (js/rapport-bug.js), et l’Aide ouverte depuis la vue', () => {
        const bloc = /const ECRANS_ORTHO = \{([\s\S]*?)\};/.exec(lire('js', 'rapport-bug.js'))[1];
        const mots = [...bloc.matchAll(/: '([^']+)'/g)].map((m) => 'ortho|' + m[1]);
        expect(mots.length).toBe(7);
        expect(cles.filter((c) => c.startsWith('ortho|')).sort()).toEqual([...mots, 'ortho|aide'].sort());
    });

    // 31 déc. 2026 : une démarche de l'accueil qui a son écran (une `section-demarche-…`, sans sous-section) n'était pas comptée.
    // Break-test (31 déc.) : la ligne `demarche|classe` retirée de PAGES → rouge ; l'écran lu « vue étendue › demarche-classe » → ''.
    it('les écrans des démarches d’index.html, une adresse par démarche', () => {
        const ecrans = [...html.matchAll(/id="section-demarche-([a-z]+)" class="section section-vue-simple"/g)].map((m) => 'demarche|' + m[1]);
        expect(ecrans).toHaveLength(8);
        expect(cles.filter((c) => c.startsWith('demarche|')).sort()).toEqual(ecrans.sort());
        for (const e of ecrans) expect(M.adresseDeLEcran('vue étendue › ' + e.replace('|', '-')), e).toBe(M.PAGES[e]);
        expect(M.adresseDeLEcran('vue étendue › demarche-inconnue')).toBe('');
        // L'adresse porte l'identifiant de la démarche au registre de l'accueil (js/accueil-demarches.js).
        const ids = [...lire('js', 'accueil-demarches.js').matchAll(/^            id: '([a-z-]+)',$/gm)].map((m) => m[1]);
        // 1.320 (tri des parcours) : « Automatiser tes commentaires » n'a pas d'écran à elle (elle lance un guide dans les
        // écrans de l'évaluation) : pas d'adresse, comme « Construire une note », qui a la sienne ailleurs.
        expect(ids).toHaveLength(10);
        const SANS_ECRAN = ['construire-une-note', 'automatiser-tes-commentaires'];
        expect(ecrans.map((e) => M.PAGES[e].replace('/demarche/', '')).sort()).toEqual(ids.filter((i) => SANS_ECRAN.indexOf(i) === -1).sort());
    });

    it('la table n’a pas d’autre famille', () => {
        expect(cles.filter((c) => !/^(etendue|simple|ortho|demarche)\|/.test(c))).toEqual([]);
    });
});

describe('4 · la liste des parcours suit les `ID` de js/parcours-*.js', () => {
    it('chaque parcours compté est dans la liste, et la liste ne nomme que ceux-là', () => {
        const ids = new Set();
        // Compté par l'Assistance (son état passe par `definirEtat`), ou par lui-même (le parcours du service, qui ne s'y inscrit pas).
        for (const s of SOURCES.filter((x) => /(^|\/)parcours-[a-z-]+\.js$/.test(x.nom) && /Assistance\.definirEtat|MesureUsage\?\.mesurerParcours\(ID, /.test(x.texte))) {
            const m = /^\s+var ID = '([a-z-]+)';/m.exec(s.texte);
            expect(m, s.nom).toBeTruthy();
            ids.add(m[1]);
        }
        expect([...M.PARCOURS].sort()).toEqual([...ids].sort());
    });
});

describe('5 · un seul fichier envoie, et rien ne vient d’ailleurs', () => {
    it('aucun autre fichier de js/ ne nomme le relais ni Plausible', () => {
        expect(AUTRES.filter((s) => /\/lc\/e\b|plausible\.io|api\/event/i.test(s.texte)).map((s) => s.nom)).toEqual([]);
    });

    it('le module n’a qu’un `fetch`, vers le relais ; ni cookie, ni écriture de ce qu’il compte', () => {
        const source = lire('js', 'mesure-usage.js');
        expect((source.match(/\bfetch\(/g) || []).length).toBe(1);
        expect(source).toMatch(/fetch\(RELAIS, /);
        expect(source).not.toMatch(/document\.cookie|sendBeacon|XMLHttpRequest|referrer|navigator\./);
        expect((source.match(/localStorage\.setItem\(/g) || []).length).toBe(1);   // la case, et elle seule
        expect(source).toMatch(/localStorage\.setItem\(CLE_ETEINT, 'true'\)/);
    });

    it('index.html : le module est chargé une fois, avec son jeton ; aucun script externe ; la CSP n’ouvre rien', () => {
        expect((html.match(/<script src="js\/mesure-usage\.js\?v=[0-9a-z]+" type="text\/luciole"><\/script>/g) || []).length).toBe(1);
        expect(html.indexOf('js/mesure-usage.js')).toBeLessThan(html.indexOf('js/rapport-bug.js'));
        expect(html).not.toMatch(/<script[^>]+src="https?:/);
        const csp = /<meta http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(html)[1];
        expect(csp).not.toMatch(/connect-src|plausible/);
        expect(csp).toMatch(/^default-src 'self'; script-src 'self' 'sha256-/);
    });
});

describe('6 · netlify.toml relaie /lc/e, et lui seul', () => {
    const toml = lire('netlify.toml');

    it('une réécriture 200 (pas une redirection) vers l’API d’événements de Plausible', () => {
        expect(toml).toMatch(/\[\[redirects\]\]\n  from = "\/lc\/e"\n  to = "https:\/\/plausible\.io\/api\/event"\n  status = 200\n  force = true\n/);
        expect((toml.match(/plausible\.io/g) || []).filter(Boolean).length).toBe(1);
        expect((toml.match(/status = 200/g) || []).length).toBe(1);
    });

    it('le chemin évite les mots que visent les bloqueurs', () => {
        expect(M.RELAIS).toBe('/lc/e');
        expect(M.RELAIS).not.toMatch(/analytics|stats|plausible|event/i);
    });
});
