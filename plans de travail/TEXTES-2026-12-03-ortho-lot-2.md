# Orthopédagogie, lot 2 : les textes neufs (3 déc. 2026)

**Tous ces textes sont PROPOSÉS**, numérotés à la suite des 104 du lot 1 (`TEXTES-2026-12-02-ortho-lot-1.md`). Ils sont
posés dans le code pour que tu les lises sur l'aperçu, à leur place. Seul·e l'intervenant·e les lit. Corrige par le numéro.

Tes mots, employés tels quels : « dossier », « épisode de service », « intervention », « séance », « processus »,
« besoin ». « Intervention » et « besoin » paraissent maintenant à l'écran. Jamais « leçon », « rencontre » (pour
l'unité), « séquence » ni « juger ». « Orthopédagogie » et « orthopédagogue » ne sont écrits nulle part dans ce lot.

Où ils vivent : `js/orthopedagogie/vue-orthopedagogie.js` (`MOTS`, textes 105 à 159, le numéro est en commentaire à
droite de chaque texte) et `js/orthopedagogie/dossiers-service.js` (`MOTIFS`, 160 à 171).

Quatre points où j'ai hésité :
- **113, « Ne rien changer »** : le second bouton des formulaires d'épisode et d'intervention. Les formulaires du lot 1
  gardent « Fermer sans inscrire » (texte 38) : ici, « fermer » aurait prêté à confusion avec « Fermer l'épisode ».
- **127 et 128** : le même titre dit « Séances » quand l'épisode n'a aucune intervention, « Séances sans intervention »
  dès qu'il en a une.
- **134, « Déjà employées dans ce service »** : c'est la banque. Le mot « banque » ne paraît pas à l'écran.
- **159, « DA provisoire »** : je montre le mot, pas le numéro (voir le rapport, § 3).

## Textes du lot 1 retirés par ce lot

La relecture par épisode remplace le journal à plat du lot 1. Cinq textes n'ont plus de place et sont retirés du code
(leurs numéros ne sont pas repris) :

- **12**, « Épisode de service en cours depuis le … » : remplacé par 105 et 106.
- **13**, « Aucun épisode de service en cours. » : remplacé par 107.
- **27**, « Séances et observations » : remplacé par les titres 127 à 130.
- **28**, « Rien d'inscrit pour l'instant. » : remplacé par 126.
- **30**, « Observation du …, sans séance » : remplacé par 129 (chaque observation y porte sa date).

Un texte du lot 1 change de place sans changer de mots : **45**, « Aucun niveau, une simple remarque », n'est plus le
départ du menu « Niveau ». Il en est la dernière option, et se choisit exprès.

## Les textes neufs

### L’épisode de service

105. Épisode de service en cours
106. Depuis le 3 décembre 2026.  
    *la date ou le nom varie*
107. Aucun épisode de service en cours  
    *le titre du bloc, quand aucun épisode n’est en cours*
108. Ouvre un nouvel épisode quand le service reprend. Les épisodes fermés restent lisibles plus bas.
109. Fermer l'épisode
110. Fermer l'épisode de service
111. Date de fin
112. Rien ne s'efface. L'épisode reste au dossier, replié, et tu pourras le rouvrir.
113. Ne rien changer  
    *le second bouton des formulaires d’épisode et d’intervention*
114. Ouvrir un nouvel épisode
115. Nouvel épisode de service
116. Date de début
117. Ouvrir l'épisode
118. Rouvrir l'épisode fermé le 3 décembre 2026  
    *la date ou le nom varie ; offert seulement quand aucun épisode n’est en cours ; défait la dernière fermeture*
119. Épisodes fermés
120. Épisode de service du 10 novembre 2026 au 3 décembre 2026  
    *la date ou le nom varie*
121. Aucun épisode de service n'est en cours. Inscrire cette séance en ouvrira un, à la date d'aujourd'hui.  
    *dans « Nouvelle séance », quand aucun épisode n’est en cours*
122. Séance inscrite. Un épisode de service s'est ouvert aujourd'hui.
123. Épisode fermé. Il reste au dossier, sous « Épisodes fermés ».
124. Épisode rouvert.
125. Épisode ouvert.
126. Rien d'inscrit dans cet épisode pour l'instant.
127. Séances  
    *le titre des séances d’un épisode qui n’a aucune intervention*
128. Séances sans intervention  
    *le même titre, quand l’épisode a au moins une intervention*
129. Observations sans séance

### L’intervention et le rattachement d’une séance

130. Interventions
131. Ajouter une intervention
132. Nouvelle intervention
133. Nom de l'intervention
134. Déjà employées dans ce service  
    *au-dessus des noms offerts en suggestion ; absent tant qu’aucune intervention n’existe dans le service*
