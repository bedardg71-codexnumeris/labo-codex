# La barrière des identités réelles

> Décision de Grégoire, 10 novembre 2026 : **les informations privées se contrôlent à la
> source, avant tout envoi sur GitHub, et non après coup.** Le dépôt est public.
> Livrée le 4 décembre 2026. Code : `scripts/barriere-identites.mjs`, appelé par
> `scripts/hooks/pre-commit` et `scripts/hooks/pre-push`.
> Essais : `tests/unit/sentinelle-barriere-identites-2026-12-04.test.js`.

## Ce qu'elle refuse

Elle ne lit que **ce qui est ajouté** : jamais l'arbre entier. Environ 45 ms par commit.

| Refus | Au commit | Au push |
|---|---|---|
| Un fichier visuel (image, PDF, vidéo) ajouté hors de ses dossiers | oui | oui |
| Un rapport brut de l'application (`BUG_…`, `FEEDBACK_…`) | oui | oui |
| Un fichier ajouté dans `_prive-hors-depot/` (sauf sa note) | oui | oui |
| Une ligne ajoutée, ou le nom d'un fichier ajouté, qui porte une identité de la liste privée | oui | oui |
| Un message de commit qui porte une identité de la liste privée | non | oui |

**Au push**, elle juge chaque commit qui part et n'est encore sur aucune branche du
serveur. Un nom ajouté puis retiré deux commits plus loin est refusé : il partirait
quand même dans l'historique. Elle tourne en premier, avant Vitest.

**Les dossiers où un fichier visuel a sa place** (mesurés le 4 déc. 2026, constante
`DOSSIERS_VISUELS`) :

- `Logo/`, `autocollants/`, `icons/`, `img/` : les images de l'application ;
- `plans de travail/captures/` et `plans de travail/captures-<…>/` : les captures des bancs et des lots ;
- `Rapports/captures/` ;
- `tests/fixtures/` : les images fabriquées pour les essais.

Extensions jugées par leur emplacement : `png jpg jpeg gif webp heic heif tif tiff bmp
avif pdf mov mp4 m4v`. Un SVG est du texte : il est comparé à la liste, ligne par ligne.

## Le dossier privé

`_prive-hors-depot/`, à la racine, ignoré par git. C'est là que vont les captures d'une
vraie classe, les `BUG_…`, les exports et les copies reçus pour un diagnostic. Une
capture ne se relit pas par une machine : la seule protection est de ne jamais la poser
dans un dossier suivi. Pour illustrer un rapport, on refait la capture sur la démo ou un
groupe fictif.

## La liste privée

Elle vit **hors du dépôt**, sur le Mac de Grégoire. Elle ne s'écrit jamais ici, ni en
clair ni en empreintes : une empreinte de prénom et de nom se retrouve par dictionnaire.

- **Chemin** : la variable d'environnement `LABO_CODEX_IDENTITES`, sinon
  `~/.config/labo-codex/identites-reelles.txt`.
- **Liste absente** : la comparaison des noms est sautée, une ligne le dit, les autres
  vérifications tournent. C'est le cas de toutes les sessions du nuage.

**Format**, une entrée par ligne (UTF-8) :

```
# commentaire
Prénom Nom
Prénom composé ; Nom de famille
Prénom Nom !
= 2212345
permis: chemin/du/fichier.md | Prénom Nom
```

- `Prénom Nom` : le premier mot est le prénom (« Marie-Ève » compte pour un mot), le
  reste est le nom de famille. Le point-virgule tranche quand ce découpage est faux.
- `!` en fin de ligne : ce nom de famille est **rare**, il suffit seul à refuser.
- `= …` : une chaîne exacte (matricule, code permanent, courriel).
- `permis:` : voir « faux positif » plus bas.

## La règle de comparaison

Casse, accents et séparateurs (espace, virgule, tiret, `_`, point, apostrophe) ne
comptent pas.

1. **Nom complet** : le prénom et le nom de famille côte à côte, dans un ordre ou
   l'autre, ou collés en un seul mot (`prenomnom`, comme dans un courriel ou un nom de
   fichier). Pour un nom de famille composé, le prénom avec une seule de ses parties
   suffit (hors particules, trois lettres et plus).
