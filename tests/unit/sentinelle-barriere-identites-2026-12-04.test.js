import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, rmSync, copyFileSync, existsSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
    jugerChemin, estVisuel, visuelASaPlace, estRapportBrut,
    lireListe, compiler, chercher, lireDiff, plagesDuPush, cheminListe, DOSSIER_PRIVE,
} from '../../scripts/barriere-identites.mjs';

// SENTINELLE — LA BARRIÈRE DES IDENTITÉS RÉELLES (décision de Grégoire, 10 nov. 2026 ; lot du 4 déc. 2026).
//
// Le dépôt est public : une capture d'une vraie classe, un rapport brut `BUG_…` ou un nom d'élève se
// refusent AVANT d'entrer dans l'historique, au commit, et de nouveau au push. La liste des identités
// réelles vit hors du dépôt ; ce banc n'en connaît aucune. TOUS les noms ci-dessous sont inventés et
// volontairement invraisemblables (règle n° 6 de CLAUDE.md).
//
// CE QUI EST VERROUILLÉ :
//   1. une image n'entre que dans un dossier où elle a sa place ;
//   2. un rapport brut de l'application est refusé ;
//   3. une ligne AJOUTÉE qui porte une identité de la liste est refusée, sans que le nom soit écrit ;
//   4. un prénom seul, ou un nom de famille seul non marqué rare, ne refuse pas ;
//   5. liste absente : la comparaison est sautée, une ligne le dit, le reste tourne ;
//   6. seul ce qui est ajouté est jugé (le stock n'est pas rejugé à chaque commit) ;
//   7. au push, CHAQUE commit qui part est jugé, même si le nom a été retiré ensuite ;
//   8. les deux crochets appellent réellement le script, avant leurs sorties anticipées.
//
// BREAK-TESTS : journal en fin de fichier.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(__dirname, '..', '..');
const SCRIPT = path.join(racine, 'scripts', 'barriere-identites.mjs');

const LISTE = [
    '# liste de TEST, identités inventées',
    'Zébulon Quartzmann',
    'Pimprenelle Vroumette-Tagada',
    'Anne-Flore ; Du Saucisson',
    'Balthazar Xyloglotte !',
    '= ZZ99-0042',
    'Isidore Crouton !',
    'permis: docs/citation.md | Isidore Crouton',
].join('\n');
const C = compiler(lireListe(LISTE));
const lignesTrouvees = (texte, chemin) => chercher(C, texte, chemin).map((t) => `${t.ligne}:${t.regle}`);

describe('Barrière · les chemins — une image n\'entre que là où elle a sa place', () => {
    it('une image hors de ses dossiers est refusée, où qu\'elle tombe', () => {
        for (const c of ['capture.png', 'docs/ecran.JPG', 'plans de travail/CAPTURE-x.png', 'js/photo.jpeg', 'Rapports/scan.pdf', 'film.mov', 'x/y.heic']) {
            expect(jugerChemin(c), c).toBe('fichier visuel hors de ses dossiers');
        }
    });

    it('une image de capture, de l\'application ou d\'essai est acceptée', () => {
        for (const c of [
            'plans de travail/captures-2026-12-04-barriere/01-apres.png', 'plans de travail/captures/x.png',
            'Rapports/captures/a.jpg', 'icons/icon-192.png', 'img/fond.png', 'Logo/logo.png', 'autocollants/solo/u.png',
            'tests/fixtures/perspective-coins/loutre.jpg',
        ]) {
            expect(estVisuel(c), c).toBe(true);
            expect(visuelASaPlace(c), c).toBe(true);
            expect(jugerChemin(c), c).toBeNull();
        }
    });

    it('un dossier qui RESSEMBLE à un dossier de captures ne suffit pas', () => {
        expect(jugerChemin('captures-2026/x.png')).not.toBeNull();
        expect(jugerChemin('plans de travail/captures-x.png')).not.toBeNull();
        expect(jugerChemin('docs/plans de travail/captures-a/x.png')).not.toBeNull();
    });

    it('un fichier texte, un SVG ou un script ne sont pas jugés par leur emplacement', () => {
        for (const c of ['docs/x.md', 'js/a.js', 'docs/schema.svg', 'Retours des testeurs/SUIVI-BUGS.md', 'js/rapport-bug.js']) {
            expect(jugerChemin(c), c).toBeNull();
        }
    });

    it('un rapport brut de l\'application est refusé, quel que soit le dossier', () => {
        for (const c of ['BUG_testeur_2026-12-04_10-00-00.txt', 'Retours des testeurs/BUG_x.txt', 'plans de travail/FEEDBACK_y_2026.txt', 'docs/bug_minuscule.txt']) {
            expect(estRapportBrut(c), c).toBe(true);
            expect(jugerChemin(c), c).toBe('rapport brut de l\'application');
        }
    });

    it('rien n\'entre par le dossier privé, sauf sa note', () => {
        expect(jugerChemin(DOSSIER_PRIVE + 'notes.md')).toBe('fichier du dossier privé');
        expect(jugerChemin(DOSSIER_PRIVE + 'LISEZ-MOI.md')).toBeNull();
    });

    it('le dossier privé est ignoré par git, sa note est suivie', () => {
        const ignore = (c) => spawnSync('git', ['check-ignore', '-q', c], { cwd: racine }).status === 0;
        expect(ignore(DOSSIER_PRIVE + 'capture-reelle.png')).toBe(true);
        expect(ignore(DOSSIER_PRIVE + 'sous/dossier/BUG_x.txt')).toBe(true);
        expect(ignore(DOSSIER_PRIVE + 'LISEZ-MOI.md')).toBe(false);
        expect(existsSync(path.join(racine, DOSSIER_PRIVE, 'LISEZ-MOI.md'))).toBe(true);
    });
});

