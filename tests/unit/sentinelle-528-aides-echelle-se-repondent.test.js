import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const lire = (f) => readFileSync(path.join(racineProjet, f), 'utf8');

// Sentinelle #528 (26 août 2026) — LES DEUX AIDES DE L'ÉCHELLE SE RÉPONDENT.
//
// Demande de Grégoire, en préparant un tutoriel : « comment expliquerais-tu la
// nuance entre les plages et la note ponctuelle à quelqu'un qui monte sa
// première échelle ? »
//
// Les deux aides EXISTAIENT, et chacune décrivait son champ sans mentionner
// l'autre : « plage de pourcentages » d'un côté, « valeur numérique fixe » de
// l'autre. Quelqu'un qui ouvrait l'une ne voyait jamais la relation — et c'est la
// relation qui manquait, pas la définition.
//
// ⚠ CE QUE CE BANC TIENT : que les deux continuent de se répondre. Une aide
// réécrite seule, un jour, redeviendrait une définition isolée — et le tutoriel
// expliquerait alors quelque chose que l'écran tait.

// ↻ LOT « POINTS I » (2 déc. 2026) : les deux fiches « i » (`echelle-plage-notes`, `echelle-valeur-ponctuelle`) sont
// devenues deux infobulles, posées sur les étiquettes des champs : `cn-echelle-plage` (« Min (%) », « Max (%) ») et
// `cn-echelle-valeur-ponctuelle` (« Valeur ponctuelle »). Ce que le banc tient n'a pas changé : elles se répondent.
// L'exemple commun « 75 à 89 » (faux selon l'audit du 30 nov., C27 : l'échelle de départ dit 75 à 84) n'est plus que
// dans l'infobulle de la plage, corrigé. Textes PROPOSÉS (plans de travail/TEXTES-2026-12-02-infobulles.md, n° 10 et 11).
// Break-test (3 déc. 2026) : les clés échangées dans `bulle()` → A, B, C, D et F rouges.

function bulle(source, cle) {
    const i = source.indexOf(`'${cle}':`);
    if (i < 0) return null;
    return source.slice(i, source.indexOf("\n    '", i + 10));
}

describe('#528 · les deux aides de l\'échelle forment une paire', () => {
    const hover = lire('js/accompagnement-contenu-hover.js');
    const plage = bulle(hover, 'cn-echelle-plage');
    const valeur = bulle(hover, 'cn-echelle-valeur-ponctuelle');

    it('A. chacune renvoie explicitement à l\'autre, et chacune est posée sur son champ', () => {
        expect(plage, 'infobulle de la plage trouvée').toBeTruthy();
        expect(valeur, 'infobulle de la valeur ponctuelle trouvée').toBeTruthy();
        expect(plage, 'la plage doit nommer sa jumelle').toMatch(/Sa jumelle, la valeur ponctuelle/);
        expect(valeur, 'et réciproquement').toMatch(/La plage, elle, dit l\\'inverse/);
        const ecran = lire('js/echelles.js');
        expect(ecran.match(/data-tooltip="cn-echelle-plage">Min \(%\)/g), 'Min, dans les deux rendus').toHaveLength(2);
        expect(ecran.match(/data-tooltip="cn-echelle-plage">Max \(%\)/g), 'Max, dans les deux rendus').toHaveLength(2);
        expect(ecran.match(/data-tooltip="cn-echelle-valeur-ponctuelle">Valeur ponctuelle/g)).toHaveLength(2);
        expect(ecran).not.toMatch(/data-target="echelle-(plage-notes|valeur-ponctuelle)"/);
    });

    it('B. LE POINT QUI PORTE LE SENS : les deux sens de traduction sont dits', () => {
        // « dans quel niveau tombe un pourcentage » ↔ « ce que vaut ce niveau »
        expect(plage).toMatch(/^[^\n]*\n\s*'La plage dit dans quel niveau tombe un pourcentage/);
        expect(valeur).toMatch(/^[^\n]*\n\s*'Cette valeur dit ce que vaut ce niveau quand il faut un chiffre/);
    });

    it('C. l\'exemple de la plage est celui de l\'échelle de départ : 75 à 84, plus 75 à 89', () => {
        expect(plage).toMatch(/de 75 à 84(?: |\u00a0|\\u00a0)%/);   // l'insécable, écrite telle quelle ou en échappement
        expect(plage + valeur).not.toContain('89');
    });

    it('D. le piège du milieu de plage est nommé, pas seulement évité', () => {
        // Le code ne le fait plus (#527) ; l'utilisateur, lui, y pensera.
        expect(valeur, 'le milieu est un calcul, pas un jugement').toMatch(/le milieu de la plage est un calcul, pas ton jugement/);
    });

    it('E. le survol dit la relation, pas seulement la définition', () => {
        expect(valeur, 'il doit mentionner la plage').toMatch(/plage/i);
    });

    it('F. l\'écran et le skill disent la même chose', () => {
        // Le skill porte l'invariant (§7 bis), les aides le rendent lisible. Si
        // l'un des deux part sans l'autre, le tutoriel et l'application divergent.
        const skill = lire('.claude/skills/pratiques-notation/SKILL.md');
        expect(skill).toContain('conversions inverses');
        expect(valeur).toMatch(/dit l\\'inverse/);
        expect(plage).toMatch(/dit l’inverse/);
    });
});
