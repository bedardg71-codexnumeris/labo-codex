// 1.322 (1er janv. 2027) — les pertes de données de l'audit d'intégrité du 1er janvier, côté fonctions.
//
//   B. Ouvrir un codex qui ne porte pas la bibliothèque des tableaux modèles laissait les modèles d'ici et
//      retirait leurs images : la purge ne lisait que les listes du FICHIER (`_listesDeFichiersQuiRestent`).
//   C. Après une ouverture interrompue, « Mettre à jour le codex » restait permis sans un mot
//      (`_permettreLaMiseAJourMalgreLInterruption`), et la marque n'était dite qu'une fois.
//   D. L'archive d'un trimestre ne prenait pas les fichiers du tableau blanc (`LISTES_DE_FICHIERS` de
//      js/reserve-trimestre.js, que lisent « Vérifier », « Faire revenir » et « Renvoyer »).
//   A. Un seul onglet : `fermerEcritures` de js/db.js (le geste entier est jugé dans Chromium par
//      tests/integration/un-seul-onglet-2027-01-01.spec.js).
//
// Les gestes entiers : tests/integration/renvoi-garde-le-tableau-blanc-2027-01-01.spec.js,
// codex-garde-les-images-des-modeles-2027-01-01.spec.js et codex-ouverture-interrompue-2026-12-30.spec.js.

import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerCodex } from './_helpers/charger-codex.js';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');

