# Cadrage : la bibliothèque de prompts et de skills

Fil « Constituer une bibliothèque de prompts et de skills » (Opus), du 16 au 20 déc. 2026. Reprend le plan du 13 nov. 2026 (projet à moyen terme, rangé le 15 nov.). **Rien n'est codé.** Version visée : non fixée (« une prochaine version », Grégoire, 20 déc.).

Mesures faites sur `main` (ea5cae4 le 16 déc., 67cbc6ff5 le 20 déc.), en lecture seule.

## 1. Ce qui existe déjà

Trois fichiers remis à une IA externe (inventaire complet : `/mnt/project-files/bibliotheque-skills/INVENTAIRE-2026-12-16.md`) :

| Bouton | Où | Contenu | Retour |
|---|---|---|---|
| « Télécharger le prompt » | Cartouches | .md : consignes + une ligne par critère × niveau (`composerModeleCartouche`, cartouches.js) | Import d'un fichier .txt/.md |
| « Télécharger le prompt… » | Alignement › Actions | .md : consignes validées le 27 sept. + la carte (`CONSIGNES_MODELE`, planification-export.js ; texte vérifié octet pour octet par un test) | Aucun (aller simple) |
| « Copier le prompt pour IA » | Bilan réflexif › Importer un questionnaire | Texte fixe à compléter (`PROMPT_IA_BILAN`) | Collage du questionnaire |

Aucun ne fait sortir de données d'élèves. Les deux premiers font sortir du matériel de cours.

Autres faits utiles :
- Conception a sept sous-onglets (`js/config.js`, `configurationsOnglets`, zone protégée) : Mon matériel, Alignement, Productions, Grilles, Échelles, Cartouches, Pratiques. Les bibliothèques d'objets sont des fenêtres à deux colonnes (`BibliothequeUI.creerFenetreDeuxColonnes`).
- Aucun import texte des cibles : l'éditeur (`js/pratiques/editeur-cibles.js`) a un champ par cible, chaque cible porte un id permanent.
- « Mon matériel » ne devine rien : l'enseignant·e étiquette à la main (`materiel-dissection.js`). `devis-lecture.js` lit un devis collé par repères.
- Le partage entre collègues existe pour cinq types (`.lcz` signé : grille, échelle, cartouche, production, pratique) ; pas pour un prompt.

## 2. Décisions de Grégoire

**Le principe.** Modèle de l'aller simple : l'app remet un texte, l'IA est externe, l'enseignant·e décide. Aucune IA dans l'application.

