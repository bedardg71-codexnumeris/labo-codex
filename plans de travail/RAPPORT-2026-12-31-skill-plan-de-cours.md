# RAPPORT — 31 décembre 2026 — Le skill « conformité du plan de cours » dans Skills IA (brouillon)

Demande de Grégoire (31 déc., 11 h 08, invitation validée à 13 h 05), pour la 1.319. Ni fusion, ni mise en ligne approuvées.
Branche `lot/skill-plan-de-cours` : elle contient la PR 418 (donc 416 et 417) et la PR 412 (donc 411 et 415).

## Ce qui est fait

- Conception › Skills IA offre le skill, version 3, dans une section neuve « Plan de cours ». Le texte est celui remis, octet pour octet.
- Sa fiche porte « À l'essai » et l'invitation validée, mot pour mot. Une copie gardée par l'enseignant·e ne porte ni l'une ni l'autre.
- La section n'a de zone dans aucune page : la case « Offrir dans la section » et l'étoile n'y paraissent pas.
- L'Aide (« Préparer ton matériel avec une IA ») le nomme.
- La vérification des textes finaux connaît un état « à l'essai » : la phrase de Grégoire est au registre, et déclarer le texte final le retire.

## La place des six autres skills

`node scripts/skills-finaux.mjs --poser <fichier.md> <section> "<date de l'accord>"` range un texte final, note l'accord et aligne
Luciole. Il refuse une ébauche. Un skill renommé garde ses anciens noms au registre : la case et l'étoile réglées avant le suivent.
Répété sur une copie jetable avec les six textes du 31 déc. (« (ébauche) » retiré pour l'essai) : les bancs des skills et de la carte passent.
Aucun des six n'est posé ici.

## À confirmer

1. Le haut du texte dit encore « (ébauche) » : le garder ou non revient à Grégoire.
2. Mots neufs : « Plan de cours », les lignes Reçoit / Remet / S'importe dans, « À l'essai », le paragraphe de l'Aide.
3. « un par maillon de la chaîne » devient « un par section » dans la fenêtre de la bibliothèque.

## Vérifié, et pas vérifié

- Vitest complet, puis les bancs touchés après les dernières retouches de bancs ; Chromium, la bibliothèque IA. Rouge connu, dû à Chromium : une cible de 43,9999 px.
- PAS éprouvés : Safari, l'iPad.
