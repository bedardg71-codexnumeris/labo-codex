import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tranche } from './_helpers/tranche.js';
import { chargerScript } from './_helpers/charger-script.js';

// Sentinelle #678, lot B de la 1.288 (23 déc. 2026) — LA CONCEPTION ET LES PRODUCTIONS SANS FENÊTRE QUI BLOQUE.
//
// Suite de `sentinelle-678-premier-contact-sans-alert` (parcours 1, lot 21). Mesuré sur la branche
// d'assemblage 1.287.0 : 123 `alert()` dans six fichiers (cartouches 40, grilles 30, échelles 27,
// travaux-ui 16, travaux-import 4, productions-import-export 6). Même méthode :
//   · un refus ou un échec court passe par `notifications` (info, warning ou erreur) ;
//   · un message qui énumère ou tient en plusieurs paragraphes passe par `uiDialogues.informer` ;
//   · là où la suite dépendait de la lecture (`alert` arrêtait le code), le code ATTEND la fermeture.
// Les mots restent, sauf les tournures fautives (liste au rapport
// `plans de travail/RAPPORT-2026-12-23-alertes-du-navigateur-678.md`).
//
// Trois fonctions sans appelant sont RETIRÉES plutôt que nommées ici : `importerCommentaires` et sa voisine
// `annulerImportCommentaires` (leur zone n'existe plus dans index.html), `exporterProductionActive`.
// Deux autres sans appelant d'écran sont gardées et converties, parce que des bancs les tiennent :
// `exporterCartoucheActive` (témoin de sentinelle-626) et `appliquerCorrectionIdentite` (jouée par sentinelle-932).
//
// HORS DU LOT : les `confirm(` et `prompt(` de ces fichiers (les rendre asynchrones change leurs appelants).
//
// BREAK-TESTS — journal en fin de fichier.

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');
const horsCommentaires = (src) => src.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');

const FICHIERS = [
    'js/cartouches.js', 'js/grilles.js', 'js/echelles.js',
    'js/travaux-ui.js', 'js/travaux-import.js', 'js/productions-import-export.js'
];

