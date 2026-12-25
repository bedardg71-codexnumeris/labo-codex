/**
 * LE SERVEUR DES BANCS DE LA RÉSERVE HORS LIGNE (1.292, 23 déc. 2026)
 *
 * Les bancs ordinaires ouvrent `file://`, où aucun service worker n'existe. Ceux de la réserve ouvrent la VRAIE
 * publication (scripts/construire-publication.mjs, `sw.js` compris) sur `http://localhost`, servie par ce
 * serveur, qu'on ARRÊTE pour juger le « sans réseau » : un serveur arrêté, pas un réseau simulé.
 *
 * Il sert avec les en-têtes de netlify.toml qui comptent ici (`/js/*` et `/css/*` immuables, `version.json`
 * jamais gardé, `sw.js` revalidé), change de publication en cours de route (N, puis N+1) et laisse un banc
 * détourner une requête (`surRequete`) pour imiter une coupure ou la page de connexion de Cloudflare Access.
 */
import http from 'node:http';
import { createReadStream, existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { construire, ecrireServiceWorker } from '../../../scripts/construire-publication.mjs';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
    '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
    '.zip': 'application/zip', '.txt': 'text/plain; charset=utf-8' };

function cache(chemin) {
    if (chemin === '/version.json') return 'no-cache, no-store, must-revalidate';
    if (chemin === '/sw.js') return 'no-cache, max-age=0, must-revalidate';
    if (chemin.startsWith('/js/') || chemin.startsWith('/css/')) return 'public, max-age=31536000, immutable';
    return 'public, max-age=0, must-revalidate';
}

const dossiers = [];

/**
 * Construit une publication dans un dossier temporaire.
 * @param {object} [o]
 * @param {{build: string, beta: string}} [o.version] une AUTRE version : `version.json`, `version.js` et leur jeton
 *   dans index.html sont réécrits, et `js/rechargement-sur.js` reçoit un témoin et un jeton neuf (un fichier
 *   qui change d'adresse, comme à une vraie release). `js/pack-demo-10.js`, qu'index.html ne nomme pas, reçoit
 *   aussi un témoin : son contenu change sans que son chemin change.
 * @param {'reserve'|'arret'} [o.serviceWorker]
 */
export function publier({ version = null, serviceWorker = 'reserve' } = {}) {
    const dossier = mkdtempSync(path.join(os.tmpdir(), 'publication-reserve-'));
    dossiers.push(dossier);
    construire(dossier, undefined, { serviceWorker });
    if (version) {
        const ecrire = (f, transformer) => writeFileSync(path.join(dossier, f), transformer(readFileSync(path.join(dossier, f), 'utf8')));
        ecrire('version.json', () => JSON.stringify(version));
        ecrire('version.js', () => 'window.__VERSION__ = ' + JSON.stringify(version) + ';\n');
        ecrire('js/rechargement-sur.js', (s) => s + '\nwindow.__TEMOIN_DE_VERSION__ = ' + JSON.stringify(version.build) + ';\n');
        ecrire('js/pack-demo-10.js', (s) => s + '\n/* témoin de version ' + version.build + ' */\n');
        const jeton = version.build.replace(/\D/g, '');
        ecrire('index.html', (s) => {
            const neuf = s
                .replace(/version\.js\?v=[^"]+"/, 'version.js?v=' + jeton + '"')
                .replace(/js\/rechargement-sur\.js\?v=[^"]+"/, 'js/rechargement-sur.js?v=banc' + jeton + '"');
            if (neuf === s) throw new Error('publier : index.html inchangé, les motifs sont à revoir');
            return neuf;
        });
        ecrireServiceWorker(dossier, serviceWorker);
    }
    return dossier;
}

/** La liste que `sw.js` porte (build, empreinte, fichiers). */
export function reserveDe(dossier) {
    const m = readFileSync(path.join(dossier, 'sw.js'), 'utf8').match(/const RESERVE = (\{.*\});/);
    return m ? JSON.parse(m[1]) : null;
}

export function jeterLesPublications() {
    while (dossiers.length) rmSync(dossiers.pop(), { recursive: true, force: true });
}

/** Démarre le serveur sur un port libre ; `arreter()` puis `demarrer()` le rouvrent à la MÊME adresse. */
export async function ouvrirServeur(dossierInitial) {
    const etat = { dossier: dossierInitial, surRequete: null, demandes: [], relais: null };
    let serveur = null;
    let port = 0;

    function repondre(req, res) {
        const chemin = decodeURIComponent(new URL(req.url, 'http://x').pathname);
        etat.demandes.push(chemin);
        if (etat.surRequete && etat.surRequete(req, res, chemin) === true) return;
        const fichier = path.join(etat.dossier, chemin.endsWith('/') ? chemin + 'index.html' : chemin);
        if (!fichier.startsWith(etat.dossier) || !existsSync(fichier) || !statSync(fichier).isFile()) {
            res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end('<!DOCTYPE html><title>Page not found</title>');
            return;
        }
        res.writeHead(200, { 'Content-Type': TYPES[path.extname(fichier)] || 'application/octet-stream', 'Cache-Control': cache(chemin) });
        if (etat.relais && /immutable/.test(cache(chemin))) {
            if (!etat.relais.has(req.url)) etat.relais.set(req.url, readFileSync(fichier));
            res.end(etat.relais.get(req.url));
            return;
        }
        createReadStream(fichier).pipe(res);
    }

    async function demarrer() {
        serveur = http.createServer(repondre);
        await new Promise((fin, rate) => { serveur.once('error', rate); serveur.listen(port, 'localhost', fin); });
        port = serveur.address().port;
    }
    async function arreter() {
        if (!serveur) return;
        const s = serveur;
        serveur = null;
        s.closeAllConnections();
        await new Promise((fin) => s.close(fin));
    }
    await demarrer();
    return {
        get origine() { return 'http://localhost:' + port + '/'; },
        get demandes() { return etat.demandes; },
        oublierLesDemandes() { etat.demandes.length = 0; },
        servir(dossier) { etat.dossier = dossier; },
        detourner(fonction) { etat.surRequete = fonction; },
        /** Imite un cache placé devant le serveur (Cloudflare) : ce qui est « immuable » n'est lu qu'une fois par adresse. */
        placerUnRelais() { etat.relais = new Map(); },
        demarrer,
        arreter,
    };
}
