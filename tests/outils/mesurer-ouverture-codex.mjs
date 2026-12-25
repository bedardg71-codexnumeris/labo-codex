// Mesure l'ouverture d'un codex FICTIF dans un vrai navigateur, par le vrai `Codex.charger`
// et le vrai magasin (IndexedDB d'un profil neuf, sur le disque) — 1.295, lot A (#992).
//
//   node tests/outils/mesurer-ouverture-codex.mjs <codex.zip> [chromium|webkit] [dossier de l'application]
//
// Dit : la durée, si l'ouverture est complète, la lecture par tranches ou entière, le pic de
// mémoire des processus du navigateur (RSS, échantillonné), ce que le profil pèse sur le disque
// avant et après, la plus grosse entrée du profil (⛔ le piège du 18 déc. 2026 : une production
// rangée qui pèserait la taille du fichier entier), et la comparaison des productions témoins
// (taille, type, SHA-256) avec `<codex.zip>.temoins.json`.
//
// ⚠ Chromium et le WebKit de Playwright sont des INDICES. La mesure qui compte avant
// l'assemblage se fait dans Safari, sur le Mac :
// plans de travail/MESURE-2026-12-23-codex-par-tranches-safari.md.
import http from 'node:http';
import { createReadStream, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from '@playwright/test';

const ici = path.dirname(fileURLToPath(import.meta.url));
const [, , codex, moteur = 'chromium', racine = path.resolve(ici, '..', '..')] = process.argv;
if (!codex || !existsSync(codex)) {
    console.error('Usage : node mesurer-ouverture-codex.mjs <codex.zip> [chromium|webkit] [dossier de l\'application]');
    process.exit(2);
}
const temoins = existsSync(codex + '.temoins.json') ? JSON.parse(readFileSync(codex + '.temoins.json', 'utf8')) : null;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };

const serveur = http.createServer((req, res) => {
    const chemin = path.join(racine, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!chemin.startsWith(racine) || !existsSync(chemin) || !statSync(chemin).isFile()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(chemin)] || 'application/octet-stream' });
    createReadStream(chemin).pipe(res);
});
await new Promise((r) => serveur.listen(0, '127.0.0.1', r));
const adresse = 'http://127.0.0.1:' + serveur.address().port + '/index.html';