135. Besoin auquel elle répond
136. Date de fin (facultative)
137. Ajouter l'intervention
138. Besoin  
    *devant le besoin, dans une intervention relue*
139. Depuis le 3 décembre 2026  
    *la date ou le nom varie*
140. Du 10 novembre 2026 au 3 décembre 2026  
    *la date ou le nom varie*
141. Terminée
142. Terminer l'intervention
143. Terminer « Atelier de relecture guidée (fictif) »  
    *la date ou le nom varie*
144. Rien ne s'efface. L'intervention et ses séances restent au dossier, et tu pourras la reprendre.
145. Terminer
146. Reprendre l'intervention
147. Aucune séance rattachée pour l'instant.
148. Intervention
149. Aucune intervention
150. Intervention de la séance du 3 décembre 2026  
    *la date ou le nom varie ; lu par un lecteur d’écran sur le menu d’une séance déjà inscrite ; ne se voit pas*
151. Atelier de relecture guidée (fictif) (terminée)  
    *la date ou le nom varie ; une intervention terminée, dans le menu d’une séance*
152. Intervention ajoutée.
153. Intervention terminée. Elle reste au dossier.
154. Intervention reprise.
155. Séance rattachée à « Atelier de relecture guidée (fictif) ».  
    *la date ou le nom varie*
156. Séance détachée de son intervention.

### Les retouches de l’essai du 2 déc.

157. Choisis…  
    *le départ du menu « Niveau » : aucun choix*
158. Choisis un niveau, ou « Aucun niveau, une simple remarque ».  
    *le refus, quand on inscrit sans avoir choisi*
159. DA provisoire  
    *à la place du numéro, dans la tête du dossier*

### Les refus (`js/orthopedagogie/dossiers-service.js`)

160. Cet épisode de service est introuvable.
161. Cet épisode de service est déjà fermé.
162. Cet épisode de service n'est pas fermé.
163. Un épisode de service est déjà en cours : ferme-le d'abord.
164. La date de fin ne peut pas précéder la date de début.
165. Une séance de cet épisode est datée du 10 décembre 2026 : choisis une date de fin égale ou plus tardive.  
    *la date varie*
166. Donne un nom à l'intervention.
167. Écris le besoin auquel cette intervention répond.
168. Cette intervention est introuvable.
169. Cette intervention appartient à un autre épisode de service que la séance.
170. Cette intervention est déjà terminée.
171. Cette intervention n'est pas terminée.

## Amendement du 2 déc. : l'entrée par le menu ☰ (`js/orthopedagogie/hote-orthopedagogie.js`)

172. Crée ton service d’orthopédagogie  
    *ton texte : le sous-titre de la ligne « Vue d’orthopédagogie » du menu ☰ tant qu'aucun service n'existe. « service d’orthopédagogie » vient du point unique. Avec un service : le texte 78, « Tes dossiers et tes séances »*
173. Revenir sans créer  
    *le bouton en haut des trois questions, quand le menu y a mené : il ramène à l'accueil de la vue où l'on était*
174. Choisis ton service  
    *le titre de l'écran qui liste les services, quand le trimestre en a plusieurs et qu'aucun n'est actif. Chaque ligne porte le bouton du texte 82, « Ouvrir la vue d’orthopédagogie »*
175. Revenir  
    *le bouton en haut de cet écran-là*

Le titre des trois questions ouvertes par le menu est le texte 77, « Vue d’orthopédagogie ». Leurs textes à elles sont ceux de `js/rencontres.js`, inchangés (« Pour tenir tes rencontres ici, l'application a besoin de trois choses… »).

Un texte hors de la vue change avec le rapport « Signaler » : la bulle du bouton (`js/accompagnement-contenu-hover.js`) dit « tes 100 dernières actions » à la place de « tes 20 dernières actions ». Sa dernière phrase, « Une action garde le début du texte cliqué », est fausse depuis le 22 oct. (#1075) : je ne l'ai pas touchée, elle est à toi.

## Retouches D du 2 déc.

176. Pour ouvrir tes dossiers, l'application a besoin de trois choses. Elle crée ensuite ton service d’orthopédagogie.  
    *texte de Cowork : la première phrase des trois questions, quand on y arrive par la ligne « Vue d’orthopédagogie » du menu (`js/rencontres.js`). Par Suivi ou par la carte de l'accueil, la phrase d'avant reste : « Pour tenir tes rencontres ici, l'application a besoin de trois choses. Elle crée ensuite ton service d’orthopédagogie, visible dans Cadre, tel quel. » La phrase sous « 3. Tes élèves » n'est pas touchée*
