import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { readFileSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tranche } from './_helpers/tranche.js';
import { construire, lister, adressesDeReserve, AU_RESEAU, FICHIERS_RACINE } from '../../scripts/construire-publication.mjs';

// SENTINELLE (23 décembre 2026, 1.292) — LA RÉSERVE HORS LIGNE GARDE TOUTE L'APPLICATION, ET RIEN D'AUTRE.
//
// `sw.js` est écrit par scripts/construire-publication.mjs à partir de scripts/sw-gabarit.js. Sa liste de
// fichiers n'est jamais tenue à la main : ce banc compare la liste que le service worker porte à ce que la
// publication contient vraiment. Un fichier publié absent de la liste manquerait hors ligne ; un fichier de la
// liste absent de la publication ferait échouer toute installation (tout ou rien), en silence.
//
// Le comportement (installation, coupure, page de connexion, arrêt d'urgence) est jugé dans un vrai navigateur
// par tests/integration/reserve-hors-ligne-lot-a.spec.js.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(__dirname, '..', '..');
const lire = (...p) => readFileSync(path.join(racine, ...p), 'utf8');

let dest;
let reserve;
let publies;
beforeAll(() => {
    dest = mkdtempSync(path.join(os.tmpdir(), 'reserve-'));
    construire(dest);
    publies = lister(dest);
    reserve = JSON.parse(readFileSync(path.join(dest, 'sw.js'), 'utf8').match(/const RESERVE = (\{.*\});/)[1]);
});
afterAll(() => rmSync(dest, { recursive: true, force: true }));

const sansJeton = (adresse) => (adresse === './' ? 'index.html' : decodeURI(adresse.split('?')[0]));
const auReseau = (f) => AU_RESEAU.some((r) => (r.endsWith('/') ? f.startsWith(r) : f === r));

describe('la liste du service worker est celle de la publication', () => {
    it('chaque fichier publié est en réserve, sauf ce qui reste au réseau, et rien d\'autre', () => {
        const attendus = publies.filter((f) => !auReseau(f)).sort();
        expect(attendus.length).toBeGreaterThan(500);
        expect(reserve.fichiers.map(sansJeton).sort()).toEqual(attendus);
        expect(new Set(reserve.fichiers).size).toBe(reserve.fichiers.length);
    });

    it('le build et la version sont ceux de version.json', () => {
        expect({ build: reserve.build, beta: reserve.beta }).toEqual(JSON.parse(lire('version.json')));
        expect(reserve.empreinte).toMatch(/^[0-9a-f]{12}$/);
    });

    it('chaque adresse à jeton d\'index.html est rangée telle quelle (le cache HTTP immuable la rend sans redemander)', () => {
        const index = lire('index.html');
        const aJeton = [...index.matchAll(/\b(?:src|href)="((?:js|css)\/[^"?]+\?v=[^"]+|styles\.css\?v=[^"]+|version\.js\?v=[^"]+)"/g)].map((m) => m[1]);
        expect(aJeton.length).toBeGreaterThan(250);
        expect(aJeton.filter((a) => !reserve.fichiers.includes(a))).toEqual([]);
        // Le service worker exige que le document servi nomme chaque adresse à jeton de sa liste, entre guillemets.
        expect(reserve.fichiers.filter((f) => f.includes('?') && !index.includes('"' + f + '"'))).toEqual([]);
    });

    it('les chargements tardifs sont en réserve sous leur chemin nu (retrouvés sans tenir compte du jeton)', () => {
        for (const f of ['js/pack-demo-10.js', 'js/heic-worker.js', 'libs/pdf.worker.min.js', 'js/materiel-copies-deux-rives.js']) {
            expect(reserve.fichiers, f).toContain(f);
        }
    });

    it('une adresse ne sert jamais deux contenus : chaque fichier sans jeton porte l\'empreinte de son contenu', () => {
        const nus = reserve.fichiers.filter((f) => f !== './' && !f.includes('?'));
        expect(nus.length).toBeGreaterThan(100);
        expect(Object.keys(reserve.empreintes).sort()).toEqual([...nus].sort());
        for (const f of ['js/pack-demo-10.js', 'libs/pdf.worker.min.js']) {
            const attendue = createHash('sha256').update(readFileSync(path.join(dest, f))).digest('hex').slice(0, 10);
            expect(reserve.empreintes[f], f).toBe(attendue);
        }
    });

    it('ce qui reste au réseau n\'est jamais en réserve, et le service worker en porte la liste', () => {
        expect(reserve.auReseau).toEqual(AU_RESEAU);
        for (const f of ['version.json', 'sw.js', 'effacer.html', 'departs.html', 'departs/', 'lc/e', '404.html']) {
            expect(AU_RESEAU, f).toContain(f);
        }
        expect(reserve.fichiers.map(sansJeton).filter(auReseau)).toEqual([]);
        // Toute page à part de la racine (autre que l'application) reste au réseau : une page neuve s'ajoute ici délibérément.
        expect(FICHIERS_RACINE.filter((f) => f.endsWith('.html') && f !== 'index.html' && !AU_RESEAU.includes(f))).toEqual([]);
    });

    it('deux constructions du même arbre donnent la même empreinte ; un fichier changé en donne une autre', () => {
        const autre = mkdtempSync(path.join(os.tmpdir(), 'reserve-bis-'));
        try {
            construire(autre);
            expect(adressesDeReserve(autre)).toEqual(reserve.fichiers);
            expect(readFileSync(path.join(autre, 'sw.js'), 'utf8')).toBe(readFileSync(path.join(dest, 'sw.js'), 'utf8'));
        } finally {
            rmSync(autre, { recursive: true, force: true });
        }
    });
});

