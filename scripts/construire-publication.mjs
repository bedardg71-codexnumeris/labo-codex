#!/usr/bin/env node
// CONSTRUIRE LE RÉPERTOIRE DE PUBLICATION (16 octobre 2026)
//
// Netlify publiait la racine du dépôt (`publish = "."`) : tout l'arbre, documents
// de travail compris, partait en ligne à chaque déploiement, et chaque aperçu ou
// permalien en gardait une copie. Ce script copie dans `publication/` la SEULE
// liste blanche des fichiers que l'application charge ; Netlify publie ce dossier.
//
// Liste BLANCHE, pas liste noire : un document ajouté au dépôt ne sort jamais par
// défaut. Le risque inverse (un fichier de l'application oublié) est gardé par
// tests/unit/sentinelle-publication-liste-blanche.test.js, qui vérifie que tout
// ce que l'application référence existe dans le dossier construit.
//
// Aucune dépendance : Node seul (image de build de Netlify).
// Usage : node scripts/construire-publication.mjs [destination]

import { cpSync, existsSync, mkdirSync, rmSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// ⚠ ESSAI SEULEMENT (`apercu/essai-parcours`, 20 nov. 2026) : `departs.html` et `departs/`, les codex de départ des
// parcours (plans de travail/CONSIGNE-2026-11-19-codex-de-depart.md, point 6). Cette branche ne se fusionne jamais.
// 23 déc. 2026 (#799) : `404.html`, la page d'une mauvaise adresse. Netlify la sert, statut 404, pour tout chemin absent
// de la publication. ⚠ Elle n'est PAS une page de l'application : un service worker ne la garde pas en réserve.
export const FICHIERS_RACINE = ['index.html', 'styles.css', 'version.js', 'version.json', 'departs.html', 'effacer.html', 'reconnexion.html', '404.html'];
export const DOSSIERS = ['js', 'css', 'icons', 'libs', 'img', 'autocollants', 'departs', 'fonts'];

// 12 déc. 2026 (Grégoire) : les logos et icônes de Luciole vivent dans Logo/, servis de là. Du dossier Logo/ (archives
// de Labo Codex comprises), seuls les fichiers « luciole-* » sont publiés.
export const LOGO = { dossier: 'Logo', motif: /^luciole-/ };

// Jamais publiés, même à l'intérieur d'un dossier de la liste blanche.
const EXCLUS = /(^|\/)(\.DS_Store|[^/]*\.md)$/i;

// LA RÉSERVE HORS LIGNE (1.292, 23 déc. 2026). `sw.js` est écrit ICI, à partir de `scripts/sw-gabarit.js` et de
// la liste des fichiers publiés : la liste de la réserve ne se tient jamais à la main.
// Ce que le service worker ne garde ni ne sert jamais : tout ceci passe toujours par le réseau.
//   - `version.json` : la détection de mise à jour et la sonde de rechargement en dépendent ;
//   - `sw.js` : le navigateur le redemande lui-même ;
//   - `effacer.html`, `departs.html`, `departs/` : pages à part, jamais hors ligne ;
//   - `reconnexion.html` : le détour par le réseau qui ramène la page de connexion (session expirée) ;
//   - `404.html` : la page d'erreur ne doit jamais être servie à la place de l'application ;
//   - `lc/e` : le relais du compteur de pages.
export const AU_RESEAU = ['version.json', 'sw.js', 'effacer.html', 'departs.html', 'departs/', 'reconnexion.html', '404.html', 'lc/e'];
export const SERVICE_WORKER = 'sw.js';

const racineDepot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GABARITS = { reserve: 'sw-gabarit.js', arret: 'sw-arret-urgence.js' };
const resteAuReseau = (f) => AU_RESEAU.some((r) => (r.endsWith('/') ? f.startsWith(r) : f === r));

// Les adresses de la réserve : chaque fichier publié, sous l'adresse EXACTE qu'`index.html` lui donne (son jeton
// `?v=` compris, pour reprendre du cache HTTP ce qui n'a pas changé), sinon sous son chemin nu. Le document
// lui-même se range sous « ./ ».
export function adressesDeReserve(destination) {
    const jetons = new Map();
    for (const m of readFileSync(path.join(destination, 'index.html'), 'utf8').matchAll(/\b(?:src|href)="([^"#]+\?[^"#]*)"/g)) {
        const chemin = decodeURI(m[1].split('?')[0].replace(/^\.\//, ''));
        if (/^[a-z]+:/i.test(chemin)) continue;
        if (jetons.has(chemin) && jetons.get(chemin) !== m[1]) {
            throw new Error(`Deux jetons pour ${chemin} dans index.html : ${jetons.get(chemin)} et ${m[1]}`);
        }
        jetons.set(chemin, m[1]);
    }
    return lister(destination)
        .filter((f) => !resteAuReseau(f))
        .sort()
        .map((f) => {
            if (/[?#]/.test(f)) throw new Error(`Nom de fichier impossible à ranger en réserve : ${f}`);
            return f === 'index.html' ? './' : (jetons.get(f) || f);
        });
}

// Écrit `sw.js` dans la publication. `mode` : « reserve » (défaut) ou « arret » (l'arrêt d'urgence).
// L'empreinte couvre le contenu de chaque fichier ET le gabarit : `sw.js` change dès qu'un fichier publié
// change, même sans release, et le navigateur installe alors une réserve neuve.
export function ecrireServiceWorker(destination, mode = 'reserve') {
    if (!GABARITS[mode]) throw new Error(`Mode de service worker inconnu : ${mode}`);
    const gabarit = readFileSync(path.join(racineDepot, 'scripts', GABARITS[mode]), 'utf8');
    if (mode === 'arret') {
        writeFileSync(path.join(destination, SERVICE_WORKER), gabarit);
        return null;
    }
    const version = JSON.parse(readFileSync(path.join(destination, 'version.json'), 'utf8'));
    const empreinte = createHash('sha256').update(gabarit);
    const adresses = adressesDeReserve(destination);
    // Les fichiers qu'index.html ne nomme pas n'ont pas de jeton : le service worker les demande avec l'empreinte de
    // leur contenu (`?r=`). Sans elle, la même adresse servirait deux contenus, sous un en-tête « immuable un an »
    // (#825) : un cache placé entre Netlify et le navigateur pourrait remplir une réserve neuve d'un vieux fichier.
    const sansJeton = new Set(adresses.filter((a) => a !== './' && !a.includes('?')));
    const empreintes = {};
    for (const f of lister(destination).filter((x) => !resteAuReseau(x)).sort()) {
        const contenu = createHash('sha256').update(readFileSync(path.join(destination, f)));
        if (sansJeton.has(f)) empreintes[f] = contenu.copy().digest('hex').slice(0, 10);
        empreinte.update(f).update(contenu.digest());
    }
    const reserve = {
        build: version.build,
        beta: version.beta,
        empreinte: empreinte.digest('hex').slice(0, 12),
        auReseau: AU_RESEAU,
        fichiers: adresses,
        empreintes: empreintes,
    };
    if (!gabarit.includes("'__RESERVE_JSON__'")) throw new Error('Gabarit du service worker : repère __RESERVE_JSON__ absent');
    writeFileSync(path.join(destination, SERVICE_WORKER), gabarit.replace("'__RESERVE_JSON__'", () => JSON.stringify(reserve)));
    return reserve;
}

export function construire(destination, racine = racineDepot, { serviceWorker = 'reserve' } = {}) {
    rmSync(destination, { recursive: true, force: true });
    mkdirSync(destination, { recursive: true });
    for (const f of FICHIERS_RACINE) {
        const source = path.join(racine, f);
        if (!existsSync(source)) throw new Error(`Fichier de la liste blanche absent : ${f}`);
        cpSync(source, path.join(destination, f));
    }
    for (const d of DOSSIERS) {
        const source = path.join(racine, d);
        if (!existsSync(source)) throw new Error(`Dossier de la liste blanche absent : ${d}/`);
        cpSync(source, path.join(destination, d), {
            recursive: true,
            filter: (s) => !EXCLUS.test(path.relative(racine, s).split(path.sep).join('/')),
        });
    }
    mkdirSync(path.join(destination, LOGO.dossier), { recursive: true });
    for (const nom of readdirSync(path.join(racine, LOGO.dossier))) {
        if (LOGO.motif.test(nom)) cpSync(path.join(racine, LOGO.dossier, nom), path.join(destination, LOGO.dossier, nom));
    }
    ecrireServiceWorker(destination, serviceWorker);
    return lister(destination);
}

// Chemins relatifs (séparateur « / ») de tous les fichiers sous `dossier`.
export function lister(dossier, prefixe = '') {
    const out = [];
    for (const nom of readdirSync(dossier)) {
        const complet = path.join(dossier, nom);
        const relatif = prefixe ? `${prefixe}/${nom}` : nom;
        if (statSync(complet).isDirectory()) out.push(...lister(complet, relatif));
        else out.push(relatif);
    }
    return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const destination = path.resolve(process.argv[2] || path.join(racineDepot, 'publication'));
    // LUCIOLE_SW=arret : publier l'arrêt d'urgence à la place de la réserve (DEPLOY.md).
    const serviceWorker = process.env.LUCIOLE_SW === 'arret' ? 'arret' : 'reserve';
    const fichiers = construire(destination, racineDepot, { serviceWorker });
    console.warn(`Publication construite : ${fichiers.length} fichiers dans ${path.relative(process.cwd(), destination) || '.'}` +
        (serviceWorker === 'arret' ? ' — ARRÊT D\'URGENCE du service worker' : ''));
}
