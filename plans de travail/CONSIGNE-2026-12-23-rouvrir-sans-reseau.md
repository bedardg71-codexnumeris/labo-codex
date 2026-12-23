# Consigne de codage : rouvrir Luciole sans réseau (1.292)

Écrite le 23 déc. 2026 (Opus). Codage : Fable, règle du projet. Contenu tranché par Grégoire le 23 déc., 16 h 53 : la réouverture sans réseau, **sans** la copie à télécharger. **Feu vert de codage : 23 déc., 16 h 55**, textes M1 et M2 compris.
PR en BROUILLON ; ni fusion, ni release, ni ligne dans `js/changelog-data.js`. Base : `main`, une fois la 1.291.0 en ligne.
Cadrage : `/mnt/project-files/hors-ligne/CADRAGE-2026-12-19-luciole-en-cas-de-cyberattaque.md` (forme A, Q1 à Q7).
« Lu » = lu au code de l'assemblage 1.287.0 (31f59b7). Aucun essai joué. « Inféré » = à prouver par un banc.

## Le résultat attendu
Après une ouverture en ligne complète, le même navigateur rouvre Luciole sans réseau, sur Mac comme sur iPad, avec ses données. Les données ne bougent pas.

| Lot | Contenu | Ordre |
|---|---|---|
| A | Le service worker, sa liste de fichiers, son arrêt d'urgence | d'abord |
| B | Mise à jour, session expirée, rechargement, ligne d'état (#1004) | empilé sur A |
| C | Textes et documents (ADR-003, CONFIDENTIALITE, Aide) | après B |

A et B se publient ENSEMBLE : A seul figerait les gens sur une vieille version.

## Lot A. Le service worker
1. **`sw.js` à la racine**, écrit par `scripts/construire-publication.mjs` à partir d'un gabarit : numéro de build et liste des fichiers publiés. La liste vient de `lister()`, jamais tenue à la main. Une sentinelle compare les deux.
2. **Une réserve par version, tout ou rien.** Si un fichier manque, la nouvelle version ne s'installe pas et l'ancienne reste entière. Jamais deux versions mêlées.
3. **Adresses.** Lu : tous les scripts d'`index.html` portent `?v=`. Ranger ces adresses telles quelles, pour reprendre du cache HTTP (immuable un an) ce qui n'a pas changé. Les fichiers appelés en cours de route ont un autre jeton (`pack-demo-10.js`, `heic-worker.js`, worker PDF) : chercher dans la réserve de la version sans tenir compte du jeton.
4. **Cache d'abord** (Q6), pour ce qui est dans la liste seulement. Toujours laissés au réseau : `version.json`, `sw.js`, `effacer.html`, `departs.html` et `departs/`, `/lc/e`, toute requête autre que GET, toute autre origine.
5. **La page de connexion de Cloudflare Access n'entre jamais en réserve.** Refuser toute réponse redirigée, d'une autre origine, différente de 200 ou d'un type inattendu (du HTML pour un `.js`).
6. **Poids.** La publication fait autour de 27 Mo, dont 4,9 Mo pour `materiel-copies-deux-rives.js`. Tout garder : un parcours doit marcher sans réseau. Installer après le démarrage, au repos, sans retarder l'écran. Mesurer la durée.
7. **Où il s'installe** : ni en `file://`, ni sur un aperçu `*.netlify.app`, ni à l'ancienne adresse. `localhost` permis pour les bancs. (Supposition S1.)
8. **`netlify.toml`** : `/sw.js` en `no-cache` ; inscription avec `updateViaCache: 'none'`.
9. **Arrêt d'urgence.** Préparer et essayer un `sw.js` de remplacement qui vide ses réserves et se désinscrit. Sans lui, une erreur resterait chez les gens. Mode d'emploi au rapport.
10. **« Effacer Luciole de cet appareil »** : lu, `effacer-appareil-page.js` supprime déjà réserves et inscriptions. Le prouver avec un vrai service worker, qui ne doit pas se réinscrire pendant l'effacement.

