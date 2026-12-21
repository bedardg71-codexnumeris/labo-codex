import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';
import { tranche, position } from './_helpers/tranche.js';

// 21 déc. 2026 — LE SKILL « ACCOMPAGNER-PRATIQUE-DE-NOTATION » REMIS DEPUIS L'ACCUEIL DE CONCEPTION › PRATIQUES
// (consigne du lot : CONSIGNE-2026-12-21-bouton-skill-pratique.md, dans les plans de travail).
//
// Ce que cette sentinelle garde :
//   1. le texte remis est celui que Grégoire a enregistré (version 2), OCTET POUR OCTET, frontmatter compris ;
//   2. le .zip a la forme que l'import de skills de Claude demande : le DOSSIER du skill, et dedans SKILL.md ;
//   3. la copie met ce même texte au presse-papier, avec le repli par textarea, et dit le mot validé ;
//   4. le module ne lit aucun stockage : rien de l'enseignant·e ne peut entrer dans le fichier ni dans le texte ;
//   5. la zone est dans l'accueil de Pratiques, avec les mots validés le 21 déc. à 14 h 08, sans handler inline.
//
// ⚠ LA RÉFÉRENCE EST LA COPIE DE tests/fixtures/skills/, PAS LE FICHIER DES PLANS DE TRAVAIL. La consigne demandait
// de comparer au fichier des plans de travail ; ce dossier est dans le `paths-ignore` de la CI, et un banc qui le
// lirait ferait rougir le cliquet sentinelle-ci-paths-ignore (même raison que #963). La copie de la fixture est
// identique à ce fichier (cmp, 21 déc.), et l'empreinte ci-dessous est celle du fichier des plans de travail :
// si le texte validé change, le module, la fixture et l'empreinte changent ensemble, sur décision.
const EMPREINTE_SHA256 = '39ca833ad8a49fa45408ff4cd587acff335e5d38b45761e60513b05cd8cb9e10';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CHEMIN_MODULE = 'js/skills/skill-pratique-notation.js';
const source = readFileSync(path.join(racine, CHEMIN_MODULE), 'utf8');
const reference = readFileSync(path.join(racine, 'tests', 'fixtures', 'skills', 'accompagner-pratique-de-notation-v2.md'));
const indexHtml = readFileSync(path.join(racine, 'index.html'), 'utf8');

/** Charge le vrai module dans une fenêtre de banc. `options.presse` : ce que fait navigator.clipboard.writeText. */
function charger(options = {}) {
    const dits = [];
    const telecharges = [];
    const colles = [];
    const win = {
        JSZip: options.sansJSZip ? undefined : JSZip,
        FichierSortant: { telecharger: (blob, nom) => { telecharges.push({ blob, nom }); return { methode: 'download' }; } },
        notifications: {
            succes: (m) => dits.push(['succes', m]),
            erreur: (m) => dits.push(['erreur', m])
        }
    };
    const textarea = { style: {}, setAttribute() {}, select() {}, value: '' };
    const document = {
        createElement: () => textarea,
        body: { appendChild() {}, removeChild() {} },
        execCommand: (commande) => {
            if (options.execCommand === false) return false;
            colles.push(['textarea:' + commande, textarea.value]);
            return true;
        }
    };
    const navigator = options.presse === undefined ? {} : {
        clipboard: { writeText: (t) => options.presse(t, colles) }
    };
    const consoleMuette = { error() {}, warn() {} };
    new Function('window', 'document', 'navigator', 'console', source)(win, document, navigator, consoleMuette);
    return { api: win.SkillPratiqueNotation, dits, telecharges, colles };
}

describe('Skill de pratique · le texte remis est le texte validé, octet pour octet', () => {
    it('TEXTE est égal à la copie de référence, frontmatter et saut de ligne final compris', () => {
        const { api } = charger();
        expect(Buffer.from(api.TEXTE, 'utf8').equals(reference)).toBe(true);
    });

    it('la copie de référence porte l\'empreinte du fichier enregistré par Grégoire', () => {
        expect(createHash('sha256').update(reference).digest('hex')).toBe(EMPREINTE_SHA256);
    });

    it('le frontmatter nomme le skill comme le dossier du zip', () => {
        const { api } = charger();
        expect(api.TEXTE.startsWith('---\nname: ' + api.NOM + '\n')).toBe(true);
        expect(api.NOM).toBe('accompagner-pratique-de-notation');
    });
});

