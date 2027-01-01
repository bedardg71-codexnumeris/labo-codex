/**
 * tranche.js — découper un fichier source entre deux marqueurs, en REFUSANT
 * de rendre une tranche vide (#858, règle 10 du PROTOCOLE).
 *
 * POURQUOI CE HELPER EXISTE (13 septembre 2026).
 * Un banc qui cherche une ABSENCE dans une tranche (`not.toContain`,
 * `not.toMatch`) est vrai par construction si la tranche est vide. L'idiome qui
 * la produisait passait un `indexOf` tel quel à `slice` : un marqueur disparu
 * rend −1, la tranche devient vide — ou inversée quand la fin est trouvée AVANT
 * le début — et le banc reste VERT. C'est la seule famille de défauts qui ne
 * peut pas se signaler, et le marqueur est justement ce qu'un refactor déplace.
 *
 * Ici, un marqueur introuvable JETTE en le nommant, et la fin se cherche APRÈS
 * le début : une tranche ne peut être ni vide ni inversée. Les découpes qui
 * s'en passent encore sont comptées par `sentinelle-858-decoupe-qui-refuse`,
 * dont le compte ne peut que descendre.
 */

const apercu = (m) => JSON.stringify(m.length > 60 ? m.substring(0, 57) + '…' : m);

/**
 * Position d'un marqueur dans la source ; jette s'il est absent.
 *
 * @param {string} source
 * @param {string} marqueur
 * @param {number} [depuis=0] - position où commencer la recherche
 * @returns {number}
 */
export function position(source, marqueur, depuis = 0) {
    const i = source.indexOf(marqueur, depuis);
    if (i === -1) {
        throw new Error('marqueur introuvable : ' + apercu(marqueur)
            + (depuis ? ' (cherché à partir du caractère ' + depuis + ')' : '')
            + ' — le code découpé a changé : ce banc ne mesure plus rien tant qu\'il n\'est pas réancré.');
    }
    return i;
}

/**
 * La tranche de `source` qui commence au marqueur `debut` (inclus) et s'arrête :
 *  - au premier `fin` trouvé APRÈS lui (exclu), si `fin` est une chaîne ;
 *  - `fin` caractères plus loin, si `fin` est un nombre ;
 *  - à la fin de la source, si `fin` est omis.
 * Jette si un marqueur manque, ou si la tranche compte moins de `longueurMin`
 * caractères.
 *
 * @param {string} source
 * @param {string} debut
 * @param {string|number} [fin]
 * @param {{longueurMin?: number}} [options]
 * @returns {string}
 */
export function tranche(source, debut, fin, { longueurMin = 1 } = {}) {
    const i = position(source, debut);
    let j;
    if (fin === undefined) j = source.length;
    else if (typeof fin === 'number') j = i + fin;
    else j = position(source, fin, i + debut.length);
    const t = source.substring(i, j);
    if (t.length < longueurMin) {
        throw new Error('tranche trop courte (' + t.length + ' < ' + longueurMin + ') à partir de ' + apercu(debut)
            + (typeof fin === 'string' ? ', jusqu\'à ' + apercu(fin) : '') + '.');
    }
    return t;
}

/**
 * #616, lot 23 (12 oct. 2026) — « B suit A, dans la même fonction » : la forme juste de ce que
 * `/A[\s\S]{0,N}B/` approchait par une DISTANCE en caractères (un commentaire ajouté la faisait
 * rougir sans que rien ne change ; un retrait ailleurs pouvait la faire verdir sur un code cassé).
 * Les commentaires sont blanchis ; pour CHAQUE occurrence de A, la portée est le corps de la
 * fonction qui la contient (`function …(…) {` ou `=> {`, sinon le fichier) ; vrai si les marqueurs
 * suivants y paraissent dans l'ordre. Chaque marqueur est une chaîne ou une RegExp.
 */
