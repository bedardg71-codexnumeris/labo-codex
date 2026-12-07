# Orthopédagogie, lot 3 : les textes de la navigation et du menu (7 déc. 2026)

**Tous ces textes sont PROPOSÉS.** Ils sont posés dans le code pour que tu les lises sur l'aperçu, à leur place. Seul·e
l'intervenant·e les lit : aucun ne s'imprime, aucun ne va à un·e élève. Corrige par le numéro (« 182 : … »).

La numérotation suit celle des lots 1 et 2 (dernier numéro employé : 175). Le numéro est en commentaire à droite de
chaque texte dans le code.

## Changés

2. Nom du second onglet (provisoire, gardé en un seul point : `NOM_REGLAGES`, `js/orthopedagogie/vue-orthopedagogie.js`)
   - avant : « Processus et échelle »
   - après : « Réglages du service »
17. Aucun processus
   - avant : « Aucun processus pour l'instant. Ajoute-les sous « Processus et échelle ». »
   - après : « Aucun processus pour l'instant. Ajoute-les sous « Réglages du service », à « Processus ». »

## Neufs

`js/orthopedagogie/dossiers-service.js` (`MOTIFS`) :

176. « Aucune intervention de ce service ne porte ce nom. »
177. « Une autre intervention du service porte déjà ce nom : garde-les distinctes, choisis un autre nom. »

`js/orthopedagogie/vue-orthopedagogie.js` (`MOTS`) :

178. « Navigation de la vue » (lu par le lecteur d'écran seulement, nom de la rangée du haut)
179. « Processus » (seconde rangée)
180. « Échelle » (seconde rangée)
181. « Interventions » (seconde rangée)
182. « Les interventions déjà employées dans ce service, une fois chacune. Tu y corriges un nom. Rien ne s'efface ici. »
183. « Aucune intervention pour l'instant. Tu en ajoutes une dans le dossier d'un·e élève. »
184. « 1 intervention, 1 dossier » / « 3 interventions, 2 dossiers »
185. « Corriger le nom »
186. « Nouveau nom pour « … » »
187. « Le nom change dans chaque dossier où il paraît, épisodes fermés compris. Le besoin, les dates et les séances ne changent pas. »
188. « Enregistrer le nom »
189. « Nom corrigé dans 1 intervention. » / « Nom corrigé dans 3 interventions. »

`js/orthopedagogie/hote-orthopedagogie.js` :

190. « ‹ Revenir à ta vue d'orthopédagogie » (en haut de l'Aide ouverte depuis la vue ; le nom de la vue vient du point
     unique `js/mots-nature.js`)

`js/orthopedagogie/parcours-orthopedagogie.js` :

191. « Un parcours te guide pas à pas, de la création de ton service jusqu'à la relecture d'un dossier. » (sa carte dans
     le panneau « Assistance », dans la vue)

## Retirés

- 75 de la vue (« Vue étendue », le bouton à droite des onglets) : la vue étendue n'est plus qu'au bas du menu. Le 75
  de l'hôte (la ligne du menu) reste.
- « Parcours guidé » et son sous-titre, ligne du menu de droite : le parcours s'ouvre maintenant par « Assistance ».

## Bulles du parcours « Ouvrir ton service d'orthopédagogie »

Voir le rapport (`RAPPORT-2026-12-07-ortho-navigation-et-menu.md`, section 3), chaque bulle marquée
`MOT PROPOSÉ 2026-12-07`.
