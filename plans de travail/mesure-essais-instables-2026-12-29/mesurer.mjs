#!/usr/bin/env node
// Rejoue les essais des fiches, sans reprise, et cumule vert / rouge par fiche.
//   node mesurer.mjs liste            : vérifie que chaque fiche trouve ses essais (ne joue rien)
//   node mesurer.mjs jouer <n> [<k>]  : joue la fiche k passages (1 par défaut)
//   node mesurer.mjs bilan            : le tableau
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url));
// MESURE_TESTS : le dossier tests/ d'un autre arbre (la version en ligne, pour comparer).
const TESTS = process.env.MESURE_TESTS || path.resolve(ICI, '..', '..', 'tests');
const SORTIE = process.env.MESURE_SORTIE || path.join(TESTS, 'test-results', 'mesure-essais-instables');

// [fiche, banc, titre (expression régulière), nombre d'essais attendus]
export const FICHES = [
    ['1364', 'cours-depuis-un-devis', 'appuyé 100 ms', 1],
    ['1356', 'infobulle-au-toucher-2026-12-02', 'fermée par un défilement avant', 1],
    ['1356b', 'palette-evaluation-compacte', 'aide générale du nom', 1],
    ['bulle-fixe', 'bulle-fixe-2026-11-19', '.', 0],
    ['1275', 'parcours-8-commentaires-2026-11-09', '820 px : aucun avis ne couvre', 1],
    ['1351', 'texte-troue-badges-dans-la-phrase', 'texte troué 3', 1],
    ['1361', 'registre-longitudinal-915', 'R5', 1],
    ['1386', 'parcours-fleches-2026-11-10', 'sous le zoom au pincement', 1],
    ['1354', 'pied-de-page-et-assistance-2026-11-10', '.', 4],
    ['1354b', 'accueil-epure-2026-11-07', 'pied de page', 1],
    ['1345', 'nous-faisons-evaluer-2026-11-20', '1180 × 820 · « Partir d', 1],
    ['1352', 'evaluation-lot-2026-11-27', 'Optimisation', 1],
    ['1355', 'dupliquer-copie-profonde-1298-cache', 'portrait.*Utiliser dans ce trimestre » une grille, puis', 1],
    ['1360', 'parcours-5-nous-faisons-2026-11-19', '1180 × 820', 1],
    ['1344', 'je-regarde-evaluer-2026-11-18', 'B · 1180 × 820', 1],
    ['1296', 'parcours-5-monter-ton-cours-2026-11-09', 'les sept étapes|capture 25', 2],
    ['1357', 'ortho-parcours-ouvrir-ton-service', '1180 × 690.*(dix bulles|espace vide)', 1],
    ['1349', 'bareme-3-evaluer', 'invariant 1', 1],
];

function lancer(fiche, plus) {
    const [nom, banc, titre] = fiche;
    return spawnSync('npx', ['playwright', 'test', '--project=webkit', '--workers=1', '--retries=0', `integration/${banc}.spec.js`, '-g', titre,
        `--output=${path.join(SORTIE, 'traces-' + nom)}`, ...plus], { cwd: TESTS, encoding: 'utf8', maxBuffer: 1 << 28 });
}
function essais(suite, acc = []) {
    (suite.specs || []).forEach((s) => s.tests.forEach((t) => acc.push({ titre: s.title, statut: t.results[0]?.status || 'non joué',
        duree: Math.round((t.results[0]?.duration || 0) / 1000), erreur: t.results[0]?.errors?.[0]?.message || '' })));
    (suite.suites || []).forEach((x) => essais(x, acc));
    return acc;
}
const journal = (nom) => path.join(SORTIE, nom + '.json');
const lire = (nom) => (fs.existsSync(journal(nom)) ? JSON.parse(fs.readFileSync(journal(nom), 'utf8')) : []);

const [geste, nom, combien = '1'] = process.argv.slice(2);
fs.mkdirSync(SORTIE, { recursive: true });
if (geste === 'liste') {
    let faux = 0;
    for (const f of FICHES) {
        const n = (lancer(f, ['--list']).stdout.match(/^ +\[webkit\]/gm) || []).length;
        const bon = f[3] ? n === f[3] : n > 0;
        if (!bon) faux++;
        console.log(`${bon ? 'ok ' : 'KO '} ${f[0].padEnd(11)} ${n} essai(s)`);
    }
    process.exit(faux ? 1 : 0);
} else if (geste === 'jouer') {
    const f = FICHES.find((x) => x[0] === nom);
    if (!f || !(Number(combien) >= 1)) { console.error('fiche inconnue ou nombre invalide'); process.exit(2); }
    const r = lancer(f, ['--reporter=json', `--repeat-each=${Number(combien)}`]);
    let rapport;
    // Le bilan JSON de Playwright suit parfois des lignes écrites par les essais.
    try { rapport = JSON.parse(r.stdout.slice(r.stdout.search(/^\{\s*$/m))); } catch (e) { console.error('Playwright n\'a pas rendu de bilan :\n' + (r.stderr || r.stdout).slice(-2000)); process.exit(2); }
    const neufs = essais({ suites: rapport.suites });
    const horsEssai = (rapport.errors || []).map((e) => ({ titre: '(hors essai)', statut: 'failed', duree: 0, erreur: e.message || '' }));
    const tout = neufs.concat(horsEssai);
    if (!tout.length) { console.error('aucun essai joué'); process.exit(2); }
    fs.writeFileSync(journal(nom), JSON.stringify(lire(nom).concat(tout), null, 1));
    tout.forEach((e) => console.log(`${e.statut === 'passed' ? 'vert ' : 'ROUGE'} ${e.duree} s  ${e.titre.slice(0, 90)}${e.erreur ? '\n' + e.erreur.slice(0, 1800) : ''}`));
} else if (geste === 'bilan') {
    console.log('| Fiche | Banc | Verts | Joués | Rouges |\n|---|---|---|---|---|');
    for (const f of FICHES) {
        const l = lire(f[0]);
        console.log(`| ${f[0]} | ${f[1]} | ${l.filter((e) => e.statut === 'passed').length} | ${l.length} | ${l.filter((e) => e.statut !== 'passed').length} |`);
    }
} else { console.error('liste | jouer <fiche> [passages] | bilan'); process.exit(2); }
