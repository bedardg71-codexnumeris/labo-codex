import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerAvecInterne, fauxDocument, echapperHtml } from './_helpers/bac-suivi.js';
import { tranche } from './_helpers/tranche.js';

// SENTINELLE — 1.305, LOT B DU MÉNAGE : L'IMPORT ET SES DOUBLONS (#615).
// Consigne : CONSIGNE-2026-12-27-menage-du-code.md, lot B. Rapport : plans de travail/RAPPORT-2026-12-27-menage-du-code.md.
//
// Ce que le lot fait :
//  - « Renommer pour distinguer » sort de la fenêtre « Confirmer l'import » (décision D3 = A), avec ses deux
//    fonctions et ses règles d'apparence ;
//  - l'ancien chemin d'import (`lancerImport`, ses boutons, l'élément `.travaux-import-actions` que rien ne créait)
//    est retiré ; sa garde #678 (orange dès qu'un fichier a échoué) passe sur le chemin vivant ;
//  - la carte « Plusieurs fichiers » reconnaît une reprise à son drapeau `estReprise`, et plus seulement au suffixe
//    « _-_Jeton_ » du nom, qui reste lu pour les fichiers plus anciens ;
//  - la copie de `livrableAdditionnel` que personne ne lisait n'est plus écrite ; le drapeau, lui, reste.
//
// BREAK-TEST (27 déc. 2026) : jouée sur la 1.304.0 (9edeb4e), les cinq essais rougissent.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');
const sansCommentaires = (code) => code.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter((l) => !/^\s*\/\//.test(l)).map((l) => l.replace(/\s\/\/ .*$/, '')).join('\n');

function monterDoublonsUI() {
    const win = {};
    chargerAvecInterne('js/travaux-doublons-ui.js', { document: fauxDocument({}, {}), echapperHtml }, win, ['_detecterPattern']);
    return win.__audit['travaux-doublons-ui.js']._detecterPattern;
}

describe('1.305, lot B — ce qui est retiré ne revient pas', () => {
    it('ni « Renommer pour distinguer », ni l\'ancien chemin d\'import, dans le code, les pages et les règles d\'apparence', () => {
        const sources = ['js/travaux-ui.js', 'js/travaux-import.js', 'js/travaux-doublons-ui.js', 'js/main.js', 'index.html']
            .map((f) => ({ f, code: sansCommentaires(lire(f)) }))
            .concat([{ f: 'styles.css', code: lire('styles.css') }]);
        const retires = ['renommerDoublon', 'renommerFichierDansFile', 'travaux-doublon-renommer', 'travaux-doublon-feedback',
            'rename-doublon-', 'Renommer pour distinguer', 'renomme celui en cours d', 'genererBoutonsActions',
            'travaux-import-actions', 'travauxUI.lancerImport', 'function lancerImport', 'lancerImport:',
            'travauxUI.ouvrirPreparation"', 'ouvrirPreparation:'];
        const trouves = [];
        for (const { f, code } of sources) for (const nom of retires) if (code.includes(nom)) trouves.push(f + ' : ' + nom);
        expect(trouves).toEqual([]);
    });
});

describe('1.305, lot B — une reprise est reconnue à son drapeau', () => {
    it('la carte « Plusieurs fichiers » classe « jeton » un cas dont un fichier porte `estReprise`, sans suffixe dans le nom', () => {
        const detecter = monterDoublonsUI();
        expect(detecter({ fichiers: [{ nomFichier: 'copie-a.pdf' }, { nomFichier: 'copie-b.pdf', estReprise: true }] })).toBe('jeton');
        // L'ancienne convention reste lue.
        expect(detecter({ fichiers: [{ nomFichier: 'copie-a.pdf' }, { nomFichier: 'copie_-_Jeton_1.pdf' }] })).toBe('jeton');
        // Sans l'un ni l'autre : décision manuelle. Un drapeau faux ou absent ne suffit pas.
        expect(detecter({ fichiers: [{ nomFichier: 'copie-a.pdf', estReprise: false }, { nomFichier: 'copie-b.pdf' }] })).toBe('plusieurs-fichiers');
    });

    it('le relevé des cas transporte le drapeau jusqu\'à la carte', () => {
        const corps = tranche(lire('js/travaux-resolution.js'), 'fichiers: lot.map((f, i) => ({', 'indicesCause: _analyserCauseDoublons(lot)');
        expect(corps).toContain('estReprise: f.estReprise === true');
    });
});

describe('1.305, lot B — le chemin vivant de l\'import', () => {
    it('ne recopie plus `livrableAdditionnel` dans les métadonnées, et lit toujours le drapeau pour ne pas crier au doublon', () => {
        const code = sansCommentaires(lire('js/travaux-import.js'));
        expect(code).not.toContain('livrableAdditionnel: fichierPrepare.livrableAdditionnel');
        expect(code.match(/fichierPrepare\.livrableAdditionnel/g)).toHaveLength(2);
        expect(code).toContain('fNouveau.livrableAdditionnel');
        expect(sansCommentaires(lire('js/travaux-ui.js'))).toContain('d.fichierPrepare.livrableAdditionnel = true');
    });

    it('dit son bilan en orange dès qu\'un fichier a échoué (#678), au seul endroit où un import se termine', () => {
        const corps = tranche(lire('js/travaux-ui.js'), 'async function executerImportPipeline(', 'async function traiterDoublonsImport(');
        expect(corps).toContain("notifications[resultat.erreurs > 0 ? 'warning' : 'succes'](msg, details.join(");
        expect(corps).not.toContain('notifications.succes(msg');
    });
});