describe('#678 · lot B — plus aucun alert() dans les six fichiers', () => {
    for (const fichier of FICHIERS) {
        it(`${fichier} : aucun alert(), nu ou par window`, () => {
            const code = horsCommentaires(lire(fichier));
            expect(code.match(/(^|[^.\w])alert\(/gm) || []).toEqual([]);
            expect(code.match(/window\.alert\(/g) || []).toEqual([]);
        });
    }

    it('les fonctions sans appelant retirées ne reviennent pas', () => {
        const cartouches = lire('js/cartouches.js');
        const productions = lire('js/productions-import-export.js');
        for (const nom of ['importerCommentaires', 'annulerImportCommentaires']) {
            expect(cartouches).not.toMatch(new RegExp('function\\s+' + nom + '\\s*\\(|window\\.' + nom + '\\s*='));
        }
        expect(productions).not.toMatch(/function\s+exporterProductionActive\s*\(|window\.exporterProductionActive\s*=/);
        expect(lire('index.html')).not.toMatch(/commentairesColles|zoneImportCommentaires/);
    });
});

describe('#678 · lot B — là où la suite dépendait de la lecture, le code attend', () => {
    it('supprimer une grille : les deux refus et la réserve du déplacement attendent la fermeture', () => {
        const corps = tranche(lire('js/grilles.js'), 'async function supprimerGrilleAvecPorteDeSortie(', 'async function _phraseExemplaireDeBibliotheque(');
        expect(corps.match(/await uiDialogues\.informer\(/g)).toHaveLength(3);
        expect(corps).not.toMatch(/(?<!await )uiDialogues\.informer\(/);
        // La réserve se lit AVANT que la grille parte.
        const reserve = corps.indexOf("await uiDialogues.informer({ titre: 'Déplacement effectué, avec une réserve à te signaler.'");
        const retrait = corps.indexOf('await _retirerGrilleDeLaListe(grilleId, options)');
        expect(reserve).toBeGreaterThan(-1);
        expect(retrait).toBeGreaterThan(reserve);
    });

    it('supprimer ou remplacer une échelle : les deux refus attendent la fermeture', () => {
        const corps = tranche(lire('js/echelles.js'), 'async function supprimerOuRemplacerEchelle(', 'async function _phraseExemplaireEchelle(');
        expect(corps.match(/await uiDialogues\.informer\(/g)).toHaveLength(2);
        expect(corps).not.toMatch(/(?<!await )uiDialogues\.informer\(/);
    });

    it('l\'import des fichiers en attente dit son bilan : vert sans erreur, orange dès qu\'un fichier a échoué', () => {
        const corps = tranche(lire('js/travaux-ui.js'), 'async function lancerImport(', 'async function ouvrirFichier(');
        expect(corps).toContain("notifications[resultat.erreurs > 0 ? 'warning' : 'succes'](`Import terminé : ");
    });
});

describe('#678 · lot B — les mots : gardés, sauf les tournures fautives', () => {
    it('le vouvoiement est parti des six fichiers', () => {
        const ui = lire('js/travaux-ui.js');
        expect(ui).toContain("notifications.warning('Sélectionne une production.');");
        expect(ui).toContain("notifications.warning('Sélectionne un·e étudiant·e ou une production.');");
        expect(ui).not.toContain('Veuillez sélectionner');
        expect(lire('js/grilles.js')).toContain("notifications.warning('Aucune grille à ajouter.', 'Crée d\\'abord des grilles.');");
        expect(lire('js/echelles.js')).toContain("notifications.warning('Aucune échelle à ajouter.', 'Crée d\\'abord des échelles.');");
        for (const f of ['js/grilles.js', 'js/echelles.js']) expect(lire(f)).not.toMatch(/Créez d\\?'abord/);
    });

    it('le réimport d\'un fichier a retrouvé ses accents', () => {
        const imp = lire('js/travaux-import.js');
        expect(imp).toContain("notifications.erreur('Type de fichier non accepté.');");
        expect(imp).toContain("notifications.erreur('Le contenu du fichier ne correspond pas à son extension.', 'Réimport refusé.');");
        expect(imp).toContain("notifications.erreur('Erreur lors du réimport : ' + e.message);");
    });

    it('un message à deux paragraphes garde ses deux phrases : le titre, puis le détail', () => {
        for (const f of ['js/cartouches.js', 'js/grilles.js', 'js/echelles.js']) {
            expect(lire(f)).toContain('notifications.warning(`« ${nomEnConflit} » est déjà dans ce trimestre.`, `Pour en avoir un second exemplaire, utilise « Dupliquer ».`);');
        }
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// Joué : un geste refusé parle par les avis de l'application, et `alert` natif jette s'il est appelé.
function monterGrilles() {
    const vus = [];
    const noter = (type) => (m, d) => vus.push(d === undefined || d === '' ? [type, m] : [type, m, d]);
    const store = { a2099_grillesTemplates: [{ id: 'GR_1', nom: 'Grille fictive', criteres: [] }] };
    const win = chargerScript('js/grilles.js', {
        db: {
            get: async (k) => store[k], getSync: (k, d) => (k in store ? store[k] : d),
            set: async (k, v) => { store[k] = v; }, setSync: (k, v) => { store[k] = v; },
            modifier: async (k, mutateur, defaut) => { store[k] = await mutateur(k in store ? store[k] : defaut); return store[k]; }
        },
        cle: (k) => 'a2099_' + k, echapperHtml: (t) => String(t == null ? '' : t),
        alert: () => { throw new Error('alert() natif appelé (#678)'); },
        confirm: () => { throw new Error('aucune question attendue'); },
        notifications: { succes: noter('succes'), erreur: noter('erreur'), info: noter('info'), warning: noter('warning') },
        document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {},
            body: { insertAdjacentHTML() {} }, createElement: () => ({ setAttribute() {}, appendChild() {}, style: {}, classList: { add() {}, remove() {} } }) }
    });
    return { win, vus };
}

describe('#678 · lot B — joué dans grilles.js', () => {
    it('dupliquer une grille introuvable : avis d\'erreur, mots d\'avant', async () => {
        const { win, vus } = monterGrilles();
        await win.dupliquerGrille('GR_ABSENTE');
        expect(vus).toEqual([['erreur', 'Grille introuvable']]);
    });

    it('enregistrer une grille sans nom : avis orange, mots d\'avant', async () => {
        const { win, vus } = monterGrilles();
        await win.sauvegarderGrilleTemplate();
        expect(vus).toEqual([['warning', 'Le nom de la grille est obligatoire']]);
    });
});

// BREAK-TESTS VÉRIFIÉS le 23 déc. 2026 (chaque retour arrière rend le banc rouge, puis est annulé) :
//   · un `alert('x')` remis dans js/echelles.js → « js/echelles.js : aucun alert() » rouge ;
//   · `await` retiré devant la réserve du déplacement (grilles.js) → « supprimer une grille » rouge ;
//   · `notifications.erreur('Grille introuvable')` remis en `alert(...)` dans `dupliquerGrille` → le banc joué
//     rouge (« alert() natif appelé (#678) »).
