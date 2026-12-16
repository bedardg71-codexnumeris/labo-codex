/**
 * SENTINELLE (29 nov. 2026) — LA MENTION « À L'ESSAI » DE « PAR STANDARDS » EST RETIRÉE PARTOUT.
 *
 * Décision de Grégoire du 29 nov. 2026 (amendement 5 de la vue simple aux trois familles), qui annule celle du 21 nov.
 * (14 h 17) : la pratique « Par standards » ne porte plus la mention « À l'essai », ni en vue simple (la carte de la
 * famille alternative), ni en vue étendue (les cartes de l'assistant, l'en-tête de la fiche, la fenêtre « Observer »).
 * Le mécanisme entier est parti, pas seulement éteint : la constante, le mot, l'étiquette, sa place dans la fiche, ses
 * deux styles. Cette sentinelle remplace sentinelle-par-standards-a-l-essai.test.js et le banc
 * par-standards-a-l-essai.spec.js, retirés avec la mention (leur journal l'annonçait).
 *
 * CE QUI RESTE, VOULU : la prose des Nouvelles (js/changelog-data.js), qui raconte la sortie du 21 nov. et dit des
 * PARCOURS qu'ils sont à l'essai. Elle n'est pas l'étiquette de la pratique ; elle est listée au rapport pour Grégoire.
 *
 * Break-test (29 nov. 2026) : `essai: true` remis sur la carte de la vue simple, puis un `<span class="etiquette-essai">`
 * remis dans la fenêtre « Observer » — rouge les deux fois ; défait, vert.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');
const scripts = (dossier) => readdirSync(path.join(racine, dossier), { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? scripts(path.join(dossier, e.name)) : (e.name.endsWith('.js') ? [path.join(dossier, e.name)] : [])));
const FICHIERS = scripts('js').concat(['index.html', 'styles.css', 'css/vue-simple.css']);

describe('la mention « À l\'essai » de « Par standards » est retirée partout', () => {
    it('le mécanisme est parti : ni constante, ni mot, ni étiquette, ni place dans la fiche, ni style', () => {
        const motif = /A_L_ESSAI|estALEssai|etiquetteEssaiHTML|etiquette-essai|vs-etape-essai|mat-essai-pratique|afficherEssaiPratiqueMat|_etiquetteEssaiDeLOption|\bessai: true\b/;
        // Les commentaires d'index.html qui datent un jeton anti-cache racontent l'histoire : ils ne dessinent rien.
        const sansCommentaireHtml = (t) => t.replace(/<!--[\s\S]*?-->/g, '');
        const vus = FICHIERS.filter((f) => motif.test(f.endsWith('.html') ? sansCommentaireHtml(lire(f)) : lire(f)));
        expect(vus).toEqual([]);
    });

    it('le mot « À l\'essai » ne s\'écrit plus dans aucun script qui dessine un écran (les Nouvelles mises à part)', () => {
        const motif = /À l[’']essai/;
        const sansCommentaires = (t) => t.replace(/<!--[\s\S]*?-->/g, '').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).map((l) => l.replace(/\s\/\/ .*$/, '')).join('\n');
        // ↻ 1.278 (lot C des traces) : UNE exception nommée. Le nouveau « Forces et défis » porte la mention « À l'essai »,
        // décision de Grégoire du 14 déc. 2026 (QC2 : « remplacer l'ancien pour tous, mention "à l'essai", pas de réglage »).
        // Elle ne touche pas « Par standards » en tant que pratique : la promesse de ce banc tient.
        const EXEMPTES = [path.join('js', 'changelog-data.js'), path.join('js', 'profil-forces-defis.js')];
        const vus = FICHIERS.filter((f) => !EXEMPTES.includes(f) && motif.test(sansCommentaires(lire(f))));
        expect(vus).toEqual([]);
        expect(lire(path.join('js', 'profil-forces-defis.js')).match(/À l[’']essai/g).length, 'une seule écriture, dans MOTS').toBe(1);
    });

    it('les cartes où « Par standards » se choisit ne portent plus de marque : la vue simple, les trois options de l\'assistant', () => {
        expect(lire('js/vue-simple.js')).toContain("{ famille: 'cibles', modele: 'par-standards', titre: 'Par standards', texte: '");
        const W = lire('js/wizard-pratique-v2.js');
        // ↻ 4 déc. 2026 (l'assistant repensé) : la réponse de « Comment décides-tu qu'un objectif est atteint ? » et la
        // carte de l'alternative, qui porte le nom de la liste unique.
        expect(W).toContain("{ value: 'cibles', label: 'Je situe l\\'étudiant·e sur une échelle de niveaux, pour chaque cible',");
        expect(W).toContain("label: echapperHtml(_nomFamille(o.value))");
        expect(W).toContain('options.splice(apresLesModeles, 0, versOption(MODELE_PAR_STANDARDS));');
        expect(W).toContain('<div class="wizard-v2-card-title">${opt.label}</div>');
        expect(lire('js/observation-cibles.js')).toContain('return `<h3 class="modal-titre" id="oc-titre">${esc(MOTS.titre)}</h3>`;');
    });

    it('les deux bancs de la mention sont retirés avec elle', () => {
        expect(existsSync(path.join(racine, 'tests/unit/sentinelle-par-standards-a-l-essai.test.js'))).toBe(false);
        expect(existsSync(path.join(racine, 'tests/integration/par-standards-a-l-essai.spec.js'))).toBe(false);
    });
});