describe('le gabarit et son entourage', () => {
    const gabarit = lire('scripts', 'sw-gabarit.js');

    it('sw.js n\'existe pas au dépôt : il est écrit à la publication seulement', () => {
        expect(existsSync(path.join(racine, 'sw.js'))).toBe(false);
    });

    it('le service worker n\'ajoute jamais à la réserve hors de l\'installation, et ne prend la main que sur demande', () => {
        const code = gabarit.split('\n').filter((l) => !/^\s*(\/\/|\/?\*)/.test(l)).join('\n');
        // Un `put` dans le gestionnaire de requêtes mêlerait deux versions dans une réserve.
        const repondre = tranche(code, 'async function repondre', "self.addEventListener('install'");
        expect(repondre).not.toMatch(/\.put\(|\.add\(|\.addAll\(/);
        expect(code.match(/skipWaiting\(\)/g)).toHaveLength(1);
        expect(code).toMatch(/message\.type === 'activer'\) \{\s*self\.skipWaiting\(\)/);
        expect(code).not.toMatch(/clients\.claim|\.navigate\(/);
        expect(code).toMatch(/redirect: 'error'/);
    });

    it('l\'arrêt d\'urgence vide les réserves du même préfixe et se désinscrit, sans gestionnaire de requêtes', () => {
        const arret = lire('scripts', 'sw-arret-urgence.js');
        const prefixe = gabarit.match(/const PREFIXE = '([^']+)'/)[1];
        expect(arret).toContain("'" + prefixe + "'");
        expect(arret).toMatch(/registration\.unregister\(\)/);
        // 26 déc. 2026 : le journal des installations porte le même nom dans le gabarit, la page et l'arrêt d'urgence,
        // hors du préfixe des réserves (`activer` jetterait une réserve du préfixe qui n'est pas une version).
        const journal = gabarit.match(/const RESERVE_JOURNAL = '([^']+)'/)[1];
        expect(journal.startsWith(prefixe)).toBe(false);
        expect(arret).toContain("'" + journal + "'");
        expect(lire('js', 'reserve-hors-ligne.js')).toContain("const RESERVE_JOURNAL = '" + journal + "'");
        expect(arret).not.toMatch(/addEventListener\('fetch'/);
        const urgence = mkdtempSync(path.join(os.tmpdir(), 'reserve-arret-'));
        try {
            construire(urgence, undefined, { serviceWorker: 'arret' });
            expect(readFileSync(path.join(urgence, 'sw.js'), 'utf8')).toBe(arret);
        } finally {
            rmSync(urgence, { recursive: true, force: true });
        }
    });

    it('netlify.toml sert /sw.js revalidé, jamais immuable ; la page l\'inscrit sans cache HTTP', () => {
        const bloc = lire('netlify.toml').split(/^\[\[headers\]\]$/m).find((b) => /for\s*=\s*"\/sw\.js"/.test(b));
        expect(bloc, 'règle /sw.js absente de netlify.toml').toBeTruthy();
        const cc = bloc.match(/Cache-Control\s*=\s*"([^"]+)"/)[1];
        expect(cc).toMatch(/no-cache/);
        expect(cc).not.toMatch(/immutable|max-age=[1-9]/);
        expect(lire('js', 'reserve-hors-ligne.js')).toMatch(/register\(SERVICE_WORKER, \{ updateViaCache: 'none' \}\)/);
    });

    it('la réserve ne s\'installe qu\'à l\'adresse de l\'application (celle du compteur de pages) et sur localhost', () => {
        const page = lire('js', 'reserve-hors-ligne.js');
        const hote = page.match(/const HOTE_RESERVE = '([^']+)'/)[1];
        expect(hote).toBe(lire('js', 'mesure-usage.js').match(/const HOTE_MESURE = '([^']+)'/)[1]);
        expect(page).toMatch(/const HOTES_DE_BANC = \['localhost'\];/);
        const code = page.split('\n').filter((l) => !/^\s*(\/\/|\/?\*)/.test(l)).join('\n');
        expect(code).not.toMatch(/netlify\.app|codexnumeris/);
    });
});

// ---------------------------------------------------------------- lot B : rester à jour
describe('lot B · rester à jour', () => {
    const sansCommentaires = (s) => s.split('\n').filter((l) => !/^\s*(\/\/|\/?\*)/.test(l)).join('\n');

    it('« Recharger » passe par la réserve : activer la version en attente, PUIS recharger', () => {
        const main = sansCommentaires(lire('js', 'main.js'));
        expect(tranche(main, 'window.rechargerPage = function() {', 'window.ouvrirImportTxtCartouche')).toMatch(/reserveHorsLigne\.activerPuisRecharger\(\)/);
        const page = sansCommentaires(lire('js', 'reserve-hors-ligne.js'));
        const geste = tranche(page, 'async function activerPuisRecharger()', 'async function verifier()');
        expect(geste).toMatch(/postMessage\(\{ type: 'activer' \}\)/);
        expect(geste).toMatch(/attente\.state === 'activated'/);
        // Aucun rechargement d'office : le seul `reload` de ce fichier est dans le geste de « Recharger ».
        expect(page.match(/location\.reload\(\)/g).length).toBe(geste.match(/location\.reload\(\)/g).length);
    });

    it('le bandeau de version attend la réserve complète là où un service worker sert l\'application', () => {
        const init = sansCommentaires(lire('js', 'init-inline.js'));
        const sonde = tranche(init, 'async function verifierMiseAJourDistante()', "window.addEventListener('luciole:version-prete'");
        expect(sonde).toMatch(/fetch\('version\.json', \{ cache: 'no-store', redirect: 'manual' \}\)/);
        expect(sonde).toMatch(/reponse\.type === 'opaqueredirect'[^\n]*\{\s*signalerSessionExpiree\(\);/);
        // Avec la réserve : relire sw.js, et sortir AVANT d'afficher le bandeau.
        expect(sonde).toMatch(/reserve\.estPossible\(\)\) \{\s*reserve\.verifier\(\);\s*return;/);
        expect(sonde.indexOf('reserve.verifier()')).toBeLessThan(sonde.indexOf('signalerVersionPrete('));
        // L'annonce ne vient que d'une réserve que le service worker a écrite complète ; la page la lit, sans rien lui demander.
        const page = sansCommentaires(lire('js', 'reserve-hors-ligne.js'));
        const annonce = tranche(page, 'async function versionNeuveEnReserve', 'function surveiller');
        expect(annonce).toMatch(/lu\.complet && lu\.build/);
        expect(annonce).toMatch(/r\.etat\.build !== window\.BUILD_ID/);
        expect(annonce).not.toMatch(/demander\(|postMessage/);
        const prefixe = (code) => (code.match(/const PREFIXE(?:_RESERVES)? = '([^']+)'/) || [])[1];
        expect(prefixe(page)).toBe(prefixe(lire('scripts', 'sw-gabarit.js')));
    });

    it('#1004 : revérification au retour de l\'onglet, au plus une fois par 5 minutes, sans rechargement', () => {
        const init = sansCommentaires(lire('js', 'init-inline.js'));
        expect(init).toMatch(/const INTERVALLE_VERIFICATION_MS = 5 \* 60 \* 1000;/);
        const retour = tranche(init, "document.addEventListener('visibilitychange'", 'window.afficherModalNouveautes = afficherModalNouveautes', { longueurMin: 50 });
        expect(retour).toMatch(/visibilityState !== 'visible'\) return;/);
        expect(retour).toMatch(/Date\.now\(\) - derniereVerification < INTERVALLE_VERIFICATION_MS\) return;/);
        expect(retour).not.toMatch(/reload/);
    });

    it('M1 et M2 : les textes validés par Grégoire le 23 déc. 2026, mot pour mot', () => {
        const index = lire('index.html');
        const bandeau = tranche(index, '<div id="bandeau-session-expiree"', '<!-- MODAL NOUVEAUTÉS BETA -->');
        expect(bandeau).toContain('>Ta connexion à Luciole a expiré. Tu peux continuer à travailler, mais les mises à jour n\'arrivent plus. Tes données restent sur cet appareil.<');
        expect(bandeau).toMatch(/<button data-action="seReconnecter"[^>]*>\s*Me reconnecter\s*<\/button>/);
        const stockage = lire('js', 'travaux-stockage.js');
        expect(stockage).toContain("'S\\'ouvre sans réseau : oui'");
        expect(stockage).toContain("'S\\'ouvre sans réseau : pas encore. Garde Luciole ouverte en ligne un moment.'");
    });

    it('reconnexion.html : publiée, jamais en réserve, sans script, et elle ramène à l\'application', () => {
        expect(FICHIERS_RACINE).toContain('reconnexion.html');
        expect(AU_RESEAU).toContain('reconnexion.html');
        const page = lire('reconnexion.html');
        expect(page).not.toMatch(/<script/i);
        expect(page).toMatch(/<meta http-equiv="refresh" content="0; url=\.\/">/);
        expect(sansCommentaires(lire('js', 'init-inline.js'))).toMatch(/window\.location\.assign\('reconnexion\.html'\)/);
    });
});
