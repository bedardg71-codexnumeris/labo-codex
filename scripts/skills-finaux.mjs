#!/usr/bin/env node
/**
 * skills-finaux.mjs — les skills fournis par Luciole sont-ils ceux que Gregoire a declares finaux ?
 *
 * Demande de Gregoire, 31 dec. 2026, 8 h 20 : a chaque version publiee, la bibliotheque de skills doit etre a jour.
 *
 * LA SOURCE : js/skills/textes-finaux/. Un fichier <nom>.md par skill, et registre.json, qui dit pour chacun sa section, la date
 * de l'accord et l'empreinte du texte. js/skills/skills-fournis.js en est le reflet, ecrit par ce script, jamais a la main.
 *
 *   node scripts/skills-finaux.mjs                 verifie ; sort en erreur au moindre ecart (release.mjs fait la meme chose)
 *   node scripts/skills-finaux.mjs --declarer <nom> "31 dec. 2026"
 *                                                  apres l'accord de Gregoire SEULEMENT : note l'empreinte du .md et la date
 *   node scripts/skills-finaux.mjs --poser <fichier.md> <section> "31 dec. 2026"
 *                                                  tout d'un coup : range le texte final, note l'accord, aligne Luciole
 *   node scripts/skills-finaux.mjs --ecrire        aligne js/skills/skills-fournis.js sur les textes finaux
 *
 * « aLEssai », au registre : Gregoire accepte d'offrir ce texte a l'essai, avant qu'il soit final (sa phrase et la date). Luciole le dit
 * sur la fiche du skill. --declarer retire la mention.
 *
 * CE QUE LA VERIFICATION NE VOIT PAS : un texte declare final dans une conversation, mais jamais range ici.
 */
