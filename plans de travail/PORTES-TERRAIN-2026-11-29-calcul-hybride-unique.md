# Portes terrain – le calcul hybride unique (29 novembre 2026)

**Lot** : `claude/calcul-hybride-quatre-decisions-9kucfr`. **Rapport** : `plans de travail/RAPPORT-2026-11-29-calcul-hybride-unique-reprise.md`.
**Artefact jumeau** : à publier par Cowork (cases, champs de saisie, bouton « Copier mes résultats »). Ce markdown est la trace.

**Trois portes seulement.** Tout le reste du lot est jugé par des machines (§ 10 du rapport : le banc d'équivalence, quatre bancs neufs, cinq essais de navigateur). Ces trois portes restent parce qu'aucune machine n'a tes vraies notes, et parce que la porte 3 écrit dans tes productions.

## § 0 · Préalable

- ⚠ **Ce lot n'est pas sur `main`** : `https://app.codexnumeris.org` montre encore la version d'avant. Les portes se font à l'adresse d'aperçu que Cowork te donnera pour cette branche. Lis le numéro en bas de page et compare-le à celui que Cowork annonce.
- ⚠ **Tes données réelles ne sont pas dans l'aperçu** (elles vivent à l'adresse de l'application). Pour les portes 1 et 2, il faut y charger une copie de ton Codex. Exporte ton Codex depuis l'application AVANT de commencer, et garde le fichier.
- Safari sur le Mac pour les trois portes. L'iPad : § 4.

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

### Porte 3 · « Utiliser ce bloc » écrit dans tes productions `[écriture]`

⚠ Ce geste écrit une catégorie sur des productions, que toutes les pratiques du trimestre partagent. Fais-le dans l'aperçu, sur la copie de ton Codex, jamais d'abord sur tes données de l'application.

1. Dans Conception › Pratiques de notation, duplique une pratique « N meilleures » et ouvre la copie.
2. Dans la carte Obligatoires, coche « Utiliser ce bloc ».
3. Lis la notification.

**Attendu** : la notification nomme, par leur titre, les productions rangées dans le bloc Sélection ; si des productions portaient déjà un bloc, elle dit qu'elles le gardent. Dans « Où va chaque production », chaque production est où la notification le dit.

- Texte de la notification : `______________________________`
- La liste correspond : oui / non

4. Ouvre ensuite ta vraie pratique à deux blocs, sans rien toucher.

**Attendu** : ses productions sont rangées comme avant le geste de l'étape 2.

- Rangement inchangé : oui / non

## § 2 · Interface

Aucune porte. L'apparence et le confort du bloc « Construction de la note » se jugent en usage : dis ce qui cloche.

## § 3 · Décisions

Elles sont au rapport, pas ici : les textes à relire (§ 7), les cinq suppositions (§ 8), la pondération 0 (§ 6), les deux pratiques qui rangent différemment une même production (§ 5).

## § 4 · Ce que je n'ai pas pu vérifier

- **WebKit.** Le conteneur n'a que Chromium : les neuf essais de navigateur du lot y passent. Le verdict Safari se prend sur le Mac (`node scripts/verifier-playwright.mjs`).
- **L'iPad.** Les deux cartes empilées ont été regardées à 768 px de large sous Chromium, pas sur un iPad. Les boutons mesurent 44 px de haut par la feuille de style ; je ne les ai pas touchés du doigt.
- **Le mode sombre.** Les captures ont été faites en mode clair. Les couleurs viennent des variables de la palette.
- **Tes vraies pratiques.** Le banc d'équivalence fige 213 cas sur huit élèves fictifs. Aucune de tes pratiques n'a été lue : c'est la porte 1.
