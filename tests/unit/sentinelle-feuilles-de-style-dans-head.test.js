import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// SENTINELLE — toutes les feuilles de style de index.html se chargent dans le <head>
// (12 déc. 2026, signalé par Grégoire : « l'ancien look bleu apparaît pendant une
// fraction de seconde » à l'ouverture et au rechargement).
//
// Neuf feuilles se chargeaient dans le <body>, dont css/palette-sous-bois.css. Une
// feuille de style dans le <body> ne retarde pas le premier affichage (spécification
// HTML : seul un lien inséré avant le <body> bloque le rendu) : le navigateur peignait
// la page avec la seule palette de styles.css, l'ancien bleu, puis Sous-bois arrivait.
// Remontées à la fin du <head>, dans le même ordre et après le <style> : la cascade
// ne change pas.
//
// Deux gardes :
//   1. aucun <link rel="stylesheet"> après </head> ;
//   2. Sous-bois est la dernière feuille chargée, après le <style> du <head> : c'est
//      elle qui doit gagner, à spécificité égale, sur toutes les autres.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(__dirname, '..', '..');

/** index.html sans ses commentaires : ils citent des balises qui n'en sont pas. */
function indexSansCommentaires() {
    return readFileSync(path.join(racine, 'index.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
}

const LIEN = /<link\b[^>]*\brel=["']stylesheet["'][^>]*>/gi;

describe('Feuilles de style de index.html : toutes dans le <head>', () => {
    it('aucun <link rel="stylesheet"> après </head>', () => {
        const html = indexSansCommentaires();
        const finHead = html.indexOf('</head>');
        expect(finHead, '</head> introuvable').toBeGreaterThan(0);
        const dansLeCorps = html.slice(finHead).match(LIEN) || [];
        expect(dansLeCorps, 'une feuille de style dans le <body> laisse la page se peindre sans elle').toEqual([]);
    });

    it('palette-sous-bois.css est la dernière feuille, après le <style> du <head>', () => {
        const html = indexSansCommentaires();
        const liens = [...html.matchAll(LIEN)];
        expect(liens.length).toBeGreaterThanOrEqual(10);
        const dernier = liens[liens.length - 1];
        expect(dernier[0]).toMatch(/href="css\/palette-sous-bois\.css\?v=/);
        const finStyle = html.indexOf('</style>');
        expect(finStyle, '<style> du <head> introuvable').toBeGreaterThan(0);
        expect(dernier.index).toBeGreaterThan(finStyle);
    });
});