describe('Barrière · la règle de comparaison des noms', () => {
    it('nom complet : refusé dans les deux ordres, sans égard à la casse, aux accents, au séparateur', () => {
        for (const t of [
            'La copie de Zébulon Quartzmann est arrivée.', 'QUARTZMANN, Zebulon', 'zebulon_quartzmann_Artefact-1.pdf',
            'zebulon.quartzmann@exemple.test', 'const e = "ZebulonQuartzmann";', 'quartzmannzebulon',
        ]) {
            expect(lignesTrouvees(t), t).toEqual(['2:nom complet']);
        }
    });

    it('un prénom seul ne refuse JAMAIS, ni un nom de famille seul non marqué rare', () => {
        for (const t of ['Zébulon a remis sa copie.', 'Pimprenelle', 'le rapport Quartzmann (2019)', 'Anne-Flore', 'Zébulon et Pimprenelle Quartzmann-Dupont']) {
            expect(lignesTrouvees(t), t).toEqual([]);
        }
    });

    it('prénom et nom séparés par un autre mot : pas un nom complet', () => {
        expect(lignesTrouvees('Zébulon dit que Quartzmann a tort')).toEqual([]);
    });

    it('nom de famille marqué rare « ! » : il suffit seul', () => {
        expect(lignesTrouvees('voir la copie de Xyloglotte')).toEqual(['5:nom rare']);
        expect(lignesTrouvees('Balthazar Xyloglotte')).toEqual(['5:nom complet']);
        expect(lignesTrouvees('xyloglottes')).toEqual([]); // un mot plus long n'est pas le nom
    });

    it('nom composé : le prénom avec UNE des parties suffit ; prénom composé tranché par « ; »', () => {
        expect(lignesTrouvees('Pimprenelle Vroumette')).toEqual(['3:nom complet']);
        expect(lignesTrouvees('Tagada, Pimprenelle')).toEqual(['3:nom complet']);
        expect(lignesTrouvees('Anne-Flore Du Saucisson')).toEqual(['4:nom complet']);
        expect(lignesTrouvees('anne flore saucisson')).toEqual(['4:nom complet']);
        expect(lignesTrouvees('Anne-Flore du')).toEqual([]); // une particule n'est pas une partie du nom
    });

    it('chaîne exacte « = » : refusée entière, pas à l\'intérieur d\'une autre', () => {
        expect(lignesTrouvees('matricule zz99-0042.')).toEqual(['6:chaîne exacte']);
        expect(lignesTrouvees('code AZZ99-00421')).toEqual([]);
    });

    it('la sortie pour un faux positif : « permis » dans la liste PRIVÉE, pour un fichier nommé', () => {
        expect(lignesTrouvees('Crouton (2019), rapport cité', 'docs/citation.md')).toEqual([]);
        expect(lignesTrouvees('Crouton (2019), rapport cité', 'docs/autre.md')).toEqual(['7:nom rare']);
        expect(lignesTrouvees('Crouton (2019), rapport cité')).toEqual(['7:nom rare']);
    });

    it('une liste mal écrite se dit, sans s\'effondrer', () => {
        const l = lireListe('Seulprenom\n\npermis: a.md | Personne Inconnue\nZébulon Quartzmann\n');
        expect(l.identites).toHaveLength(1);
        expect(l.avertissements).toHaveLength(2);
        expect(l.avertissements.join(' ')).not.toMatch(/Seulprenom|Inconnue/); // jamais le contenu de la liste
    });

    it('le chemin de la liste : la variable, sinon le dossier personnel — jamais le dépôt', () => {
        expect(cheminListe({ LABO_CODEX_IDENTITES: '/ailleurs/liste.txt' })).toBe('/ailleurs/liste.txt');
        const defaut = cheminListe({});
        expect(defaut).toBe(path.join(os.homedir(), '.config', 'labo-codex', 'identites-reelles.txt'));
        expect(path.relative(racine, defaut).startsWith('..')).toBe(true);
    });
});

