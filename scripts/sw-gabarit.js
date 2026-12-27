/* LUCIOLE — LE SERVICE WORKER DE LA RÉSERVE (1.292, 23 déc. 2026)
 *
 * GABARIT. `scripts/construire-publication.mjs` en tire `sw.js`, à la racine de la publication, en remplaçant
 * la ligne RESERVE ci-dessous par le numéro de build et la liste des fichiers publiés. Rien ne se tient à la main.
 *
 * CE QU'IL FAIT. Après une ouverture en ligne complète, il garde tous les fichiers de l'application dans une
 * réserve (Cache Storage) et les sert de là : Luciole rouvre sans réseau. Il ne touche à AUCUNE donnée (IndexedDB,
 * localStorage) : il ne garde que le code.
 *
 * LES RÈGLES (plans de travail/CONSIGNE-2026-12-23-rouvrir-sans-reseau.md, lot A) :
 *  - une réserve par version, tout ou rien : un seul fichier manquant, refusé ou d'une autre version, et
 *    l'installation échoue ; l'ancienne version reste entière et continue de servir ;
 *  - la page de connexion de Cloudflare Access n'entre jamais en réserve : toute réponse redirigée, d'une autre
 *    origine, différente de 200 ou d'un type inattendu est refusée ;
 *  - cache d'abord, pour ce qui est dans la liste seulement ; `auReseau` n'est jamais servi d'ici ;
 *  - une nouvelle version attend (`waiting`) : elle ne remplace l'ancienne que sur demande de la page
 *    (message « activer ») ou quand plus aucun onglet n'est ouvert. Jamais de rechargement d'office.
 *  - l'ancienne réserve survit à UNE activation : les onglets restés sur l'ancienne page y trouvent encore
 *    leurs chargements tardifs (démo, HEIC, PDF).
 *
 * LE JOURNAL DES INSTALLATIONS (26 déc. 2026). Une installation qui traîne, s'interrompt ou échoue ne se voyait
 * nulle part : le 25 déc., un iPad est resté quatre heures sur l'ancienne version sans qu'on puisse dire pourquoi.
 * Chaque tentative laisse maintenant une ligne (début, fin, fichiers rangés, motif du refus) dans une réserve à
 * part, que la page lit pour le rapport de bug (js/reserve-hors-ligne.js). Aucune donnée de l'utilisateur n'y entre.
 * Le journal ne fait jamais échouer une installation.
 */
'use strict';

const RESERVE = '__RESERVE_JSON__';

const PREFIXE = 'luciole-reserve-';
const NOM = PREFIXE + RESERVE.build + '-' + RESERVE.empreinte;
const PORTEE = self.registration.scope;
// Deux entrées de service, rangées dans la réserve sous des adresses que rien ne demande.
const URL_ETAT = new URL('__reserve/etat', PORTEE).href;
const URL_ANCIENS = new URL('__reserve/anciens', PORTEE).href;
const URL_DOCUMENT = new URL('./', PORTEE).href;
const EN_PARALLELE = 6;
// Le journal : hors du préfixe des réserves (`activer` jette toute réserve du préfixe qui n'est pas une version).
const RESERVE_JOURNAL = 'luciole-journal-des-installations';
const URL_JOURNAL = new URL('__reserve/journal', PORTEE).href;
const JOURNAL_MAX = 12;       // les douze dernières tentatives
const PAS_DU_JOURNAL = 50;    // l'avancement s'écrit tous les cinquante fichiers

const TYPES_ATTENDUS = {
    js: /javascript/,
    css: /text\/css/,
    html: /text\/html/,
    json: /json/,
    svg: /image\/svg/,
    png: /image\/png/,
};

function reponseJson(objet) {
    return new Response(JSON.stringify(objet), { headers: { 'Content-Type': 'application/json' } });
}

async function lireJson(nomReserve, adresse) {
    try {
        const reponse = await caches.match(adresse, { cacheName: nomReserve });
        return reponse ? await reponse.json() : null;
    } catch (e) {
        return null;
    }
}

/** Refuse tout ce qui n'est pas le fichier attendu, servi tel quel par notre origine. */
function exigerReponseSaine(reponse, url) {
    const motif = (raison) => new Error('Réserve : ' + url.pathname + ' refusé (' + raison + ')');
    if (reponse.status !== 200) throw motif('réponse ' + reponse.status);
    if (reponse.redirected) throw motif('réponse redirigée');
    if (reponse.type !== 'basic') throw motif('réponse de type ' + reponse.type);
    if (new URL(reponse.url).origin !== self.location.origin) throw motif('autre origine');
    const type = (reponse.headers.get('Content-Type') || '').toLowerCase();
    const extension = url.pathname.endsWith('/') ? 'html' : (url.pathname.split('.').pop() || '').toLowerCase();
    const attendu = TYPES_ATTENDUS[extension];
    if (attendu ? !attendu.test(type) : /text\/html/.test(type)) throw motif('type « ' + type + ' »');
}

