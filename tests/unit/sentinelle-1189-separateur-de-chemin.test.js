// Sentinelle #1189 (24 déc. 2026, lot E de la 1.301) : UN SEUL SÉPARATEUR DE CHEMIN DANS LES TEXTES D'ÉCRAN, « › ».
//
// Avant : « Conception → Échelles », « Réglages > Données », « Cadre › Trimestre » se côtoyaient, parfois sur le même
// écran (le récapitulatif de l'assistant de pratique). Un chemin de navigation (une partie de l'application, le menu
// Codex, ou les Réglages de l'iPad) s'écrit maintenant avec « › », y compris d'un maillon au suivant.
//
// Ce que la sentinelle NE vise PAS :
//   - le « → » d'une transformation ou d'un enchaînement (« 40 → 65 », « objectifs → activités → évaluations ») ;
//   - le « → » d'un bouton (« Garder dans ma bibliothèque → », « Suivant → ») ;
//   - `js/changelog-data.js` : les Nouvelles déjà publiées gardent les mots de leur jour ;
//   - `js/pack-demo-10.js` : le pack de la démo ne change qu'avec une release (sentinelle #825) ; la description
//     de son échelle suivra à la prochaine régénération du pack ;
//   - les commentaires du code.
// Le stock : une grille ou une échelle créée avant ce lot garde « → » dans sa description, écrite chez l'utilisateur.

import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function fichiersJs(dossier) {
    return readdirSync(dossier).flatMap((nom) => {
        const p = path.join(dossier, nom);
        if (statSync(p).isDirectory()) return fichiersJs(p);
        return nom.endsWith('.js') ? [p] : [];
    });
}

const HORS_LOT = ['changelog-data.js', 'pack-demo-10.js'];

const PARTIES = '(?:Accueil|Cadre|Conception|Évaluation|&Eacute;valuation|Suivi|Labo|Aide|Réglages|R&eacute;glages|menu Codex|Travaux|Matériel|Paramètres)';
// Une partie, puis « → », « -> », « > » (ou leurs entités), puis une majuscule ou un guillemet : un chemin mal séparé.
const MAUVAIS_PREMIER = new RegExp('(?:^|[^\\p{L}])' + PARTIES + ' (?:→|&rarr;|->|>|&gt;) (?=[A-ZÉÀ«&])', 'u');
// Un maillon déjà en « › », suivi d'un autre séparateur : un chemin à moitié converti.
const MAUVAIS_SUIVANT = /› [^<>›→.,;:()«»'"]{1,40}? (?:→|&rarr;|->|>|&gt;) (?=[A-ZÉÀ«&])/u;

/** Les lignes d'un fichier, sans ses commentaires (blocs `/* *\/`, `<!-- -->`, lignes `//` et `*`). */
function lignesAffichees(source, html) {
    let s = source.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ''));
    if (html) s = s.replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ''));
    return s.split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => !/^\s*(\/\/|\*)/.test(l));
}

function fautes(source, html) {
    return lignesAffichees(source, html)
        .filter(([, l]) => MAUVAIS_PREMIER.test(l) || MAUVAIS_SUIVANT.test(l))
        .map(([n, l]) => n + ': ' + l.trim().slice(0, 140));
}

describe('#1189 — un seul séparateur de chemin, « › »', () => {
    it('le motif reconnaît un chemin mal séparé, et laisse passer une transformation ou un bouton', () => {
        for (const mauvais of ['dans Conception → Échelles de performance.', 'Réglages > Données', 'Cadre &gt; Trimestre',
            'Réglages › Données → Captures de progression', 'le menu Codex → Ouvrir un codex…']) {
            expect(fautes(mauvais, false), mauvais).toHaveLength(1);
        }
        for (const bon of ['dans Conception › Échelles de performance.', 'Réglages › Données › Captures de progression',
            'passe de 40 → 65', 'objectifs → activités → évaluations', '« Garder dans ma bibliothèque → »', 'Suivant →',
            '// Réglages > Données', 'if (a.length > B.length) return;']) {
            expect(fautes(bon, false), bon).toEqual([]);
        }
        expect(fautes('<!-- déplacés vers Suivi > Labo -->\n<p>Suivi › Groupe</p>', true)).toEqual([]);
    });

    it('index.html : aucun chemin en « → » ou en « > »', () => {
        expect(fautes(readFileSync(path.join(RACINE, 'index.html'), 'utf-8'), true)).toEqual([]);
    });

    it('js/ : aucun chemin en « → » ou en « > », hors des Nouvelles déjà publiées et du pack de la démo', () => {
        const trouvees = [];
        for (const f of fichiersJs(path.join(RACINE, 'js'))) {
            if (HORS_LOT.includes(path.basename(f))) continue;
            for (const x of fautes(readFileSync(f, 'utf-8'), false)) trouvees.push(path.relative(RACINE, f) + ':' + x);
        }
        expect(trouvees).toEqual([]);
    });

    it('les chemins de l\'Aide (« Navigation : … ») portent tous « › »', () => {
        const html = readFileSync(path.join(RACINE, 'index.html'), 'utf-8');
        const lignes = html.split('\n').filter((l) => l.includes('<strong>Navigation :</strong>'));
                expect(lignes.filter((l) => l.includes(' › ')).length).toBeGreaterThanOrEqual(25);
        for (const l of lignes) expect(l, l.trim()).not.toMatch(/→|&rarr;|&gt;/);
    });

    it('les cinq chemins qui nommaient des pages disparues nomment les pages d\'aujourd\'hui (validé par Grégoire, 24 déc. 2026)', () => {
        const lire = (f) => readFileSync(path.join(RACINE, 'js', f), 'utf-8');
        const profil = lire('profil-etudiant-sections-affichage.js');
        expect(profil).toContain('Crée des productions dans Conception › Productions');
        expect(profil).toContain('Importe des travaux depuis Évaluation › Préparer');
        expect(lire('accompagnement-contenu-hover.js')).toContain('Les fichiers sont importés depuis Évaluation › Préparer.');
        expect(lire('productions.js')).toContain('se configurent dans <strong>Conception › Pratiques</strong>.');
        const lisezmoi = lire('cc-license.js');
        expect(lisezmoi).toContain("2. Dans l'application, va dans Réglages › Données.");
        expect(lisezmoi).toContain('3. Clique sur « Ouvrir une configuration partagée… » et choisis ce fichier');
        for (const f of fichiersJs(path.join(RACINE, 'js'))) {
            if (path.basename(f) === 'changelog-data.js') continue;
            expect(readFileSync(f, 'utf-8'), f).not.toMatch(/Matériel › Productions|Travaux › Import|Construction de la note › Pratique de notation|Paramètres › Import\/Export/);
        }
    });
});
