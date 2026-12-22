# Relevé par cible : les mots affichés (22 déc. 2026)

Les mots que lit l’élève (R1 à R16) sont approuvés par Grégoire, 22 déc. 2026, 15 h 11 (Toronto) ; « atteint ou dépassé » (R6) lui est montré de nouveau avant le verdict. Les mots que lit l’enseignant·e partent tels quels (PROTOCOLE, règle 13). Chaque ligne dit où le mot vit dans le code.

## Ce que l'élève lit (le relevé, `js/pratiques/releve-cibles.js`, `MOTS`)

| N° | Où | Texte |
|---|---|---|
| R1 | Titre | Relevé de tes cibles |
| R2 | Introduction | Voici où tu en es pour chaque cible du cours. Ce relevé ne donne pas de note : il dit le niveau que je retiens pour chaque cible à ce jour. |
| R3 | Libellé du niveau | Niveau retenu |
| R4 | Cible sans donnée | Niveau retenu : aucun pour l’instant (cible pas encore évaluée). Cibles jumelées : Pas encore évaluée |
| R5 | Un seul résultat (cibles 3 et 4) | À confirmer. Tu as un seul résultat (D · En développement) : il m'en faut un deuxième pour retenir un niveau. |
| R6 | Règle des cibles 3 et 4 | Je retiens le plus haut niveau que tu as atteint ou dépassé au moins deux fois. Par exemple, si tu obtiens D, puis M, je retiens D. Si tu obtiens M une deuxième fois, je retiens M. |
| R7 | Un seul résultat, confirmé par l'enseignant·e | Tu as un seul résultat pour cette cible : j'ai décidé de le retenir. |
| R8 | Règle « meilleur » | Je retiens ton meilleur niveau. |
| R9 | Règle « récent » | Je retiens ton niveau le plus récent. |
| R10 | Cibles jumelées, les deux libellés | Pendant le trimestre · À l'évaluation finale |
| R11 | Cibles jumelées, règle | Si ton niveau à l'évaluation finale est plus haut que celui du trimestre, il le remplace. L'inverse n'arrive jamais. |
| R12 | Finale plus haute | Ton niveau à l'évaluation finale est plus haut : c'est lui que je retiens. |
| R13 | Occasions | Occasions passées · Aucune pour l'instant. · Occasions à venir · Aucune n'est prévue pour l'instant. · date à venir |
| R14 | Origine d'un résultat sans production | Observation en classe · Conversation |
| R15 | Commentaires | Commentaire · Un mot de ton enseignant·e |
| R16 | Aucune cible | Ce cours n'a pas encore de cible. |

## Ce que l'enseignant·e lit autour du relevé (même fichier)

| N° | Où | Texte |
|---|---|---|
| R17 | Bouton du profil | Relevé de l'élève |
| R18 | Bouton du tableau des cibles | Relevés du groupe |
| R19 | Aide de la fenêtre | Voici ce que l'élève lira. Le relevé ne contient ni note, ni pourcentage, ni donnée du groupe. |
| R20 | Champs | Un mot pour l'élève (facultatif) · Commentaire sur « … » (facultatif) · Un mot pour tout le groupe (facultatif) |
| R21 | Sort des commentaires | Tes commentaires partent avec le PDF : ils ne sont pas gardés dans Luciole. |
| R22 | Boutons | Télécharger le PDF · Télécharger les relevés (.zip) · Fermer |
| R23 | Fenêtre du groupe | Un PDF par élève (n), réunis dans un fichier .zip. Chaque relevé ne contient que les données de son élève. · Pour écrire un commentaire propre à un·e élève, ouvre son relevé depuis son profil. |
| R24 | Production sans cible cochée | Cette production ne vise aucune cible : elle n'apparaît dans aucun relevé (…). Coche les cibles visées dans la fiche de la production. |
| R25 | États | Préparation des relevés… · n relevés téléchargés. · Ce groupe n'a aucun·e élève. |
| R27 | Avis du mode anonymisé (les deux fenêtres) | Le mode anonymisé est actif : les PDF porteront les noms d'emprunt, pas les vrais noms. |
| R26 | Refus | Le relevé ne peut pas être produit : la pratique de ce groupe n'est pas « Par standards », ou ses cibles sont introuvables. · Le PDF ne peut pas être produit sur cet appareil pour l'instant. Recharge la page et réessaie. |

