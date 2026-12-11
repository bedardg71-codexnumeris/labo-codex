# Textes proposés : le centre d'aide (lots A, C et D)

**10 décembre 2026.** Plan : `PLAN-2026-12-10-centre-d-aide.md`. Rapport : `RAPPORT-2026-12-10-centre-d-aide.md`.

Tous ces textes sont **proposés** : aucun n'est validé par Grégoire. Ils sont tels qu'écrits dans le code (les
apostrophes droites du code s'affichent telles quelles ; les `${…}` sont remplacés à l'écran). Décidés par Grégoire le
10 déc. et repris ici : « Centre d'aide » (le type), « accompagnateur·rice » (la personne).

Trois familles :

- **C1 à C18** : le type et ses mots, au Cadre, aux trois questions, à la porte de Suivi et dans l'Aide.
- **C22 à C45** : ce qui est neuf dans la vue. ⚠ **C22 et C23 paraissent aussi en orthopédagogie** (le rattachement
  d'une intervention à des processus vaut pour les deux types).
- **C46 à C75** : les mots de l'orthopédagogie redits pour le centre d'aide (« processus » devient « besoin »,
  « épisode de service » devient « trimestre »).

Numéros non employés : C19, C20, C21.

| N° | Texte | Où |
|---|---|---|
| C1 | Centre d’aide | Cadre et trois questions, selon le type (`js/mots-nature.js`) |
| C2 | centre d’aide | Cadre et trois questions, selon le type (`js/mots-nature.js`) |
| C3 | Centre d’aide | Cadre et trois questions, selon le type (`js/mots-nature.js`) |
| C4 | accompagnateur·rice | Cadre et trois questions, selon le type (`js/mots-nature.js`) |
| C5 | Accompagnateur·rice | Cadre et trois questions, selon le type (`js/mots-nature.js`) |
| C6 | Accomp. | Cadre et trois questions, selon le type (`js/mots-nature.js`) |
| C7 | Profil accompagnateur·rice | Cadre et trois questions, selon le type (`js/mots-nature.js`) |
| C8 | Sélectionner un·e accompagnateur·rice | Cadre et trois questions, selon le type (`js/mots-nature.js`) |
| C9 | — Choisir un·e accompagnateur·rice — | Cadre et trois questions, selon le type (`js/mots-nature.js`) |
| C10 | renseigne les 4 éléments obligatoires : trimestre, centre d’aide, numéro de groupe et accompagnateur·rice. L’horaire et la pratique de notation sont facultatifs. | Cadre et trois questions, selon le type (`js/mots-nature.js`) |
| C11 | Vue du centre d’aide | Cadre et trois questions, selon le type (`js/mots-nature.js`) |
| C12 | « Centre d’aide » (troisième choix du menu « Nature ») | Cadre › Trimestre, fiche du cours (`index.html`, `trimestre-v2-cours.js`) |
| C13 | « Pour tenir tes rencontres ici, l'application a besoin de trois choses. Elle crée ensuite ton centre d’aide, visible dans Cadre, tel quel. » (même phrase que l'orthopédagogie, le mot change) | trois questions (`rencontres.js`) |
| C14 | « Type de service : » puis les deux choix « Orthopédagogie » et « Centre d’aide » | trois questions (`rencontres.js`) |
| C15 | « Tu y ouvres le dossier d’un·e élève, tu y inscris tes séances et tu y suis chaque besoin. Les rencontres déjà tenues restent ici. » | porte de Suivi (`hote-orthopedagogie.js`) |
| C16 | « Créer mon centre d’aide » | bouton des trois questions |
| C17 | « Centre d’aide créé » / « Centre d’aide non créé » | notifications des trois questions |
| C18 | « Choisis la nature : « Enseignement », « Orthopédagogie » ou « Centre d’aide ». » | Aide › Cadre › Cours (`index.html`) |
| C22 | 'Processus auxquels elle répond (facultatif)' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C23 | 'Processus' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C24 | (debut) => `Depuis le ${debut}` | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C25 | 'Cours' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C26 | 'Cours des élèves' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C27 | 'Les cours d\'où viennent tes élèves, par exemple 101, 102 et 103. Dans chaque dossier, tu choisis le cours de l\'élève ce trimestre. Rien ne s\'efface ici.' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C28 | 'Aucun cours pour l\'instant.' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C29 | 'Ajouter un cours' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C30 | 'Nom du cours' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C31 | 'Un nom court suffit.' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C32 | 'Enregistrer le cours' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C33 | 'Renommer' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C34 | 'Cours enregistré.' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C35 | 'Cours de l\'élève ce trimestre' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C36 | 'Non précisé' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C37 | `Pour préciser le cours de l'élève, ajoute tes cours sous « ${NOM_REGLAGES} », à « Cours ».` | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C38 | (nom) => `Cours de l'élève : ${nom}.` | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C39 | 'Cours de l\'élève : non précisé.' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C40 | 'Un des éléments cochés n\'existe plus dans ce service. Recharge la page.' | refus du magasin (`dossiers-service.js`) |
| C41 | 'Donne un nom au cours.' | refus du magasin (`dossiers-service.js`) |
| C42 | 'Un cours porte déjà ce nom.' | refus du magasin (`dossiers-service.js`) |
| C43 | 'Ce cours est introuvable.' | refus du magasin (`dossiers-service.js`) |
| C44 | 'Aucun trimestre n\'est actif.' | refus du magasin (`dossiers-service.js`) |
| C45 | 'Cours de l\'élève' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C46 | 'Un dossier par élève. Tu y inscris tes séances et tu y suis chaque besoin.' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C47 | 'Besoins' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C48 | `Aucun besoin pour l'instant. Ajoute-les sous « ${NOM_REGLAGES} », à « Besoins ».` | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C49 | 'Besoin' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C50 | 'Choisis un besoin' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C51 | 'Un besoin est ce que tu suis d\'une séance à l\'autre chez tes élèves. Ses critères sont facultatifs.' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C52 | 'Ajouter un besoin' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C53 | 'Nom du besoin' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C54 | 'Enregistrer le besoin' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C55 | 'Besoin enregistré.' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C56 | 'Besoins' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C57 | 'Ce trimestre' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C58 | 'Rien d\'inscrit ce trimestre' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C59 | 'Inscris une séance, une observation ou une intervention : le suivi du trimestre s\'ouvre tout seul. Les trimestres précédents restent lisibles plus bas.' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C60 | 'Trimestres précédents' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C61 | (debut, fin) => `Du ${debut} au ${fin}` | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C62 | 'Séance inscrite.' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C63 | 'Rien d\'inscrit ce trimestre pour l\'instant.' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C64 | 'Besoins auxquels elle répond' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C65 | 'Besoins' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C66 | 'Précision (facultative)' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C67 | 'Précision' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C68 | 'Choisis un besoin.' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C69 | 'Donne un nom au besoin.' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C70 | 'Un besoin porte déjà ce nom.' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C71 | 'Coche au moins un besoin, ou écris une précision.' | vue (`js/orthopedagogie/vue-orthopedagogie.js`) |
| C72 | « Dossiers » : « Le dossier de chaque élève : ses trimestres, ses séances, ses observations. » | accueil de la vue, carte d'outil (`accueil-ortho.js`) |
| C73 | « Ouvrir les dossiers » | accueil de la vue, bouton |
| C74 | « Besoins » : « Les besoins que tu suis chez tes élèves et leurs critères. » | accueil de la vue, carte d'outil |
| C75 | « Régler mes besoins » | accueil de la vue, bouton |
