import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';
import { lireRegistre } from '../../scripts/skills-finaux.mjs';
import { tranche, position } from './_helpers/tranche.js';

// 22 déc. 2026 — LA BIBLIOTHÈQUE IA (Conception › Skills IA), lot de la 1.284
// (consigne : CONSIGNE-2026-12-21-bibliotheque-ia.md, dans les plans de travail). Elle GÉNÉRALISE le skill de pratique
// de la PR 186 (21 déc.), dont ce banc reprend les gardes : `sentinelle-skill-pratique-notation` est parti avec son module.
//
// Ce que cette sentinelle garde :
//   1. les textes fournis sont ceux que Grégoire a enregistrés, OCTET POUR OCTET, frontmatter compris ;
//   2. un skill reçu est du texte : en-tête `name` + `description` exigé, taille plafonnée, tout autre fichier d'un
//      .zip fait refuser l'import ;
//   3. les mentions de Luciole (section, « Modifié à partir de ») voyagent sous `metadata:` et sortent du texte gardé ;
//   4. une seule étoile « Par défaut » par section ; le menu d'une section = ses skills cochés ;
//   5. le .zip a la forme que l'import de skills de Claude demande ; la copie a son repli et dit son échec ;
//   6. « Copier le prompt pour IA » (bilan réflexif) n'est plus muet quand le presse-papier refuse ;
//   7. les zones sont dans les quatre accueils, l'onglet est inscrit, les modules sont chargés dans l'ordre.
//
// ⚠ LES RÉFÉRENCES SONT LES COPIES DE js/skills/textes-finaux/, PAS LES FICHIERS DES PLANS DE TRAVAIL : ce dossier est dans
// le `paths-ignore` de la CI, et un banc qui le lirait ferait rougir le cliquet sentinelle-ci-paths-ignore (même raison
// que #963). Les empreintes sont celles des fichiers des plans de travail (branche plan/cadrage-bibliotheque-prompts,
// d81945cba) : si un texte validé change, le module, la fixture et l'empreinte changent ensemble, sur décision.
// 22 déc. 2026 (1.285, décision de Grégoire) : Pratique passe à la version 3 (étape « 6 bis », part exigée par une
// politique en Par standards) et Grille à la version 3 (pondération selon la famille, tolérance). Les empreintes de ces
// deux textes sont celles des versions 3 enregistrées par Grégoire le 22 déc. (8 h 53 et 9 h 12), la coquille de la
// grille corrigée (« seul compte le poids des cibles »). Échelle et Cartouche n'ont pas bougé.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (...p) => readFileSync(path.join(racine, ...p), 'utf8');
// 31 déc. 2026 : les textes déclarés finaux et leurs empreintes vivent dans js/skills/textes-finaux/ (scripts/skills-finaux.mjs).
const FOURNIS = lireRegistre(racine);
/** Le nom de chaque skill fourni, lu au registre : il change le jour où un texte final renommé est posé (`--poser`). */
const nomDe = (section) => FOURNIS.find((f) => f.section === section).nom;
const NOM = { pratique: nomDe('pratique'), echelle: nomDe('echelle'), grille: nomDe('grille'), cartouche: nomDe('cartouche'), consignes: nomDe('consignes'), plan: nomDe('plan-de-cours') };
const srcFournis = lire('js', 'skills', 'skills-fournis.js');
const srcModele = lire('js', 'skills', 'skills-ia.js');
const srcEcrans = lire('js', 'skills', 'bibliotheque-ia.js');
const indexHtml = lire('index.html');
const reference = (f) => readFileSync(path.join(racine, 'js', 'skills', 'textes-finaux', f.nom + '.md'));

/**
 * Charge les vrais modules dans une fenêtre de banc.
 * `options.presse` : ce que fait navigator.clipboard.writeText ; `options.execCommand: false` : le repli échoue ;
 * `options.magasin` : le stockage de départ ; `options.ecrans` : charge aussi bibliotheque-ia.js.
 */
