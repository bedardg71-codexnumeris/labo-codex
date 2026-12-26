import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { releverJs, releverHtml } from './_helpers/releve-copie.js';

// « COPIE » DEVIENT « PRODUCTION » (22 déc. 2026 ; décision de Grégoire du 20 déc., 21 h 17).
// Consigne : la copie d'un·e étudiant·e s'appelle « production » dans les textes que l'utilisateur lit.
//
// Ce banc relit chaque fichier que le lot a touché et relève les textes qui disent encore « copie ». Chacun doit
// être dans la liste blanche (`tests/fixtures/copie-devient-production/liste-blanche.json`), sous l'une de trois
// rubriques :
//   - `garde`     : le sens « duplicata » (« Créer une copie », « copie d’essai », le presse-papiers), qui reste ;
//                   et, depuis le 25 déc. 2026 (Grégoire, 13 h 27), cinq passages de la carte d'Aide « Ce que Luciole
//                   fait des noms » où « copie » nomme le FICHIER remis, à côté de « production » (le travail demandé) ;
//   - `douteux`   : les cas que le lot n'a pas tranchés (rapport du 22 déc., section 2), à vider à mesure que
//                   Grégoire les tranche ;
//   - `technique` : ce qui n'est pas lu à l'écran (noms des objectifs de la mesure d'usage, étapes d'un journal,
//                   commentaires d'un gabarit HTML, nom de fichier de repli).
// Un texte neuf qui dit « copie » pour le travail d'un·e étudiant·e fait rougir le banc : on écrit « production »,
// ou on l'inscrit dans la liste avec sa raison. Un extrait de la liste que plus rien ne dit le fait rougir aussi :
// la liste ne garde pas de permission morte.

const RACINE = path.resolve(import.meta.dirname, '..', '..');
const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');
const LISTE = JSON.parse(lire('tests/fixtures/copie-devient-production/liste-blanche.json'));
const RUBRIQUES = ['garde', 'douteux', 'technique'];

const releve = (f) => (f.endsWith('.html') ? releverHtml(lire(f)) : releverJs(lire(f))).sort();
const permis = (f) => RUBRIQUES.reduce((a, r) => a.concat(LISTE[r][f] || []), []).sort();

describe('« copie » devient « production » : ce qui dit encore « copie » est dans la liste blanche', () => {
    it('la liste porte ses trois rubriques et les fichiers du lot', () => {
        for (const r of RUBRIQUES) expect(LISTE[r], r).toBeTypeOf('object');
        expect(LISTE.fichiers.length).toBeGreaterThan(40);
        expect(LISTE.fichiers).toContain('index.html');
        // Une rubrique ne nomme que des fichiers du lot.
        for (const r of RUBRIQUES) for (const f of Object.keys(LISTE[r])) expect(LISTE.fichiers, r + ' : ' + f).toContain(f);
    });

    it.each(LISTE.fichiers)('%s : chaque « copie » restante est permise, et chaque permission sert', (f) => {
        expect(releve(f)).toEqual(permis(f));
    });

    it('le relevé voit un texte neuf (break-test tenu dans le banc)', () => {
        expect(releverJs("var m = { titre: 'Importer des copies', cle: 'copies' }; console.warn('une copie');"))
            .toEqual(['Importer des copies']);
        expect(releverJs('var t = `<p>Dépose la copie de ${nom}</p>`;')).toEqual(['<p>Dépose la copie de']);
        expect(releverHtml('<!-- une copie --><p id="aucune-copie" title="Ouvrir la copie">Texte</p><script>var copie = " la copie ";</script>'))
            .toEqual(['<p title="Ouvrir la copie">Texte</p>']);
    });

    it('les textes validés par Grégoire (groupes 2 et 3) sont en place', () => {
        const liste = lire('js/liste-evaluations.js');
        for (const t of ['productions sélectionnées', 'productions mises à la corbeille.', 'productions réassignées',
            'Production sans étudiant·e', 'production déjà évaluée', 'deux productions d’un·e même étudiant·e sont cochées',
            'Cette production est une reprise : appliquer un jeton de reprise sur la production choisie',
            'Le fichier garde son étudiant·e et sa production ; rien n’a été modifié.', 'plus de fichier lié', 'sans fichier lié']) {
            expect(liste, t).toContain(t);
        }
        expect(lire('js/evaluation-sauvegarde.js')).toContain("notifications.warning('Production incomplète'");
        expect(lire('js/wizard-pratique-v2.js')).toContain('Quand tu marques une production non recevable (plagiat, IA non autorisée), que devient-elle dans la note');
        expect(lire('index.html')).toContain('Productions non remises, non recevables, soupçonnées ou incomplètes');
    });

    it('les Nouvelles passées ne sont pas réécrites', () => {
        expect(LISTE.fichiers).not.toContain('js/changelog-data.js');
    });
});
