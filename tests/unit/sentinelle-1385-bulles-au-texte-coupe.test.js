import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// #1385 (28 déc. 2026, lot B de janvier) — DES BULLES DE PARCOURS AU TEXTE COUPÉ, OU AU BOUTON HORS DE LA VUE.
//
// Rejoué le 28 déc. sous WebKit de Linux à 1180 × 820, 1180 × 690 et 820 × 1180, sur main (1.308.0) :
//   - « Recevoir », « Nous faisons », « Ta rétroaction » (2 sur 4) : la bulle, limitée à 384 px (254 px à 1180 × 690),
//     coupait ses deux dernières phrases et la consigne, qui seule dit où est « Verrouiller » ;
//   - « Lire ta classe », « Nous faisons », bulle 1 : limitée à 254 px, une seule ligne de texte visible ;
//   - « Suivre ton groupe par cibles », « Le niveau retenu » (9 sur 12) : « Fermer » sorti de 68 px par le haut ;
//   - « Automatiser tes commentaires », « Ce que l'étudiant·e lit » : NON reproduit (bulle entière aux trois tailles).
// Correctifs par étape, avec ce que le moteur offre déjà (`entiere`) ; `placerBulle` n'est pas touché.
// Cette sentinelle garde la DÉCLARATION des étapes ; le rendu se juge à l'écran (WebKit, puis Safari et iPad).
// Break-test (28 déc. 2026) : chaque `entiere: true` retiré tour à tour, et la cible du défilement ramenée à
// l'historique : le cas correspondant rougit.

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');
const bloc = (src, debut, fin) => {
    const i = src.indexOf(debut);
    expect(i, 'repère introuvable : ' + debut).toBeGreaterThan(-1);
    const j = src.indexOf(fin, i);
    expect(j, 'fin introuvable : ' + fin).toBeGreaterThan(i);
    return src.slice(i, j);
};

describe('#1385 — les étapes dont la bulle ne se coupe plus', () => {
    it('« Recevoir », « Ta rétroaction » : les deux voies déclarent `entiere`', () => {
        const src = lire('js/parcours-recevoir.js');
        expect(bloc(src, 'var ETAPE_7_FICHIER = {', '};')).toMatch(/\bentiere: true\b/);
        expect(bloc(src, 'var ETAPE_7_SANS_FICHIER = {', '};')).toMatch(/\bentiere: true\b/);
    });
    it('« Lire ta classe », « Nous faisons », bulle 1 déclare `entiere`', () => {
        const src = lire('js/parcours-lire-ta-classe.js');
        const premiere = src.split('\n').find((l) => l.indexOf('etape(MECANIQUE[0], { titre: T_P[0].titre') !== -1);
        expect(premiere, 'la première étape de « Nous faisons »').toBeTruthy();
        expect(premiere).toMatch(/\bentiere: true\b/);
    });
    it('le moteur sait encore ce que veut dire `entiere` : la bulle ne se limite à aucune bande libre', () => {
        const moteur = lire('js/parcours-moteur.js');
        const f = bloc(moteur, 'function moinsCouvrir(b, evites, place, secondaires) {', '\n    }\n');
        expect(f.indexOf('if (e && e.entiere) return place;')).toBeGreaterThan(-1);
        expect(f.indexOf('if (e && e.entiere) return place;'), 'avant la bande libre').toBeLessThan(f.indexOf('tenirDansLaBandeLibre(b, evites, secondaires)'));
    });
});

describe('#1385 — « Le niveau retenu » : « Fermer » reste à l\'écran', () => {
    it('à l\'ouverture de la fenêtre, c\'est la rangée de « Fermer » qui vient en haut de la vue, l\'historique sous elle', () => {
        const src = lire('js/parcours-cibles.js');
        const etape = bloc(src, '// 9 · Le niveau retenu', '// 10 · La note du cours');
        expect(etape).toContain("var b = boutonFermerFenetre();");
        expect(etape).toContain("var h = (b && b.closest('.modal-actions')) || historiqueDeLaFenetre();");
        expect(etape).not.toContain("var h = historiqueDeLaFenetre();");
    });
    it('dans la fenêtre, la rangée de « Fermer » précède l\'historique (sinon l\'amener en haut le cacherait)', () => {
        const src = lire('js/tableau-cibles.js');
        const i = src.indexOf('<div class="modal-actions"><button type="button" class="btn btn-neutre" data-tc="fermer">');
        const j = src.indexOf('<section class="tc-historique"><h4 class="tc-section-titre">${esc(MOTS.historique)}</h4>');
        expect(i).toBeGreaterThan(-1);
        expect(j).toBeGreaterThan(i);
    });
});
