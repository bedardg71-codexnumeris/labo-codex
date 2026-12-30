# Rapport : tableau blanc, lot B2 (Sélection, Dupliquer, corbeille, Texte, Formes, Lignes, Tampons, Codes, Aide)

28 décembre 2026. Consigne : `/mnt/project-files/tableau-blanc/CONSIGNE-2026-12-28-lot-B.md`. Branche `lot/tableau-blanc-b2`, empilée sur `lot/tableau-blanc-b1` (PR 326). PR en brouillon ; rien n'est fusionné, aucune version n'est choisie.

Suite du rapport du lot B1 (`RAPPORT-2026-12-28-tableau-blanc-lot-B1.md`). Données fictives seulement.

## 1. Ce qui change

Sur un tableau vide, la barre est maintenant celle d'Annoter au complet, sauf le Polygone :

- **Formes et Lignes** : on glisse pour tracer rectangle, cercle, ligne, flèche, ondulé, pointillé. Les réglages de la barre (pointes, trait) valent comme dans Annoter.
- **Symboles et Codes** : un toucher pose le symbole ou le code choisi. Les palettes Codes et Tampons s'ouvrent par les trois boutons de la barre du haut.
- **Tampons** : un toucher pose le tampon choisi, à la taille qu'il a sur une page dans Annoter. Il reste en main jusqu'à ce qu'on prenne un autre outil.
- **Texte** : un toucher ouvre une zone de saisie à l'endroit touché ; toucher ailleurs ou Échap la valide. Toucher un texte avec l'outil Texte le rouvre.
- **Sélection** : un toucher prend un objet, un glisser dans le vide prend tout ce que le rectangle croise. Ce qui est pris se déplace, se duplique, se supprime, change de couleur et d'épaisseur. Un objet seul s'agrandit par ses coins ; une ligne se reprend par ses bouts.
- **Annuler et Rétablir** couvrent chacun de ces gestes.
- **Aide** : une ligne neuve sur le tableau vide (§ 8).

## 2. Comment c'est fait

- `js/annotation-dessin.js` (neuf) : le dessin des formes, des lignes, des symboles, des codes, du texte et des tampons est sorti de `js/travaux-annotation.js`. C'est un déplacement de code : Annoter l'appelle avec la page (largeur, hauteur, ratio), le tableau avec `(1, 1, 1)`. L'export PDF garde son propre dessin, intouché.
- `js/tableau-blanc-contenu.js` : trois sortes d'objets de plus (`forme`, `texte`, `tampon`), leurs boîtes, ce qui les touche, les copies déplacées ou agrandies, et un geste `echange` (un objet remplacé par sa copie changée, au même rang). Un objet n'est jamais changé sur place.
- `js/tableau-blanc-objets.js` (neuf) : poser, saisir un texte, prendre, déplacer, agrandir, dupliquer, supprimer.
- `js/tableau-blanc-moteur.js` : passe la main à ce module quand l'outil choisi est le sien ; peint toutes les sortes connues.
- `styles.css` : la règle du lot B1 qui cachait ces outils sur un tableau est retirée ; seul le Polygone reste caché.

Une forme du tableau porte les mêmes champs qu'une forme d'Annoter, en unités du tableau au lieu de fractions de page.

## 3. Source et stock

Rien d'écrit avant ce lot ne change de forme : un tableau du lot B1 (des traits seulement) s'ouvre tel quel. Aucune reprise de données. Un tableau qui porterait une sorte d'objet inconnue (un lot à venir, ouvert par une version plus ancienne) la garde telle quelle, ne la dessine pas et ne la laisse pas prendre.

## 4. Ce que j'ai décidé seul (à corriger au besoin)

