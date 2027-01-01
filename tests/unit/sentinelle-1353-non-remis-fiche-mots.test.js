import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

// #1353 (17 déc. 2026) — LE NON-REMIS RÉGLABLE DANS LA FICHE DE LA PRATIQUE : MÊMES MOTS QUE L'ASSISTANT.
// Décision de Grégoire (17 déc., 3 h 59) : « Mêmes mots que l'étape "Un travail non remis" de l'assistant. »
// La fiche (index.html, `#mat-sort-non-remis`) et l'étape `non-remis-cumulative` (js/wizard-pratique-v2.js) portent les
// mots à deux endroits : cette sentinelle les tient égaux. Elle rougit si l'un des deux change sans l'autre.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => fs.readFileSync(path.join(racine, f), 'utf8');
const HTML = lire('index.html');
const ASSISTANT = lire('js/wizard-pratique-v2.js');

/** Le texte d'un fragment HTML : sans balises ni commentaires, entités usuelles rendues, blancs réduits. */
const texte = (html) => html.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, '\u00a0').replace(/[ \t\r\n]+/g, ' ').trim();
/** La valeur d'une chaîne JS à apostrophes, telle qu'écrite dans la source. */
const valeur = (source) => source.replace(/\\u00a0/g, '\u00a0').replace(/\\'/g, '\'');

// ↻ 1.320 (1er janv. 2027) : l'assistant ne porte plus ces mots, il les LIT dans `js/questions-pratique.js` (la source
// commune à la démarche « Construire une note » ; prouvé par questions-pratique-2026-12-31). La fiche reste tenue égale à eux.
const SOURCE = chargerScript('js/questions-pratique.js', { echapperHtml: String }).QuestionsPratique;

function motsDeLAssistant() {
    const debut = ASSISTANT.indexOf('\'non-remis-cumulative\': {');
    expect(debut, 'l\'étape de l\'assistant existe').toBeGreaterThan(-1);
    const etape = ASSISTANT.slice(debut, ASSISTANT.indexOf('precedent:', debut));
    expect(etape, 'l\'étape lit la source').toContain('_questionDeLaPratique(\'sortNonRemis\', \'sommative\')');
    const un = (re) => { const m = etape.match(re); expect(m, String(re)).not.toBeNull(); return valeur(m[1]); };
    const question = SOURCE.question('sortNonRemis', 'sommative');
    const options = question.choix.map((c) => ({ value: c.valeur, label: c.libelle, description: c.description }));
    return { titre: question.titre, question: question.question, options, info: un(/texte: '((?:[^'\\]|\\.)*)'/) };
}

function motsDeLaFiche() {
    const debut = HTML.indexOf('<div class="groupe-form u-mt-15" id="mat-sort-non-remis"');
    expect(debut, 'le bloc de la fiche existe').toBeGreaterThan(-1);
    const bloc = HTML.slice(debut, HTML.indexOf('id="mat-notes-finales"', debut));
    const un = (re) => { const m = bloc.match(re); expect(m, String(re)).not.toBeNull(); return texte(m[1]); };
    const options = [...bloc.matchAll(/<input type="radio" name="mat-sort-non-remis"[^>]*?value="(\w+)"[^>]*>\s*<span class="mat-sort-non-remis-libelle">([\s\S]*?)<\/span><\/label>\s*<p class="text-muted mat-sort-non-remis-description"[^>]*>([\s\S]*?)<\/p>/g)]
        .map((m) => ({ value: m[1], label: texte(m[2]), description: texte(m[3]) }));
    return {
        titre: un(/<span id="mat-sort-non-remis-titre"[^>]*>([\s\S]*?)<\/span>/),
        question: un(/<p class="u-texte-09"[^>]*>([\s\S]*?)<\/p>/),
        options,
        info: un(/<p class="text-muted u-mt-5 u-texte-09">([\s\S]*?)<\/p>/)
    };
}

describe('#1353 — la fiche de la pratique dit le non-remis avec les mots de l\'assistant', () => {
    it('le titre, la question, les deux choix et leurs descriptions sont les mêmes, dans le même ordre', () => {
        const assistant = motsDeLAssistant();
        const fiche = motsDeLaFiche();
        expect(assistant.options.map((o) => o.value)).toEqual(['zero', 'ecarter']);
        expect(fiche.titre).toBe(assistant.titre);
        expect(fiche.question).toBe(assistant.question);
        expect(fiche.options).toEqual(assistant.options);
    });

    it('la phrase sous les choix est la première phrase de celle de l\'assistant (la seconde renvoie à l\'assistant)', () => {
        const assistant = motsDeLAssistant();
        const fiche = motsDeLaFiche();
        expect(assistant.info.startsWith(fiche.info + ' ')).toBe(true);
        expect(fiche.info).toBe('C\'est ta règle pour toute la pratique.');
        // Validée par Grégoire le 17 déc. 2026 (7 h 55) : la règle se change à l'assistant ou dans la fiche.
        expect(assistant.info).toBe('C\'est ta règle pour toute la pratique. Elle se change ici ou dans les réglages de ta pratique.');
    });

    it('aucun choix coché d\'avance dans la page, le bloc caché au départ, un geste par bouton', () => {
        const debut = HTML.indexOf('<div class="groupe-form u-mt-15" id="mat-sort-non-remis"');
        const bloc = HTML.slice(debut, HTML.indexOf('id="mat-notes-finales"', debut));
        expect(bloc.slice(0, bloc.indexOf('>'))).toContain('data-choisi=""');
        expect(bloc.slice(0, bloc.indexOf('>'))).toContain('display: none');
        const boutons = bloc.match(/<input type="radio" name="mat-sort-non-remis"[^>]*>/g) || [];
        expect(boutons.length).toBe(2);
        for (const b of boutons) {
            expect(b).toContain('data-on-change="choisirSortNonRemisMat"');
            expect(b).not.toMatch(/\schecked/);
        }
    });
});
