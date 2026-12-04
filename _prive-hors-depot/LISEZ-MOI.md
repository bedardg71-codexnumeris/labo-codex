# `_prive-hors-depot/` : ce qui est réel reste ici

Ce dossier est **ignoré par git**. Tout ce qu'on y dépose reste sur la machine :
rien n'y est suivi, sauf cette note.

**On y range** tout ce qui porte ou peut porter l'identité d'une vraie personne :

- les captures d'écran prises sur une vraie classe (y compris celles de l'iPad) ;
- les rapports bruts de l'application (`BUG_…txt`, `FEEDBACK_…txt`) ;
- les exports, copies de secours et copies d'élèves reçus ou produits pour un diagnostic.

**Pourquoi** : le dépôt est public. Une capture ne se relit pas par une machine :
un nom écrit dans ses pixels passe toutes les vérifications. Le seul contrôle qui
tienne est de ne jamais la poser dans un dossier suivi.

**Pour montrer quelque chose dans un rapport ou un plan** : refaire la capture sur
la démo ou sur un groupe fictif, et la déposer dans un dossier
`plans de travail/captures-<date>-<lot>/`.

La barrière (`scripts/barriere-identites.mjs`) refuse un fichier de ce dossier
même ajouté de force. Détail : `docs/securite/BARRIERE-IDENTITES.md`.