1. **Le Polygone n'est pas offert** sur un tableau : il se trace sommet par sommet, un geste à part que la consigne ne nomme pas.
2. **Poignées** : quatre coins pour une forme, un trait, un tampon ; deux bouts pour une ligne. Un texte se déplace et ne s'agrandit pas (sa taille est celle du réglage de la barre). Un symbole, un code et un tampon gardent leurs proportions.
3. **Plusieurs objets pris** : ils se déplacent, se dupliquent et se suppriment ensemble ; ils ne s'agrandissent pas ensemble.
4. **Dupliquer** pose la copie 16 unités plus bas à droite et la prend à la place de l'original.
5. **Couleur et épaisseur** : choisies pendant qu'un objet est pris, elles s'appliquent à lui (un geste annulable), comme dans Annoter.
6. **La Gomme** n'efface toujours que le stylo et le surligneur (décision D2 du lot B1). Formes, textes et tampons se retirent par Sélection puis la corbeille.
7. **Mode sombre** : un tampon n'est jamais inversé sur le tableau, parce que le papier du tableau reste clair.
8. **Trimestre clos** : rien ne se pose et rien ne se prend. Le refus est dit une fois, comme pour le trait.
9. **Texte** : la zone validée vide ne pose rien ; un texte vidé est retiré (annulable). Quitter l'outil ou le tableau en pleine saisie garde le texte.
10. **À 820 px**, les trois boutons des palettes font passer la barre du haut sur deux rangées (une au lot B1). La barre d'outils tenait déjà sur deux.

## 5. Défauts trouvés en chemin

- **Un rejet non capté dans la suite Vitest, venu du lot B1** (chargement à la demande) : la sentinelle de `db.set` non attendu passait, mais son faux objet n'avait pas `_estALaDemande`. *Corrigé* sur `lot/tableau-blanc-b1` (commit `ba0ae4047`, poussé) puis repris ici. C'est mon propre lot : pas une trouvaille.
- **Trois bancs d'Annoter à montage nu** (#943, #889, #1210) chargent `travaux-annotation.js` seul dans une page vide : ils ont rougi tant que le module de dessin n'y était pas monté. *Corrigé* dans les bancs (le vrai module est monté) ; l'application, elle, le charge par `index.html`.
- **Ouverte en `file://`, la page ne peut pas relire un canevas où une image est peinte** : le curseur d'un tampon (code d'Annoter) lève alors une erreur dans les bancs. Elle n'existe pas en ligne. *Commenté dans le banc*, rien à inscrire.

## 6. Les preuves

- **Annoter inchangé à l'image** : empreinte des canevas d'Annoter (20 formes, 2 textes, 1 jeton) identique avant et après le déplacement du dessin, et différente dès qu'un angle de pointe est changé.
- **Vitest entier** : 16 865 verts.
- **Banc neuf** `tests/integration/tableau-blanc-objets.spec.js` : 17 essais verts sous Chromium. Banc du lot B1 : 22 verts (deux essais mis à jour : la barre montre plus d'outils ; l'aller-retour par le codex porte maintenant une forme et une ligne).
- **Douze protections retirées une à une**, chacune fait rougir un essai : taille minimale d'une forme, glisser avec un code, décalage de la copie, copies prises, texte vidé retiré, zone vide, texte rouvert, bout d'une ligne, sélection gardée après déplacement, trimestre clos, sorte inconnue ni touchée ni prise par le rectangle. S'y ajoutent quatre protections du contenu jugées en Vitest (déplacement, rang, courbe, texte).
- **Bancs d'Annoter sous Chromium** : 326 essais, 20 rouges, aucun du lot. Treize venaient des trois bancs à montage nu (§ 5), verts une fois le module monté (15 sur 15). Cinq étaient déjà rouges sur la base (`annotation-formes-fermees-polygone:108`, `annotation-tampon-premier-toucher-1209:31`, `tampons-masques-bibliotheque-1216:273` et `:325`, `tampons-observation-lot-1-regler:504`). Un sixième, `reserve-hors-ligne-lot-b:336`, est rouge aussi sur la base, rejoué seul (`955893a`). Le dernier, `hors-ligne-lot-1-stockage-et-copies-depuis:92`, est vert rejoué seul (charge).
- **Pas joué** : iPad et Pencil ; Safari (le WebKit du nuage plante à toute lecture de canevas depuis le 28 déc.) ; le clavier de l'iPad sur la zone de texte ; la sélection au doigt (seul un code posé au doigt est joué) ; un tampon en mots (jeton) sur le tableau ; le mode sombre autrement que par les captures.

## 7. Mesures

Chromium du nuage, page neuve. WebKit et iPad : pas mesurés.

**Le lot B1 rejoué sur cette branche** (`mesure-lot-b1.mjs`, 41 tableaux, 28,7 Mo) : démarrage 983 ms (933 au lot B1), mémoire 42 Mo au démarrage et 49 Mo après deux tableaux (38 et 49), ouverture d'un tableau de 650 traits 147 ms, de 3 000 traits 126 ms (150 et 140). Rien ne bouge au-delà du bruit de la mesure.