describe('B · les listes de fichiers que l\'ouverture d\'un codex laisse en place', () => {
    const Codex = chargerCodex().Codex;
    const STOCKAGE = [
        'imagesTableauxBibliotheque', 'tableauxBibliotheque', 'fichiersModelisation',
        'a2031_fichiersTravaux', 'a2031_imagesTableauBlanc', 'demo_fichiersTravaux', 'cours', 'trimestres'
    ];

    it('⭐ un codex sans bibliothèque de tableaux modèles : la liste globale de leurs images reste, donc ses fichiers', () => {
        const duFichier = { a2031_fichiersTravaux: [], cours: [] };
        expect(Codex.listesDeFichiersQuiRestent(duFichier, STOCKAGE).sort())
            .toEqual(['demo_fichiersTravaux', 'fichiersModelisation', 'imagesTableauxBibliotheque']);
    });

    it('une liste que le fichier porte est remplacée : elle ne garde rien d\'ici', () => {
        const duFichier = { imagesTableauxBibliotheque: [{ id: 'TI_du_fichier' }], fichiersModelisation: [] };
        expect(Codex.listesDeFichiersQuiRestent(duFichier, STOCKAGE)).toEqual(['demo_fichiersTravaux']);
    });

    it('une liste de trimestre absente du fichier part avec son trimestre : elle ne garde rien', () => {
        expect(Codex.listesDeFichiersQuiRestent({}, ['a2031_imagesTableauBlanc', 'h2032_fichiersModelisation', 'a2031_corbeilleFichiers'])).toEqual([]);
    });

    it('rien à lire : aucune liste, sans lever', () => {
        expect(Codex.listesDeFichiersQuiRestent(null, null)).toEqual([]);
        expect(Codex.listesDeFichiersQuiRestent({}, [null, 12, 'cours'])).toEqual([]);
    });

    it('la purge de l\'ouverture s\'en sert (la règle ne reste pas une fonction sans appel)', () => {
        const source = lire('js/codex.js');
        expect(source).toContain('await _idsDesListesQuiRestent(donnees, clesStockage)');
        expect(source).toMatch(/var idsGardes = Object\.assign\(\{\}, _idsDuDemo\(listesDuDemoInstalle\), await _idsDesListesQuiRestent/);
    });
});

describe('C · « Mettre à jour le codex » après une ouverture interrompue', () => {
    afterEach(() => { delete globalThis.uiDialogues; });

    function monter({ marque, reponse }) {
        const cles = new Map();
        if (marque) cles.set('_codex_ouvertureEnCours', marque);
        const journal = { dialogues: [], retraits: [] };
        const db = {
            ready: true, init: async () => {},
            get: async (k, def = null) => (cles.has(k) ? cles.get(k) : def),
            set: async (k, v) => { cles.set(k, v); },
            remove: async (k) => { journal.retraits.push(k); cles.delete(k); },
            keys: async () => Array.from(cles.keys()),
            getSync: (k, def = null) => (cles.has(k) ? cles.get(k) : def),
            setSync: (k, v) => { cles.set(k, v); }
        };
        globalThis.uiDialogues = {
            confirmerAction: async (o) => { journal.dialogues.push(o); return reponse; },
            informer: async (o) => { journal.dialogues.push(o); }
        };
        return { Codex: chargerCodex(db).Codex, cles, journal };
    }

    it('sans marque : permis, aucune fenêtre', async () => {
        const { Codex, journal } = monter({ marque: null, reponse: true });
        expect(await Codex._permettreLaMiseAJourMalgreLInterruption()).toEqual({ permis: true, interrompue: false });
        expect(journal.dialogues).toEqual([]);
    });

    it('⭐ marque présente, « Annuler » : refusé, la marque reste', async () => {
        const { Codex, cles, journal } = monter({ marque: { nom: 'codex-fictif.zip', date: '2031-01-01T00:00:00.000Z' }, reponse: false });
        expect(await Codex._permettreLaMiseAJourMalgreLInterruption()).toEqual({ permis: false, interrompue: true });
        expect(cles.has('_codex_ouvertureEnCours')).toBe(true);
        expect(journal.dialogues).toHaveLength(1);
        const d = journal.dialogues[0];
        expect(d.titre).toBe('Ouverture du codex interrompue');
        expect(d.message).toBe('L\'ouverture de « codex-fictif.zip » s\'est arrêtée avant la fin. Luciole contient un mélange de tes données d\'avant et de celles de ce fichier.\n\n' +
            'Mettre à jour le codex maintenant enregistrerait ce mélange. Ouvre plutôt de nouveau le même codex : menu Codex › Ouvrir un codex.');
        expect(d.texteConfirmer).toBe('Mettre à jour quand même');
        expect(d.texteAnnuler).toBe('Annuler');
        expect(d.variante).toBe('danger');
    });

    it('marque présente, « Mettre à jour quand même » : permis, la marque part, la destination sera redemandée', async () => {
        const { Codex, cles } = monter({ marque: { nom: '', date: '2031-01-01T00:00:00.000Z' }, reponse: true });
        expect(await Codex._permettreLaMiseAJourMalgreLInterruption()).toEqual({ permis: true, interrompue: true });
        expect(cles.has('_codex_ouvertureEnCours')).toBe(false);
        expect(lire('js/codex.js')).toContain('if (apresInterruption.interrompue) forcerDialogue = true;');
    });

    it('⭐ le démarrage le dit SANS retirer la marque : elle n\'est retirée que par une ouverture entière ou un oui exprès', () => {
        const source = lire('js/codex.js');
        const debut = source.indexOf('async function _direLOuvertureInterrompue()');
        const corps = source.substring(debut, source.indexOf('\n}\n', debut));
        expect(corps).toContain('uiDialogues.informer');
        expect(corps).not.toContain('_oublierLOuvertureEnCours');
        expect(corps).not.toContain('db.remove');
    });
});

describe('D · l\'archive d\'un trimestre prend les fichiers du tableau blanc', () => {
    const trimestre = lire('js/reserve-trimestre.js');

    it('⭐ une seule liste des listes, tableau blanc compris, rendue aux autres fichiers des Archives', () => {
        expect(trimestre).toContain("var LISTES_DU_TABLEAU_BLANC = ['fichiersModelisation', 'imagesTableauBlanc'];");
        expect(trimestre).toContain("var LISTES_DE_FICHIERS = ['fichiersTravaux', 'corbeilleFichiers'].concat(LISTES_DU_TABLEAU_BLANC);");
        expect(trimestre).toMatch(/LISTES_DE_FICHIERS: LISTES_DE_FICHIERS/);
    });

    it('« Vérifier », « Faire revenir » et « Renvoyer » lisent cette liste, pas une copie de deux noms', () => {
        ['js/reserve-verifier.js', 'js/reserve-emprunter.js', 'js/reserve-renvoyer.js'].forEach((f) => {
            expect(lire(f), f).toMatch(/LISTES_DE_FICHIERS/);
        });
    });

    it('les listes de fichiers par trimestre que le codex connaît sont toutes dans l\'archive', () => {
        const Codex = chargerCodex().Codex;
        const duCodex = Codex.LISTES_DE_FICHIERS.filter((l) => !/Bibliotheque/.test(l));
        const bloc = trimestre.match(/var LISTES_DU_TABLEAU_BLANC = (\[[^\]]+\]);/)[1].replace(/'/g, '"');
        const deLArchive = ['fichiersTravaux', 'corbeilleFichiers'].concat(JSON.parse(bloc));
        duCodex.forEach((l) => expect(deLArchive, l).toContain(l));
    });
});

describe('A · un onglet arrêté n\'écrit plus (js/db.js)', () => {
    const source = lire('js/db.js');

    it('⭐ `fermerEcritures` ferme toutes les portes d\'écriture et de retrait', () => {
        expect(source).toContain('fermerEcritures()');
        const garde = /if \(this\._ecrituresFermees\)/g;
        expect((source.match(garde) || []).length).toBeGreaterThanOrEqual(6);
        const autorisee = source.substring(source.indexOf('_ecritureAutorisee('), source.indexOf('_ecritureAutorisee(') + 600);
        expect(autorisee).toContain('_ecrituresFermees');
    });

    // Verdict du Mac (1er janv. 2027) : au rechargement, sous WebKit, l'ancienne page fermait les écritures de la
    // nouvelle (`window.db` y désignait déjà la base neuve). Le geste : reserve-hors-ligne-lot-b.spec.js, essai 1 bis.
    it('⭐ la garde ne ferme que la base de SA page, et une page partie n\'agit plus', () => {
        const garde = source.substring(0, source.indexOf('const BUDGET_LOCALSTORAGE'));
        expect(garde).not.toMatch(/window\.db\b/);
        expect(garde).toContain('if (maBase && typeof maBase.fermerEcritures === \'function\') maBase.fermerEcritures();');
        expect(garde).toContain('if (pagePartie) return;   // la page s\'en va');
        expect(garde).toContain('if (evenement && evenement.isTrusted) pagePartie = true;');
        expect(source).toContain('window.ongletUnique.lierLaBase(db);');
    });

    it('la base ne s\'ouvre qu\'une fois la main obtenue ; sans Web Locks, elle s\'ouvre sans garde', () => {
        expect(source).toContain('_quandCetOngletALaMain(function() {');
        expect(source).toContain("if (!garde || garde.etat() !== 'attente') { suite(); return; }");
        expect(source).toMatch(/'sans-garde'/);
        expect(source).toContain("navigator.locks");
    });
});
