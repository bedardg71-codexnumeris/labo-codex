# Portes terrain – le calcul hybride unique (29 novembre 2026)

**Lot** : `claude/calcul-hybride-quatre-decisions-9kucfr`. **Rapport** : `plans de travail/RAPPORT-2026-11-29-calcul-hybride-unique-reprise.md`.
**Artefact jumeau** : à publier par Cowork (cases, champs de saisie, bouton « Copier mes résultats »). Ce markdown est la trace.

**Deux portes** (trois le matin du 29 nov. ; la troisième est retirée, voir plus bas). Tout le reste du lot est jugé par des machines (§ 10 du rapport : le banc d'équivalence, quatre bancs neufs, cinq essais de navigateur). Ces deux portes restent parce qu'aucune machine n'a tes vraies notes.

## § 0 · Préalable

- ⚠ **Ce lot n'est pas sur `main`** : `https://app.codexnumeris.org` montre encore la version d'avant. Les portes se font à l'adresse d'aperçu que Cowork te donnera pour cette branche. Lis le numéro en bas de page et compare-le à celui que Cowork annonce.
- ⚠ **Tes données réelles ne sont pas dans l'aperçu** (elles vivent à l'adresse de l'application). Pour les portes 1 et 2, il faut y charger une copie de ton Codex. Exporte ton Codex depuis l'application AVANT de commencer, et garde le fichier.
- Safari sur le Mac pour les deux portes. L'iPad : § 4.

## § 1 · Données

### Porte 1 · La note d'un·e élève ne bouge pas `[lecture]`

**Avant** (dans l'application, la version d'aujourd'hui) :

1. Ouvre le profil d'un·e élève d'une pratique à deux blocs dont les notes finales sont cochées.
2. Note sa note du cours, au centième, et les titres de ses productions retenues. N'écris pas son nom : écris « élève A ».

**Après** (dans l'aperçu, avec la copie de ton Codex) :

3. Ouvre le même profil.

**Attendu** : la même note au centième, les mêmes productions retenues.

- Note avant : `______` · note après : `______`
- Productions retenues identiques : oui / non

Refais le geste pour un·e élève qui a une obligatoire non remise, si tu en as un·e.

### Porte 2 · Le PDF d'un·e élève s'additionne et donne la même note `[lecture]`

1. Dans l'aperçu, ouvre l'évaluation d'un·e élève d'une pratique à deux blocs et exporte le PDF de la rétroaction.
2. Lis la dernière ligne du bloc de la note : « Note … = … pts + … pts = … % ».

**Attendu** : les deux nombres de points additionnés donnent la note (à un dixième près, les points étant arrondis), et la note est celle du profil.

- Ligne lue : `______________________________`
- Note du profil : `______`

### Porte 3 · RETIRÉE le 29 nov. (soir)

Le geste « Utiliser ce bloc » n'écrit plus rien sur les productions : le rangement appartient maintenant à la pratique (amendement du 29 nov., section A du rapport). Une pratique ne peut plus changer la note du groupe d'une autre pratique, et un banc le prouve (`rangement-par-pratique-2026-11-29`). Il ne reste aucune écriture dans des données partagées : cette porte n'a plus d'objet.

## § 2 · Interface

Aucune porte. L'apparence et le confort du bloc « Construction de la note » se jugent en usage : dis ce qui cloche.

## § 3 · Décisions

Elles sont au rapport, pas ici : les textes à relire (§ 7), les cinq suppositions (§ 8), la pondération 0 (§ 6), les deux pratiques qui rangent différemment une même production (§ 5).

## § 4 · Ce que je n'ai pas pu vérifier

- **WebKit.** Le conteneur n'a que Chromium : les essais de navigateur du lot y passent. Le verdict Safari se prend sur le Mac (`node scripts/verifier-playwright.mjs`).
- **L'iPad.** Les deux cartes empilées ont été regardées à 768 px de large sous Chromium, pas sur un iPad. Les boutons mesurent 44 px de haut par la feuille de style ; je ne les ai pas touchés du doigt.
- **Le mode sombre.** Les captures ont été faites en mode clair. Les couleurs viennent des variables de la palette.
- **Tes vraies pratiques.** Le banc d'équivalence fige 213 cas sur huit élèves fictifs. Aucune de tes pratiques n'a été lue : c'est la porte 1.
- **L'onglet du PDF après l'avertissement des notes finales.** Quand l'application prévient avant de produire le PDF, l'onglet s'ouvre après ton clic sur « Produire le PDF quand même ». Je n'ai pas pu vérifier que Safari l'accepte ; s'il le refuse, le PDF est téléchargé au lieu de s'ouvrir. Le geste exact, et la liste ordonnée de tous les gestes à faire sur l'iPad : fin du rapport, « Les gestes à faire sur l'iPad, pour tout le lot ».