function charger(options = {}) {
    const dits = [];
    const telecharges = [];
    const colles = [];
    const annonces = [];
    const magasin = new Map(Object.entries(options.magasin || {}));
    const db = { getSync: (c, d) => (magasin.has(c) ? magasin.get(c) : d) };
    const win = {
        JSZip: options.sansJSZip ? undefined : JSZip,
        FichierSortant: { telecharger: (blob, nom) => { telecharges.push({ blob, nom }); return { methode: 'download' }; } },
        notifications: { succes: (m) => dits.push(['succes', m]), erreur: (m) => dits.push(['erreur', m]) },
        validerZipSecurite: (zip) => {
            const suspect = Object.keys(zip.files).find((n) => n.includes('..') || n.startsWith('/'));
            return suspect ? { valide: false, erreur: 'suspect' } : { valide: true, erreur: null };
        },
        modifierEtAnnoncer: async (cle, mutateur, defaut, o) => {
            const valeur = await mutateur(magasin.has(cle) ? magasin.get(cle) : defaut);
            if (valeur === undefined) return undefined;
            magasin.set(cle, valeur);
            annonces.push([cle, o && o.geste]);
            return valeur;
        },
        echapperHtml: (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'),
        addEventListener() {}
    };
    const textarea = { style: {}, setAttribute() {}, select() {}, value: '' };
    const document = {
        createElement: () => textarea,
        body: { appendChild() {}, removeChild() {} },
        execCommand: (commande) => {
            if (options.execCommand === false) return false;
            colles.push(['textarea:' + commande, textarea.value]);
            return true;
        },
        getElementById: () => null,
        querySelectorAll: () => [],
        querySelector: () => null,
        addEventListener() {}
    };
    const navigator = options.presse === undefined ? {} : { clipboard: { writeText: (t) => options.presse(t, colles) } };
    const muette = { error() {}, warn() {} };
    const executer = (source) => new Function('window', 'document', 'navigator', 'console', 'db', 'TextEncoder', source)(win, document, navigator, muette, db, TextEncoder);
    executer(srcFournis);
    executer(srcModele);
    if (options.ecrans) executer(srcEcrans);
    return { win, S: win.SkillsIA, B: win.BibliothequeIA, dits, telecharges, colles, annonces, magasin };
}

const SKILL = (nom = 'mon-skill', suite = '') => `---\nname: ${nom}\ndescription: Un skill d'essai.\n${suite}---\n\n# Titre\n\nDu texte.\n`;
const fichier = (nom, contenu) => {
    const octets = Buffer.isBuffer(contenu) ? contenu : Buffer.from(contenu, 'utf8');
    return { name: nom, size: octets.length, text: async () => octets.toString('utf8'), arrayBuffer: async () => octets.buffer.slice(octets.byteOffset, octets.byteOffset + octets.length) };
};
async function zipDe(entrees) {
    const zip = new JSZip();
    for (const [nom, contenu] of Object.entries(entrees)) zip.file(nom, contenu);
    return zip.generateAsync({ type: 'nodebuffer' });
}

describe('Bibliothèque IA · les textes fournis sont les textes validés, octet pour octet', () => {
    const { win, S } = charger();

    it('un skill par section, dans l\'ordre de la chaîne', () => {
        expect(win.SkillsFournis.map((s) => [s.nom, s.section])).toEqual(FOURNIS.map((f) => [f.nom, f.section]));
        expect(S.SECTIONS.map((s) => s.cle)).toEqual(['pratique', 'echelle', 'grille', 'cartouche', 'carte', 'consignes', 'plan-de-cours']);
    });

    it('l\'ordre des sections du registre est celui de la page', () => {
        expect(lire('scripts', 'skills-finaux.mjs')).toContain('const ORDRE = [' + S.SECTIONS.map((s) => '\'' + s.cle + '\'').join(', ') + '];');
    });

    for (const f of FOURNIS) {
        it(f.nom + ' : le texte est égal à sa copie de référence, et la référence porte l\'empreinte du fichier enregistré', () => {
            const texte = win.SkillsFournis.find((s) => s.nom === f.nom).texte;
            expect(Buffer.from(texte, 'utf8').equals(reference(f))).toBe(true);
            expect(createHash('sha256').update(reference(f)).digest('hex')).toBe(f.empreinte);
        });

        it(f.nom + ' : son en-tête se lit, et le nomme comme le dossier du zip', () => {
            const lu = S.lireFrontmatter(win.SkillsFournis.find((s) => s.nom === f.nom).texte);
            expect(lu.ok).toBe(true);
            expect(lu.nom).toBe(f.nom);
            expect(lu.description.length).toBeGreaterThan(40);
            expect(lu.description).not.toMatch(/^["']|["']$/);
        });
    }

    it('le plan de cours est offert à l\'essai, sans zone ; son invitation est la phrase validée, et elle nomme des boutons qui existent', () => {
        const { S: s, B } = charger({ ecrans: true });
        expect(s.catalogue([]).filter((x) => x.aLEssai).map((x) => x.cle)).toEqual([NOM.plan]);
        expect(s.SECTIONS.filter((x) => x.sansZone).map((x) => x.cle)).toEqual(['plan-de-cours']);
        expect(B.MOTS.invitation).toBe('Ce skill est à l\'essai. Si tu t\'en sers, dis-nous ce qu\'il a manqué ou mal jugé : ouvre « Signaler », dans le menu en haut à droite, puis « Partager un commentaire ». Indique la version annoncée au début de la conversation, ta discipline et ton collège. N\'écris aucun nom ni aucun renseignement sur un·e élève ou un·e collègue.');
        expect(indexHtml).toMatch(/data-action="ouvrirModalRapportBug" class="entete-menu-item"[^\n]*>Signaler</);
        expect(lire('js', 'rapport-bug.js')).toMatch(/id="btnModeCommentaire"[^<]*Partager un commentaire/);
    });

    it('le module des textes ne fait que les porter : ni stockage, ni dessin, ni geste', () => {
        const code = srcFournis.replace(/\/\*[\s\S]*?\*\//g, '').replace(/texte: \[[\s\S]*?\n    \]\.join\('\\n'\)/g, 'texte: X');
        expect(code).toContain('texte: X');
        expect(code).not.toMatch(/localStorage|sessionStorage|indexedDB|\bdb\.|getSync|fetch\(|innerHTML|document\./);
    });

    it('le modèle ne nomme que ses deux clés de stockage, hors trimestre', () => {
        const code = srcModele.replace(/\/\*[\s\S]*?\*\//g, '');
        expect(code).not.toMatch(/localStorage|sessionStorage|indexedDB|fetch\(|innerHTML|window\.cle\b/);
        expect([...code.matchAll(/db\.getSync\(([A-Z_]+)/g)].map((m) => m[1])).toEqual(['CLE_BIBLIOTHEQUE', 'CLE_REGLAGES']);
        expect(S.CLE_BIBLIOTHEQUE).toBe('bibliothequeSkillsIA');
        expect(S.CLE_REGLAGES).toBe('reglagesSkillsIA');
    });
});

describe('Bibliothèque IA · un texte n\'est un skill qu\'avec son en-tête', () => {
    const { S } = charger();

    it('`name` et `description` sont exigés, chacun avec son refus', () => {
        expect(S.validerTexte(SKILL()).ok).toBe(true);
        expect(S.validerTexte('# Un titre\n\nDu texte.').erreur).toBe(S.MOTS.refus.entete);
        expect(S.validerTexte('---\nname: x\ndescription: y\n\nsans fermeture').erreur).toBe(S.MOTS.refus.entete);
        expect(S.validerTexte('---\ndescription: y\n---\n').erreur).toBe(S.MOTS.refus.nom);
        expect(S.validerTexte('---\nname: x\n---\n').erreur).toBe(S.MOTS.refus.description);
        expect(S.validerTexte('---\nname: x\ndescription:   \n---\n').erreur).toBe(S.MOTS.refus.description);
    });

    it('le nom nomme un dossier : minuscules, chiffres et traits d\'union seulement', () => {
        for (const nom of ['Mon Skill', '../evasion', 'a/b', 'été', '-x', 'x'.repeat(65)]) {
            expect(S.validerTexte(SKILL(nom)).erreur, nom).toBe(S.MOTS.refus.nomForme);
        }
        expect(S.validerTexte(SKILL('x'.repeat(64))).ok).toBe(true);
    });

    it('les guillemets du YAML et les fins de ligne de Windows se lisent', () => {
        const lu = S.lireFrontmatter('---\r\nname: "mon-skill"\r\ndescription: \'Dit : quoi.\'\r\n---\r\nTexte');
        expect([lu.ok, lu.nom, lu.description]).toEqual([true, 'mon-skill', 'Dit : quoi.']);
    });

    it('au-delà de 200 Ko, le texte est refusé, en octets et non en caractères', () => {
        expect(S.TAILLE_MAX).toBe(200 * 1024);
        expect(S.validerTexte(SKILL() + 'a'.repeat(S.TAILLE_MAX)).erreur).toBe(S.MOTS.refus.taille);
        expect(S.validerTexte(SKILL() + 'é'.repeat(S.TAILLE_MAX / 2)).erreur).toBe(S.MOTS.refus.taille);
        expect(S.validerTexte(SKILL() + 'a'.repeat(1000)).ok).toBe(true);
    });
});

describe('Bibliothèque IA · la section et « Modifié à partir de » voyagent sous `metadata:`', () => {
    const { S, win } = charger();

    it('les mentions s\'ajoutent à l\'en-tête, se relisent, et sortent sans laisser de trace', () => {
        const texte = SKILL();
        const avec = S.avecMentions(texte, 'grille', NOM.grille);
        expect(avec).toContain(`description: Un skill d\'essai.\nmetadata:\n  luciole-section: grille\n  luciole-origine: ${NOM.grille}\n---\n`);
        const lu = S.lireFrontmatter(avec);
        expect([lu.ok, lu.nom, lu.section, lu.origine]).toEqual([true, 'mon-skill', 'grille', NOM.grille]);
        expect(S.sansMentions(avec)).toBe(texte);
        expect(S.avecMentions(avec, 'grille', NOM.grille)).toBe(avec);
    });

    it('un `metadata:` que le skill portait déjà garde ses autres lignes', () => {
        const texte = SKILL('mon-skill', 'metadata:\n  auteur: quelqu-un\n');
        const avec = S.avecMentions(texte, 'echelle', null);
        expect(avec).toContain('metadata:\n  luciole-section: echelle\n  auteur: quelqu-un\n---');
        expect(S.sansMentions(avec)).toBe(texte);
    });

    it('une section inconnue ou une origine mal formée ne sont pas lues', () => {
        const lu = S.lireFrontmatter(SKILL('mon-skill', 'metadata:\n  luciole-section: ailleurs\n  luciole-origine: <script>\n'));
        expect([lu.ok, lu.section, lu.origine]).toEqual([true, null, null]);
        // Hors de `metadata:`, une ligne qui leur ressemble n'est pas une mention.
        expect(S.lireFrontmatter(SKILL('mon-skill', 'license: x\n  luciole-section: grille\n')).section).toBe(null);
    });

    it('le texte d\'un skill FOURNI part tel quel ; celui d\'une copie part avec ses mentions', () => {
        const fourni = S.trouver(NOM.echelle, []);
        expect(S.texteAExporter(fourni)).toBe(win.SkillsFournis[1].texte);
        const copie = S.creerCopie(fourni, []);
        const exporte = S.texteAExporter(S.trouver(copie.id, [copie]));
        const lu = S.lireFrontmatter(exporte);
        expect([lu.nom, lu.section, lu.origine]).toEqual([`${NOM.echelle}-copie`, 'echelle', NOM.echelle]);
        expect(copie.texte).not.toMatch(/luciole-(section|origine):/);
    });

    it('renommer ne change que la ligne `name:`, guillemets gardés', () => {
        const source = win.SkillsFournis[2].texte;
        const renomme = S.renommer(source, 'autre-nom');
        expect(renomme.split('\n')[1]).toBe('name: "autre-nom"');
        expect(renomme.split('\n').slice(2)).toEqual(source.split('\n').slice(2));
        expect(S.renommer(SKILL(), 'autre-nom').split('\n')[1]).toBe('name: autre-nom');
    });
});

describe('Bibliothèque IA · lire un skill reçu (.zip de Claude ou .md)', () => {
    const { S } = charger();

    it('un .md se lit : texte, nom, description ; sa section n\'est pas devinée', async () => {
        const lu = await S.lireFichier(fichier('mon-skill.md', SKILL()));
        expect(lu).toEqual({ ok: true, texte: SKILL(), nom: 'mon-skill', description: 'Un skill d\'essai.', section: null, origine: null });
    });

    it('un fichier qui dit sa section la rend, et le texte gardé ne porte plus les mentions', async () => {
        const lu = await S.lireFichier(fichier('x.MD', S.avecMentions(SKILL(), 'cartouche', NOM.cartouche)));
        expect([lu.ok, lu.section, lu.origine, lu.texte]).toEqual([true, 'cartouche', NOM.cartouche, SKILL()]);
    });

    it('un skill au nom d\'un fourni, sans mention, prend la section de ce fourni', async () => {
        const lu = await S.lireFichier(fichier('x.md', SKILL(NOM.grille)));
        expect(lu.section).toBe('grille');
    });

    it('le .zip d\'un skill se lit : `<dossier>/SKILL.md`, `skill.md`, ou le fichier à la racine', async () => {
        for (const chemin of ['mon-skill/SKILL.md', 'mon-skill/skill.md', 'SKILL.md']) {
            const lu = await S.lireFichier(fichier('mon-skill.zip', await zipDe({ [chemin]: SKILL() })));
            expect([chemin, lu.ok, lu.nom, lu.texte]).toEqual([chemin, true, 'mon-skill', SKILL()]);
        }
    });

    it('un .zip qui porte AUTRE CHOSE que SKILL.md est refusé en entier (texte seulement, sans script)', async () => {
        for (const autre of ['mon-skill/scripts/outil.py', 'mon-skill/reference.md', 'outil.js', 'mon-skill/sous/SKILL.md']) {
            const lu = await S.lireFichier(fichier('mon-skill.zip', await zipDe({ 'mon-skill/SKILL.md': SKILL(), [autre]: 'x' })));
            expect([autre, lu.ok, lu.erreur]).toEqual([autre, false, S.MOTS.refus.zipAutreFichier]);
        }
        const deux = await S.lireFichier(fichier('x.zip', await zipDe({ 'a/SKILL.md': SKILL('a'), 'b/SKILL.md': SKILL('b') })));
        expect(deux.erreur).toBe(S.MOTS.refus.zipAutreFichier);
    });

    it('un .zip sans SKILL.md, un .zip illisible, une autre extension : chacun son refus', async () => {
        expect((await S.lireFichier(fichier('x.zip', await zipDe({ 'x/LISEZ.md': 'x' })))).erreur).toBe(S.MOTS.refus.zipSansSkill);
        expect((await S.lireFichier(fichier('x.zip', Buffer.from('pas un zip')))).erreur).toBe(S.MOTS.refus.zipIllisible);
        expect((await S.lireFichier(fichier('x.txt', SKILL()))).erreur).toBe(S.MOTS.refus.type);
        expect((await S.lireFichier(fichier('x.json', '{}'))).erreur).toBe(S.MOTS.refus.type);
    });

    it('un SKILL.md sans en-tête ou trop long est refusé, dans un .zip comme en .md', async () => {
        expect((await S.lireFichier(fichier('x.md', '# Sans en-tête'))).erreur).toBe(S.MOTS.refus.entete);
        expect((await S.lireFichier(fichier('x.zip', await zipDe({ 'x/SKILL.md': '# Sans en-tête' })))).erreur).toBe(S.MOTS.refus.entete);
        const long = SKILL() + 'a'.repeat(S.TAILLE_MAX);
        expect((await S.lireFichier(fichier('x.md', long))).erreur).toBe(S.MOTS.refus.taille);
        expect((await S.lireFichier(fichier('x.zip', await zipDe({ 'x/SKILL.md': long })))).erreur).toBe(S.MOTS.refus.taille);
    });

    it('lire un fichier n\'écrit rien : accepter est un autre geste', async () => {
        const banc = charger();
        await banc.S.lireFichier(fichier('mon-skill.md', SKILL()));
        expect(banc.magasin.size).toBe(0);
        expect(banc.annonces).toEqual([]);
    });
});

describe('Bibliothèque IA · la case « Offrir dans la section » et l\'étoile « Par défaut »', () => {
    const { S } = charger();
    const fourni = (nom) => S.trouver(nom, []);
    const copieGrille = S.creerCopie(fourni(NOM.grille), []);
    const biblio = [copieGrille];
    const cles = (liste) => liste.map((s) => s.cle);

    it('sans réglage, tout est offert et le fourni est présélectionné', () => {
        expect(cles(S.offerts('grille', biblio, null))).toEqual([NOM.grille, copieGrille.id]);
        expect(S.parDefaut('grille', biblio, null)).toBe(NOM.grille);
        expect(cles(S.offerts('pratique', biblio, null))).toEqual([NOM.pratique]);
    });

    it('le menu d\'une section = ses skills cochés, et seulement les siens', () => {
        const r = S.reglerOffre(null, NOM.grille, false);
        expect(cles(S.offerts('grille', biblio, r))).toEqual([copieGrille.id]);
        expect(cles(S.offerts('echelle', biblio, r))).toEqual([NOM.echelle]);
        expect(cles(S.offerts('grille', biblio, S.reglerOffre(r, NOM.grille, true)))).toEqual([NOM.grille, copieGrille.id]);
        const rien = S.reglerOffre(r, copieGrille.id, false);
        expect(S.offerts('grille', biblio, rien)).toEqual([]);
        expect(S.parDefaut('grille', biblio, rien)).toBe(null);
    });

    it('un skill fourni renommé garde la case et l\'étoile réglées sous son ancien nom', () => {
        const { S: s, win } = charger();
        Object.assign(win.SkillsFournis.find((f) => f.section === 'grille'), { nom: 'grille-neuve', anciensNoms: ['grille-d-avant'] });
        const avant = { nonOfferts: { 'grille-d-avant': true }, parDefaut: { grille: 'grille-d-avant' } };
        expect(s.estOffert('grille-neuve', avant)).toBe(false);
        expect(s.reglerOffre(avant, 'grille-neuve', true)).toEqual({ nonOfferts: {}, parDefaut: { grille: 'grille-neuve' } });
        expect(avant.nonOfferts).toEqual({ 'grille-d-avant': true });
    });

    it('UNE étoile par section : la nouvelle remplace l\'ancienne, les autres sections gardent la leur', () => {
        let r = S.reglerParDefaut(null, 'grille', copieGrille.id);
        expect(S.parDefaut('grille', biblio, r)).toBe(copieGrille.id);
        r = S.reglerParDefaut(r, 'echelle', NOM.echelle);
        r = S.reglerParDefaut(r, 'grille', NOM.grille);
        expect(r.parDefaut).toEqual({ grille: NOM.grille, echelle: NOM.echelle });
        const etoiles = S.catalogue(biblio).filter((s) => S.parDefaut(s.section, biblio, r) === s.cle);
        expect(etoiles.filter((s) => s.section === 'grille').length).toBe(1);
    });

    it('l\'étoile d\'un skill décoché ou retiré passe au premier offert', () => {
        let r = S.reglerParDefaut(null, 'grille', copieGrille.id);
        expect(S.parDefaut('grille', biblio, S.reglerOffre(r, copieGrille.id, false))).toBe(NOM.grille);
        expect(S.parDefaut('grille', [], r)).toBe(NOM.grille);
        r = S.oublier(S.reglerOffre(r, copieGrille.id, false), copieGrille.id);
        expect(r).toEqual({ nonOfferts: {}, parDefaut: {} });
    });

    it('les réglages ne sont jamais modifiés en place, et des réglages abîmés se lisent comme vides', () => {
        const depart = { nonOfferts: { a: true }, parDefaut: { grille: 'a' } };
        const gele = JSON.stringify(depart);
        S.reglerOffre(depart, 'b', false); S.reglerParDefaut(depart, 'grille', 'b'); S.oublier(depart, 'a');
        expect(JSON.stringify(depart)).toBe(gele);
        for (const abime of [null, 'x', [], { nonOfferts: 3 }]) expect(S.estOffert('a', abime)).toBe(true);
    });
});

describe('Bibliothèque IA · « Garder une copie » et le catalogue', () => {
    const { S } = charger();

    it('la copie porte un nom neuf, dit d\'où elle vient, et son texte ne diffère que par la ligne `name:`', () => {
        const source = S.trouver(NOM.pratique, []);
        const copie = S.creerCopie(source, []);
        expect(copie.nom).toBe(`${NOM.pratique}-copie`);
        expect([copie.origine, copie.modifieAPartirDe, copie.section]).toEqual(['copie', NOM.pratique, 'pratique']);
        expect(copie.id).toMatch(/^SKILL_/);
        expect(S.lireFrontmatter(copie.texte).nom).toBe(copie.nom);
        expect(copie.texte.split('\n').slice(2)).toEqual(source.texte.split('\n').slice(2));
        const seconde = S.creerCopie(source, [copie]);
        expect(seconde.nom).toBe(`${NOM.pratique}-copie-2`);
        expect(seconde.id).not.toBe(copie.id);
    });

    it('la copie d\'une copie garde l\'origine première, et son nom reste un nom de skill valide', () => {
        const copie = S.creerCopie(S.trouver(NOM.cartouche, []), []);
        const copie2 = S.creerCopie(S.trouver(copie.id, [copie]), [copie]);
        expect(copie2.modifieAPartirDe).toBe(NOM.cartouche);
        const long = { nom: 'x'.repeat(64), description: 'd', section: 'grille', texte: SKILL('x'.repeat(64)) };
        expect(S.validerTexte(S.creerCopie(long, []).texte).ok).toBe(true);
    });

    it('le catalogue : les fournis d\'abord, puis la bibliothèque dans l\'ordre de la chaîne ; une entrée abîmée est ignorée', () => {
        const c = S.creerCopie(S.trouver(NOM.cartouche, []), []);
        const p = S.creerRecu({ nom: 'recu', description: 'd', texte: SKILL('recu'), origine: null }, 'pratique');
        const liste = S.catalogue([c, null, { id: 3 }, { id: 'X', texte: 't', section: 'ailleurs' }, p]);
        expect(liste.map((s) => [s.nom, s.fourni])).toEqual([
            ...FOURNIS.map((f) => [f.nom, true]), ['recu', false], [`${NOM.cartouche}-copie`, false]
        ]);
        expect(liste[FOURNIS.length].origine).toBe('recu');
    });

    it('les fournis ne sont jamais écrits dans le stockage', async () => {
        const banc = charger();
        const copie = banc.S.creerCopie(banc.S.trouver(NOM.grille, []), []);
        await banc.S.modifierBibliotheque((liste) => liste.concat([copie]), 'essai');
        expect(banc.magasin.get('bibliothequeSkillsIA').map((s) => s.nom)).toEqual([`${NOM.grille}-copie`]);
        expect(banc.annonces).toEqual([['bibliothequeSkillsIA', 'essai']]);
    });
});

describe('Bibliothèque IA · « Pour Claude (.zip) »', () => {
    for (const f of FOURNIS) {
        it(f.nom + ' : le zip contient le dossier du skill et, dedans, SKILL.md égal à la référence ; rien d\'autre', async () => {
            const { S } = charger();
            const blob = await S.construireZip(S.trouver(f.nom, []));
            const zip = await JSZip.loadAsync(Buffer.from(await blob.arrayBuffer()));
            expect(Object.values(zip.files).filter((e) => !e.dir).map((e) => e.name)).toEqual([f.nom + '/SKILL.md']);
            expect(Object.values(zip.files).filter((e) => e.dir).map((e) => e.name)).toEqual([f.nom + '/']);
            expect((await zip.file(f.nom + '/SKILL.md').async('nodebuffer')).equals(reference(f))).toBe(true);
        });
    }

    it('le geste télécharge « <nom>.zip » et dit le mot validé', async () => {
        const { S, dits, telecharges } = charger();
        expect(await S.telechargerZip(S.trouver(NOM.pratique, []))).toBe(true);
        expect(telecharges.map((t) => t.nom)).toEqual([`${NOM.pratique}.zip`]);
        expect(dits).toEqual([['succes', 'Fichier téléchargé : importe-le dans tes skills de Claude.']]);
    });

    it('sans JSZip, rien ne se télécharge et l\'échec se dit par une notification, sans exception', async () => {
        const { S, dits, telecharges } = charger({ sansJSZip: true });
        expect(await S.telechargerZip(S.trouver(NOM.pratique, []))).toBe(false);
        expect(telecharges).toEqual([]);
        expect(dits).toEqual([['erreur', 'Le fichier n\'a pas pu être préparé.']]);
    });

    it('le zip d\'une copie se relit par l\'import : même texte, même section, même origine', async () => {
        const { S } = charger();
        const copie = S.creerCopie(S.trouver(NOM.grille, []), []);
        const blob = await S.construireZip(S.trouver(copie.id, [copie]));
        const lu = await S.lireFichier(fichier(copie.nom + '.zip', Buffer.from(await blob.arrayBuffer())));
        expect([lu.ok, lu.nom, lu.section, lu.origine]).toEqual([true, copie.nom, 'grille', NOM.grille]);
        expect(lu.texte).toBe(copie.texte);
    });
});

describe('Bibliothèque IA · « Pour une autre IA (copier le texte) »', () => {
    const MOT = 'Texte copié : colle-le au début d\'une conversation avec ton IA.';
    const ref = reference(FOURNIS[0]);
    const pratique = (S) => S.trouver(NOM.pratique, []);

    it('le presse-papier reçoit le texte de référence et le mot validé se dit', async () => {
        const { S, dits, colles } = charger({ presse: (t, c) => { c.push(['clipboard', t]); return Promise.resolve(); } });
        expect(await S.copierTexte(pratique(S))).toBe(true);
        expect(colles.map((c) => c[0])).toEqual(['clipboard']);
        expect(Buffer.from(colles[0][1], 'utf8').equals(ref)).toBe(true);
        expect(dits).toEqual([['succes', MOT]]);
    });

    it('sans l\'API du presse-papier, le repli par textarea copie le même texte', async () => {
        const { S, dits, colles } = charger();
        expect(await S.copierTexte(pratique(S))).toBe(true);
        expect(colles.map((c) => c[0])).toEqual(['textarea:copy']);
        expect(Buffer.from(colles[0][1], 'utf8').equals(ref)).toBe(true);
        expect(dits).toEqual([['succes', MOT]]);
    });

    it('un presse-papier qui REFUSE (promesse rejetée) passe aussi par le repli', async () => {
        const { S, dits, colles } = charger({ presse: () => Promise.reject(new Error('refus')) });
        expect(await S.copierTexte(pratique(S))).toBe(true);
        expect(colles.map((c) => c[0])).toEqual(['textarea:copy']);
        expect(dits).toEqual([['succes', MOT]]);
    });

    it('quand rien ne copie, le succès ne se dit PAS', async () => {
        const { S, dits } = charger({ presse: () => Promise.reject(new Error('refus')), execCommand: false });
        expect(await S.copierTexte(pratique(S))).toBe(false);
        expect(dits).toEqual([['erreur', 'Le texte n\'a pas pu être copié.']]);
    });
});

// Trouvaille du 21 déc. (PR 186), acceptée par Grégoire pour la 1.284 : `copierPromptIA` ne disait rien quand le
// presse-papier refusait (la promesse rejetée échappait au `try`). La vraie fonction est jouée ici, hors de son module.
describe('Bilan réflexif · « Copier le prompt pour IA » n\'est plus muet', () => {
    const srcBilan = lire('js', 'bilan-reflexif-import-export-texte.js');
    const corps = tranche(srcBilan, 'function copierPromptIA() {', 'function injecterModaleImport()');

    function jouer(options) {
        const banc = charger(options);
        const toasts = [];
        const copier = new Function('window', 'PROMPT_IA_BILAN', 'afficherToast', corps + '\nreturn copierPromptIA;')(banc.win, 'LE PROMPT', (m) => toasts.push(m));
        return { ...banc, toasts, copier };
    }

    it('le presse-papier accepte : le prompt y est, le mot d\'avant se dit', async () => {
        const { copier, toasts, colles, dits } = jouer({ presse: (t, c) => { c.push(['clipboard', t]); return Promise.resolve(); } });
        expect(await copier()).toBe(true);
        expect(colles).toEqual([['clipboard', 'LE PROMPT']]);
        expect(toasts).toEqual(['Prompt copié dans le presse-papier']);
        expect(dits).toEqual([]);
    });

    it('le presse-papier REFUSE : le repli copie, et le succès se dit', async () => {
        const { copier, toasts, colles } = jouer({ presse: () => Promise.reject(new Error('refus')) });
        expect(await copier()).toBe(true);
        expect(colles).toEqual([['textarea:copy', 'LE PROMPT']]);
        expect(toasts.length).toBe(1);
    });

    it('rien ne copie : aucun succès, et l\'échec se dit', async () => {
        const { copier, toasts, dits } = jouer({ presse: () => Promise.reject(new Error('refus')), execCommand: false });
        expect(await copier()).toBe(false);
        expect(toasts).toEqual([]);
        expect(dits).toEqual([['erreur', 'Le texte n\'a pas pu être copié.']]);
    });

    it('le module du bilan ne garde plus sa propre copie au presse-papier', () => {
        expect(corps).not.toMatch(/navigator\.clipboard|execCommand/);
    });
});

describe('Bibliothèque IA · les zones de section', () => {
    it('la zone de Pratique dit les mots validés le 21 déc. et mène aux deux gestes, sans menu tant qu\'un seul skill est offert', () => {
        const { B } = charger({ ecrans: true });
        const zone = B.zoneHTML('pratique');
        expect(zone).toContain('data-zone-skills-ia="pratique"');
        expect(zone).toContain('>Préparer ta pratique avec une IA</h3>');
        expect(zone).toContain('<p>Ce guide t&#39;accompagne avec l&#39;IA de ton choix : une question à la fois, elle t&#39;aide à fixer tes cibles, tes critères et ta famille de pratiques. Il ne contient aucune de tes données. L&#39;assistant de pratique prend ensuite le relais pour les réglages.</p>');
        expect(zone).toContain('>Pour Claude (.zip)</button>');
        expect(zone).toContain('>Pour une autre IA (copier le texte)</button>');
        expect([...zone.matchAll(/data-action="BibliothequeIA\.([A-Za-z]+)" data-param="pratique"/g)].map((m) => m[1])).toEqual(['zipDeLaSection', 'copierDeLaSection']);
        expect(zone).not.toContain('<select');
        expect(zone).not.toMatch(/\son[a-z]+=/);
    });

    it('avec deux skills offerts, la zone porte un menu, le skill par défaut présélectionné ; les gestes remettent celui du menu', async () => {
        const depart = charger();
        const copie = depart.S.creerCopie(depart.S.trouver(NOM.grille, []), []);
        const banc = charger({ ecrans: true, magasin: { bibliothequeSkillsIA: [copie], reglagesSkillsIA: { nonOfferts: {}, parDefaut: { grille: copie.id } } } });
        const zone = banc.B.zoneHTML('grille');
        expect([...zone.matchAll(/<option value="([^"]+)"( selected)?>([^<]+)</g)].map((m) => [m[1], !!m[2], m[3]])).toEqual([
            [NOM.grille, false, NOM.grille],
            [copie.id, true, `${NOM.grille}-copie`]
        ]);
        expect(zone).toContain('data-on-change="BibliothequeIA.choisirDansSection" data-param="grille"');
        await banc.B.zipDeLaSection('grille');
        banc.B.choisirDansSection('grille', { value: NOM.grille });
        await banc.B.zipDeLaSection('grille');
        expect(banc.telecharges.map((t) => t.nom)).toEqual([`${NOM.grille}-copie.zip`, `${NOM.grille}.zip`]);
    });

    it('une section qui n\'offre plus rien cache sa zone, et ses gestes ne remettent rien', async () => {
        const banc = charger({ ecrans: true, magasin: { reglagesSkillsIA: { nonOfferts: { [NOM.echelle]: true }, parDefaut: {} } } });
        expect(banc.B.zoneHTML('echelle')).toBe('<div class="accueil-skill-ia accueil-skill-ia--vue-simple" data-zone-skills-ia="echelle" hidden></div>');
        expect(await banc.B.zipDeLaSection('echelle')).toBe(false);
        expect(banc.telecharges).toEqual([]);
    });

    it('le nom d\'un skill reçu est échappé dans le menu', () => {
        const depart = charger();
        const recu = { ...depart.S.creerRecu({ nom: 'x', description: 'd', texte: SKILL('x'), origine: null }, 'echelle'), nom: '<img src=x>' };
        const banc = charger({ ecrans: true, magasin: { bibliothequeSkillsIA: [recu] } });
        const zone = banc.B.zoneHTML('echelle');
        expect(zone).toContain('&lt;img src=x&gt;');
        expect(zone).not.toContain('<img');
    });

    it('les écrans n\'insèrent le texte d\'un skill que par le DOM (textContent, value), jamais en HTML', () => {
        const code = srcEcrans.replace(/\/\*[\s\S]*?\*\//g, '');
        expect(code).toMatch(/champ\.textContent = skill\.texte; else champ\.value = skill\.texte;/);
        expect(code).toMatch(/\.textContent = lu\.texte;/);
        expect(code).not.toMatch(/esc\((skill|lu)\.texte\)|\+ (skill|lu)\.texte/);
        expect(code).not.toMatch(/\son[a-z]+="|console\.log/);
    });
});

describe('Bibliothèque IA · dans index.html et dans la navigation', () => {
    const ACCUEILS = [
        ['pratique', 'id="accueilPratiques"', 'id="conteneurEditionPratique"', 'Choisis une pratique dans le menu ou crée une nouvelle pratique'],
        ['echelle', 'id="accueilEchelles"', 'id="conteneurEditionEchelle"', 'Choisis une échelle dans le menu ou crée une nouvelle échelle'],
        ['grille', 'id="accueilGrilles"', '<!-- Formulaire d\'édition de grille -->', 'Choisis une grille dans le menu ou crée une nouvelle grille'],
        ['cartouche', 'id="messageAccueilCartouche"', '<!-- Informations de la cartouche -->', 'Choisis une cartouche dans le menu ou crée une nouvelle cartouche'],
        ['consignes', 'id="accueilProductions"', '<!-- Formulaire d\'édition -->', 'Choisis une production dans le menu ou crée une nouvelle production']   // 31 déc. 2026
    ];

    for (const [section, debut, fin, phrase] of ACCUEILS) {
        it('la zone de la section « ' + section + ' » est dans son accueil, sous la phrase d\'accueil, vide et cachée au départ', () => {
            const accueil = tranche(indexHtml, debut, fin);
            const zone = position(accueil, 'data-zone-skills-ia="' + section + '"');
            expect(zone).toBeGreaterThan(position(accueil, phrase));
            expect(accueil).toMatch(new RegExp('<div class="accueil-skill-ia" id="[A-Za-z]+" data-zone-skills-ia="' + section + '" hidden></div>'));
            expect(accueil).not.toMatch(/\son[a-z]+=/);
        });
    }

    it('cinq zones dans index.html, pas une de plus ; le module d\'avant n\'y est plus nommé', () => {
        expect(indexHtml.match(/data-zone-skills-ia="/g).length).toBe(5);
        expect(indexHtml).not.toMatch(/SkillPratiqueNotation|skill-pratique-notation/);
    });

    it('la page « Skills IA » a sa sous-section, au cadre des autres bibliothèques', () => {
        const page = tranche(indexHtml, '<div id="conception-skills-ia" class="sous-section">', '<!--fin sous-section skills-ia-->');
        expect(page).toContain('<h2 class="titre-page-masque">Skills IA</h2>');
        expect(page).toContain('data-action="BibliothequeIA.ouvrirFenetre" class="btn btn-principal btn-consulter-bibliotheque"');
        expect(page).toContain('>Consulter la bibliothèque</button>');
        for (const id of ['selectionSkillsIA', 'accueilSkillsIA', 'ficheSkillIA']) expect(page).toContain('id="' + id + '"');
        expect(page).not.toMatch(/\son[a-z]+=/);
    });

    it('l\'onglet « Skills IA » est le huitième de Conception, après « Pratiques », avec son autorisation', () => {
        const config = lire('js', 'config.js');
        const conception = tranche(config, "'conception': [", "'calendrier': [");
        expect([...conception.matchAll(/\{ id: '([a-z-]+)', label: '([^']+)' \}/g)].map((m) => m[1] + '|' + m[2]).slice(-2))
            .toEqual(['pratiques-notation|Pratiques', 'skills-ia|Skills IA']);
        expect(conception).toMatch(/Autorisation\s+\/\/ de toucher cette zone protégée : décision de Grégoire du 21 déc\. 2026/);
    });

    it('les trois modules sont chargés dans l\'ordre, après JSZip, fichier-sortant.js et la fenêtre commune', () => {
        const fournis = position(indexHtml, '<script src="js/skills/skills-fournis.js');
        const modele = position(indexHtml, '<script src="js/skills/skills-ia.js');
        const ecrans = position(indexHtml, '<script src="js/skills/bibliotheque-ia.js');
        expect(modele).toBeGreaterThan(fournis);
        expect(ecrans).toBeGreaterThan(modele);
        for (const avant of ['libs/jszip.min.js', 'js/fichier-sortant.js', 'js/bibliotheque-ui.js', 'js/modes.js']) {
            expect(fournis, avant).toBeGreaterThan(position(indexHtml, '<script src="' + avant));
        }
    });

    it('toutes les actions des écrans mènent à une fonction que le module expose', () => {
        const { B } = charger({ ecrans: true });
        const actions = new Set([...(srcEcrans + indexHtml).matchAll(/BibliothequeIA\.([A-Za-z]+)/g)].map((m) => m[1]));
        expect(actions.size).toBeGreaterThan(15);
        for (const a of actions) expect(typeof B[a], a).toMatch(/function|object/);
    });

    it('la vue simple pose la zone de la section Pratique, et tient sans le module', () => {
        const vueSimple = lire('js', 'vue-simple.js');
        const corps = tranche(vueSimple, 'function _famillesHTML()', 'function _retourFamillesHTML()');
        expect(corps).toContain('${_skillPratiqueHTML()}');
        expect(corps).toMatch(/B && typeof B\.zoneHTML === 'function' \? B\.zoneHTML\('pratique'\) : ''/);
    });
});
