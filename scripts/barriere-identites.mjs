#!/usr/bin/env node
/**
 * LA BARRIÈRE DES IDENTITÉS RÉELLES — décision de Grégoire, 10 nov. 2026.
 *
 * Le dépôt est public. Les informations privées se contrôlent À LA SOURCE,
 * avant tout envoi sur GitHub, et non après coup : une fois poussé, un nom
 * reste dans l'historique, les copies et les caches.
 *
 * CE QUE CE SCRIPT REFUSE, sur ce qui est AJOUTÉ seulement (jamais sur l'arbre
 * entier : aucun temps sensible au commit) :
 *   1. un fichier visuel (image, PDF, vidéo) ajouté hors des dossiers où il a
 *      sa place (DOSSIERS_VISUELS) ;
 *   2. un rapport brut de l'application (`BUG_…`, `FEEDBACK_…`) ;
 *   3. un fichier ajouté dans le dossier privé (`_prive-hors-depot/`) ;
 *   4. une ligne ajoutée, un chemin ajouté ou (au push) un message de commit
 *      qui porte une identité de la LISTE PRIVÉE.
 *
 * LA LISTE PRIVÉE vit hors du dépôt, sur le Mac de Grégoire. Elle ne s'écrit
 * JAMAIS ici, ni en clair ni en empreintes (une empreinte de prénom et de nom
 * se retrouve par dictionnaire). Chemin : la variable `LABO_CODEX_IDENTITES`,
 * sinon `~/.config/labo-codex/identites-reelles.txt`. Liste absente : la
 * comparaison des noms est sautée, UNE LIGNE LE DIT, le reste tourne.
 *
 * CE SCRIPT N'ÉCRIT JAMAIS UN NOM, ni le contenu d'une ligne fautive : il
 * donne le fichier, le numéro de ligne et le NUMÉRO DE LIGNE DE LA LISTE.
 * Sa sortie finit dans des terminaux et des transcriptions de sessions.
 *
 * Modes :
 *   --stage            ce qui est indexé (crochet pre-commit)
 *   --push <remote>    les commits qui partent, lus sur stdin (crochet pre-push)
 *   --arbre            tout l'arbre suivi (mesure, à la demande ; lent)
 *   --commits <args>   une plage de commits, arguments de `git rev-list`
 *
 * Doc : docs/securite/BARRIERE-IDENTITES.md
 */

import { spawn, spawnSync } from 'node:child_process';
import { createInterface } from 'node:readline';
import { readFileSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// ───────────────────────── les fichiers visuels ─────────────────────────────

/** Extensions jugées par leur EMPLACEMENT : leur contenu ne se lit pas. */
export const EXTENSIONS_VISUELLES = [
    'png', 'jpg', 'jpeg', 'gif', 'webp', 'heic', 'heif', 'tif', 'tiff', 'bmp', 'avif',
    'pdf', 'mov', 'mp4', 'm4v',
];

/**
 * Les dossiers où un fichier visuel a sa place — liste MESURÉE le 4 déc. 2026
 * sur l'arbre de `d6bdb485d` (1 356 fichiers visuels suivis, 1 346 ici).
 * Pour en ajouter un : une ligne ici, dans le même commit que l'image. Le geste
 * se voit dans le diff, c'est voulu.
 */
export const DOSSIERS_VISUELS = [
    /^Logo\//,                                  // images de l'application
    /^autocollants\//,
    /^icons\//,
    /^img\//,
    /^plans de travail\/captures\//,            // captures des bancs
    /^plans de travail\/captures-[^/]+\//,      // captures d'un lot, datées
    /^Rapports\/captures\//,
    /^tests\/fixtures\//,                       // images fabriquées pour les essais
];

export const DOSSIER_PRIVE = '_prive-hors-depot/';
const SEUL_SUIVI_DU_DOSSIER_PRIVE = DOSSIER_PRIVE + 'LISEZ-MOI.md';

export function estVisuel(chemin) {
    const m = /\.([^./]+)$/.exec(chemin);
    return !!m && EXTENSIONS_VISUELLES.includes(m[1].toLowerCase());
}

export function visuelASaPlace(chemin) {
    return DOSSIERS_VISUELS.some((d) => d.test(chemin));
}

/** `BUG_<prénom>_<date>_<heure>.txt` et `FEEDBACK_…` : ce que `js/rapport-bug.js` télécharge. */
export function estRapportBrut(chemin) {
    return /^(BUG|FEEDBACK)_/i.test(path.posix.basename(chemin));
}

export function estDansLeDossierPrive(chemin) {
    return chemin.startsWith(DOSSIER_PRIVE) && chemin !== SEUL_SUIVI_DU_DOSSIER_PRIVE;
}

/** Les refus qui ne dépendent que du CHEMIN d'un fichier ajouté. */
export function jugerChemin(chemin) {
    if (estDansLeDossierPrive(chemin)) return 'fichier du dossier privé';
    if (estRapportBrut(chemin)) return 'rapport brut de l\'application';
    if (estVisuel(chemin) && !visuelASaPlace(chemin)) return 'fichier visuel hors de ses dossiers';
    return null;
}

// ───────────────────────── la liste privée ──────────────────────────────────

export function cheminListe(env = process.env) {
    return env.LABO_CODEX_IDENTITES
        || path.join(os.homedir(), '.config', 'labo-codex', 'identites-reelles.txt');
}

/** Minuscules, sans accents, ligatures défaites. */
function aplatir(texte) {
    return texte.normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase()
        .replace(/œ/g, 'oe').replace(/æ/g, 'ae');
}

/** Les mots d'un texte : suites de lettres. Tout le reste sépare (espace, tiret, _, ., ', chiffres). */
export function mots(texte) {
    return aplatir(texte).match(/\p{L}+/gu) || [];
}

const PARTICULES = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'd', 'l', 'st', 'ste', 'saint', 'sainte', 'van', 'von', 'el', 'al', 'ben', 'da', 'di']);

