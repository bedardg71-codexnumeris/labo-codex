import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// SENTINELLE (1.294, lot A, 24 déc. 2026) : LES MODULES S'EXÉCUTENT UNE FOIS LA BASE LISIBLE.
//
// Dans index.html, trois balises de script sont actives, pas une de plus : `version.js`, `js/db.js` et le chargeur
// (`js/demarrage-apres-la-base.js`). Toutes les autres sont inertes (`type="text/luciole"`) : le chargeur les exécute
// dans l'ordre après `db-ready`. Une balise active de plus s'exécuterait AVANT la base, hors de l'ordre des autres,
// et rouvrirait #1363 (des modules qui lisent du vide, puis écrivent par-dessus).
//
// À l'assemblage : une balise ajoutée par une autre PR rougit ici tant qu'elle n'a pas la forme inerte,
//     <script src="js/x.js?v=…" type="text/luciole"></script>
// `src` reste le premier attribut : scripts/release.mjs et les sentinelles cherchent `<script src="…?v=`.
// `node scripts/rendre-les-balises-inertes.mjs` fait cette conversion (sans toucher aux jetons ni à l'ordre).

import { rendreInertes, ACTIVES as ACTIVES_DU_SCRIPT } from '../../scripts/rendre-les-balises-inertes.mjs';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');
// Les balises citées dans un commentaire HTML ne comptent pas.
const html = lire('index.html').replace(/<!--[\s\S]*?-->/g, '');
const balises = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].map((m) => ({ attributs: m[1].trim(), corps: m[2] }));

const ACTIVES = ['version.js', 'js/db.js', 'js/demarrage-apres-la-base.js'];
const chemin = (b) => (b.attributs.match(/^src="([^"?]+)\?v=[^"]+"/) || [])[1] || null;

describe('index.html : seuls version.js, js/db.js et le chargeur ont une balise active', () => {
    it('chaque balise a un src à jeton, en premier attribut, et aucun script en ligne', () => {
        expect(balises.length).toBeGreaterThan(250);
        expect(balises.filter((b) => chemin(b) === null || b.corps.trim() !== '').map((b) => b.attributs)).toEqual([]);
    });

    it('les balises actives sont ces trois-là, dans cet ordre ; toute autre est nommée', () => {
        const actives = balises.filter((b) => !/\btype="text\/luciole"/.test(b.attributs));
        expect(actives.map(chemin)).toEqual(ACTIVES);
        // Une balise active n'a que son src : ni defer, ni async, ni module (leur moment d'exécution changerait).
        expect(actives.map((b) => b.attributs.replace(/^src="[^"]+"/, '').trim())).toEqual(['', '', '']);
    });

    it('les balises inertes ont exactement la forme attendue, et aucun fichier n\'est chargé deux fois', () => {
        const inertes = balises.filter((b) => /\btype="text\/luciole"/.test(b.attributs));
        expect(inertes.filter((b) => !/^src="[^"]+\?v=[^"]+" type="text\/luciole"$/.test(b.attributs)).map((b) => b.attributs)).toEqual([]);
        const chemins = balises.map(chemin);
        expect(chemins.filter((c, i) => chemins.indexOf(c) !== i)).toEqual([]);
        // Aucune des trois actives n'a aussi une balise inerte.
        expect(inertes.map(chemin).filter((c) => ACTIVES.includes(c))).toEqual([]);
    });

    it('version.js et js/db.js précèdent toutes les autres ; le chargeur est la dernière balise du corps', () => {
        expect(balises.slice(0, 2).map(chemin)).toEqual(ACTIVES.slice(0, 2));
        expect(chemin(balises[balises.length - 1])).toBe(ACTIVES[2]);
        expect(html).toMatch(/<script src="js\/demarrage-apres-la-base\.js\?v=[^"]+"><\/script>\s*<\/body>/);
    });

    it('le message « la base ne répond pas » est dans la page, caché, avec le texte validé', () => {
        const bloc = (html.match(/<div id="demarrageBaseMuette"[\s\S]*?<\/div>/) || [''])[0];
        expect(bloc).toMatch(/^<div id="demarrageBaseMuette" class="demarrage-base-muette" role="alert" hidden>/);
        expect(bloc).toContain('Luciole n\'arrive pas à lire tes données pour l\'instant. Rien n\'a été effacé par Luciole. '
            + 'Ferme les autres onglets où Luciole est ouverte, puis recharge la page.');
        expect(bloc).toMatch(/<button type="button" id="demarrageBaseMuetteRecharger"[^>]*>Recharger la page<\/button>/);
        // Montré avant tout module : aucun geste délégué (data-action), le chargeur branche le bouton lui-même.
        expect(bloc).not.toMatch(/data-action|onclick/);
    });
});

describe('le chargeur ne démarre jamais sans la base', () => {
    const source = lire('js/demarrage-apres-la-base.js');
    const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

    it('les modules ne partent que par auDbPret', () => {
        expect(code.match(/lancerLesModules\(\)/g) || []).toHaveLength(1);   // sa seule définition
        expect(code).toMatch(/window\.auDbPret\(lancerLesModules\)/);
        // Le délai ne fait que montrer le message.
        expect(code).toMatch(/setTimeout\(montrerMessage, DELAI_MESSAGE_MS\)/);
        expect(code).toMatch(/DELAI_MESSAGE_MS = 10000;/);
    });

    it('ni console.log, ni lecture de la base', () => {
        expect(code).not.toMatch(/console\.log|\bdb\.(get|set|remove|modifier|keys)/);
    });

    it('js/db.js annonce une ouverture qui a rejeté, le drapeau avant l\'événement', () => {
        const db = lire('js/db.js');
        const i = db.indexOf('window.dbEchec = true;');
        expect(i).toBeGreaterThan(-1);
        expect(db.indexOf("new CustomEvent('db-echec')")).toBeGreaterThan(i);
    });
});

describe('scripts/rendre-les-balises-inertes.mjs : la conversion de l\'assemblage', () => {
    it('index.html n\'a plus rien à convertir, et le script connaît les trois mêmes balises actives', () => {
        expect(ACTIVES_DU_SCRIPT).toEqual(ACTIVES);
        expect(rendreInertes(lire('index.html')).converties).toEqual([]);
    });

    it('une balise active de plus est convertie, jeton gardé ; les trois actives et les commentaires ne bougent pas', () => {
        const page = [
            '<script src="version.js?v=1"></script>',
            '<script src="js/db.js?v=2"></script>',
            '<!-- <script src="js/cite.js?v=3"></script> -->',
            '<script src="js/deja.js?v=4" type="text/luciole"></script>',
            '<script src="js/neuve.js?v=20270101a"></script> <!-- une PR partie d\'avant le chargeur -->',
            '<script src="js/demarrage-apres-la-base.js?v=5"></script>'
        ].join('\n');
        const { html: sortie, converties } = rendreInertes(page);
        expect(converties).toEqual(['js/neuve.js']);
        expect(sortie).toBe(page.replace('js/neuve.js?v=20270101a">', 'js/neuve.js?v=20270101a" type="text/luciole">'));
        expect(rendreInertes(sortie).converties).toEqual([]);
    });
});
