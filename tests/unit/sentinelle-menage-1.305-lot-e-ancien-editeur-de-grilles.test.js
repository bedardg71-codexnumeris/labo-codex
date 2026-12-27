import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// SENTINELLE — 1.305, LOT E DU MÉNAGE : L'ANCIEN ÉDITEUR DE GRILLES NE REVIENT PAS (#628, première moitié).
// Consigne : CONSIGNE-2026-12-27-menage-du-code.md, lot E. Rapport : plans de travail/RAPPORT-2026-12-27-menage-du-code.md.
//
// L'écran des grilles a été refait autour de la liste et de la fiche (`afficherListeGrilles`,
// `chargerGrillePourModif`, `creerNouvelleGrille`). L'ancien éditeur restait dessous : dix fonctions qu'aucun écran
// n'atteignait, ou qui n'écrivaient que dans cinq conteneurs cachés d'index.html. Sept de leurs noms étaient au
// registre des noms protégés ; Grégoire a accordé leur retrait le 27 déc. 2026, preuve au navigateur d'abord
// (58 essais Chromium tracés sur la 1.304.0 : seules les deux fonctions de rendu vers les conteneurs cachés tournaient).
//
// Ce que cette sentinelle tient : aucun des dix noms ni des cinq identifiants ne revient dans `js/`, `index.html`
// ni `noms_stables.json`. Les commentaires ne comptent pas : l'histoire peut les nommer.
//
// BREAK-TEST (27 déc. 2026) : jouée sur la 1.304.0 (9edeb4e), les trois essais rougissent.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const sansCommentaires = (code) => code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '')
    .split('\n').filter((l) => !/^\s*\/\//.test(l)).map((l) => l.replace(/\s\/\/ .*$/, '')).join('\n');
function listerJs(dossier) {
    return readdirSync(dossier, { withFileTypes: true }).flatMap((e) => e.isDirectory()
        ? (e.name === 'libs' ? [] : listerJs(path.join(dossier, e.name)))
        : (e.name.endsWith('.js') ? [path.join(dossier, e.name)] : []));
}
const SOURCES = [...listerJs(path.join(racine, 'js')), path.join(racine, 'index.html')]
    .map((f) => ({ fichier: path.relative(racine, f), code: sansCommentaires(readFileSync(f, 'utf8')) }));

const FONCTIONS = ['chargerListeGrillesTemplates', 'chargerGrilleTemplate', 'chargerGrilleEnEdition', 'dupliquerGrille',
    'supprimerGrille', 'fermerModalGrilles', 'afficherGrillesCriteres', 'afficherToutesLesGrillesCriteres',
    'ajouterCritereAGrille', 'retourVueHierarchique'];
const CONTENEURS = ['vueGrillesCriteres', 'selectGrilleTemplate', 'nomGrilleContainer', 'aucuneEvalSelectionnee', 'criteresContainer'];
// Le nom entier : `supprimerGrilleDefinitivement` et `dupliquerGrilleDepuisSidebar`, vivants, ne sont pas visés.
const present = (code, nom) => new RegExp('(^|[^A-Za-z0-9_$])' + nom + '($|[^A-Za-z0-9_$])').test(code);

describe('1.305, lot E · l\'ancien éditeur de grilles ne revient pas', () => {

    it('1. aucune des dix fonctions ne survit dans js/ ni dans index.html : ni définie, ni appelée, ni en chaîne', () => {
        expect(SOURCES.length, 'le balayage voit les fichiers').toBeGreaterThan(100);
        const survivants = [];
        for (const { fichier, code } of SOURCES) for (const nom of FONCTIONS) if (present(code, nom)) survivants.push(`${fichier} : ${nom}`);
        expect(survivants).toEqual([]);
    });

    it('2. aucun des cinq conteneurs cachés ne survit : ni dans index.html, ni lu par un fichier de js/', () => {
        const survivants = [];
        for (const { fichier, code } of SOURCES) for (const id of CONTENEURS) if (present(code, id)) survivants.push(`${fichier} : ${id}`);
        expect(survivants).toEqual([]);
        // Le chemin vivant, lui, garde ses points d'ancrage : la sentinelle ne passe pas sur une page vidée.
        const index = SOURCES.find((s) => s.fichier === 'index.html').code;
        for (const id of ['listeCriteres', 'nomGrilleTemplate'])   // ↻ 1.306 : `formAjoutCritere`, dernier bloc caché des grilles, est retiré
        expect(index, id).toContain(`id="${id}"`);
    });

    it('3. le registre des noms protégés ne les exige plus, et reste un JSON lisible', () => {
        const texte = readFileSync(path.join(racine, 'noms_stables.json'), 'utf8');
        expect(() => JSON.parse(texte)).not.toThrow();
        expect(FONCTIONS.filter((nom) => present(texte, nom))).toEqual([]);
        expect(texte, 'le registre garde le chemin vivant').toMatch(/sauvegarderGrilleTemplate/);
    });
});
