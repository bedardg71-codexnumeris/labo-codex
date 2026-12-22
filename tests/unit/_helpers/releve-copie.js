/**
 * Relevé des textes qui disent encore « copie » (lot « copie devient production », 22 déc. 2026).
 *
 * Pour un fichier JS : chaque chaîne (littéral ou gabarit) qui contient le mot « copie(s) » entier, hors `console.*`
 * et hors clés d'objet, quand elle porte une espace ou commence par une majuscule (un identifiant comme 'copies' ou
 * 'copie-non-recevable' n'est pas un texte). Pour index.html : le texte hors commentaires, <style> et <script>, et
 * hors valeurs d'attributs techniques (id, class, data-*, for, href, src, name, value).
 *
 * Chaque occurrence rend un extrait : le mot et 30 caractères de chaque côté, espaces réduites. C'est l'extrait que
 * la liste blanche nomme.
 */
import { parse } from 'acorn';

const MOT = /(?<![\w-])copies?(?![\w-])/gi;
const plat = (s) => String(s).replace(/\s+/g, ' ');

function extraits(texte) {
    const t = plat(texte);
    const sortie = [];
    let m;
    MOT.lastIndex = 0;
    while ((m = MOT.exec(t))) sortie.push(t.slice(Math.max(0, m.index - 30), m.index + m[0].length + 30).trim());
    return sortie;
}

/** Les extraits d'un fichier JS. */
export function releverJs(source) {
    let arbre;
    try {
        arbre = parse(source, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true });
    } catch (e) {
        arbre = parse(source, { ecmaVersion: 'latest', sourceType: 'module' });
    }
    const sortie = [];
    const retenir = (valeur) => {
        if (typeof valeur !== 'string') return;
        if (!(/ /.test(valeur) || /^[A-ZÀ-Ý]/.test(valeur))) return;
        sortie.push(...extraits(valeur));
    };
    (function marche(n, muet) {
        if (!n || typeof n.type !== 'string') return;
        let m = muet;
        if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression'
            && n.callee.object.type === 'Identifier' && n.callee.object.name === 'console') m = true;
        if (!m && n.type === 'Literal') retenir(n.value);
        if (!m && n.type === 'TemplateElement') retenir(n.value.cooked);
        for (const k of Object.keys(n)) {
            const v = n[k];
            const cle = n.type === 'Property' && k === 'key';
            if (Array.isArray(v)) v.forEach((x) => marche(x, m || cle));
            else if (v && typeof v.type === 'string') marche(v, m || cle);
        }
    })(arbre, false);
    return sortie;
}

/** Les extraits d'index.html. */
export function releverHtml(source) {
    const visible = source
        .replace(/<!--[\s\S]*?-->/g, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/\s(id|class|data-[\w-]+|for|href|src|name|value)="[^"]*"/g, ' ');
    return extraits(visible);
}
