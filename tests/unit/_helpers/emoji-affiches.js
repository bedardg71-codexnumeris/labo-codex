// Relevé des emoji dans les textes AFFICHÉS de l'application (16 déc. 2026).
// Règle de Grégoire : « Il ne devrait y avoir d'emoji nulle part dans l'application. Nous
// utilisons nos propres icônes svg. » Ce module lit les sources comme l'écran les lira :
//   · JS  : les chaînes et les gabarits (valeur CUITE, donc « 📝 » compte), jamais les
//           commentaires, ni les expressions rationnelles, ni les arguments de console.* ;
//   · HTML et CSS : le texte hors commentaires, entités (&#x1F4DD;) et échappements CSS décodés.
// Sert à la sentinelle `sentinelle-aucun-emoji-affiche` ; n'écrit rien.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import * as acorn from 'acorn';

// STRICT : ce qu'un écran dessine en couleur. Un caractère à présentation emoji par défaut, un
// pictogramme suivi du sélecteur U+FE0F, ou tout le plan des pictogrammes (U+1F000 à U+1FAFF).
export const EMOJI = /\p{Emoji_Presentation}|\p{Extended_Pictographic}️|[\u{1F000}-\u{1FAFF}]/u;
// LARGE : s'y ajoutent les symboles à présentation TEXTE par défaut que Safari de l'iPad peut
// dessiner avec la police emoji (⚠ ▶ ↔ ↕ ↗ ↘ ◼ ▪ ✔ ✏ ☑…). © ® ™ en sont exclus.
export const SYMBOLE_AMBIGU = /(?![©®™])\p{Extended_Pictographic}/u;

const decoderEntites = (t) => t
    .replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(parseInt(d, 10)));
const decoderEchappements = (t) => t
    .replace(/\\u\{([0-9a-f]+)\}/gi, (m, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/\\u([0-9a-f]{4})/gi, (m, h) => String.fromCharCode(parseInt(h, 16)));
const blanchir = (m) => m.replace(/[^\n]/g, ' ');
const sansCommentairesHtml = (t) => t.replace(/<!--[\s\S]*?-->/g, blanchir);

function analyser(source) {
    const options = { ecmaVersion: 'latest', locations: true, allowReturnOutsideFunction: true, allowHashBang: true };
    try { return acorn.parse(source, { ...options, sourceType: 'script' }); }
    catch (e) {
        try { return acorn.parse(source, { ...options, sourceType: 'module' }); }
        catch (e2) { return null; }
    }
}

// Repli pour un fichier que l'analyseur refuserait : ses jetons suffisent, console.* compris. (Le seul cas connu,
// js/pratiques/pratique-interface.js, est retiré à la 1.280 ; le repli reste pour ne pas taire un fichier illisible.)
function chainesParJetons(source) {
    const sorties = [];
    for (const j of acorn.tokenizer(source, { ecmaVersion: 'latest', sourceType: 'module', locations: true })) {
        if (j.type.label === 'string' || j.type.label === 'template') {
            sorties.push({ ligne: j.loc.start.line, texte: String(j.value).replace(/\n/g, ' ') });
        }
    }
    return sorties;
}

const estConsole = (n) => n.type === 'CallExpression' && n.callee.type === 'MemberExpression'
    && n.callee.object.type === 'Identifier' && n.callee.object.name === 'console';

/** Chaînes affichables d'un source JS : [{ ligne, texte }]. */
export function chainesJs(source) {
    const arbre = analyser(source);
    if (!arbre) return chainesParJetons(source);
    const sorties = [];
    (function visiter(n) {
        if (!n || typeof n.type !== 'string') return;
        if (estConsole(n)) return;
        if (n.type === 'Literal') {
            if (typeof n.value === 'string') sorties.push({ ligne: n.loc.start.line, texte: n.value.replace(/\n/g, ' ') });
            return;
        }
        if (n.type === 'TemplateElement') {
            // Le texte BRUT, ligne par ligne, pour que le relevé pointe la bonne ligne (un « \n »
            // écrit dans le gabarit ne décale rien) ; ses échappements Unicode sont décodés ici.
            n.value.raw.split('\n').forEach((l, k) => sorties.push({ ligne: n.loc.start.line + k, texte: decoderEchappements(l) }));
            return;
        }
        for (const cle of Object.keys(n)) {
            const v = n[cle];
            if (Array.isArray(v)) v.forEach(visiter);
            else if (v && typeof v === 'object' && cle !== 'loc') visiter(v);
        }
    })(arbre);
    return sorties;
}

/** Lignes affichables d'un fichier : [{ ligne, texte }]. */
export function lignesAffichees(fichier, source) {
    if (/\.m?js$/.test(fichier)) {
        // Un commentaire HTML écrit dans un gabarit n'arrive pas à l'écran : on le blanchit
        // gabarit par gabarit (il peut courir sur plusieurs lignes du même élément).
        const parLigne = new Map();
        for (const c of chainesJs(source)) {
            parLigne.set(c.ligne, (parLigne.get(c.ligne) || '') + ' ' + c.texte);
        }
        const lignes = [...parLigne.keys()].sort((a, b) => a - b);
        const texte = sansCommentairesHtml(lignes.map((l) => parLigne.get(l)).join('\n')).split('\n');
        return lignes.map((l, k) => ({ ligne: l, texte: decoderEntites(texte[k] || '') }));
    }
    let t = source;
    if (/\.html?$/.test(fichier)) t = sansCommentairesHtml(t).replace(/\/\*[\s\S]*?\*\//g, blanchir);
    if (/\.css$/.test(fichier)) {
        t = t.replace(/\/\*[\s\S]*?\*\//g, blanchir)
            .replace(/\\([0-9a-f]{4,6}) ?/gi, (m, h) => String.fromCodePoint(parseInt(h, 16)));
    }
    return decoderEntites(t).split('\n').map((texte, k) => ({ ligne: k + 1, texte }));
}

function fichiersDe(dossier, acc = []) {
    for (const e of readdirSync(dossier)) {
        const p = path.join(dossier, e);
        if (statSync(p).isDirectory()) fichiersDe(p, acc);
        else if (/\.(m?js|css|html)$/.test(e)) acc.push(p);
    }
    return acc;
}

/** Tout ce que l'application sert : les deux pages, les feuilles, les scripts. */
export function sourcesServies(racine) {
    const fichiers = ['index.html', 'departs.html', 'styles.css', 'version.js']
        .map((f) => path.join(racine, f));
    for (const d of ['js', 'css', 'departs']) fichiersDe(path.join(racine, d), fichiers);
    return fichiers.filter((f) => { try { return statSync(f).isFile(); } catch (e) { return false; } });
}

/** Le relevé : [{ fichier, ligne, texte, trouves: [..] }] pour le motif donné. */
export function releverEmoji(racine, motif = EMOJI) {
    const global = new RegExp(motif.source, 'gu');
    const constats = [];
    for (const f of sourcesServies(racine)) {
        for (const { ligne, texte } of lignesAffichees(f, readFileSync(f, 'utf8'))) {
            const trouves = texte.match(global);
            if (trouves) constats.push({ fichier: path.relative(racine, f), ligne, texte: texte.trim(), trouves });
        }
    }
    return constats;
}
