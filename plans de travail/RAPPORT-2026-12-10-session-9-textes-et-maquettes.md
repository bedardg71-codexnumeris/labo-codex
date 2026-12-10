# Session 9 — Textes et maquettes (nuit du 9 au 10 déc. 2026)

Ce rapport couvre une session sans code de l'application. Les mesures sont faites sur la 1.270 (`3e79f2d5`), sous Chromium dans le nuage, et le Mac n'a pas été sollicité. Rien n'a été fusionné ni mis en ligne. La branche `nuit/textes-et-maquettes-2026-12-09` porte seulement ce rapport et les scripts de capture.

> Les livrables (fichiers et captures) sont dans les fichiers du projet, sous `nuit-2026-12-09/session-9/`, pas dans le dépôt.

## Livré

| Fiche | Fichier | En une ligne |
|---|---|---|
| Q-textes (21 fiches) | `TEXTES-A-VALIDER-2026-12-09.md`, et la page « Textes à valider » (https://claude.ai/artifact/RArzfTqKzqqmxPaFsCLQ9L) | 46 lignes : 30 textes, 4 règles, 5 questions et 7 états, à accepter une par une |
| #484 | `REMESURE-484-assistant-premiere-fenetre.md` | « Je ne suis pas certain·e » est passé à la 2e fenêtre ; le compteur affiche « Étape 1/1 » |
| #1335 | `TABLEAU-1335-notes-de-la-demo.md` | 54 notes sur 101 bougent au recalcul ; écart médian de 1,56 point ; la paire 50/60 est à part ; rien n'a été écrit dans le pack |
| #286 | `RECOMPTE-286-emojis-1.270.md` | 86 emojis en couleur ; 9 décisions en suspens |
| #329 | `COMPARAISON-329-format-de-partage.md` | la revue du 10 juin a eu lieu et le code s'y conforme ; une production partagée perd 8 champs |
| #1146 | `INVENTAIRE-1146-suites-d-etapes.md` et `captures-1146/` | 8 écrans déjà sur le modèle, 5 qui ne le sont pas, 2 maquettes |
| #1239 | `MAQUETTE-1239-en-tete-compacte.md` et `captures-1239/` | **aujourd'hui, rien ne colle** (`overflow-x: hidden`) ; la maquette passe à 156 px sur ordinateur et à 140 px sur iPhone |
| #1259 | `PLAN-1259-depister-quand-les-criteres-varient.md` | un critère porte des cibles (objectif de la carte ou élément du devis) ; le stock n'est pas touché |

## Trouvailles (inscrire et continuer, rien n'est inscrit au BACKLOG)

- **En-tête** : la bande du haut ne reste pas collée, parce que `overflow-x: hidden` sur `html` et `body` (index.html:232 et :244) rend `body` défilable. Remplacer `hidden` par `clip` règle le problème. Mesuré sous Chromium ; probable sous Safari.
- **Assistant de pratique** : le compteur affiche « Étape 1/1 » puis « Étape 2/2 ».
- **Assistant de pratique** : une chaîne d'étapes complète ne tient pas dans la fenêtre de l'assistant, qui fait 540 px.
- **Partage** : une production partagée perd `champsPersonnalises`, `ordreBlocs` et 6 autres champs (partage-schemas.js:600-631).

## Ce qui attend Grégoire, une question par ligne

1. Les 46 lignes de la page « Textes à valider » : à accepter, corriger ou refuser une à une.
2. #484 : fermer la fiche comme réglée par la refonte du 4 déc. ?
3. #1335 : écrire les 54 notes recalculées dans le pack de démo, ou le laisser tel quel ?
4. #1335 : la paire 50/60 de Vigogne Fière (A1 et A3), corriger à 48,75 ou garder ?
5. #286 : les 9 décisions en suspens du recompte.
6. #329 : fermer la fiche comme périmée, et ouvrir une fiche pour les 8 champs perdus par une production partagée ?
7. #1146 : quels écrans passent à la barre de convergence (Préparer, l'assistant, la vue simple) ?
8. #1239 : corriger d'abord `hidden` en `clip`, pour que la bande du haut colle comme prévu ?
9. #1239 : sur iPhone, coller aussi la bande du groupe (140 px) ou seulement la navigation (environ 88 px) ?
10. #1259 : la cible d'un critère, l'élément du devis, l'objectif de la carte, ou les deux ?
11. #1259 : un critère qui vise deux objectifs compte-t-il à part égale ?
12. #1259 : les défis nomment-ils l'objectif ou le critère ?
