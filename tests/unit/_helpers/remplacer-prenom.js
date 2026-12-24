import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

/**
 * La VRAIE `_remplacerPrenomEntier` de js/modes.js (#948), extraite du source : le banc voit ce que l'app voit. La vue
 * des services la lit sur `window` pour masquer les noms dans les textes libres (1.290, lot A) ; sans elle, le masque
 * cache le texte entier (« … »).
 */
export function vraieRemplacerPrenomEntier() {
    const src = readFileSync(path.join(RACINE, 'js/modes.js'), 'utf8');
    const debut = src.indexOf('function _remplacerPrenomEntier(');
    const fin = src.indexOf('\n}\n', debut) + 2;
    // eslint-disable-next-line no-new-func
    return new Function(src.slice(debut, fin) + '\nreturn _remplacerPrenomEntier;')();
}
