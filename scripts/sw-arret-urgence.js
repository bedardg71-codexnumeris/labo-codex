/* LUCIOLE — L'ARRÊT D'URGENCE DU SERVICE WORKER (1.292, 23 déc. 2026)
 *
 * À publier À LA PLACE de `sw.js` si la réserve se met à mal servir l'application chez les gens :
 *     LUCIOLE_SW=arret node scripts/construire-publication.mjs
 * (mode d'emploi : DEPLOY.md, « Arrêt d'urgence de la réserve »).
 *
 * Il remplace le service worker en place sans attendre, vide toutes les réserves et le journal des installations,
 * puis se désinscrit.
 * Aucun gestionnaire `fetch` : tout repart au réseau, comme avant la 1.292. Il ne recharge aucune page et ne
 * touche à aucune donnée (IndexedDB, localStorage).
 */
'use strict';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (evenement) => evenement.waitUntil((async () => {
    const noms = await caches.keys();
    await Promise.all(noms.filter((nom) => nom.startsWith('luciole-reserve-') || nom === 'luciole-journal-des-installations')
        .map((nom) => caches.delete(nom)));
    await self.registration.unregister();
})()));
