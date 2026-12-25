#!/usr/bin/env node
/**
 * rendre-les-balises-inertes.mjs — donne la forme inerte aux balises de script d'index.html (1.294, lot A).
 *
 * Depuis le chargeur (js/demarrage-apres-la-base.js), seules trois balises sont actives dans index.html :
 * `version.js`, `js/db.js` et le chargeur. Toutes les autres s'écrivent
 *     <script src="js/x.js?v=…" type="text/luciole"></script>
 * et le chargeur les exécute dans l'ordre, une fois la base lisible.
 *
 * À QUOI IL SERT : à l'assemblage, une PR partie d'avant le chargeur ajoute ou retouche une balise dans sa forme
 * active. Après la jonction (dans un conflit, garder la ligne de la PR, jeton compris), ce script redonne la forme
 * inerte à toute balise qui ne l'a pas. Il ne touche ni aux jetons, ni à l'ordre, ni aux balises citées dans un
 * commentaire HTML. tests/unit/sentinelle-chargeur-apres-la-base.test.js juge le résultat.
 *
 * Usage : node scripts/rendre-les-balises-inertes.mjs [--verifier] [chemin d'index.html]
 *   --verifier : n'écrit rien ; sortie 1 si une balise est à convertir, et la nomme.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ACTIVES = ['version.js', 'js/db.js', 'js/demarrage-apres-la-base.js'];

/**
 * @param {string} html
 * @returns {{html: string, converties: string[]}}
 */
export function rendreInertes(html) {
    // Les commentaires sont masqués (même longueur) pour que les positions restent celles du fichier.
    const masque = html.replace(/<!--[\s\S]*?-->/g, (c) => ' '.repeat(c.length));
    const converties = [];
    let resultat = '';
    let position = 0;
    for (const m of masque.matchAll(/<script src="([^"]+)"><\/script>/g)) {
        const chemin = m[1].split('?')[0];
        if (ACTIVES.includes(chemin)) continue;
        resultat += html.slice(position, m.index) + `<script src="${m[1]}" type="text/luciole"></script>`;
        position = m.index + m[0].length;
        converties.push(chemin);
    }
    return { html: resultat + html.slice(position), converties };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const args = process.argv.slice(2);
    const verifier = args.includes('--verifier');
    const fichier = args.find((a) => !a.startsWith('--'))
        || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'index.html');
    const { html, converties } = rendreInertes(readFileSync(fichier, 'utf8'));
    if (converties.length === 0) {
        process.stdout.write('Balises de script : toutes ont déjà la forme attendue.\n');
    } else if (verifier) {
        process.stderr.write(`Balises de script à rendre inertes (${converties.length}) :\n  ${converties.join('\n  ')}\n`);
        process.exit(1);
    } else {
        writeFileSync(fichier, html);
        process.stdout.write(`Balises de script rendues inertes (${converties.length}) :\n  ${converties.join('\n  ')}\n`);
    }
}