describe('Skill de pratique · « Pour Claude (.zip) »', () => {
    it('le zip contient le dossier du skill et, dedans, SKILL.md égal à la référence ; rien d\'autre', async () => {
        const { api } = charger();
        const blob = await api.construireZip();
        const zip = await JSZip.loadAsync(Buffer.from(await blob.arrayBuffer()));
        const fichiers = Object.values(zip.files).filter((f) => !f.dir).map((f) => f.name);
        expect(fichiers).toEqual(['accompagner-pratique-de-notation/SKILL.md']);
        const dossiers = Object.values(zip.files).filter((f) => f.dir).map((f) => f.name);
        expect(dossiers).toEqual(['accompagner-pratique-de-notation/']);
        const contenu = await zip.file('accompagner-pratique-de-notation/SKILL.md').async('nodebuffer');
        expect(contenu.equals(reference)).toBe(true);
    });

    it('le geste télécharge « accompagner-pratique-de-notation.zip » et dit le mot validé', async () => {
        const { api, dits, telecharges } = charger();
        expect(await api.telechargerZip()).toBe(true);
        expect(telecharges.map((t) => t.nom)).toEqual(['accompagner-pratique-de-notation.zip']);
        expect(dits).toEqual([['succes', 'Fichier téléchargé : importe-le dans tes skills de Claude.']]);
    });

    it('sans JSZip, rien ne se télécharge et l\'échec se dit par une notification, sans exception', async () => {
        const { api, dits, telecharges } = charger({ sansJSZip: true });
        expect(await api.telechargerZip()).toBe(false);
        expect(telecharges).toEqual([]);
        expect(dits.map((d) => d[0])).toEqual(['erreur']);
    });
});

describe('Skill de pratique · « Pour une autre IA (copier le texte) »', () => {
    const MOT = 'Texte copié : colle-le au début d\'une conversation avec ton IA.';

    it('le presse-papier reçoit le texte de référence et le mot validé se dit', async () => {
        const { api, dits, colles } = charger({ presse: (t, c) => { c.push(['clipboard', t]); return Promise.resolve(); } });
        expect(await api.copierTexte()).toBe(true);
        expect(colles.length).toBe(1);
        expect(colles[0][0]).toBe('clipboard');
        expect(Buffer.from(colles[0][1], 'utf8').equals(reference)).toBe(true);
        expect(dits).toEqual([['succes', MOT]]);
    });

    it('sans l\'API du presse-papier, le repli par textarea copie le même texte', async () => {
        const { api, dits, colles } = charger();
        expect(await api.copierTexte()).toBe(true);
        expect(colles.map((c) => c[0])).toEqual(['textarea:copy']);
        expect(Buffer.from(colles[0][1], 'utf8').equals(reference)).toBe(true);
        expect(dits).toEqual([['succes', MOT]]);
    });

    it('un presse-papier qui REFUSE (promesse rejetée) passe aussi par le repli', async () => {
        const { api, dits, colles } = charger({ presse: () => Promise.reject(new Error('refus')) });
        expect(await api.copierTexte()).toBe(true);
        expect(colles.map((c) => c[0])).toEqual(['textarea:copy']);
        expect(dits).toEqual([['succes', MOT]]);
    });

    it('quand rien ne copie, le succès ne se dit PAS', async () => {
        const { api, dits } = charger({ presse: () => Promise.reject(new Error('refus')), execCommand: false });
        expect(await api.copierTexte()).toBe(false);
        expect(dits.map((d) => d[0])).toEqual(['erreur']);
    });
});