function peser(dossier) {
    let total = 0; let plusGros = { taille: 0, chemin: '' }; let fichiers = 0;
    (function marcher(d) {
        for (const e of readdirSync(d, { withFileTypes: true })) {
            const p = path.join(d, e.name);
            if (e.isDirectory()) marcher(p);
            else if (e.isFile()) {
                const t = statSync(p).blocks * 512;   // l'espace réellement pris
                total += t; fichiers++;
                if (t > plusGros.taille) plusGros = { taille: t, chemin: path.relative(dossier, p) };
            }
        }
    })(dossier);
    return { total, fichiers, plusGros };
}
function memoireDuNavigateur(profil) {
    // La somme des RSS des processus lancés avec ce profil, et de leurs enfants (en Ko).
    try {
        const lignes = execFileSync('ps', ['-eo', 'pid=,ppid=,rss=,args='], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).split('\n');
        const procs = lignes.map((l) => l.trim().match(/^(\d+)\s+(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean)
            .map((m) => ({ pid: m[1], ppid: m[2], rss: Number(m[3]), args: m[4] }));
        const retenus = new Set(procs.filter((p) => p.args.includes(profil)).map((p) => p.pid));
        let ajoute = true;
        while (ajoute) {
            ajoute = false;
            for (const p of procs) if (!retenus.has(p.pid) && retenus.has(p.ppid)) { retenus.add(p.pid); ajoute = true; }
        }
        return procs.filter((p) => retenus.has(p.pid)).reduce((s, p) => s + p.rss, 0) * 1024;
    } catch (e) { return 0; }
}
const dire = (o) => (o / (1024 * 1024)).toFixed(0) + ' Mo';

const profil = mkdtempSync(path.join(os.tmpdir(), 'profil-mesure-codex-'));
const options = { headless: true };
if (moteur === 'chromium' && existsSync('/opt/pw-browsers/chromium')) options.executablePath = '/opt/pw-browsers/chromium';
const contexte = await (moteur === 'webkit' ? webkit : chromium).launchPersistentContext(profil, options);
const page = contexte.pages()[0] || await contexte.newPage();
let code = 0;
try {
    await page.goto(adresse);
    await page.waitForFunction(() => window.Codex && window.db && window.db.ready && window.travauxStockage, null, { timeout: 60000 });
    await page.evaluate(() => {
        const input = document.createElement('input');
        input.type = 'file'; input.id = 'mesure-codex-fictif';
        document.body.appendChild(input);
    });
    await page.setInputFiles('#mesure-codex-fictif', codex);
    const avant = peser(profil);
    const memoireAvant = memoireDuNavigateur(profil);
    let pic = memoireAvant;
    const horloge = setInterval(() => { pic = Math.max(pic, memoireDuNavigateur(profil)); }, 250);
    const debut = Date.now();
    const resultat = await page.evaluate(async () => {
        try {
            const { stats } = await window.Codex.charger(document.getElementById('mesure-codex-fictif').files[0]);
            return { stats };
        } catch (e) { return { erreur: String(e && e.message || e) }; }
    });
    const duree = Date.now() - debut;
    clearInterval(horloge);
    let comparaison = null;
    if (!resultat.erreur && temoins) {
        comparaison = await page.evaluate(async (t) => {
            const ecarts = [];
            for (const temoin of t.temoins) {
                const blob = await window.travauxStockage.recupererBlob(temoin.id);
                if (!blob) { ecarts.push(temoin.id + ' : absente'); continue; }
                const hex = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer())), (o) => o.toString(16).padStart(2, '0')).join('');
                if (blob.size !== t.tailleDeChacune) ecarts.push(temoin.id + ' : taille ' + blob.size);
                if (blob.type !== 'application/pdf') ecarts.push(temoin.id + ' : type « ' + blob.type + ' »');
                if (hex !== temoin.sha256) ecarts.push(temoin.id + ' : empreinte différente');
            }
            return { comparees: t.temoins.length, ecarts };
        }, temoins);
    }
    await page.waitForTimeout(3000);   // laisser le navigateur finir d'écrire
    const apres = peser(profil);
    const tailleCodex = statSync(codex).size;
    const rapport = {
        moteur, codex: path.basename(codex), tailleDuCodex: dire(tailleCodex),
        erreur: resultat.erreur || null,
        lectureParTranches: resultat.stats ? resultat.stats.lectureParTranches : null,
        incomplet: resultat.stats ? resultat.stats.incomplet : null,
        productionsRangees: resultat.stats ? resultat.stats.nbBlobs : null,
        dureeSecondes: Math.round(duree / 100) / 10,
        memoireAvant: dire(memoireAvant), picDeMemoire: dire(pic), picMoinsAvant: dire(pic - memoireAvant),
        profilAvant: dire(avant.total), profilApres: dire(apres.total),
        profilAjoute: dire(apres.total - avant.total),
        rapportAuCodex: Math.round(((apres.total - avant.total) / tailleCodex) * 100) / 100,
        plusGrosseEntreeDuProfil: dire(apres.plusGros.taille) + ' (' + apres.plusGros.chemin + ')',
        temoins: comparaison
    };
    console.log(JSON.stringify(rapport, null, 2));
    if (resultat.erreur || (comparaison && comparaison.ecarts.length) || (resultat.stats && resultat.stats.incomplet)) code = 1;
} finally {
    await contexte.close();
    serveur.close();
    rmSync(profil, { recursive: true, force: true });
}
process.exit(code);