describe('Barrière · lire un diff — seulement les lignes ajoutées', () => {
    const DIFF = [
        'diff --git a/plans de travail/a.md b/plans de travail/a.md',
        '--- a/plans de travail/a.md', '+++ b/plans de travail/a.md',
        '@@ -3 +3,2 @@ contexte', '-retirée', '+ajoutée 1', '+++ pas un en-tête',
        '@@ -9,0 +11 @@', '+ajoutée 3',
        'diff --git a/b.md b/b.md', '--- a/b.md', '+++ /dev/null', '@@ -1 +0,0 @@', '-partie',
    ];
    it('rend chemin, numéro et texte des ajouts ; une ligne « ++ » ajoutée n\'est pas un en-tête', () => {
        const vues = [];
        lireDiff(DIFF, { surLigne: (l) => vues.push(`${l.chemin}:${l.n}:${l.texte}`) });
        expect(vues).toEqual(['plans de travail/a.md:3:ajoutée 1', 'plans de travail/a.md:4:++ pas un en-tête', 'plans de travail/a.md:11:ajoutée 3']);
    });

    it('au push : la plage exclut ce que le serveur a déjà, et saute une suppression de branche', () => {
        const nul = '0'.repeat(40);
        expect(plagesDuPush(`refs/heads/x aaa refs/heads/x bbb\nrefs/heads/y ccc refs/heads/y ${nul}\n(delete) ${nul} refs/heads/z ddd\n`, 'origin'))
            .toEqual([['aaa', '--not', '--remotes=origin', 'bbb'], ['ccc', '--not', '--remotes=origin']]);
    });
});

// ───────────────────────── de bout en bout, dans un dépôt jetable ─────────────────────────

// Ce banc peut tourner SOUS le crochet pre-push : aucune variable GIT_* ne passe (cf. sentinelle #600).
const ENV_SANS_GIT = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_') && k !== 'LABO_CODEX_IDENTITES'));
let bac, listeTest, env, envSansListe;
const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');

const g = (...args) => execFileSync('git', args, { cwd: bac, env, encoding: 'utf8' });
function ecrire(chemin, contenu) {
    mkdirSync(path.dirname(path.join(bac, chemin)), { recursive: true });
    writeFileSync(path.join(bac, chemin), contenu);
}
/** Remet l'index et l'arbre au dernier commit. */
function nettoyer() { g('reset', '-q', '--hard'); g('clean', '-qfd'); }
function barriere(args, { sansListe = false, input } = {}) {
    const r = spawnSync('node', [SCRIPT, ...args], { cwd: bac, env: sansListe ? envSansListe : env, encoding: 'utf8', input: input ?? '' });
    return { code: r.status, sortie: r.stdout + r.stderr };
}
function indexer(fichiers) {
    nettoyer();
    for (const [c, contenu] of Object.entries(fichiers)) ecrire(c, contenu);
    g('add', '-A', '-f');
}