import { readFileSync, writeFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const DOSSIER = path.join('js', 'skills', 'textes-finaux');
const MODULE = path.join('js', 'skills', 'skills-fournis.js');
const DEBUT = 'var FOURNIS = [];\n';
const FIN = 'window.SkillsFournis = FOURNIS;';
const ORDRE = ['pratique', 'echelle', 'grille', 'cartouche', 'carte', 'consignes', 'plan-de-cours'];

export const empreinte = (texte) => createHash('sha256').update(texte).digest('hex');
/** La ligne « Version … » du texte : le meme repere que `versionDuTexte` (js/skills/skills-ia.js). */
const ligneDeVersion = (texte) => (/^Version \d+\b.*$/m.exec(texte) || [''])[0];

export function lireRegistre(racine) {
  return JSON.parse(readFileSync(path.join(racine, DOSSIER, 'registre.json'), 'utf8')).skills;
}
const lireFinal = (racine, nom) => readFileSync(path.join(racine, DOSSIER, nom + '.md'), 'utf8');

/** Le corps du module : un FOURNIS.push par skill, une chaine par ligne de texte. */
function corpsDuModule(racine) {
  return lireRegistre(racine).map(({ nom, section, aLEssai, anciensNoms }) => {
    const lignes = lireFinal(racine, nom).split('\n').map((l) => '        ' + JSON.stringify(l));
    return `\nFOURNIS.push({\n    nom: ${JSON.stringify(nom)},\n    section: ${JSON.stringify(section)},\n${aLEssai ? '    aLEssai: true,\n' : ''}${anciensNoms ? `    anciensNoms: ${JSON.stringify(anciensNoms)},\n` : ''}    texte: [\n${lignes.join(',\n')}\n    ].join('\\n')\n});\n`;
  }).join('') + '\n';
}

/** Les ecarts, en phrases. Tableau vide : la version peut sortir. */
export function ecartsSkills(racine) {
  if (!existsSync(path.join(racine, MODULE))) return [];   // une racine d'essai, sans bibliotheque de skills
  if (!existsSync(path.join(racine, DOSSIER, 'registre.json'))) return [`${DOSSIER}/registre.json est introuvable.`];
  const ecarts = [];
  const registre = lireRegistre(racine);
  const fenetre = {};
  new Function('window', readFileSync(path.join(racine, MODULE), 'utf8'))(fenetre);
  const fournis = fenetre.SkillsFournis;

  for (const { nom, section, empreinte: attendue, declareLe, ebaucheAcceptee, aLEssai } of registre) {
    if (!existsSync(path.join(racine, DOSSIER, nom + '.md'))) { ecarts.push(`${nom} : son texte final manque (${DOSSIER}/${nom}.md).`); continue; }
    const texte = lireFinal(racine, nom);
    if (!declareLe) ecarts.push(`${nom} : aucune date d'accord de Gregoire dans le registre.`);
    if (empreinte(texte) !== attendue) ecarts.push(`${nom} : le texte a change depuis que Gregoire l'a declare final.`);
    if (!ligneDeVersion(texte)) ecarts.push(`${nom} : la ligne « Version … » manque.`);
    if (/ébauche/i.test(ligneDeVersion(texte)) && !ebaucheAcceptee && !aLEssai) ecarts.push(`${nom} : le texte se dit encore une ebauche.`);
    // Le numero que l'IA annonce au debut de la conversation, s'il y en a un, doit etre celui du texte.
    const numero = (/^Version (\d+)/.exec(ligneDeVersion(texte)) || [])[1];
    for (const [, annonce] of texte.matchAll(/« Skill Luciole\s?:[^»\n]*, version (\d+)/g)) {
      if (annonce !== numero) ecarts.push(`${nom} : l'IA annoncerait la version ${annonce}, le texte est la version ${numero}.`);
    }
    const fourni = fournis.find((f) => f.nom === nom);
    if (!fourni) ecarts.push(`${nom} : declare final, mais absent de Luciole.`);
    else if (fourni.texte !== texte) ecarts.push(`${nom} : Luciole fournit un autre texte que le texte final.`);
    else if ((fourni.aLEssai === true) !== !!aLEssai) ecarts.push(`${nom} : la mention « a l'essai » differe du registre.`);
    else if (fourni.section !== section) ecarts.push(`${nom} : range dans « ${fourni.section} » au lieu de « ${section} ».`);
  }
  for (const { nom } of fournis) if (!registre.some((r) => r.nom === nom)) ecarts.push(`${nom} : fourni par Luciole sans avoir ete declare final.`);
  for (const f of readdirSync(path.join(racine, DOSSIER))) {
    if (f.endsWith('.md') && !registre.some((r) => r.nom + '.md' === f)) ecarts.push(`${f} : range avec les textes finaux, mais absent du registre.`);
  }
  if (!ecarts.length && fournis.map((f) => f.nom).join() !== registre.map((r) => r.nom).join()) ecarts.push('Les skills ne sont pas dans l\'ordre du registre.');
  return ecarts;
}

export function ecrire(racine) {
  const f = path.join(racine, MODULE);
  const source = readFileSync(f, 'utf8');
  const i = source.indexOf(DEBUT);
  const j = source.lastIndexOf(FIN);
  if (i < 0 || j < i) throw new Error(`Reperes introuvables dans ${MODULE} : rien n'est ecrit.`);
  writeFileSync(f, source.slice(0, i + DEBUT.length) + corpsDuModule(racine) + source.slice(j));
}

export function declarer(racine, nom, date) {
  const f = path.join(racine, DOSSIER, 'registre.json');
  const contenu = JSON.parse(readFileSync(f, 'utf8'));
  const entree = contenu.skills.find((s) => s.nom === nom);
  if (!entree || !date) throw new Error('Il faut un skill deja inscrit au registre (nom, section) et la date de l\'accord.');
  entree.empreinte = empreinte(lireFinal(racine, nom));
  entree.declareLe = date;
  delete entree.ebaucheAcceptee;
  delete entree.aLEssai;
  writeFileSync(f, JSON.stringify(contenu, null, 2) + '\n');
}

/**
 * Pose le texte final d'une section d'un seul geste : le fichier remplace le precedent, le registre note l'accord, Luciole suit.
 * Un skill renomme garde ses anciens noms au registre : les reglages de l'enseignant·e (case, etoile) les suivent (js/skills/skills-ia.js).
 * Une section sans skill encore fourni recoit le sien a sa place (ORDRE, celui des sections de js/skills/skills-ia.js).
 */
export function poser(racine, fichier, section, date) {
  const texte = readFileSync(fichier, 'utf8');
  const nom = (/^name:\s*["']?([a-z0-9-]+)["']?\s*$/m.exec(texte) || [])[1];
  if (!nom || !ORDRE.includes(section) || !date) throw new Error('Il faut un fichier de skill (avec son « name: »), sa section et la date de l\'accord.');
  if (!ligneDeVersion(texte) || /ébauche/i.test(ligneDeVersion(texte))) throw new Error(`${nom} : la ligne « Version … » manque, ou se dit encore une ébauche.`);
  const f = path.join(racine, DOSSIER, 'registre.json');
  const contenu = JSON.parse(readFileSync(f, 'utf8'));
  let entree = contenu.skills.find((s) => s.section === section);
  if (!entree) contenu.skills.push(entree = { nom, section });
  contenu.skills.sort((a, b) => ORDRE.indexOf(a.section) - ORDRE.indexOf(b.section));
  if (entree.nom !== nom) {
    rmSync(path.join(racine, DOSSIER, entree.nom + '.md'));
    entree.anciensNoms = [...(entree.anciensNoms || []), entree.nom].filter((n) => n !== nom);
    entree.nom = nom;
  }
  writeFileSync(path.join(racine, DOSSIER, nom + '.md'), texte);
  writeFileSync(f, JSON.stringify(contenu, null, 2) + '\n');
  declarer(racine, nom, date);
  ecrire(racine);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const [geste, nom, date] = process.argv.slice(2);
  if (geste === '--poser') poser(racine, nom, date, process.argv[5]);
  if (geste === '--declarer') declarer(racine, nom, date);
  if (geste === '--ecrire') ecrire(racine);
  const ecarts = ecartsSkills(racine);
  console.log(ecarts.length ? 'Skills fournis, ecarts avec les textes finaux :\n  · ' + ecarts.join('\n  · ') : '✔ Les skills fournis sont les textes declares finaux.');
  process.exit(ecarts.length ? 1 : 0);
}
