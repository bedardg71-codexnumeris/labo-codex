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
// LOT A DE LA 1.301 (24 déc. 2026) — LES QUESTIONS AUSSI. Mesuré sur la branche du lot C de la 1.300 : 29 `confirm(`
// et 4 `prompt(` dans cinq de ces fichiers (cartouches 7 ; grilles 10 et 2 ; échelles 5 et 2 ; travaux-ui 6 ;
// productions-import-export 1). Ils passent par `uiDialogues` :
//   · une question → `confirmerAction`, dont le bouton porte le VERBE du geste (jamais « Confirmer ») ; ce qui
//     détruit est rouge (`variante: 'danger'`), et le focus s'ouvre alors sur « Annuler » ;
//   · un nom à donner → `demanderSaisie` ; un numéro à taper dans une liste → `demanderChoix` (on coche) ;
//   · rien ne s'exécute avant la réponse : chaque appel est attendu (`await`).
// Rapport : `plans de travail/RAPPORT-2026-12-24-questions-du-navigateur-678.md`.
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
        // 1.305, lot B (27 déc. 2026) : l'ancien chemin `lancerImport` est retiré ; la garde suit le chemin vivant.
        const corps = tranche(lire('js/travaux-ui.js'), 'async function executerImportPipeline(', 'async function traiterDoublonsImport(');
        expect(corps).toContain("notifications[resultat.erreurs > 0 ? 'warning' : 'succes'](msg, details.join(");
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
        grilleTemplateActuelle: null,   // déclarée dans js/config.js en production, avant grilles.js
        alert: () => { throw new Error('alert() natif appelé (#678)'); },
        confirm: () => { throw new Error('aucune question attendue'); },
        notifications: { succes: noter('succes'), erreur: noter('erreur'), info: noter('info'), warning: noter('warning') },
        document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {},
            body: { insertAdjacentHTML() {} }, createElement: () => ({ setAttribute() {}, appendChild() {}, style: {}, classList: { add() {}, remove() {} } }) }
    });
    return { win, vus };
}

