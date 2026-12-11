# Lot L2, bancs et tests (nuit du 9 au 10 déc. 2026, puis matin du 10)

Branche `lot/L2-bancs-et-tests-2026-12-09`, partie de `3e79f2d5` (sommet de la 1.270 au départ du plan). Pas de fusion, rien au changelog, Mac non sollicité. Preuves : Vitest et Chromium du conteneur. Session mise en pause à 21 h 03 le 9 (Toronto), à la demande de Grégoire, puis reprise le 10 à 7 h 37.

## Les neuf fiches

| Fiche | Issue | Preuve |
|---|---|---|
| #1268 | Corrigée (banc) | Le harnais ne fait plus de 0 % une assiduité inconnue ; l'essai à 0 % vérifie l'alerte. Break-test rouge. |
| #1255 | Corrigée (banc) | Deux causes : la mesure pendant le glissement, puis `innerWidth` mangé par la barre de 10 px sous Chromium. 5 sur 5 ; deux break-tests rouges. |
| #1301 | 8 des 9 levées (banc) | codex-1012 : fichier posé en octets (8 sur 8). import-cartouche-654 : le refus d'icône de Chromium reconnu par son adresse (4 sur 4). Le 9e (`lot-j0-bis` « réel ») juge `navigator.share`, absent de Chromium sous Linux : rouge par nature, laissé. |
| #1267 | Jouée (banc) | Le refus « service » est lu au panneau ; break-test rouge sans la garde `surService()`. |
| #1348 | Close par la mesure | Banc rattrapé le 6 déc. ; 4 verts sur 4. |
| #1302 | Close par la mesure | 0 erreur non gérée en deux passes complètes (14 014 essais). Cause de la disparition non cherchée. |
| #1285 | Close par la mesure | Flèche de l'étape 1 posée en paysage, 7 sur 7 (sonde non gardée). |
| #1111 | Codée, commit à part | Vitest 5.1.2 et esbuild 0.28.2 : 14 014 verts. Node 22 exigé : workflow passé à 22. |
| #480 | À Grégoire | Le corpus est la source fictive du Comparateur : le poids de la terminale est un choix de pédagogie. |

Aucun code de l'application n'est changé : seulement des bancs, `tests/package*.json`, le workflow et le backlog.

## Inférences et limites

- Tout est prouvé sous Chromium, pas sous WebKit. Les changements de banc de #1255 et #1301 sont écrits pour ne rien changer sous WebKit (repère fixé à `right: 0`, octets au lieu d'un chemin, motif limité à Chromium), mais c'est inféré : le verdict du Mac le dira.
- #1301 (a) : la cause (le nom du dossier de l'essai, avec « » et accents) est supposée, non prouvée ; le correctif l'évite sans la démontrer.

## Ce qui attend Grégoire

- #1111 : quelle version de Node donne `node -v` sur le Mac ? Le commit de Vitest 5 ne se fusionne que si elle est ≥ 22.12 (sinon le crochet de pré-envoi casse).
- #480 : quel poids donner à la terminale du corpus fictif du Comparateur ?