/**
 * FORMAT DE LA LISTE, une entrée par ligne :
 *   Prénom Nom                 le premier mot est le prénom (un prénom à tiret compte pour un)
 *   Prénom composé ; Nom       le point-virgule tranche quand le découpage est ambigu
 *   Prénom Nom !               « ! » final : ce nom de famille est RARE, il suffit seul
 *   = 2212345                  chaîne exacte (matricule, code permanent, courriel)
 *   permis: chemin | Prénom Nom    faux positif admis dans ce fichier (`dossier/` = tout le dossier)
 *   # commentaire
 */
export function lireListe(texte) {
    const identites = [];
    const litteraux = [];
    const permisBruts = [];
    const avertissements = [];
    const lignes = texte.replace(/^\uFEFF/, '').split(/\r?\n/);

    const lireIdentite = (brut) => {
        let s = brut.trim();
        if (s.startsWith('=')) {
            const valeur = aplatir(s.slice(1).trim());
            return valeur ? { type: 'litteral', valeur, cle: '=' + valeur } : null;
        }
        let rare = false;
        if (s.endsWith('!')) { rare = true; s = s.slice(0, -1).trim(); }
        let prenom, nom;
        if (s.includes(';')) {
            const [p, ...reste] = s.split(';');
            prenom = mots(p); nom = mots(reste.join(' '));
        } else {
            const blocs = s.split(/\s+/).filter(Boolean);
            prenom = mots(blocs[0] || ''); nom = mots(blocs.slice(1).join(' '));
        }
        if (!prenom.length || !nom.length) return null;
        return { type: 'identite', prenom, nom, rare, cle: prenom.join(' ') + '|' + nom.join(' ') };
    };

    lignes.forEach((ligne, i) => {
        const n = i + 1;
        const s = ligne.trim();
        if (!s || s.startsWith('#')) return;
        const p = /^permis\s*:\s*(.+?)\s*\|\s*(.+)$/i.exec(s);
        if (p) { permisBruts.push({ ligne: n, chemin: p[1], identite: lireIdentite(p[2]) }); return; }
        const e = lireIdentite(s);
        if (!e) { avertissements.push(`ligne ${n} de la liste : illisible (attendu « Prénom Nom »), ignorée`); return; }
        if (e.type === 'litteral') litteraux.push({ ligne: n, valeur: e.valeur, cle: e.cle });
        else identites.push({ ligne: n, ...e });
    });

    // Un « permis » se rattache à l'entrée qu'il nomme : il ne crée aucune identité.
    const permis = new Map(); // ligne de l'entrée → [chemins]
    const parCle = new Map([...identites, ...litteraux].map((e) => [e.cle, e.ligne]));
    for (const p of permisBruts) {
        const cible = p.identite && parCle.get(p.identite.cle);
        if (!cible) { avertissements.push(`ligne ${p.ligne} de la liste : « permis » sans entrée correspondante, ignoré`); continue; }
        if (!permis.has(cible)) permis.set(cible, []);
        permis.get(cible).push(p.chemin);
    }
    return { identites, litteraux, permis, avertissements };
}