describe('#678 · lot B — joué dans grilles.js', () => {
    it('garder en bibliothèque une grille introuvable : avis d\'erreur, mots d\'avant', async () => {
        const { win, vus } = monterGrilles();
        // 1.305, lot E (27 déc. 2026) : l'ancienne `dupliquerGrille` est retirée avec l'ancien éditeur ; le même avis
        // se joue par une porte vivante, « Garder dans ma bibliothèque ».
        await win.garderGrilleDansBibliotheque('GR_ABSENTE');
        expect(vus).toEqual([['erreur', 'Grille introuvable']]);
    });

    it('enregistrer une grille sans nom : avis orange, mots d\'avant', async () => {
        const { win, vus } = monterGrilles();
        await win.sauvegarderGrilleTemplate();
        expect(vus).toEqual([['warning', 'Le nom de la grille est obligatoire']]);
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// LOT A DE LA 1.301 — plus aucune question du navigateur dans ces six fichiers.
const QUESTIONS = { 'js/cartouches.js': [7, 0, 0], 'js/grilles.js': [10, 0, 1], 'js/echelles.js': [5, 1, 1], 'js/travaux-ui.js': [5, 0, 0], 'js/productions-import-export.js': [1, 0, 0] };
// 1.305, lot E (27 déc. 2026) : grilles.js perd sa seule saisie, le nom demandé par l'ancienne `dupliquerGrille`, retirée sans appelant.
// 1.305, lot B (27 déc. 2026) : travaux-ui.js passe de 6 à 5, la question de l'ancien chemin `lancerImport` étant retirée avec lui.

/** Les options d'un appel `uiDialogues.<methode>({ … })`, de son accolade ouvrante à celle qui la ferme. */
function appelsDe(code, methode) {
    const rendus = [];
    const marque = 'uiDialogues.' + methode + '({';
    let i = code.indexOf(marque);
    while (i !== -1) {
        let k = i + marque.length - 1, prof = 0, guillemet = null;
        for (; k < code.length; k++) {
            const c = code[k];
            if (guillemet) { if (c === '\\') k++; else if (c === guillemet) guillemet = null; continue; }
            if (c === '\'' || c === '"' || c === '`') { guillemet = c; continue; }
            if (c === '{') prof++;
            else if (c === '}' && --prof === 0) break;
        }
        rendus.push({ avant: code.slice(Math.max(0, i - 6), i), options: code.slice(i + marque.length - 1, k + 1) });
        i = code.indexOf(marque, k);
    }
    return rendus;
}

describe('#678 · lot A (1.301) — plus aucun confirm() ni prompt() dans les six fichiers', () => {
    for (const fichier of FICHIERS) {
        it(`${fichier} : aucun confirm() ni prompt(), nu ou par window`, () => {
            const code = horsCommentaires(lire(fichier));
            expect(code.match(/(^|[^.\w])(confirm|prompt)\(/gm) || []).toEqual([]);
            expect(code.match(/window\.(confirm|prompt)\(/g) || []).toEqual([]);
        });
    }

    for (const [fichier, [nbQuestions, nbSaisies, nbChoix]] of Object.entries(QUESTIONS)) {
        it(`${fichier} : ses questions sont là (garde de non-vide), attendues, et leur bouton dit le geste`, () => {
            const code = horsCommentaires(lire(fichier));
            const questions = appelsDe(code, 'confirmerAction');
            const saisies = appelsDe(code, 'demanderSaisie');
            const choix = appelsDe(code, 'demanderChoix');
            // Au moins autant qu'au jour du lot : un autre lot peut en ajouter, aucun ne peut en perdre sans le dire.
            expect(questions.length).toBeGreaterThanOrEqual(nbQuestions);
            expect(saisies.length).toBeGreaterThanOrEqual(nbSaisies);
            expect(choix.length).toBeGreaterThanOrEqual(nbChoix);
            for (const appel of [...questions, ...saisies, ...choix]) {
                expect(appel.avant, 'rien ne s\'exécute avant la réponse : ' + appel.options.slice(0, 60)).toMatch(/await $/);
                // Le bouton : un verbe écrit sur place, ou la variable qui le porte (`verbe`, cartouche de la Bibliothèque ;
                // `MOTS_REUNIR.confirmer`, « Réunir » deux grilles, 1.296 : rien n'est effacé, donc pas de rouge).
                expect(appel.options, 'bouton sans verbe : ' + appel.options.slice(0, 60)).toMatch(/texteConfirmer: ('[A-ZÉ][^']+'|verbe|MOTS_REUNIR\.confirmer)/);
                expect(appel.options).not.toMatch(/texteConfirmer: '(Confirmer|OK|Oui)'/);
            }
        });
    }

    it('S4 : la question qui supprime ou remplace a un bouton rouge ; celle qui continue, importe ou ajoute ne l\'a pas', () => {
        for (const fichier of Object.keys(QUESTIONS)) {
            for (const { options } of appelsDe(horsCommentaires(lire(fichier)), 'confirmerAction')) {
                if (/texteConfirmer: MOTS_REUNIR\.confirmer/.test(options)) continue;   // « Réunir » n'efface rien
                const verbe = (options.match(/texteConfirmer: '([^']+)'/) || [])[1] || 'verbe';
                const rouge = /variante: 'danger'/.test(options);
                if (/^(Supprimer|Supprimer les deux|verbe)$/.test(verbe)) expect(rouge, fichier + ' · ' + verbe).toBe(true);
                // « Remplacer » : rouge là où le fichier remplacé part à la corbeille (la porte de la réassignation).
                if (verbe === 'Remplacer' && fichier === 'js/travaux-ui.js') expect(rouge, fichier + ' · ' + verbe).toBe(true);
                if (/^(Continuer|Importer|Ajouter|Déplacer)$/.test(verbe)) expect(rouge, fichier + ' · ' + verbe).toBe(false);
            }
        }
    });

    it('les parenthèses qui nommaient les boutons du navigateur sont parties avec lui', () => {
        const ui = lire('js/travaux-ui.js');
        expect(ui).not.toContain('OK = supprimer les deux');
        expect(ui).toContain("texteConfirmer: 'Supprimer les deux', variante: 'danger'");
        for (const f of ['js/grilles.js', 'js/echelles.js']) expect(horsCommentaires(lire(f))).not.toMatch(/Entre le numéro/);
    });

    it('le fichier à re-déposer se dit au tutoiement', () => {
        const imp = lire('js/travaux-import.js');
        expect(imp).toContain("Le fichier original n\\'est plus disponible (session expirée). Re-dépose le fichier.");
        expect(imp).not.toContain('Veuillez');
    });

    it('la fenêtre de choix garde les paragraphes de sa question (`preformate`)', () => {
        const corps = tranche(lire('js/ui-dialogues.js'), 'function demanderChoix(options) {', 'function demanderAction(options) {');
        expect(corps).toContain("if (options.preformate && question.style) question.style.whiteSpace = 'pre-wrap';");
    });
});

// Joué : la réponse décide, et rien ne part avant elle.
function monterGrillesAvecQuestions(reponse) {
    const questions = [];
    const store = {};
    const win = chargerScript('js/grilles.js', {
        db: { get: async (k) => store[k], getSync: (k, d) => (k in store ? store[k] : d), set: async () => {}, setSync: () => {},
            // `undefined` = rien à écrire : le contrat de la file (sans lui, une lecture sans écriture effaçait la clé).
            modifier: async (k, mutateur, defaut) => { const r = await mutateur(k in store ? store[k] : defaut); if (r !== undefined) store[k] = r; return r; } },
        modifierEtAnnoncer: async (k, mutateur, defaut) => { const r = await mutateur(k in store ? store[k] : defaut); if (r !== undefined) store[k] = r; return r; },
        cle: (k) => 'a2099_' + k, echapperHtml: (t) => String(t == null ? '' : t),
        alert: () => { throw new Error('alert() natif appelé (#678)'); },
        confirm: () => { throw new Error('confirm() natif appelé (#678)'); },
        prompt: () => { throw new Error('prompt() natif appelé (#678)'); },
        uiDialogues: { confirmerAction: async (o) => { questions.push(o); return reponse; } },
        notifications: { succes() {}, erreur() {}, info() {}, warning() {} }, grilleTemplateActuelle: null,
        document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {},
            body: { insertAdjacentHTML() {} }, createElement: () => ({ setAttribute() {}, appendChild() {}, style: {}, classList: { add() {}, remove() {} } }) }
    });
    return { win, questions, store };
}

function monterFileDImport(reponse, pendantLaQuestion) {
    const file = [{ nomFichier: 'production-fictive-1.pdf' }, { nomFichier: 'production-fictive-2.pdf' }];
    const retraits = [];
    const questions = [];
    const win = chargerScript('js/travaux-ui.js', {
        travauxImport: { obtenirFileDAttente: () => file, retirerFichier: (i) => { retraits.push(i); file.splice(i, 1); } },
        travauxStockage: {}, obtenirDonneesSelonMode: () => [], echapperHtml: (s) => String(s),
        confirm: () => { throw new Error('confirm() natif appelé (#678)'); },
        uiDialogues: { confirmerAction: async (o) => { questions.push(o); if (pendantLaQuestion) pendantLaQuestion(file); return reponse; } },
        setTimeout: () => 0, clearTimeout: () => {}
    }, { addEventListener: () => {}, removeEventListener: () => {} });
    return { win, file, retraits, questions };
}

describe('#678 · lot A (1.301) — joué : supprimer et retirer, dont le refus', () => {
    // ↻ 1.306 (27 déc. 2026, #628) : la liste compacte de l'ancien éditeur et son bouton « Supprimer » sont
    // retirés (plus rien ne les atteignait). Les deux cas passent par le bouton vivant, celui de la fiche
    // d'une grille enregistrée (`supprimerCritereGrille`) : même question, même bouton rouge.
    const grilleFictive = () => [{ id: 'GRILLE_FICTIVE', nom: 'Grille fictive',
        criteres: [{ id: 'CR_1', nom: 'Critère fictif 1' }, { id: 'CR_2', nom: 'Critère fictif 2' }] }];
    const idsDesCriteres = (store) => store['a2099_grillesTemplates'][0].criteres.map((c) => c.id);

    it('supprimer un critère d\'une grille : la question d\'avant, un bouton rouge « Supprimer » ; refusée, le critère reste', async () => {
        const { win, questions, store } = monterGrillesAvecQuestions(false);
        store['a2099_grillesTemplates'] = grilleFictive();
        await win.supprimerCritereGrille('GRILLE_FICTIVE', 0);
        expect(questions).toHaveLength(1);
        expect(questions[0]).toMatchObject({ message: 'Es-tu sûr de vouloir supprimer ce critère ?', texteConfirmer: 'Supprimer', variante: 'danger' });
        expect(idsDesCriteres(store)).toEqual(['CR_1', 'CR_2']);
    });

    it('la même, acceptée : le critère part, l\'autre reste', async () => {
        const { win, questions, store } = monterGrillesAvecQuestions(true);
        store['a2099_grillesTemplates'] = grilleFictive();
        await win.supprimerCritereGrille('GRILLE_FICTIVE', 0);
        expect(questions).toHaveLength(1);
        expect(idsDesCriteres(store)).toEqual(['CR_2']);
    });

    it('retirer un fichier de la file d\'import : refusé, rien ne part ; accepté, lui seul part', async () => {
        const refus = monterFileDImport(false);
        await refus.win.travauxUI.retirerFichierPipeline(0);
        expect(refus.questions[0]).toMatchObject({ message: 'Retirer « production-fictive-1.pdf » de la liste ?', texteConfirmer: 'Retirer' });
        expect(refus.retraits).toEqual([]);

        const accord = monterFileDImport(true);
        await accord.win.travauxUI.retirerFichierPipeline(0);
        expect(accord.retraits).toEqual([0]);
        expect(accord.file.map((f) => f.nomFichier)).toEqual(['production-fictive-2.pdf']);
    });

    it('la file a bougé pendant la question : le fichier venu à cet index n\'est pas retiré à la place de l\'autre', async () => {
        const banc = monterFileDImport(true, (file) => { file.shift(); });
        await banc.win.travauxUI.retirerFichierPipeline(0);
        expect(banc.retraits).toEqual([]);
        expect(banc.file.map((f) => f.nomFichier)).toEqual(['production-fictive-2.pdf']);
    });
});

// BREAK-TESTS VÉRIFIÉS le 23 déc. 2026 (chaque retour arrière rend le banc rouge, puis est annulé) :
//   · un `alert('x')` remis dans js/echelles.js → « js/echelles.js : aucun alert() » rouge ;
//   · `await` retiré devant la réserve du déplacement (grilles.js) → « supprimer une grille » rouge ;
//   · `notifications.erreur('Grille introuvable')` remis en `alert(...)` dans `garderGrilleDansBibliotheque` (refait le 27 déc. 2026, lot E de la 1.305) → le banc joué
//     rouge (« alert() natif appelé (#678) »).