describe('Skill de pratique · aucune donnée de l\'enseignant·e', () => {
    it('le code du module ne lit aucun stockage', () => {
        // Le code seulement : l'en-tête dit en mots ce que le module ne fait pas, et le texte du skill est de la prose.
        const code = source
            .replace(/\/\*[\s\S]*?\*\//g, '')
            .replace(/var TEXTE = \[[\s\S]*?\n\]\.join\('\\n'\) \+ '\\n';/, '');
        expect(code).not.toMatch(/var TEXTE/);
        expect(code).not.toMatch(/localStorage|sessionStorage|indexedDB|\bdb\.|getSync|window\.cle\b|fetch\(/);
    });
});

describe('Skill de pratique · la zone dans l\'accueil de Conception › Pratiques', () => {
    const accueil = tranche(indexHtml, 'id="accueilPratiques"', 'id="conteneurEditionPratique"');

    it('la zone est dans l\'accueil, sous la phrase d\'accueil, avec les mots validés', () => {
        const phrase = position(accueil, 'Choisis une pratique dans le menu ou crée une nouvelle pratique');
        expect(position(accueil, 'id="accueilSkillPratique"')).toBeGreaterThan(phrase);
        expect(accueil).toContain('>Préparer ta pratique avec une IA</h3>');
        expect(accueil).toContain('<p>Ce guide t\'accompagne avec l\'IA de ton choix : une question à la fois, elle t\'aide à fixer tes cibles, tes critères et ta famille de pratiques. Il ne contient aucune de tes données. L\'assistant de pratique prend ensuite le relais pour les réglages.</p>');
        expect(accueil).toContain('>Pour Claude (.zip)</button>');
        expect(accueil).toContain('>Pour une autre IA (copier le texte)</button>');
    });

    it('les deux boutons mènent, par data-action, à deux fonctions que le module expose ; la zone n\'est nulle part ailleurs', () => {
        const { api } = charger();
        const actions = [...accueil.matchAll(/data-action="SkillPratiqueNotation\.([A-Za-z]+)"/g)].map((m) => m[1]);
        expect(actions).toEqual(['telechargerZip', 'copierTexte']);
        for (const a of actions) expect(typeof api[a]).toBe('function');
        expect(indexHtml.match(/SkillPratiqueNotation\./g).length).toBe(2);
        expect(accueil).not.toMatch(/\son[a-z]+=/);
    });

    it('le module est chargé par index.html, après JSZip et fichier-sortant.js', () => {
        const module = position(indexHtml, '<script src="' + CHEMIN_MODULE);
        expect(module).toBeGreaterThan(position(indexHtml, '<script src="libs/jszip.min.js'));
        expect(module).toBeGreaterThan(position(indexHtml, '<script src="js/fichier-sortant.js'));
    });
});

// 21 déc. 2026, 15 h 27 (Grégoire) : la même zone s'offre dans la VUE SIMPLE, sous les trois familles de l'écran
// « Pratique ». Cet écran est dessiné en JS : la zone vient de `zoneHTML()`, et ne doit rien dire d'autre que l'accueil.
describe('Skill de pratique · la même zone pour la vue simple', () => {
    const vueSimple = readFileSync(path.join(racine, 'js', 'vue-simple.js'), 'utf8');

    it('zoneHTML() dit les mots de l\'accueil, mot pour mot, et mène aux deux mêmes gestes', () => {
        const { api } = charger();
        const zone = api.zoneHTML();
        const accueil = tranche(indexHtml, 'id="accueilPratiques"', 'id="conteneurEditionPratique"');
        expect(accueil).toContain('>' + api.MOTS.titre + '</h3>');
        expect(accueil).toContain('<p>' + api.MOTS.phrase + '</p>');
        expect(accueil).toContain('>' + api.MOTS.zip + '</button>');
        expect(accueil).toContain('>' + api.MOTS.copie + '</button>');
        for (const mot of Object.values(api.MOTS)) expect(zone).toContain('>' + mot + '<');
        expect([...zone.matchAll(/data-action="SkillPratiqueNotation\.([A-Za-z]+)"/g)].map((m) => m[1])).toEqual(['telechargerZip', 'copierTexte']);
        expect(zone).not.toMatch(/\son[a-z]+=/);
    });

    it('l\'écran des familles de la vue simple pose la zone, et la vue simple tient sans le module', () => {
        const corps = tranche(vueSimple, 'function _famillesHTML()', 'function _retourFamillesHTML()');
        expect(corps).toContain('${_skillPratiqueHTML()}');
        expect(corps).toMatch(/S && typeof S\.zoneHTML === 'function' \? S\.zoneHTML\(\) : ''/);
    });
});
