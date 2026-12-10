# Orthopédagogie, lot 4 : les textes de la grille de codes et du relevé d'une copie (10 déc. 2026)

**Tous ces textes sont PROPOSÉS.** Ils sont posés dans le code pour que tu les lises à leur place, sur une branche non
fusionnée. Seul·e l'intervenant·e les lit : aucun ne s'imprime, aucun ne va à un·e élève. Corrige par le numéro
(« 242 : … »).

La numérotation part de 201 (le dernier numéro employé dans les lots précédents est 190 ; un écart évite de croiser une
autre branche). Le numéro est en commentaire à droite de chaque texte dans le code.

## Les refus (`js/orthopedagogie/dossiers-service.js`, `MOTIFS`)

201. « Chaque code a besoin de ses lettres et d'un nom. »
202. « Le code « ABCDE » est trop long : 4 caractères au plus. »
203. « Le code « A B » contient une espace : écris-le d'un seul tenant. »
204. « Deux codes s'écrivent « ACC » : chaque code doit être unique. »
205. « Le code « ACC » est déjà compté dans une copie : tu peux changer son nom ou sa famille, pas le retirer ni changer ses lettres. »
206. « Le seuil s'écrit en mots : un nombre entier, de 1 à 1000. »
207. « Ta grille de codes est vide : monte-la d'abord, à l'écran « Codes ». »
208. « Écris le nombre de mots de la copie : un nombre entier, 1 ou plus. »
209. « Le compte du code « ACC » doit être un nombre entier, 0 ou plus. »
210. « Un des codes comptés n'est plus dans ta grille : ferme le relevé et rouvre-le. »
211. « Ce relevé est introuvable. »
212. « Ce relevé est déjà annulé. »

## L'écran « Codes » (`js/orthopedagogie/vue-orthopedagogie.js`, `MOTS`)

213. « Codes » (seconde rangée, sous « Réglages du service », entre « Échelle » et « Interventions »)
214. « Grille de codes » (titre)
215. « Les codes que tu poses sur une copie, chacun avec son nom. La famille est facultative : elle regroupe des codes dans le diagnostic. Aucun code ne devient une note. »
216. « Aucun code pour l'instant. Ajoute le premier. »
217. « Code »
218. « Nom »
219. « Famille (facultative) »
220. « Code 1 », « Code 2 »… (le rang de la ligne)
221. « Ajouter un code »
222. « Seuil du diagnostic »
223. et 224. « 1 erreur aux [30] mots » (le champ entre les deux)
225. « 30 mots d'office, comme à l'épreuve uniforme de français. Il se lit à côté du rapport de chaque copie. »
226. « Enregistrer la grille »
227. « Grille de codes enregistrée. »

## Le relevé, dans le dossier

228. « Copies relevées » (titre de la section, sous « Processus »)
229. « Aucune copie relevée pour l'instant. »
230. « Relever une copie » (bouton, dans la rangée des gestes de l'épisode)
231. « Relever les codes d'une copie » (titre du formulaire)
232. « Nombre de mots de la copie »
233. « Séance » (menu facultatif ; avec une séance, le relevé prend sa date)
234. « Aucune séance » (le choix d'office)
235. « Combien de fois chaque code » (le cadre des comptes)
236. « Remarque (facultative) »
237. « Enregistrer le relevé »
238. « Ta grille de codes est vide. Monte-la d'abord, puis reviens relever la copie. »
239. « Monter ma grille de codes » (mène à « Codes »)
240. « Copie relevée. »
241. « Relevé annulé. Il reste au dossier, barré. »

## Le diagnostic

242. « 1 erreur aux 45 mots » ; à 1 mot ou moins : « 1 erreur par mot ». **Arrondi à l'unité** (180 mots, 7 erreurs :
     25,7 → « 1 erreur aux 26 mots »).
243. « Aucune erreur sur 200 mots »
244. « Seuil : 1 erreur aux 30 mots »
245. « 450 mots, 10 erreurs » (« aucune erreur », « 1 erreur »)
246. « Par code » (titre du repli)
247. « Par famille »
248. « 3 fois », « 1 fois », « aucune »
249. « Rapport erreurs-mots » (le libellé devant le total)

## Ce qui ne bouge pas

Les textes 1 à 190 ne changent pas. Les menus du dossier gagnent un bouton (230) ; la seconde rangée de « Réglages du
service » gagne « Codes » (213).
