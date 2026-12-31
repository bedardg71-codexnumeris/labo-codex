import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ecartsSkills, ecrire, declarer } from '../../scripts/skills-finaux.mjs';
import { chargerScript } from './_helpers/charger-script.js';

// LES SKILLS FOURNIS SONT LES TEXTES QUE GRÉGOIRE A DÉCLARÉS FINAUX (31 déc. 2026, scripts/skills-finaux.mjs). La vérification
// s'exerce sur une copie jetable du dossier, une faute à la fois ; release.mjs refuse alors la version sans rien écrire.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const GRILLE = 'construire-grille-de-criteres';
const MODULE = 'js/skills/skills-fournis.js';
let bac;
const dans = (f) => path.join(bac, f);
const finale = (nom) => dans(`js/skills/textes-finaux/${nom}.md`);
const changer = (f, de, a) => { const t = readFileSync(f, 'utf8'); expect(t).toContain(de); writeFileSync(f, t.replace(de, a)); };

it('dans Luciole, aujourd’hui : aucun écart', () => expect(ecartsSkills(racine)).toEqual([]));

describe('une faute à la fois', () => {
    beforeEach(() => {
        bac = mkdtempSync(path.join(os.tmpdir(), 'skills-finaux-'));
        mkdirSync(dans('js/skills'), { recursive: true });
        cpSync(path.join(racine, 'js/skills/textes-finaux'), dans('js/skills/textes-finaux'), { recursive: true });
        copyFileSync(path.join(racine, MODULE), dans(MODULE));
    });
    afterEach(() => rmSync(bac, { recursive: true, force: true }));

    it('un texte final retouché sans nouvel accord, puis déclaré, puis aligné', () => {
        changer(finale(GRILLE), 'Version 3,', 'Version 4,');
        expect(ecartsSkills(bac).join()).toMatch(/a change depuis.*autre texte que le texte final/);
        declarer(bac, GRILLE, '2 janv. 2027');
        expect(ecartsSkills(bac)).toEqual([`${GRILLE} : Luciole fournit un autre texte que le texte final.`]);
        ecrire(bac);
        expect(ecartsSkills(bac)).toEqual([]);
    });
    it('un texte retouché dans Luciole seulement', () => {
        changer(dans(MODULE), 'Version 3, 22 déc. 2026. Maillon', 'Version 3, 23 déc. 2026. Maillon');
        expect(ecartsSkills(bac)).toHaveLength(1);
    });
    it('une ébauche, même déclarée ; un numéro annoncé qui n’est pas le bon', () => {
        changer(finale(GRILLE), 'Version 3, 22 déc. 2026.', 'Version 4, 31 déc. 2026 (ébauche). « Skill Luciole : création de grille, version 3 ».');
        declarer(bac, GRILLE, '2 janv. 2027');
        ecrire(bac);
        expect(ecartsSkills(bac)).toEqual([expect.stringContaining('encore une ebauche'), expect.stringContaining('annoncerait la version 3')]);
    });
    it('un skill fourni jamais déclaré, un skill déclaré absent, un texte hors du registre', () => {
        changer(dans('js/skills/textes-finaux/registre.json'), GRILLE, 'autre-grille');
        const e = ecartsSkills(bac).join('\n');
        expect(e).toContain('autre-grille : son texte final manque');
        expect(e).toContain(`${GRILLE} : fourni par Luciole sans avoir ete declare final`);
        expect(e).toContain(`${GRILLE}.md : range avec les textes finaux, mais absent`);
    });
    it('release.mjs refuse la version et n’écrit rien', () => {
        writeFileSync(dans('version.json'), '{"build":"0101-0900","beta":"1.0.0"}\n');
        changer(finale(GRILLE), 'Version 3,', 'Version 4,');
        const r = spawnSync('node', [path.join(racine, 'scripts/release.mjs'), 'minor', '--root', bac], { encoding: 'utf8' });
        expect(r.status).toBe(1);
        expect(r.stderr + r.stdout).toMatch(/Skills fournis differents/);
        expect(readFileSync(dans('version.json'), 'utf8')).toContain('1.0.0');
    });
});

describe('la version affichée', () => {
    const fenetre = {};
    chargerScript('js/skills/skills-ia.js', {}, fenetre);
    it.each([
        ['Version 3, 22 déc. 2026 (ajout : x). Skill', '3 (22 déc. 2026)'], ['Version 1 (ébauche), 21 déc. 2026. Maillon', '1 (21 déc. 2026)'],
        ['Version 5, 1er mai 2027.', '5 (1er mai 2027)'], ['Version 2', '2'], ['La version 2 est là.', ''], ['', '']
    ])('%s', (ligne, attendu) => expect(fenetre.SkillsIA.versionDuTexte('---\nname: x\n---\n\n' + ligne + '\n')).toBe(attendu));
});