export function suitDansLaFonction(source, ...marqueurs) {
    const s = source.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
        .replace(/(^|[^:\\'"`])(\/\/[^\n]*)/g, (m, a, b) => a + ' '.repeat(b.length));
    const chercher = (m, depuis, fin) => {
        if (typeof m === 'string') { const i = s.indexOf(m, depuis); return i >= 0 && i < fin ? [i, i + m.length] : null; }
        const re = new RegExp(m.source, m.flags.includes('g') ? m.flags : m.flags + 'g');
        re.lastIndex = depuis;
        const r = re.exec(s);
        return r && r.index < fin ? [r.index, r.index + r[0].length] : null;
    };
    const corpsEnglobant = (i) => {
        let prof = 0;
        for (let j = i; j >= 0; j--) {
            if (s[j] === '}') prof++;
            else if (s[j] === '{') {
                if (prof > 0) { prof--; continue; }
                if (/(?:function\b[^{};]*\)|=>)\s*$/.test(s.slice(Math.max(0, j - 300), j))) {
                    let p = 0;
                    for (let k = j; k < s.length; k++) {
                        if (s[k] === '{') p++;
                        else if (s[k] === '}' && --p === 0) return k;
                    }
                    return s.length;
                }
            }
        }
        return s.length;
    };
    for (let depart = 0; ;) {
        const a = chercher(marqueurs[0], depart, s.length);
        if (!a) return false;
        const fin = corpsEnglobant(a[0]);
        let pos = a[1], ok = true;
        for (const m of marqueurs.slice(1)) {
            const r = chercher(m, pos, fin);
            if (!r) { ok = false; break; }
            pos = r[1];
        }
        if (ok) return true;
        depart = a[0] + 1;
    }
}

// =====================================================================
// #616, lot du 1er janv. 2027 — les formes justes des bornes qui restaient
// =====================================================================
// `suitDansLaFonction` réglait « B suit A dans la même fonction ». Restaient les bornes qui
// approchaient AUTRE CHOSE par une distance : « dans ce bloc », « dans cet appel », « dans cet
// élément HTML », « sous cette clé YAML ». Chacune a ici sa découpe, qui suit la STRUCTURE du
// texte lu : un commentaire ajouté, une ligne insérée, un attribut de plus n'y changent rien, et
// ce qui sort du bloc n'y est plus compté. Un marqueur introuvable JETTE (règle de ce fichier).

/** Les commentaires JS remplacés par des espaces : les positions et les lignes sont gardées. */
export function blanchirCommentaires(source) {
    return source.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
        .replace(/(^|[^:\\'"`])(\/\/[^\n]*)/g, (m, a, b) => a + ' '.repeat(b.length));
}

const FERMANT = { '{': '}', '(': ')', '[': ']' };

function occurrences(s, marqueur) {
    const r = [];
    if (typeof marqueur === 'string') {
        for (let i = s.indexOf(marqueur); i !== -1; i = s.indexOf(marqueur, i + 1)) r.push([i, i + marqueur.length]);
        return r;
    }
    const re = new RegExp(marqueur.source, marqueur.flags.includes('g') ? marqueur.flags : marqueur.flags + 'g');
    for (let m = re.exec(s); m; m = re.exec(s)) {
        r.push([m.index, m.index + m[0].length]);
        if (m[0].length === 0) re.lastIndex++;
    }
    return r;
}

const nommer = (marqueur) => (typeof marqueur === 'string' ? apercu(marqueur) : String(marqueur));

function exiger(liste, marqueur, quoi) {
    if (liste.length === 0) {
        throw new Error(quoi + ' introuvable : ' + nommer(marqueur)
            + ' — le code découpé a changé : ce banc ne mesure plus rien tant qu\'il n\'est pas réancré.');
    }
    return liste;
}

/**
 * Pour CHAQUE occurrence de `marqueur` (chaîne ou RegExp), le texte qui va du marqueur jusqu'à la
 * fermeture du premier `ouvrant` (`{`, `(` ou `[`) rencontré à partir du DÉBUT du marqueur —
 * lequel peut donc porter son ouvrant (`'appel({'` avec `'('` rend tout l'appel). Commentaires
 * blanchis. Jette si le marqueur est absent. Un ouvrant jamais refermé rend jusqu'à la fin.
 * ⚠ Les accolades écrites dans une chaîne ou une expression régulière du code lu sont comptées
 * comme les autres : vérifier la découpe si le bloc visé en contient.
 */
export function blocsEquilibres(source, marqueur, ouvrant = '{') {
    const s = blanchirCommentaires(source);
    const fermant = FERMANT[ouvrant];
    const blocs = [];
    for (const [debut] of exiger(occurrences(s, marqueur), marqueur, 'marqueur')) {
        const i = s.indexOf(ouvrant, debut);
        if (i === -1) continue;
        let p = 0, k = i;
        for (; k < s.length; k++) {
            if (s[k] === ouvrant) p++;
            else if (s[k] === fermant && --p === 0) break;
        }
        blocs.push(s.substring(debut, Math.min(k + 1, s.length)));
    }
    return exiger(blocs, marqueur, 'bloc ouvert par ' + apercu(ouvrant) + ' après le marqueur');
}

/**
 * L'INSTRUCTION qui commence à la première occurrence de `marqueur` : du marqueur jusqu'au premier
 * `;` rencontré hors de toute parenthèse, accolade ou crochet (lui compris). Commentaires blanchis.
 */
export function instruction(source, marqueur) {
    const s = blanchirCommentaires(source);
    const [debut] = exiger(occurrences(s, marqueur), marqueur, 'marqueur')[0];
    let p = 0, k = debut;
    for (; k < s.length; k++) {
        if ('({['.includes(s[k])) p++;
        else if (')}]'.includes(s[k])) p--;
        else if (s[k] === ';' && p <= 0) break;
    }
    return s.substring(debut, Math.min(k + 1, s.length));
}

/** Le premier des `blocsEquilibres`. */
export function blocEquilibre(source, marqueur, ouvrant = '{') {
    return blocsEquilibres(source, marqueur, ouvrant)[0];
}

/**
 * Le plus petit bloc `ouvrant … fermant` qui CONTIENT la première occurrence de `marqueur`
 * (l'objet littéral où vit une propriété, par exemple). Commentaires blanchis ; jette si le
 * marqueur est absent ou s'il n'est dans aucun bloc.
 */
export function blocEnglobant(source, marqueur, ouvrant = '{') {
    const s = blanchirCommentaires(source);
    const fermant = FERMANT[ouvrant];
    const [debut] = exiger(occurrences(s, marqueur), marqueur, 'marqueur')[0];
    let prof = 0, i = debut - 1;
    for (; i >= 0; i--) {
        if (s[i] === fermant) prof++;
        else if (s[i] === ouvrant) { if (prof === 0) break; prof--; }
    }
    if (i < 0) throw new Error('le marqueur ' + nommer(marqueur) + ' n\'est dans aucun bloc ' + apercu(ouvrant + '…' + fermant) + '.');
    let p = 0, k = i;
    for (; k < s.length; k++) {
        if (s[k] === ouvrant) p++;
        else if (s[k] === fermant && --p === 0) break;
    }
    return s.substring(i, Math.min(k + 1, s.length));
}

const BALISES_VIDES = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

/**
 * Les éléments HTML dont la BALISE OUVRANTE satisfait `critere` (chaîne contenue, ou RegExp
 * essayée sur la balise `<… >` entière), chacun rendu en entier : de sa balise ouvrante à sa
 * balise fermante, enfants compris. `ancetre: n` rend à la place l'ancêtre de rang n (1 = le
 * parent) — pour un `<input>`, qui n'a pas de contenu. Commentaires HTML blanchis ; le contenu des
 * `<script>` et `<style>` n'est pas lu comme du balisage. Jette si aucune balise ne répond.
 */
export function elementsHtml(html, critere, { ancetre = 0 } = {}) {
    const s = html.replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ' '));
    const re = /<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g;
    const repond = (balise) => (typeof critere === 'string' ? balise.includes(critere) : new RegExp(critere.source, critere.flags.replace('g', '')).test(balise));
    const minuscules = s.toLowerCase();   // une seule fois : index.html porte des centaines de <script>
    const pile = [];
    const trouves = [];
    const clore = (e, fin) => { for (let n = 0; n < e.voulu; n++) trouves.push([e.debut, fin]); };
    for (let m = re.exec(s); m; m = re.exec(s)) {
        const nom = m[2].toLowerCase();
        const finBalise = m.index + m[0].length;
        if (m[1]) {
            let i = pile.length - 1;
            while (i >= 0 && pile[i].nom !== nom) i--;
            if (i < 0) continue;   // fermeture orpheline
            while (pile.length > i + 1) clore(pile.pop(), m.index);   // fermetures implicites (<p>, <li>…)
            clore(pile.pop(), finBalise);
            continue;
        }
        const vide = BALISES_VIDES.has(nom) || /\/\s*$/.test(m[3]);
        const e = { nom, debut: m.index, voulu: 0 };
        if (repond(m[0])) {
            if (ancetre === 0) { if (vide) trouves.push([m.index, finBalise]); else e.voulu++; }
            else if (pile.length >= ancetre) pile[pile.length - ancetre].voulu++;
        }
        if (vide) continue;
        pile.push(e);
        if (nom === 'script' || nom === 'style') {
            const f = minuscules.indexOf('</' + nom, finBalise);
            re.lastIndex = f === -1 ? s.length : f;
        }
    }
    while (pile.length) clore(pile.pop(), s.length);
    exiger(trouves, critere, 'élément HTML');
    return trouves.sort((a, b) => a[0] - b[0]).map(([a, b]) => s.substring(a, b));
}

/** Le premier des `elementsHtml`. */
export function elementHtml(html, critere, options) {
    return elementsHtml(html, critere, options)[0];
}

/** Le texte d'un fragment HTML : balises ôtées, blancs réduits (les entités restent telles quelles). */
export function texteHtml(fragment) {
    return fragment.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Le bloc YAML placé SOUS la première ligne `cle:` : les lignes suivantes plus indentées qu'elle
 * (lignes vides et commentaires compris), jusqu'à la première qui ne l'est plus. Jette si la clé
 * est absente. Ne lit que l'indentation : pas les blocs en flux (`{…}`) ni les chaînes pliées.
 */
export function blocYaml(yaml, cle) {
    const lignes = yaml.split('\n');
    const i = lignes.findIndex((l) => l.replace(/\s+#.*$/, '').trimEnd().replace(/^\s*/, '') === cle + ':');
    if (i === -1) throw new Error('clé YAML introuvable : ' + apercu(cle + ':') + ' — le fichier découpé a changé.');
    const retrait = lignes[i].match(/^\s*/)[0].length;
    const bloc = [];
    for (let j = i + 1; j < lignes.length; j++) {
        const l = lignes[j];
        if (l.trim() !== '' && l.match(/^\s*/)[0].length <= retrait) break;
        bloc.push(l);
    }
    return bloc.join('\n');
}