**Les prompts (16 déc.)**
1. Un prompt par section, **généré dans la page** où l'on travaille (production, grille, échelle, cartouche).
2. **Retour par copier-coller** de texte, y compris à terme pour la cartouche. La réponse de l'IA arrive étiquetée par le format imposé ; l'app la lit sans dissection et montre l'**avant/après** avant de remplacer.
3. Chaque prompt a **deux parties** : celle de l'enseignant·e (consignes pédagogiques, modifiable, échangeable, texte pur sans données) et celle de Luciole (données de la page + format de retour, verrouillée, ajoutée au clic).
4. **Plusieurs versions** par section, choisies au clic ; la version par défaut est présélectionnée.
5. La bibliothèque vit dans **Conception** (pas dans le Labo, qui regroupe les outils d'observation).
6. Les trois prompts existants y entrent : cartouche et bilan réflexif modifiables ; la carte d'alignement garde sa version du 27 sept. **verrouillée**, copies modifiables.
7. **Prompt des consignes de production** (premier prompt neuf) : part d'une production existante ; minimum requis = titre, objectif (que l'IA peut améliorer) et tâche générale (que l'IA séquence et détaille) ; bouton **grisé** avec ce qui manque si l'un est vide ; l'IA dit en une ligne ce qu'elle change à l'objectif.
8. Candidats suivants, par difficulté estimée (non mesurée) : échelle, grille (trois types de critères), pratique de notation.

**Les skills (16-17 déc.)**
9. Un skill est une démarche en conversation (l'IA questionne, propose, conseille ; l'enseignant·e tranche). Un skill peut finir par un prompt : un résumé au format de Luciole, à coller dans l'app.
10. Cinq principes : non-délégation selon le niveau choisi ; une question à la fois, avec reformulation ; seulement les documents fournis (jamais de mémoire) ; trois registres (exigé avec source, conseillé, ton choix) ; l'enseignant·e tranche (désaccord dit une fois).
11. **Niveau de collaboration** déclaré au début, comme on l'exige des élèves. Une simple question décrit quatre conduites (A idées seulement, B brouillon à partir de ses idées, C parties à assembler, D texte à réviser) ; l'enseignant·e fait la correspondance avec l'échelle de son collège. Conduite décrite en modes de Mollick (humain, centaure, cyborg, conjureur). Niveau « copier-coller » refusé avec ses raisons (hypothèse de travail, non contredite).
12. **Premier skill** : accompagner la configuration d'une pratique de notation. Il travaille **en amont** (quoi évaluer et pourquoi : cibles depuis le devis, critères, alignement, conformité, famille recommandée) ; l'assistant de pratique de l'app reste **en aval** (comment calculer).
13. Deux temps : essayer le skill sans rien coder, puis coder le retour par collage si l'essai est concluant. Version 1 du skill enregistrée dans le compte de Grégoire le 20 déc. (« accompagner-pratique-de-notation ») ; essai « avance bien » (20 déc.).

## 3. Ce qui serait à coder, en lots (proposition, non tranchée)

- **Lot 1, la bibliothèque** : un emplacement « Prompts » dans Conception ; une fiche par prompt ou skill (à quoi il sert, ce qu'il fait sortir, versions) ; le texte modifiable de la partie de l'enseignant·e ; la version par défaut ; le skill de pratique comme première fiche téléchargeable (procédure sans données).
- **Lot 2, le prompt des consignes** : bouton dans Productions, menu des versions, minimum requis, collage avec avant/après.
- **Lot 3, le retour du skill de pratique** : coller le résumé final ; créer les cibles et les critères qu'il porte, après relecture. Format à fixer d'après un vrai résumé produit pendant l'essai.
- **Lot 4, la reprise des trois prompts existants** dans la bibliothèque.

## 4. Questions ouvertes

1. **Emplacement exact** : un huitième sous-onglet « Prompts » de Conception (zone protégée : `configurationsOnglets`, autorisation de Grégoire requise), ou une fenêtre de bibliothèque ouverte depuis chaque page ?
2. **Échange entre collègues** : un nouveau type dans le partage `.lcz`, ou un simple texte à copier ? Un prompt reçu se lit en entier avant d'être accepté (risque des consignes cachées dans le texte, relevé le 13 nov.).
3. **Le format du résumé du skill** : attendre le résumé réel de l'essai de Grégoire.
4. **Les skills d'analyse de données** : toujours en attente (règle du 11 nov. hors écran non tranchée).
5. **L'accès des utilisateurs à une IA qui lit les skills** : non vérifié (forfaits, plateformes). Un skill peut aussi se coller comme un long prompt.
6. **Le skill du plan de cours** (conformité au devis, à la PIEA, à la politique départementale) : second skill évoqué, pas commencé.

## 5. Ajouts du 21 déc. 2026

- **Bouton du skill de pratique** : consigne `CONSIGNE-2026-12-21-bouton-skill-pratique.md`, codé en PR n° 186 (brouillon) ; import du .zip dans Claude vérifié par Grégoire. Ajout décidé à 15 h 27 : le skill est AUSSI offert dans la vue simple (écran Pratique de notation), en plus de l'accueil de Pratiques en vue complète.
- **Emplacements** (Grégoire, 15 h 27) : le skill de pratique en vue simple ; les autres skills à leurs endroits de la vue complète ; le tout centralisé dans une « bibliothèque IA » unique, dans un onglet de Conception (règle la question 1 ; autorisation de toucher `configurationsOnglets`).
- **Chaîne de skills** (15 h 24) : Pratique → Échelle → Grille → Cartouche. Chaque maillon lit le résumé du précédent et finit par son propre résumé au format de Luciole ; on peut entrer à n'importe quel maillon. Rien en dur (aucune échelle supposée).
- **Maillon Échelle, périmètre accepté** (15 h 27) : reprendre codes et seuils du résumé de la pratique ; description générale de chaque niveau (prose lue par l'élève) ; plages et valeurs ponctuelles, vérifiées contre la note de passage de la PIEA ; palier SOLO facultatif. (Une échelle de Luciole : code, nom, description, niveauSOLO, min, max, valeurCalcul, couleur ; seuilSuffisance, seuilMaitrise.)
- **Maillon Grille** : reçoit les descripteurs par critère et par niveau (ceux de l'essai : D et M décrits, I et E « à décider »), dans `criteres[].descripteurs`.
- **Maillon Cartouche** : adapter le skill de compte « cartouches-retroaction-seuils » pour qu'il lise le résumé et suive les cinq principes.
- La conception des maillons se poursuit dans un fil à part (demande de Grégoire, 15 h 30).