beforeAll(() => {
    bac = mkdtempSync(path.join(os.tmpdir(), 'barriere-identites-'));
    listeTest = path.join(bac, '..', path.basename(bac) + '-liste.txt');
    writeFileSync(listeTest, LISTE);
    // HOME jetable : la liste par défaut du poste (celle de Grégoire, sur le Mac) ne doit JAMAIS entrer dans un essai.
    const maison = mkdtempSync(path.join(os.tmpdir(), 'barriere-maison-'));
    envSansListe = { ...ENV_SANS_GIT, HOME: maison, USERPROFILE: maison, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null' };
    env = { ...envSansListe, LABO_CODEX_IDENTITES: listeTest };
    g('init', '-q', '-b', 'main');
    g('config', 'user.email', 'essai@exemple.test');
    g('config', 'user.name', 'Essai');
    ecrire('notes.md', 'ligne 1\nUn mot sur Balthazar Xyloglotte, écrit AVANT la barrière.\nligne 3\n');
    g('add', '-A');
    g('commit', '-q', '-m', 'socle');
    // Le socle est « déjà sur le serveur » : sans cette branche distante, tout l'historique serait neuf.
    g('update-ref', 'refs/remotes/origin/main', 'HEAD');
});

afterAll(() => {
    if (bac) { rmSync(bac, { recursive: true, force: true }); rmSync(listeTest, { force: true }); }
    if (envSansListe) rmSync(envSansListe.HOME, { recursive: true, force: true });
});

describe('Barrière · au commit (--stage), dans un vrai dépôt', () => {
    it('une image hors dossier est refusée', () => {
        indexer({ 'docs/ecran.png': PNG });
        const r = barriere(['--stage']);
        expect(r.code).toBe(1);
        expect(r.sortie).toContain('fichier visuel hors de ses dossiers : docs/ecran.png');
    });

    it('une image de capture est acceptée', () => {
        indexer({ 'plans de travail/captures-2026-12-04-essai/01.png': PNG, 'icons/neuf.png': PNG });
        const r = barriere(['--stage']);
        expect(r.sortie).toContain('✓ Barrière des identités : 2 fichier(s) ajouté(s)');
        expect(r.code).toBe(0);
    });

    it('un rapport brut BUG_… est refusé', () => {
        indexer({ 'Retours des testeurs/BUG_essai_2026-12-04_10-00-00.txt': 'rien de réel\n' });
        const r = barriere(['--stage']);
        expect(r.code).toBe(1);
        expect(r.sortie).toContain('rapport brut de l\'application : Retours des testeurs/BUG_essai_2026-12-04_10-00-00.txt');
    });

    it('un nom de la liste de test est refusé — et la sortie n\'écrit ni le nom ni la ligne', () => {
        indexer({ 'plans de travail/rapport.md': 'titre\n\nLa copie de Zébulon QUARTZMANN manque.\n' });
        const r = barriere(['--stage']);
        expect(r.code).toBe(1);
        expect(r.sortie).toContain('identité réelle (ligne 2 de la liste privée, règle « nom complet ») : plans de travail/rapport.md:3');
        expect(r.sortie).not.toMatch(/quartzmann|z[ée]bulon|copie de/i);
    });

    it('un nom dans le NOM d\'un fichier ajouté est refusé, sans que le chemin soit écrit', () => {
        indexer({ 'docs/Quartzmann_Zebulon_Artefact-1.md': 'vide\n' });
        const r = barriere(['--stage']);
        expect(r.code).toBe(1);
        expect(r.sortie).not.toMatch(/quartzmann/i);
    });

    it('la liste absente ne bloque rien : la comparaison est sautée, une ligne le dit', () => {
        indexer({ 'plans de travail/rapport.md': 'La copie de Zébulon Quartzmann manque.\n' });
        const r = barriere(['--stage'], { sansListe: true });
        expect(r.code).toBe(0);
        expect(r.sortie).toMatch(/liste privée absente .*comparaison des noms SAUTÉE/);
        expect(r.sortie).toContain('noms non comparés');
    });

    it('…mais les autres vérifications tournent quand même', () => {
        indexer({ 'docs/ecran.png': PNG });
        const r = barriere(['--stage'], { sansListe: true });
        expect(r.code).toBe(1);
        expect(r.sortie).toMatch(/SAUTÉE/);
    });

    it('seul ce qui est AJOUTÉ est jugé : toucher une autre ligne d\'un fichier qui porte déjà un nom passe', () => {
        nettoyer();
        ecrire('notes.md', 'ligne 1 retouchée\nUn mot sur Balthazar Xyloglotte, écrit AVANT la barrière.\nligne 3\n');
        g('add', '-A');
        const r = barriere(['--stage']);
        expect(r.sortie).toContain('1 ligne(s) comparée(s)');
        expect(r.code).toBe(0);
    });

    it('le « permis » de la liste privée laisse passer le fichier nommé, pas un autre', () => {
        indexer({ 'docs/citation.md': 'Crouton (2019).\n' });
        expect(barriere(['--stage']).code).toBe(0);
        indexer({ 'docs/autre.md': 'Crouton (2019).\n' });
        expect(barriere(['--stage']).code).toBe(1);
    });
});

describe('Barrière · au push (--push), pour ce qui serait passé par un autre chemin', () => {
    const NUL = '0'.repeat(40);

    it('un nom ajouté dans un commit puis RETIRÉ dans le suivant est refusé : il partirait dans l\'historique', () => {
        nettoyer();
        g('checkout', '-q', '-B', 'lot-nom', 'main');
        ecrire('plans de travail/r.md', 'Vu avec Pimprenelle Vroumette-Tagada.\n');
        g('add', '-A'); g('commit', '-q', '-m', 'ajout');
        const fautif = g('rev-parse', 'HEAD').trim();
        ecrire('plans de travail/r.md', 'Vu avec une élève.\n');
        g('add', '-A'); g('commit', '-q', '-m', 'retrait');
        const tete = g('rev-parse', 'HEAD').trim();

        const r = barriere(['--push', 'origin'], { input: `refs/heads/lot-nom ${tete} refs/heads/lot-nom ${NUL}\n` });
        expect(r.code).toBe(1);
        expect(r.sortie).toContain(`${fautif.slice(0, 9)} · plans de travail/r.md:1`);
        expect(r.sortie).toContain('ligne 3 de la liste privée');
        expect(r.sortie).not.toMatch(/pimprenelle|vroumette/i);
    });

    it('une image hors dossier et un nom dans un MESSAGE de commit sont refusés au push', () => {
        nettoyer();
        g('checkout', '-q', '-B', 'lot-image', 'main');
        ecrire('ecran.jpg', PNG);
        g('add', '-A'); g('commit', '-q', '-m', 'capture pour Zébulon Quartzmann');
        const tete = g('rev-parse', 'HEAD').trim();
        const r = barriere(['--push', 'origin'], { input: `refs/heads/lot-image ${tete} refs/heads/lot-image ${NUL}\n` });
        expect(r.code).toBe(1);
        expect(r.sortie).toContain('fichier visuel hors de ses dossiers : ' + tete.slice(0, 9) + ' · ecran.jpg');
        expect(r.sortie).toContain('(message du commit)');
    });

    it('un push propre passe ; ce que le serveur a déjà n\'est pas rejugé', () => {
        nettoyer();
        g('checkout', '-q', '-B', 'lot-propre', 'main');
        const socle = g('rev-parse', 'HEAD').trim();
        ecrire('docs/x.md', 'rien\n');
        g('add', '-A'); g('commit', '-q', '-m', 'propre');
        const tete = g('rev-parse', 'HEAD').trim();
        // Le socle porte un nom (écrit « avant la barrière ») : il est déjà sur le serveur, donc hors de la plage.
        const r = barriere(['--push', 'origin'], { input: `refs/heads/lot-propre ${tete} refs/heads/lot-propre ${socle}\n` });
        expect(r.sortie).toContain('1 fichier(s) ajouté(s), 1 ligne(s) comparée(s)');
        expect(r.code).toBe(0);
    });

    it('liste absente au push : sautée, dite, sans blocage', () => {
        const tete = g('rev-parse', 'lot-nom').trim();
        const r = barriere(['--push', 'origin'], { sansListe: true, input: `refs/heads/lot-nom ${tete} refs/heads/lot-nom ${NUL}\n` });
        expect(r.code).toBe(0);
        expect(r.sortie).toMatch(/SAUTÉE/);
    });
});

describe('Barrière · les crochets l\'appellent réellement', () => {
    const preCommit = readFileSync(path.join(racine, 'scripts', 'hooks', 'pre-commit'), 'utf8');
    const prePush = readFileSync(path.join(racine, 'scripts', 'hooks', 'pre-push'), 'utf8');

    it('pre-commit : appel --stage, AVANT la sortie anticipée de la Défense J', () => {
        const appel = preCommit.indexOf('scripts/barriere-identites.mjs" --stage');
        expect(appel).toBeGreaterThan(-1);
        expect(appel).toBeLessThan(preCommit.indexOf('if [ -z "$DIFF" ]; then'));
    });

    it('pre-push : appel --push, AVANT la sortie « node_modules absent » et avant Vitest', () => {
        const appel = prePush.indexOf('scripts/barriere-identites.mjs" --push');
        expect(appel).toBeGreaterThan(-1);
        expect(appel).toBeLessThan(prePush.indexOf('if [ ! -d "$TESTS_DIR/node_modules" ]; then'));
        expect(appel).toBeLessThan(prePush.indexOf('npm run test:unit'));
    });

    it('le VRAI pre-commit, lancé dans un dépôt jetable, refuse une image hors dossier', () => {
        indexer({ 'docs/ecran.png': PNG });
        mkdirSync(path.join(bac, 'scripts'), { recursive: true });
        for (const f of ['barriere-identites.mjs', 'verifier-anticache-stage.mjs']) copyFileSync(path.join(racine, 'scripts', f), path.join(bac, 'scripts', f));
        const r = spawnSync('bash', [path.join(racine, 'scripts', 'hooks', 'pre-commit')], { cwd: bac, env, encoding: 'utf8' });
        expect(r.stdout + r.stderr).toContain('fichier visuel hors de ses dossiers : docs/ecran.png');
        expect(r.status).toBe(1);
    });

    it('le VRAI pre-push, sans tests/node_modules, refuse quand même le commit fautif', () => {
        nettoyer();
        mkdirSync(path.join(bac, 'scripts'), { recursive: true });
        copyFileSync(SCRIPT, path.join(bac, 'scripts', 'barriere-identites.mjs'));
        const tete = g('rev-parse', 'lot-image').trim();
        const r = spawnSync('bash', [path.join(racine, 'scripts', 'hooks', 'pre-push'), 'origin', 'url'], {
            cwd: bac, env, encoding: 'utf8', input: `refs/heads/lot-image ${tete} refs/heads/lot-image ${'0'.repeat(40)}\n`,
        });
        expect(r.stdout + r.stderr).toContain('push REFUSÉ');
        expect(r.status).toBe(1);
    });
});

// ───────────────────────── JOURNAL DES BREAK-TESTS (4 déc. 2026) ─────────────────────────
// Chaque règle a été cassée dans le script ou le crochet, le banc relancé, puis la règle remise.
// 27 mutations, 27 rouges. Entre parenthèses : le nombre d'essais qui rougissent.
//   image hors dossier non refusée (6) · aucun dossier permis (2) · dossiers de captures non ancrés (1)
//   BUG_ non refusé (2) · dossier privé non ignoré par git (1) · dossier privé accepté par la barrière (1)
//   nom complet non cherché (9) · nom collé non cherché (1) · partie d'un nom composé ignorée (1)
//   prénom seul qui refuse (3) · nom de famille seul qui refuse toujours (2) · chaîne exacte non bornée (1)
//   liste absente qui bloque (3) · liste absente muette (3)
//   le commit rejuge les lignes non ajoutées (5) · le commit lit l'arbre entier (3)
//   le push ne juge que la pointe (1) · le push rejuge ce que le serveur a (2) · message de commit non lu (1)
//   la sortie écrit la ligne fautive (2) · la sortie écrit le nom de fichier fautif (1)
//   « permis » ignoré (2) · « permis » valable partout (2) · ligne « ++ » prise pour un en-tête (1)
//   pre-commit n'appelle plus (2) · pre-commit appelle après la sortie anticipée (2) · pre-push n'appelle plus (1)
// Deux défauts du script sont sortis de l'écriture du banc, avant tout break-test : la tabulation que git
// ajoute après un chemin à espaces (« plans de travail/… »), et un dépôt sans branche distante.