/** Le serveur sert-il bien CETTE version ? Un déploiement en cours de route mêlerait deux versions. */
async function exigerLaVersionDuServeur() {
    const url = new URL('version.json', PORTEE);
    const reponse = await fetch(url, { cache: 'no-store', redirect: 'error' });
    exigerReponseSaine(reponse, url);
    const version = await reponse.json();
    if (version.build !== RESERVE.build) {
        throw new Error('Réserve : le serveur sert le build ' + version.build + ', pas ' + RESERVE.build);
    }
}

async function ranger(reserve, adresse) {
    const url = new URL(adresse, PORTEE);
    // Une adresse à jeton est immuable un an (netlify.toml) : la reprendre du cache HTTP quand il l'a.
    // Sans jeton dans index.html : demandée avec l'empreinte de son contenu, rangée sous son chemin nu. Une adresse
    // ne sert ainsi jamais deux contenus, même à travers un cache qui ignore la revalidation (celui de Cloudflare).
    // Le document : toujours revalidé.
    const demande = new URL(url);
    if (RESERVE.empreintes[adresse]) demande.search = '?r=' + RESERVE.empreintes[adresse];
    const reponse = await fetch(demande, { cache: demande.search ? 'default' : 'no-cache', redirect: 'error' });
    exigerReponseSaine(reponse, url);
    if (url.href === URL_DOCUMENT) {
        // Le document porte les jetons : il doit nommer exactement les adresses de cette liste.
        const texte = await reponse.clone().text();
        const absente = RESERVE.fichiers.find((f) => f.includes('?') && !texte.includes('"' + f + '"'));
        if (absente) throw new Error('Réserve : le document servi ne nomme pas ' + absente);
    }
    await reserve.put(url, reponse);
}

async function parLots(liste, largeur, travail) {
    let prochain = 0;
    async function ouvrier() {
        while (prochain < liste.length) await travail(liste[prochain++]);
    }
    await Promise.all(Array.from({ length: Math.min(largeur, liste.length) }, ouvrier));
}

async function nombreDeFichiers(nomReserve) {
    if (!(await caches.has(nomReserve))) return 0;
    const cles = await (await caches.open(nomReserve)).keys();
    return cles.filter((r) => !r.url.startsWith(new URL('__reserve/', PORTEE).href)).length;
}

let fileDuJournal = Promise.resolve();   // une écriture à la fois : lire, modifier, récrire

/** Écrit ou complète la ligne de CETTE tentative (reconnue à son build et à son début). */
function noterAuJournal(debut, champs) {
    fileDuJournal = fileDuJournal.then(async () => {
        const lu = await lireJson(RESERVE_JOURNAL, URL_JOURNAL);
        const tentatives = Array.isArray(lu) ? lu : [];
        let tentative = tentatives.find((t) => t && t.build === RESERVE.build && t.debut === debut);
        if (!tentative) {
            tentative = { build: RESERVE.build, beta: RESERVE.beta, debut: debut, sur: RESERVE.fichiers.length };
            tentatives.push(tentative);
        }
        Object.assign(tentative, champs);
        await (await caches.open(RESERVE_JOURNAL)).put(URL_JOURNAL, reponseJson(tentatives.slice(-JOURNAL_MAX)));
    }).catch(() => {});
    return fileDuJournal;
}

async function installer() {
    const debut = Date.now();
    let ranges = 0;
    // « en cours » d'abord : une installation que le navigateur interrompt ne passe jamais par le `catch`.
    await noterAuJournal(debut, { issue: 'en cours', ranges: 0 });
    try {
        await remplirLaReserve(debut, () => {
            ranges++;
            if (ranges % PAS_DU_JOURNAL === 0) noterAuJournal(debut, { ranges: ranges });
        });
        await noterAuJournal(debut, { issue: 'complete', fin: Date.now(), ranges: ranges });
    } catch (erreur) {
        const motif = String((erreur && erreur.message) || erreur).slice(0, 200);
        await noterAuJournal(debut, { issue: 'echec', fin: Date.now(), ranges: ranges, motif: motif });
        throw erreur;
    }
}