**Un tableau de 650 objets du lot B2** (`mesure-lot-b2.mjs` : 300 formes et lignes, 100 codes, 150 textes, 100 tampons) : ouverture 96 ms, redessin à 100 % 30 ms, redessin « Tout voir » 5 ms, un pas de déplacement de la vue 10 ms. Les 650 pris d'un seul glisser puis déplacés : dix pas en 359 ms, pilotage du navigateur compris.

## 8. À valider par Grégoire

**Mots neufs**

- La ligne de l'Aide (Aide › « Tableau blanc, questions flash, tirage au sort et équipes ») : « **Un tableau vide** : le menu des tableaux, à gauche de « + Ouvrir », en crée un avec « + Tableau ». Il n'a pas de bord : tu t'y déplaces à deux doigts ou avec « Position », et « Tout voir » ramène à l'écran tout ce que tu y as mis. « Fond » choisit un fond vierge, ligné, quadrillé ou pointillé. Tu y écris au stylo et au surligneur ; tu y poses aussi du texte, des formes, des lignes, des codes et des tampons. « Sélection » prend ce qui est posé, d'un toucher ou en glissant autour, pour le déplacer, l'agrandir, le dupliquer ou le supprimer. Chaque tableau reste avec son groupe et son trimestre. »
- L'étiquette lue par un lecteur d'écran sur la zone de saisie : « Texte du tableau ».
- Le projet de Nouvelles : `/mnt/project-files/tableau-blanc/lot-b/NOUVELLES-projet-lot-B.md` (pas dans le code : aucune version n'est choisie).

**Décisions du § 4**, de 1 à 10.

## 9. Fichiers

Neufs : `js/annotation-dessin.js`, `js/tableau-blanc-objets.js`, `tests/unit/annotation-dessin.test.js`, `tests/unit/tableau-blanc-contenu.test.js`, `tests/integration/tableau-blanc-objets.spec.js`.
Changés : `js/travaux-annotation.js`, `js/tableau-blanc-contenu.js`, `js/tableau-blanc-moteur.js`, `js/modelisation.js`, `styles.css`, `index.html`, `docs/DATA-OWNERSHIP.md`, des sentinelles et trois bancs d'Annoter.
Captures (`/mnt/project-files/tableau-blanc/lot-b/captures/b2-*.png`, seize, à 820 et 1180 px, clair et sombre) et leur script rejouable `captures-lot-b2.mjs`.

## 10. Retours de l'essai iPad (28 déc., 11 h 32 à 11 h 37, Chrome sur l'iPad, Pencil et doigt)

Grégoire : « Le reste fonctionne bien. » Trois retours.

- **L'outil Texte « fonctionne mais il est très capricieux »**. Cause lue au code : un contact qui bougeait de 4 px d'écran n'était plus compté comme un toucher, et rien ne s'ouvrait. Le Pencil et le doigt bougent presque toujours de plus. *Corrigé* : le seuil est de 16 px pour Texte, les codes et les tampons. En plus, la zone de saisie ne se valide plus quand le curseur lui échappe (une zone vide disparaissait) ; elle se valide au toucher suivant, à Échap, au changement d'outil, à l'enregistrement. Ce second point est une précaution : je n'ai pas pu établir depuis le nuage que l'iPad retire le curseur.
- **« Je voudrais que l'on voit la forme de la gomme quand on efface (cercle) »**. *Fait* : un cercle suit le contact tant que la Gomme passe, à la taille qui efface (12 px de rayon à l'écran), et part quand le contact se lève. Réponse à sa question : la Gomme n'efface ni « le dernier trait » ni des pixels ; chaque trait de stylo ou de surligneur qu'elle touche part en entier.
- **« Je ne suis pas capable de copier le rapport de bug »** (l'enregistrement en TXT a marché). Sous Chromium, « Copier le rapport » marche, tableau ouvert. Cause sur l'iPad non établie ; le code (`js/rapport-bug.js`) n'est pas du lot. *Inscrire et continuer*, si Grégoire confirme que la version en ligne fait pareil.

Preuves : quatre essais neufs avec des contacts fabriqués qui tremblent (Pencil et doigt), 42 essais du tableau verts sous Chromium, quatre protections retirées (N13 à N16) qui font chacune rougir un essai. L'iPad n'est pas rejoué : c'est son prochain essai qui tranche.
