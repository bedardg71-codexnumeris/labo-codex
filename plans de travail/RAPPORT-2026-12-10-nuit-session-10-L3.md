# Rapport, session 10 de la nuit du 9 au 10 déc. 2026 : lot L3 et liste « Idées »

## Livré
- **En ligne en 1.271.0** (PR n° 101, fermée sans fusion, contenu sur `main`) : la liste « Idées » du BACKLOG (#47, #177, #245, #268 à #271), #869 (neuf fonctions sans appelant), #1128 (formulaire caché, cinq aperçus, trois générateurs).
- **PR n° 104, en brouillon** (branche `nettoyage/l3-suite-2026-12-10`, depuis `main` 21369a0) : #417-bis, #1128 (fin), #800, #589, #488 (d), #616 (cliquet 33 → 31), BACKLOG.

## Preuves
Vitest complet vert à chaque étape (14 017 puis 14 051). Sentinelles neuves ou étendues, chacune avec ses break-tests rouges (#869 : 3 ; #1128 : 3 ; #434 : 1). Chromium : 43 essais voisins verts. WebKit non joué.

## Fiches de L3 non faites, et pourquoi
- #870 : change l'écran (règles CSS à poser), demande des captures avant et après : pas « sans écran ».
- #1051 (lot 2, cycles), #469 (21 fonctions gardées banc par banc), #476 (volet complexité), #587 (navigation, zone protégée) : laborieuses ou protégées.
- #690 : mesurer d'abord si une pratique prédéfinie a été adoptée (donnée de l'utilisateur).
- #805 : réécrire le §2 bis d'un skill d'après le rapport PAREA : lecture à faire, pas de la nuit.
- #827 : sans effet tant que `/styles.css` reste revalidé ; rien à faire.
- #402 (L12, L13), #393, #481, #615 : petits restes à trier, chacun une décision.

## Réponses de Grégoire (10 déc., 8 h 49)
- L'export PDF d'une échelle : « On redonne ». Fait : « Exporter en PDF » dans la fiche d'une échelle, à côté de « Dupliquer » (banc `echelle-exporter-pdf-1128.spec.js`, Chromium vert ; WebKit à jouer).
- #722 : « Retirer ». C'était déjà fait le 29 nov. ; fiche close.
