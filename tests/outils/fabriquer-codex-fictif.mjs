// Fabrique un codex FICTIF d'une taille choisie, pour mesurer l'ouverture d'un gros codex
// (1.295, lot A : #992). Aucune donnée réelle : des productions de bruit sous un en-tête de PDF,
// des élèves numérotés. Le fichier a la forme de ce qu'écrit `FichierSortant.assemblerZip` :
// textes compressés (DEFLATE), productions rangées telles quelles (STORE), sans ZIP64.
//
//   node tests/outils/fabriquer-codex-fictif.mjs <taille en Mo> <fichier de sortie> [Mo par production]
//   ex. : node tests/outils/fabriquer-codex-fictif.mjs 900 /tmp/codex-fictifs/codex-0,9-Go.zip
//
// Écrit à côté `<sortie>.temoins.json` : le nombre de productions, leur taille, et l'empreinte
// SHA-256 de quelques-unes, que `mesurer-ouverture-codex.mjs` compare après l'ouverture.
import { createWriteStream, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { deflateRawSync, crc32 } from 'node:zlib';
import { createHash, randomFillSync } from 'node:crypto';
import { once } from 'node:events';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [, , tailleMo, sortie, moParProduction = '3'] = process.argv;
if (!tailleMo || !sortie) {
    console.error('Usage : node fabriquer-codex-fictif.mjs <taille en Mo> <fichier de sortie> [Mo par production]');
    process.exit(2);
}
const MO = 1024 * 1024;
const chacune = Math.round(Number(moParProduction) * MO);
const nombre = Math.max(1, Math.floor((Number(tailleMo) * MO) / chacune));
const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const version = JSON.parse(readFileSync(path.join(racine, 'version.json'), 'utf8')).version;

const enc = new TextEncoder();
const fiches = [];
const temoins = [];
mkdirSync(path.dirname(path.resolve(sortie)), { recursive: true });
const flux = createWriteStream(sortie);
let pos = 0;
async function ecrire(octets) {
    pos += octets.length;
    if (!flux.write(octets)) await once(flux, 'drain');
}
async function entree(nom, methode, contenu, tailleReelle, crc) {
    const n = enc.encode(nom);
    const local = Buffer.alloc(30 + n.length);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(methode, 8); local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(contenu.length, 18); local.writeUInt32LE(tailleReelle, 22);
    local.writeUInt16LE(n.length, 26); local.set(n, 30);
    fiches.push({ n, methode, crc, tailleComp: contenu.length, tailleReelle, offset: pos });
    await ecrire(local);
    await ecrire(contenu);
}

const liste = [];
for (let i = 0; i < nombre; i++) {
    liste.push({
        id: 'FT_fictif_' + String(i).padStart(5, '0'), nomFichier: 'production-fictive-' + i + '.pdf',
        typeMIME: 'application/pdf', tailleFichier: chacune, etudiantDA: String(9000000 + (i % 120)),
        productionId: 'PROD_fictive_' + (i % 10), blobStatut: 'present'
    });
}
const donnees = {
    h2026_productions: Array.from({ length: 10 }, (_, i) => ({ id: 'PROD_fictive_' + i, titre: 'Production fictive ' + (i + 1) })),
    h2026_fichiersTravaux: liste
};
const texteDonnees = Buffer.from(JSON.stringify(donnees));
await entree('donnees.json', 8, deflateRawSync(texteDonnees), texteDonnees.length, crc32(texteDonnees));
const texteManifeste = Buffer.from(JSON.stringify({
    formatVersion: '1.0', appVersion: version, nom: 'Codex fictif de ' + tailleMo + ' Mo',
    dateCreation: new Date().toISOString(),
    contenu: { cles: Object.keys(donnees), nombreFichiersTravaux: nombre, tailleTotaleOctets: nombre * chacune, listesDeFichiers: ['fichiersTravaux'] }
}));
await entree('codex-manifeste.json', 8, deflateRawSync(texteManifeste), texteManifeste.length, crc32(texteManifeste));

const pas = Math.max(1, Math.floor(nombre / 12));
const tampon = Buffer.alloc(chacune);
for (let i = 0; i < nombre; i++) {
    randomFillSync(tampon);
    tampon.write('%PDF-1.7\n% production fictive ' + i + '\n', 0, 'latin1');
    if (i % pas === 0 || i === nombre - 1) temoins.push({ id: liste[i].id, sha256: createHash('sha256').update(tampon).digest('hex') });
    await entree('travaux/' + liste[i].id + '.pdf', 0, tampon, chacune, crc32(tampon));
}

const debutRep = pos;
for (const f of fiches) {
    const c = Buffer.alloc(46 + f.n.length);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8);
    c.writeUInt16LE(f.methode, 10); c.writeUInt32LE(f.crc, 16); c.writeUInt32LE(f.tailleComp, 20); c.writeUInt32LE(f.tailleReelle, 24);
    c.writeUInt16LE(f.n.length, 28); c.writeUInt32LE(f.offset, 42); c.set(f.n, 46);
    await ecrire(c);
}
const tailleRep = pos - debutRep;
const fin = Buffer.alloc(22);
fin.writeUInt32LE(0x06054b50, 0); fin.writeUInt16LE(fiches.length, 8); fin.writeUInt16LE(fiches.length, 10);
fin.writeUInt32LE(tailleRep, 12); fin.writeUInt32LE(debutRep, 16);
await ecrire(fin);
flux.end();
await once(flux, 'finish');
if (pos > 0xFFFFFFFF) {
    console.error('Le fichier dépasse 4 Go (' + pos + ' octets) : le format ZIP sans ZIP64 ne le porte pas.');
    process.exit(1);
}
writeFileSync(sortie + '.temoins.json', JSON.stringify({ octets: pos, nombre, tailleDeChacune: chacune, temoins }, null, 2));
console.log(sortie + ' : ' + pos + ' octets, ' + nombre + ' productions de ' + chacune + ' octets');