## Réglages d'une cible (`js/pratiques/editeur-cibles.js`, `js/pratiques/ensembles-cibles.js`)

| N° | Où | Texte |
|---|---|---|
| E1 | Liste « Niveau retenu » | Comme la pratique · Le meilleur niveau · Le niveau le plus récent · Le deuxième meilleur niveau |
| E2 | Aide | Le plus haut niveau atteint ou dépassé au moins deux fois. Avec un seul résultat, la cible est « À confirmer ». |
| E3 | Liste « Évaluation finale de » | Aucune cible, puis les autres cibles |
| E4 | Aide | Si le niveau de la finale est plus haut, il remplace celui de la cible choisie. Jamais l'inverse. |
| E5 | Fiche de l'ensemble | Niveau retenu : le deuxième meilleur · Évaluation finale de « … » |
| E6 | Refus | « A » ne peut pas être l'évaluation finale de « B » : « B » est déjà l'évaluation finale d'une autre cible. · « B » a deux évaluations finales, « A » et « C » : garde-en une seule. |
| E7 | Question avant d'enregistrer (`js/pratiques/note-cibles.js`) | Changer le réglage d'une cible change des notes. Avec ces réglages, la note de n étudiant·es change. (Changer les réglages · Garder les réglages actuels) |
| E8 | Vue simple et légende du tableau, quand une cible a son propre réglage | Exception : 2 cibles ont leur propre réglage (niveau retenu ou évaluation finale). Il se lit dans les cibles de la pratique. |

## Tableau des cibles et profil (`js/tableau-cibles.js`, `js/profil-cibles.js`, `js/pratiques/note-cibles.js`)

| N° | Où | Texte |
|---|---|---|
| T1 | Case | À confirmer |
| T2 | Fenêtre de la case | À confirmer : un seul résultat, D (le …). Aucun niveau n'est retenu tant qu'un deuxième résultat ne l'a pas confirmé. |
| T3 | Aide | À la fin du trimestre, s'il n'y a toujours qu'un seul résultat, c'est toi qui décides : confirme ce niveau, ou laisse la cible à confirmer. |
| T4 | Boutons | Confirmer ce niveau · Retirer la confirmation |
| T5 | Après confirmation | Tu as confirmé ce niveau le … : la cible n'a qu'un seul résultat. |
| T6 | Niveau plus haut obtenu une fois | Un niveau plus élevé, M (le …), a été obtenu une seule fois : le niveau retenu est le plus haut niveau atteint ou dépassé au moins deux fois. |
| T7 | Finale qui remplace | Ce niveau vient de l'évaluation finale (« … ») : il est plus haut que celui du trimestre (D) et le remplace. |
| T8 | Cible finale | Évaluation finale de « … » : si ce niveau est plus haut que celui du trimestre, il le remplace. |
| T9 | Légende | « À confirmer » : la cible n'a qu'un seul résultat ; aucun niveau n'est retenu, et la note attend. |
| T10 | Annonces | Niveau confirmé. · Confirmation retirée. |
| T11 | Profil, carte de la note | Cibles à confirmer (un seul résultat) · Aucun niveau n'est retenu pour ces cibles tant qu'un deuxième résultat ne l'a pas confirmé. Tu peux confirmer leur niveau au tableau des cibles. |
| T12 | Motif de la note absente | Pas encore de note : la cible « … » n'a qu'un seul résultat. Confirme ce niveau dans la case de la cible, ou inscris un deuxième résultat. |