## Lot B. Rester à jour
1. **Le piège central.** Recharger la page ne suffit plus : l'ancienne version reste servie tant que la nouvelle attend. Lu : `rechargerPage` est un simple `location.reload()`. « Recharger » doit activer la version en attente, PUIS recharger.
2. **Le bandeau paraît quand la nouvelle version est entièrement en réserve**, et non dès que `version.json` l'annonce. Sinon, « Recharger » rendrait l'ancienne. Si une version attend déjà à l'ouverture, le bandeau paraît aussi. Son texte ne change pas.
3. **#1004** : revérifier aussi quand l'onglet revient au premier plan, sans dépasser une fois toutes les 5 minutes. Ne jamais recharger tout seul : du travail peut être en cours.
4. **Deux onglets.** Quand l'un active la nouvelle version, l'autre garde l'ancienne page et montre le bandeau. L'ancienne réserve ne s'efface qu'à l'activation suivante, pour que ses chargements tardifs trouvent leurs fichiers.
5. **Session de connexion expirée.** Aujourd'hui, la page de connexion paraît à l'ouverture. Avec le cache d'abord, elle ne paraîtrait plus jamais et l'appareil cesserait de se mettre à jour **sans le dire** (inféré). Distinguer « pas de réseau » (silence) de « session expirée » (`version.json` redirigé, à lire avec `redirect: 'manual'`). Dans le second cas, message M1. Son bouton ouvre une adresse que le service worker laisse passer au réseau, puis revient à l'application.
6. **`rechargerSiLeServeurRepond`** (#795) refuse aujourd'hui de recharger sans serveur. Avec une réserve complète, le rechargement est sûr : l'autoriser. Sans réserve, garder le refus.
7. **Ligne d'état M2**, dans l'encadré « Espace de stockage », près de « Stockage protégé ». « Oui » seulement après vérification de la réserve complète.

### Textes VALIDÉS par Grégoire (23 déc., 16 h 55)
**M1, bandeau de session expirée**
> Ta connexion à Luciole a expiré. Tu peux continuer à travailler, mais les mises à jour n'arrivent plus. Tes données restent sur cet appareil.
> Bouton : « Me reconnecter »

**M2, ligne d'état**
> S'ouvre sans réseau : oui
> S'ouvre sans réseau : pas encore. Garde Luciole ouverte en ligne un moment.

## Lot C. Textes et documents
- `CONFIDENTIALITE.md` dit « Elle peut être ouverte hors ligne » : c'est vrai à partir d'ici, avec la condition d'une première ouverture en ligne. Dire aussi que l'application s'ouvre sans repasser par la connexion.
- ADR-003 : ajouter la révision, sans réécrire la décision d'origine.
- Une carte d'Aide « Travailler sans réseau », à soumettre à Grégoire avant l'assemblage. Elle rappelle de garder un codex à jour : effacer les données du navigateur efface aussi celles de Luciole.
- Inscrire la fiche au BACKLOG ; fermer #1004 si le lot B la règle.

## Suppositions à confirmer
- **S1** : pas de service worker sur les aperçus Netlify. L'essai sur appareil se fait donc sur la version en ligne.
- **S2** : pas de manifeste ni d'app installée dans cette version (forme C du cadrage).

## Vérification
- Les bancs actuels ouvrent `file://`, où rien de tout cela n'existe : bancs neufs sur `http://localhost`, **serveur arrêté** plutôt que réseau simulé. Chromium et WebKit ; si le WebKit du nuage ne sait pas, le dire et reporter au Mac.
- Cas : première visite ; réouverture serveur arrêté ; mise à jour N vers N+1, puis « Recharger » ; téléchargement coupé en route ; deux onglets ; réponse redirigée ; effacement ; arrêt d'urgence ; PDF, HEIC et démo sans réseau.
- Verdict Safari complet, puis après la mise en ligne : réseau coupé sur le Mac, puis sur l'iPad (mode avion, onglet fermé puis rouvert). Jamais son codex dans un aperçu Netlify sur l'iPad.
- L'arrêt d'urgence doit être essayé AVANT de demander la mise en ligne.

## Hors de la version
La copie à télécharger (lot 3 du cadrage), les tampons et icônes en `file://`, l'hébergement par un établissement.