/**
 * LA RÈGLE DE COMPARAISON. Un prénom seul ne refuse JAMAIS.
 *   « nom complet »  : prénom et nom de famille côte à côte, dans un ordre ou
 *                      l'autre, quels que soient casse, accents et séparateur
 *                      (espace, virgule, tiret, _, point), ou collés en un mot.
 *                      Pour un nom de famille composé, le prénom suivi d'UNE de
 *                      ses parties suffit (hors particules, 3 lettres et plus).
 *   « nom rare »     : le nom de famille seul, si la liste le marque d'un « ! ».
 *   « chaîne exacte »: une entrée « = … », bornée par autre chose qu'une lettre
 *                      ou un chiffre.
 */
export function compiler(liste) {
    const suites = new Map();   // premier mot → [{ mots, ligne, regle }]
    const colles = new Map();   // mot unique → { ligne, regle }
    const ajouter = (ms, ligne, regle) => {
        if (!suites.has(ms[0])) suites.set(ms[0], []);
        suites.get(ms[0]).push({ mots: ms, ligne, regle });
    };
    for (const id of liste.identites) {
        const variantes = [id.nom];
        if (id.nom.length > 1) {
            for (const partie of id.nom) {
                if (partie.length >= 3 && !PARTICULES.has(partie)) variantes.push([partie]);
            }
        }
        for (const nom of variantes) {
            ajouter([...id.prenom, ...nom], id.ligne, 'nom complet');
            ajouter([...nom, ...id.prenom], id.ligne, 'nom complet');
            colles.set(id.prenom.join('') + nom.join(''), { ligne: id.ligne, regle: 'nom complet' });
            colles.set(nom.join('') + id.prenom.join(''), { ligne: id.ligne, regle: 'nom complet' });
        }
        if (id.rare) ajouter(id.nom, id.ligne, 'nom rare');
    }
    return { suites, colles, litteraux: liste.litteraux, permis: liste.permis, taille: liste.identites.length + liste.litteraux.length };
}

function estPermis(compile, ligneListe, chemin) {
    const chemins = compile.permis.get(ligneListe);
    if (!chemins || chemin == null) return false;
    return chemins.some((c) => c === '*' || c === chemin || (c.endsWith('/') && chemin.startsWith(c)));
}

/** Les identités de la liste que porte `texte`. Rend [{ ligne (de la liste), regle }], sans doublon. */
export function chercher(compile, texte, chemin = null) {
    const trouvees = new Map();
    const noter = (ligne, regle) => {
        if (estPermis(compile, ligne, chemin)) return;
        if (!trouvees.has(ligne) || regle === 'nom complet') trouvees.set(ligne, regle);
    };
    const ms = mots(texte);
    for (let i = 0; i < ms.length; i++) {
        const colle = compile.colles.get(ms[i]);
        if (colle) noter(colle.ligne, colle.regle);
        const candidates = compile.suites.get(ms[i]);
        if (!candidates) continue;
        for (const c of candidates) {
            let j = 0;
            while (j < c.mots.length && ms[i + j] === c.mots[j]) j++;
            if (j === c.mots.length) noter(c.ligne, c.regle);
        }
    }
    if (compile.litteraux.length) {
        const plat = aplatir(texte);
        for (const l of compile.litteraux) {
            let d = plat.indexOf(l.valeur);
            while (d !== -1) {
                const avant = d > 0 ? plat[d - 1] : ' ';
                const apres = plat[d + l.valeur.length] ?? ' ';
                if (!/[\p{L}\p{N}]/u.test(avant) && !/[\p{L}\p{N}]/u.test(apres)) { noter(l.ligne, 'chaîne exacte'); break; }
                d = plat.indexOf(l.valeur, d + 1);
            }
        }
    }
    return [...trouvees].map(([ligne, regle]) => ({ ligne, regle }));
}