async function remplirLaReserve(debut, unDePlus) {
    await exigerLaVersionDuServeur();
    await caches.delete(NOM);   // le reste d'un essai interrompu
    const reserve = await caches.open(NOM);
    try {
        await reserve.put(URL_ETAT, reponseJson({ complet: false, debut: debut }));
        await parLots(RESERVE.fichiers, EN_PARALLELE, async (adresse) => {
            await ranger(reserve, adresse);
            unDePlus();
        });
        await exigerLaVersionDuServeur();
        const compte = await nombreDeFichiers(NOM);
        if (compte !== RESERVE.fichiers.length) {
            throw new Error('Réserve : ' + compte + ' fichiers rangés sur ' + RESERVE.fichiers.length);
        }
        const fin = Date.now();
        await reserve.put(URL_ETAT, reponseJson({
            complet: true, debut: debut, fin: fin, dureeMs: fin - debut,
            build: RESERVE.build, beta: RESERVE.beta, fichiers: compte,
        }));
    } catch (erreur) {
        await caches.delete(NOM);
        throw erreur;   // l'installation échoue : l'ancienne version reste en place, entière
    }
}

async function activer() {
    const moi = await lireJson(NOM, URL_ETAT);
    const autres = (await caches.keys()).filter((n) => n.startsWith(PREFIXE) && n !== NOM);
    let precedente = null;
    const aJeter = [];
    for (const nom of autres) {
        const etat = await lireJson(nom, URL_ETAT);
        // Plus jeune que moi : une version suivante en cours d'installation, à laisser.
        if (etat && moi && etat.debut > moi.debut) continue;
        if (etat && etat.complet && (!precedente || etat.fin > precedente.fin)) {
            if (precedente) aJeter.push(precedente.nom);
            precedente = { nom: nom, fin: etat.fin };
        } else {
            aJeter.push(nom);
        }
    }
    // Les onglets déjà ouverts tournent sur l'ancienne page : ils gardent l'ancienne réserve.
    const clients = precedente ? await self.clients.matchAll({ type: 'window' }) : [];
    if (await caches.has(NOM)) {
        await (await caches.open(NOM)).put(URL_ANCIENS, reponseJson({
            reserve: precedente ? precedente.nom : null,
            clients: clients.map((c) => c.id),
        }));
    }
    await Promise.all(aJeter.map((nom) => caches.delete(nom)));
}

let anciens = null;   // relu de la réserve après un réveil du service worker
async function reservesDuClient(idClient) {
    if (!anciens) anciens = (await lireJson(NOM, URL_ANCIENS)) || { reserve: null, clients: [] };
    return anciens.reserve && idClient && anciens.clients.includes(idClient) ? [anciens.reserve, NOM] : [NOM];
}

function resteAuReseau(chemin) {
    return RESERVE.auReseau.some((r) => (r.endsWith('/') ? chemin.startsWith(r) : chemin === r)) ||
        chemin.startsWith('__reserve/');
}

async function repondre(evenement, url, chemin) {
    // Le document : `/`, `/index.html`, avec ou sans paramètres. Une adresse à jeton : telle quelle. Un chargement
    // tardif (démo, HEIC, PDF) porte un autre jeton que celui de la liste : sans tenir compte du jeton.
    const cibles = (chemin === '' || chemin === 'index.html')
        ? [URL_DOCUMENT]
        : [url.href, url.origin + url.pathname];
    // Une navigation ouvre une page NEUVE : toujours la réserve courante. (Chromium donne au rechargement
    // l'identifiant de la page qu'il remplace : sans cette règle, « Recharger » rendait l'ancien document.)
    const idClient = evenement.request.mode === 'navigate' ? '' : evenement.clientId;
    for (const nomReserve of await reservesDuClient(idClient)) {
        for (const cible of cibles) {
            const reponse = await caches.match(cible, { cacheName: nomReserve });
            if (reponse) return reponse;
        }
    }
    return fetch(evenement.request);
}

self.addEventListener('install', (evenement) => evenement.waitUntil(installer()));
self.addEventListener('activate', (evenement) => evenement.waitUntil(activer()));

self.addEventListener('fetch', (evenement) => {
    const requete = evenement.request;
    if (requete.method !== 'GET') return;
    const url = new URL(requete.url);
    const portee = new URL(PORTEE);
    if (url.origin !== portee.origin || !url.pathname.startsWith(portee.pathname)) return;
    const chemin = url.pathname.slice(portee.pathname.length);
    if (resteAuReseau(chemin)) return;
    evenement.respondWith(repondre(evenement, url, chemin));
});

self.addEventListener('message', (evenement) => {
    const message = evenement.data || {};
    if (message.type === 'activer') {
        self.skipWaiting();
        return;
    }
    if (message.type === 'etat' && evenement.ports && evenement.ports[0]) {
        evenement.waitUntil((async () => {
            const etat = await lireJson(NOM, URL_ETAT);
            const compte = await nombreDeFichiers(NOM);
            evenement.ports[0].postMessage({
                build: RESERVE.build,
                beta: RESERVE.beta,
                reserve: NOM,
                complet: !!(etat && etat.complet) && compte === RESERVE.fichiers.length,
                dureeMs: etat && etat.dureeMs,
                fichiers: compte,
            });
        })());
    }
});