2. **Nom rare** : le nom de famille seul, uniquement si la liste le marque d'un `!`.
3. **Chaîne exacte** : une entrée `= …`, bornée par autre chose qu'une lettre ou un chiffre.

**Un prénom seul ne refuse jamais.** Un nom de famille seul non marqué non plus : trop
de noms de famille sont aussi des mots ou des auteurs cités.

## Quand la barrière refuse

Elle n'écrit **jamais le nom ni la ligne fautive** : elle donne le fichier, le numéro de
ligne et le **numéro de ligne de la liste privée**. Sa sortie finit dans des terminaux
et des transcriptions.

- **Image hors dossier** : la déplacer dans un dossier de captures si elle est fictive ;
  dans `_prive-hors-depot/` si elle est réelle. Un nouveau dossier légitime s'ajoute à
  `DOSSIERS_VISUELS`, dans le même commit : le geste se voit dans le diff.
- **Rapport brut** : dans `_prive-hors-depot/`. Ce qu'il apprend se recopie, sans
  identité, dans `Retours des testeurs/SUIVI-BUGS.md`.
- **Identité réelle** : remplacer par un nom fictif.
- **Faux positif** (un auteur cité qui porte le nom d'un·e élève, par exemple) : ajouter
  dans la **liste privée**, pas dans le dépôt :

  ```
  permis: BACKLOG.md | Prénom Nom
  ```

  Le chemin est exact ; `dossier/` vaut pour tout un dossier. Rien n'est écrit dans le
  dépôt : y marquer une ligne « permise » reviendrait à annoncer qu'un·e élève porte ce nom.
- ⛔ **Pas de `--no-verify`** pour la franchir. Au push, un commit fautif déjà écrit se
  reprend (`git commit --amend`, ou refaire la branche) avant de partir : après, c'est
  l'historique public.

## Brancher la liste sur le Mac (session du Mac, une fois)

1. `mkdir -p ~/.config/labo-codex && chmod 700 ~/.config/labo-codex`
2. Y écrire `identites-reelles.txt` au format ci-dessus, à partir de la liste de
   Grégoire, **sans la faire passer par le dépôt ni par une session du nuage**.
   `chmod 600` sur le fichier.
3. `bash scripts/install-hooks.sh` : il doit répondre « Liste privée : branchée ».
4. Mesurer l'arbre, sans rien corriger : `node scripts/barriere-identites.mjs --arbre`.
   La sortie donne fichier, ligne et numéro d'entrée ; elle reste sur le Mac.
5. Avec Grégoire : marquer `!` les noms de famille que l'étape 4 ne trouve nulle part
   seuls (aucun faux positif aujourd'hui), et écrire les `permis:` des citations légitimes.
6. Mesurer l'historique : `node scripts/barriere-identites.mjs --commits --all`.
   Ce qu'on en fait revient à Grégoire.
7. Vérifier que la barrière mord : dans une branche jetable, indexer un fichier qui
   porte une entrée de la liste, lancer `git commit`, constater le refus, puis
   `git reset --hard`.

## Ce qu'elle ne voit pas

- Un nom écrit **dans les pixels** d'une capture ou dans un PDF, même rangé dans un
  dossier permis. Seule la discipline du dossier privé le couvre.
- Le contenu des **archives et binaires** (`.zip`, `.bundle`).
- Une **session du nuage** : elle n'a pas la liste, et pousse sur GitHub sans passer
  par le Mac. Chez elle, seuls l'image hors dossier et le rapport brut sont refusés.
- Un poste où les crochets ne sont pas installés, un `--no-verify`, une modification
  faite dans l'interface de GitHub.
- Un prénom seul, un surnom, des initiales, une faute de frappe dans un nom, un nom
  absent de la liste (une nouvelle cohorte tant que la liste n'est pas mise à jour).
- Le **stock** : ce qui est déjà dans l'arbre et dans l'historique. `--arbre` et
  `--commits` le mesurent à la demande ; rien n'est corrigé d'office.