// ───────────────────────── lire git ─────────────────────────────────────────

const GIT = ['-c', 'core.quotePath=false'];

function git(args) {
    const r = spawnSync('git', [...GIT, ...args], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
    if (r.status !== 0) throw new Error(`git ${args[0]} : ${(r.stderr || '').trim() || 'échec'}`);
    return r.stdout;
}

/** git entoure de guillemets un chemin à caractère spécial : on le rend lisible. */
function sansGuillemets(chemin) {
    if (!chemin.startsWith('"')) return chemin;
    return chemin.slice(1, -1).replace(/\\(["\\])/g, '$1').replace(/\\t/g, '\t');
}

/**
 * Un pas de l'automate qui lit la sortie d'un `git diff -U0` ou d'un
 * `git log -p -U0 --format=%x01%H%n%B%x02`, une ligne à la fois : appelle
 * `surLigne({ commit, chemin, n, texte })` pour chaque ligne AJOUTÉE et
 * `surMessage({ commit, texte })` pour chaque message de commit. Les comptes de
 * l'en-tête de bloc (`@@ -a,b +c,d @@`) disent où un bloc finit : une ligne
 * ajoutée qui commence par « ++ » n'est jamais prise pour un en-tête.
 */
function avancer(e, l, { surLigne, surMessage = () => {} }) {
    if (e.dansMessage) {
        const fin = l.indexOf('\x02');
        if (fin === -1) { e.message.push(l); return; }
        e.message.push(l.slice(0, fin));
        surMessage({ commit: e.commit, texte: e.message.join('\n') });
        e.dansMessage = false; e.message = [];
        return;
    }
    if (e.restePlus > 0 || e.resteMoins > 0) {
        if (l.startsWith('+')) { e.restePlus--; surLigne({ commit: e.commit, chemin: e.chemin, n: e.n, texte: l.slice(1) }); e.n++; return; }
        if (l.startsWith('-')) { e.resteMoins--; return; }
        if (l.startsWith('\\')) return; // « \ No newline at end of file »
        e.restePlus = 0; e.resteMoins = 0; // sortie inattendue du bloc : retour aux en-têtes
    }
    if (l.startsWith('\x01')) { e.commit = l.slice(1).trim(); e.dansMessage = true; e.chemin = null; return; }
    if (l.startsWith('diff --git ')) { e.chemin = null; return; }
    if (l.startsWith('+++ ')) {
        const c = sansGuillemets(l.slice(4).replace(/\t$/, '')); // git ajoute une tabulation après un chemin à espaces
        e.chemin = c === '/dev/null' ? null : c.replace(/^b\//, '');
        return;
    }
    const b = /^@@ -\d+(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(l);
    if (b) { e.resteMoins = b[1] === undefined ? 1 : +b[1]; e.n = +b[2]; e.restePlus = b[3] === undefined ? 1 : +b[3]; }
}

const etatNeuf = () => ({ commit: null, dansMessage: false, message: [], chemin: null, restePlus: 0, resteMoins: 0, n: 0 });

/** La même lecture, sur un tableau de lignes déjà en main (essais). */
export function lireDiff(lignes, rappels) {
    const e = etatNeuf();
    for (const l of lignes) avancer(e, l, rappels);
}

/** Fait couler la sortie d'une commande git ligne à ligne (un gros diff ne tient pas en mémoire). */
function couler(args, surChaqueLigne) {
    return new Promise((resoudre, rejeter) => {
        const p = spawn('git', [...GIT, ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
        let err = '';
        p.stderr.on('data', (d) => { err += d; });
        const rl = createInterface({ input: p.stdout, crlfDelay: Infinity });
        rl.on('line', surChaqueLigne);
        p.on('error', rejeter);
        p.on('close', (code) => (code === 0 ? resoudre() : rejeter(new Error(`git ${args[0]} : ${err.trim() || 'échec'}`))));
    });
}

// ───────────────────────── les quatre modes ─────────────────────────────────

const OPTIONS_DIFF = ['-U0', '--no-color', '--no-ext-diff', '--no-textconv', '--diff-filter=ACMR'];

function chargerListe(sortie) {
    const chemin = cheminListe();
    if (!existsSync(chemin)) {
        sortie.push(`⚠ Barrière des identités : liste privée absente (${chemin.replace(os.homedir(), '~')}) — comparaison des noms SAUTÉE. Les autres vérifications tournent.`);
        return null;
    }
    const liste = lireListe(readFileSync(chemin, 'utf8'));
    liste.avertissements.forEach((a) => sortie.push('⚠ ' + a));
    return compiler(liste);
}

/** Compare à la liste les lignes ajoutées (et, sur un `git log`, les messages). Rend le nombre de lignes lues. */
async function comparerLignes(compile, argsGit, refus) {
    let lues = 0;
    const e = etatNeuf();
    const rappels = {
        surLigne: ({ commit, chemin, n, texte }) => {
            lues++;
            for (const t of chercher(compile, texte, chemin)) {
                refus.push({ motif: 'identité réelle', chemin, n, commit, ligneListe: t.ligne, regle: t.regle });
            }
        },
        surMessage: ({ commit, texte }) => {
            for (const t of chercher(compile, texte, null)) {
                refus.push({ motif: 'identité réelle', chemin: '(message du commit)', commit, ligneListe: t.ligne, regle: t.regle });
            }
        },
    };
    await couler(argsGit, (l) => avancer(e, l, rappels));
    return lues;
}

function jugerChemins(chemins, compile, refus, commit = null) {
    for (const chemin of chemins) {
        const motif = jugerChemin(chemin);
        if (motif) refus.push({ motif, chemin, commit });
        if (compile) {
            for (const t of chercher(compile, chemin, chemin)) {
                refus.push({ motif: 'identité réelle', chemin: '(le NOM d\'un fichier ajouté)', commit, ligneListe: t.ligne, regle: t.regle });
            }
        }
    }
}

async function modeStage(sortie, refus) {
    const compile = chargerListe(sortie);
    const ajoutes = git(['diff', '--cached', '--name-only', '--diff-filter=ACR']).split('\n').filter(Boolean).map(sansGuillemets);
    jugerChemins(ajoutes, compile, refus);
    let lues = 0;
    if (compile) lues = await comparerLignes(compile, ['diff', '--cached', ...OPTIONS_DIFF], refus);
    return { ajoutes: ajoutes.length, lues, compile };
}

async function modeCommits(argsRevList, sortie, refus) {
    const compile = chargerListe(sortie);
    const brut = git(['log', '--no-color', '--format=%x01%H', '--name-only', '--diff-filter=ACR', ...argsRevList]);
    let commit = null, n = 0;
    const parCommit = new Map();
    for (const l of brut.split('\n')) {
        if (l.startsWith('\x01')) { commit = l.slice(1); parCommit.set(commit, []); continue; }
        if (l && commit) parCommit.get(commit).push(sansGuillemets(l));
    }
    for (const [c, chemins] of parCommit) { n += chemins.length; jugerChemins(chemins, compile, refus, c); }
    let lues = 0;
    if (compile && parCommit.size) {
        lues = await comparerLignes(compile, ['log', '-p', '--format=%x01%H%n%B%x02', ...OPTIONS_DIFF, ...argsRevList], refus);
    }
    return { ajoutes: n, lues, compile, commits: parCommit.size };
}

const NUL = /^0+$/;

/** Les arguments de `git rev-list` pour ce qui PART et n'est encore sur aucune branche du serveur. */
export function plagesDuPush(entree, remote) {
    const plages = [];
    for (const ligne of entree.split('\n')) {
        const [, shaLocal, , shaDistant] = ligne.trim().split(/\s+/);
        if (!shaLocal || NUL.test(shaLocal)) continue; // suppression de branche
        const args = [shaLocal, '--not', `--remotes=${remote || 'origin'}`];
        if (shaDistant && !NUL.test(shaDistant)) args.push(shaDistant);
        plages.push(args);
    }
    return plages;
}

async function modePush(remote, sortie, refus) {
    const entree = readFileSync(0, 'utf8');
    const plages = plagesDuPush(entree, remote);
    const total = { ajoutes: 0, lues: 0, commits: 0, compile: null };
    let dejaDit = false;
    for (const args of plages) {
        const s = dejaDit ? [] : sortie; dejaDit = true;
        let r;
        try { r = await modeCommits(args, s, refus); }
        catch { r = await modeCommits([args[0], '--not', `--remotes=${remote || 'origin'}`], [], refus); } // sha distant inconnu ici
        total.ajoutes += r.ajoutes; total.lues += r.lues; total.commits += r.commits; total.compile = r.compile;
    }
    if (!plages.length) chargerListe([]);
    return total;
}

async function modeArbre(sortie, refus) {
    const compile = chargerListe(sortie);
    const suivis = git(['ls-files']).split('\n').filter(Boolean).map(sansGuillemets);
    jugerChemins(suivis, compile, refus);
    let lues = 0;
    if (compile) {
        for (const chemin of suivis) {
            let tampon;
            try { tampon = readFileSync(chemin); } catch { continue; }
            if (tampon.subarray(0, 8000).includes(0)) continue; // binaire
            tampon.toString('utf8').split('\n').forEach((texte, i) => {
                lues++;
                for (const t of chercher(compile, texte, chemin)) {
                    refus.push({ motif: 'identité réelle', chemin, n: i + 1, ligneListe: t.ligne, regle: t.regle });
                }
            });
        }
    }
    return { ajoutes: suivis.length, lues, compile };
}

function ecrireRefus(refus, quoi) {
    const lignes = [];
    lignes.push('');
    lignes.push(`✗ Barrière des identités — ${quoi} REFUSÉ (${refus.length} motif${refus.length > 1 ? 's' : ''}). Le dépôt est public.`);
    for (const r of refus.slice(0, 60)) {
        const ou = [r.commit ? r.commit.slice(0, 9) + ' ·' : '', r.chemin + (r.n ? ':' + r.n : '')].filter(Boolean).join(' ');
        lignes.push(r.motif === 'identité réelle'
            ? `  identité réelle (ligne ${r.ligneListe} de la liste privée, règle « ${r.regle} ») : ${ou}`
            : `  ${r.motif} : ${ou}`);
    }
    if (refus.length > 60) lignes.push(`  … et ${refus.length - 60} autres.`);
    lignes.push('');
    lignes.push('  Que faire : docs/securite/BARRIERE-IDENTITES.md, § « Quand la barrière refuse ».');
    lignes.push(`  Une capture ou un rapport réel se range dans ${DOSSIER_PRIVE} (ignoré par git).`);
    lignes.push('');
    return lignes;
}

async function principal(argv) {
    const mode = argv[0];
    const sortie = [];
    const refus = [];
    let r, quoi;
    process.chdir(git(['rev-parse', '--show-toplevel']).trim());
    if (mode === '--stage') { r = await modeStage(sortie, refus); quoi = 'commit'; }
    else if (mode === '--push') { r = await modePush(argv[1], sortie, refus); quoi = 'push'; }
    else if (mode === '--arbre') { r = await modeArbre(sortie, refus); quoi = 'arbre'; }
    else if (mode === '--commits') { r = await modeCommits(argv.slice(1), sortie, refus); quoi = 'plage'; }
    else {
        process.stderr.write('usage : barriere-identites.mjs --stage | --push <remote> | --arbre | --commits <args de rev-list>\n');
        return 2;
    }
    sortie.forEach((l) => process.stderr.write(l + '\n'));
    if (refus.length) {
        ecrireRefus(refus, quoi).forEach((l) => process.stderr.write(l + '\n'));
        return 1;
    }
    const noms = r.compile ? `${r.lues} ligne(s) comparée(s) à ${r.compile.taille} identité(s)` : 'noms non comparés';
    process.stderr.write(`✓ Barrière des identités : ${r.ajoutes} fichier(s) ${mode === '--arbre' ? 'suivi(s)' : 'ajouté(s)'}, ${noms}.\n`);
    return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    principal(process.argv.slice(2)).then(
        (code) => { process.exitCode = code; },
        (e) => {
            // Un contrôle qui ne sait pas juger le DIT et laisse passer : un crochet
            // inapplicable se contourne au lieu de servir (même règle que pre-push).
            process.stderr.write(`⚠ Barrière des identités : vérification IMPOSSIBLE (${e.message}) — laissé passer, rien n'a été jugé.\n`);
            process.exitCode = 0;
        },
    );
}
