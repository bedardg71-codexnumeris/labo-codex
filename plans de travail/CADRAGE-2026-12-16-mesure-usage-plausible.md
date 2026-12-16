# Cadrage : mesurer l'usage de Luciole avec Plausible (visé 1.278)

16 déc. 2026, fil « Cadrer la mesure d'usage avec Plausible » (Opus). Rien codé.
Mesuré sur `main` = 54bf106 (1.276.0 en ligne ; la 1.277 en cours d'avance rapide ne touche aucun des fichiers cités).
Codage prévu ensuite avec Fable, si Grégoire valide la liste avant l'assemblage de la 1.278.

## 1. L'objectif, et ce que Plausible peut y répondre

Grégoire veut voir où les utilisateurs vont et ne vont pas, ce qu'ils explorent, leurs actions et leurs intérêts, pour fixer des priorités et signaler plus clairement ce qui reste inexploré.

Ce que Plausible fait (documentation officielle, lue le 16 déc.) :
- il ne voit que ce que l'app lui envoie : des **pages vues** (une adresse) et des **événements** (un nom) ;
- sans cookie ni identifiant : il compte des visiteurs uniques **par jour** (empreinte IP + navigateur, sel quotidien) ; il ne suit pas une personne d'un jour à l'autre ;
- forfait **Starter** : un site, pages et événements, objectifs. **Pas** de propriétés personnalisées, **pas** d'entonnoirs ni de parcours utilisateurs (forfait Business). Conséquence : toute distinction doit vivre **dans le nom** de l'événement ou **dans l'adresse** de la page virtuelle ;
- quota mensuel = pages vues + événements personnalisés. Un mois au-dessus : rien ; deux mois de suite : on demande de monter de palier (les données continuent d'être reçues).

Ce qu'il ne fera pas (inférence) : avec deux ou trois personnes, les chiffres décrivent surtout des individus. « Ce qu'ils ne voient pas » se lit en creux (écrans à zéro), et seulement sur une durée assez longue pour qu'un zéro veuille dire quelque chose.

## 2. Faits mesurés dans le dépôt

- **L'adresse ne change jamais** : la navigation pose la classe `active` sur une section et une sous-section (`js/navigation.js`, `afficherSection`, `afficherSousSection`). Aucune route, aucun `history.pushState`. Il faut donc des **pages virtuelles**.
- **Un lecteur d'écran existe déjà** : `ecranAffiche()` dans `js/rapport-bug.js` (2 déc. 2026, exporté en `window.ecranAffiche`) rend l'écran affiché en mots de code, pour les trois vues : « vue étendue › suivi › suivi-rencontres », « vue simple › resultats », « vue d'orthopédagogie › un dossier › formulaire séance ». Il est déjà soumis à la règle #1075 (jamais un nom, jamais un texte saisi, suites de 5 chiffres masquées). Un `MutationObserver` (`surveillerEcran`) l'appelle à chaque changement. ⇒ La mesure peut **réutiliser ce lecteur sans toucher `navigation.js` ni `config.js`** (zones protégées).
- `afficherSousSection` émet aussi `sectionAffichee`, mais pas `afficherSection` pour une section sans sous-navigation (Accueil) : le lecteur de `rapport-bug.js` est le bon point.
- Onglets (`configurationsOnglets`, `js/config.js`) : Accueil ; Cadre (Trimestre, Calendrier) ; Conception (Mon matériel, Alignement, Productions, Grilles, Échelles, Cartouches, Pratiques) ; Évaluation (Préparer, Liste, Tableau de notation, Annoter, Exporter) ; Suivi (Groupe, Étudiant·es, Présences, Profils, Interventions, Services d'aide, Animation) ; Labo (Observation, Modélisation, Exploration, Rythme, Études, Bilan, Suivi longitudinal) ; Aide (8 sous-sections) ; Réglages (Préférences, Données, À propos). Plus la vue simple (5 écrans) et la vue d'orthopédagogie (≈ 7 écrans). Environ **52 pages virtuelles**.
- Parcours assistés : 11 fichiers `js/parcours-*.js`, lancés par `Assistance.lancerParcours(id)` (`js/assistance.js`), qui tient un état par parcours (`etatDe`).
- Mode démo : `estEnModeDemo()` (`js/modes.js`). Mode anonymisé : `estModeAnonymisation()`.
- Adresses : `ADRESSES` dans `js/adresse-luciole.js` (ancienne `app.codexnumeris.org`, nouvelle `app.luciole.education`). Les deux servent la même app (même site Netlify).
- **CSP** (`index.html`, ligne 10) : `default-src 'self'; script-src 'self' 'sha256-…'` et **aucun `connect-src`**, donc `connect-src` = `'self'`. Le script public de Plausible (plausible.io) serait refusé, **et l'envoi vers plausible.io aussi**.
- **Bancs WebKit** : `page.goto('file://…/index.html')` (`tests/playwright.config.js`). Le CSP du banc est copié dans `tests/integration/harness/sandbox-harness-csp.html`.
- Publication : `scripts/construire-publication.mjs` publie tout `js/` (liste blanche par dossier) ; un nouveau fichier y entre sans retouche.
- Paquet officiel `@plausible-analytics/tracker` 0.4.7 (npm) : un module ESM de 6,4 Ko qui envoie `fetch(endpoint, {method:'POST', headers:{'Content-Type':'text/plain'}, keepalive:true, body: JSON})`. L'app n'a pas de chaîne de construction ESM.

## 3. Montage proposé (technique : tranché ici, suppositions nommées)

1. **Pas de script externe.** Un module maison `js/mesure-usage.js` (≈ 60 lignes) envoie lui-même la requête que fait le paquet officiel (`POST`, `text/plain`, JSON `{name, url, domain, referrer}`). `script-src 'self'` reste intact, la règle « aucune dépendance externe » aussi, et tout ce qui part se lit dans un seul fichier. *Supposition : la reproduction de la requête officielle suffit ; à vérifier au premier envoi dans le tableau de bord.*
2. **Envoi à la même origine, relayé par Netlify.** `netlify.toml` gagne une réécriture `status = 200` de `/lc/e` vers `https://plausible.io/api/event` (guide officiel de Plausible pour Netlify ; éviter « analytics », « stats », « plausible » dans le chemin, que les bloqueurs visent). Conséquences :
   - **CSP inchangée** (l'envoi va à `'self'`) ; pas de banc CSP à refaire ;
   - **Cloudflare Access** : la requête part de la page, à la même origine, avec le témoin d'Access déjà posé ; elle passe comme les scripts de l'app. Rien à régler dans Access ;
   - **Essai du 16 déc. 2026** (PR n° 148, brouillon jetable, fermée sans fusion ; réécriture `/lc/echo` vers httpbin.org/anything sur l'aperçu de PR) : le relais fonctionne, et la requête arrive avec l'IP du client en tête de `X-Forwarded-For` (« client, 100.64.x interne, IP de sortie Netlify »). Reste non mesuré : en production, Cloudflare est devant Netlify ; l'IP en tête devrait être celle que Cloudflare a reçue, à confirmer le premier jour sur le tableau de bord (visiteurs et pays plausibles).
   - *Incertitude d'avant l'essai* : je n'ai pas trouvé de source qui garantit que Netlify transmet l'IP du client (`X-Forwarded-For`) à plausible.io. Si elle se perd, tous les visiteurs se confondent en un seul (les comptes de gestes restent justes, pas les visiteurs uniques). **À vérifier** sur le tableau de bord dès le premier jour ; repli : envoyer directement à `https://plausible.io/api/event` en ajoutant `connect-src 'self' https://plausible.io` à la CSP (alors banc CSP, suite complète, et les bloqueurs de publicité coupent une partie des envois).
3. **Garde d'adresse.** Rien ne part sauf si `location.hostname === 'app.luciole.education'`. Donc : rien en `file://` (bancs WebKit, Vitest), rien sur `localhost`, rien sur les aperçus de PR `deploy-preview-…netlify.app`, rien à l'ancienne adresse. Les bancs n'ont aucune requête de plus à intercepter.
4. **Pages virtuelles** à chaque changement d'écran, lues par `ecranAffiche()` et **traduites par une table fermée** : un écran qui n'est pas dans la table ne part pas (garde contre une fuite future). Adresses : `/etendue/<section>/<sous-section>`, `/simple/<écran>`, `/ortho/<écran>`. Aucun identifiant, jamais le texte de la page.
5. **Événements** : une fonction `mesurerGeste('Nom')` qui refuse tout nom hors de la liste fermée (§ 5). Appelée aux points d'entrée des gestes, sans toucher les zones protégées.
6. **Interrupteur de sûreté** : une constante `MESURE_ACTIVE` (comme `COMPARATEUR_VISIBLE`) éteint tout d'un coup.
7. **Bancs** : Vitest sur la table des écrans (rien d'inconnu ne part, aucun chiffre dans une adresse), la garde d'adresse (file://, localhost, aperçu, ancienne adresse ⇒ zéro envoi) et la liste fermée ; une sentinelle qui refuse un appel `mesurerGeste` avec un nom hors liste.

## 4. Pages virtuelles (où ils vont, où ils ne vont pas)

Une page par écran : les 40 sous-sections de la vue étendue (Accueil compris), les 5 écrans de la vue simple, les écrans de la vue d'orthopédagogie (dossiers, un dossier, processus, échelle, interventions, création du service, choix du service). Le formulaire ouvert dans un dossier d'ortho reste hors adresse (trop fin pour deux ou trois personnes).

Lecture attendue : « Pages principales » de Plausible donne le palmarès ; un écran absent de la liste sur un mois = jamais ouvert.

## 5. Liste fermée des gestes proposée (24 noms)

Exploration et aide
1. `Assistance ouverte` : le panneau des parcours.
2. `Parcours lancé` et 3. `Parcours terminé` : avec, en même temps, une page virtuelle `/parcours/<id>/lance` ou `/termine` pour savoir lequel (Starter n'a pas de propriétés).
4. `Guide pédagogique ouvert`.
5. `Nouvelles ouvertes`.
6. `Signalement envoyé` (« Signaler »).

Préparer
7. `Production créée`. 8. `Grille créée`. 9. `Pratique configurée` (assistant terminé). 10. `Matériel apporté` (Mon matériel). 11. `Copies importées`.

Évaluer
12. `Évaluation enregistrée`. 13. `Évaluation verrouillée`. 14. `Copie annotée` (annotation enregistrée). 15. `Rétroaction exportée en PDF`.

Suivre
16. `Présences saisies`. 17. `Observation notée`. 18. `Intervention ajoutée`. 19. `Rencontre de service notée`.

Données et partage
20. `Codex mis à jour`. 21. `Codex ouvert`. 22. `Synthèse CSV exportée`. 23. `Ressource partagée` (.lcz). 24. `Partage importé`.

Les points d'accroche précis (fonction et fichier) seront mesurés par la session de codage ; plusieurs sont déjà connus : `genererCodex`, `chargerCodex` (`js/codex.js`), `basculerVerrouillageEvaluationCourante` (`js/evaluation.js`), `sauvegarderEvaluation` (`js/evaluation-sauvegarde.js`), `exporterSyntheseResultatsCSV` (`js/export-resultats-finaux.js`), `ouvrirModalRapportBug` (`js/rapport-bug.js`), `lancerParcours` (`js/assistance.js`), `ouvrirWizardPratique` (`js/accueil.js`).

Volume (extrapolation) : une personne qui corrige 100 copies par semaine et change d'écran 150 fois par jour produit ≈ 5 000 envois par mois. Le palier du compte est à vérifier dans les réglages Plausible.

## 6. Points sensibles

### 6.1 La promesse « rien n'est envoyé »
Phrases mesurées qui deviendraient fausses ou trompeuses :
- À propos, accueil (`js/accueil.js:143`) : « c'est la seule information que tu transmets. Tes autres données ne passent par aucun serveur. »
- Réglages › À propos (`index.html:9734`) : « Aucune donnée ne quitte ton appareil ».
- Aide › Commencer (`index.html:9932`) : « Où vont tes données ? Nulle part. […] aucun serveur ne les reçoit. »
- Aide › Codex et archives (`index.html:11317`) : « Rien ne quitte ton appareil sans un geste de ta part. »
- Réglages › Données (`index.html:9616`) : « Aucune donnée envoyée sur internet » ; et son infobulle (`js/accompagnement-contenu-hover.js:251`).
- Hors app : `CONFIDENTIALITE.md`, `PRIVACY.md` (à relire à l'assemblage).

Distinction à garder (fait) : les **données** (élèves, notes, copies) ne partent toujours pas ; seuls partent des **noms d'écrans et de gestes**, sans identité. Les mots doivent le dire sans minimiser. Mots à proposer à Grégoire (question Q1).

### 6.2 Cloudflare Access
Avec le relais Netlify (§ 3.2) : rien à régler. Avec l'envoi direct : rien non plus (la requête va à plausible.io, hors d'Access). Le script n'est pas chargé de l'extérieur dans aucun des deux cas.

### 6.3 CSP
Relais Netlify : inchangée. Envoi direct : `connect-src` à ajouter, donc touche de sécurité (suite complète, banc CSP).

### 6.4 Démo et mode anonymisé
- Démo : les gens qui découvrent l'app passent par la démo ; c'est là que se lit « ce qu'ils explorent ». Mais Grégoire y fait aussi ses essais. Question Q2.
- Anonymisé : un mode d'affichage ; il ne change rien à ce qui partirait (aucun nom n'est envoyé dans aucun mode). Question Q3.

### 6.5 file:// et bancs
Garde d'adresse (§ 3.3) : aucun envoi en `file://`. Aucune requête réseau nouvelle dans les bancs. Le hook pre-push et la sentinelle #825 exigent le `?v=` sur la nouvelle balise `<script>` : la release le pose.

### 6.6 Grégoire lui-même
À deux ou trois utilisateurs, son usage dominerait tout. Le paquet officiel respecte `localStorage.plausible_ignore = "true"` ; le module maison peut faire de même. Question Q4.

### 6.7 Loi 25 (extrapolation, pas un avis juridique)
Pas de témoin, pas de profil, IP non conservée par Plausible (selon sa documentation), hébergement dans l'UE. Une ligne d'information dans l'app (Q1) et, au besoin, un refus possible (Q5) vont dans le sens de la transparence demandée par la loi ; à confirmer si un établissement pose la question.

## 7. Questions à Grégoire (une à la fois)

- **Q1 RÉGLÉE** (16 déc. 2026, 6 h 03 Toronto) : la promesse change aux six endroits du § 6.1 pour « Tes données restent chez toi. Pour améliorer Luciole, l'app compte, sans savoir qui tu es, les écrans ouverts et quelques gestes. » (mesure active par défaut). Précision demandée par Grégoire (6 h 19) : dire aussi qu'il n'y a ni cookie ni information personnelle. Phrase de base proposée : « Tes données restent chez toi. Pour améliorer Luciole, l'app compte les écrans ouverts et quelques gestes, sans cookie et sans aucune information personnelle : elle ne sait pas qui tu es. Tu peux refuser dans Préférences. » Géographie : Plausible la donne seul (pays, région, ville, déduits de l'IP puis oubliée) ; aucun croisement avec les journaux de Cloudflare Access (qui portent les courriels), il défairait l'anonymat promis.
- **TEXTE VALIDÉ** (Grégoire, 16 déc. 2026, 6 h 23 Toronto ; remplace la phrase de base de Q1) : « Tes données restent chez toi. Luciole a seulement un compteur, comme celui qui compte les passages à l'entrée d'une bibliothèque. Il sert à voir quelles parties de l'application servent le plus et lesquelles restent dans l'ombre, pour savoir quoi améliorer. Il reçoit le nom de la page que tu ouvres ou du geste que tu fais, jamais ce qu'elle contient. Il n'utilise aucun cookie, ne recueille aucune information personnelle et ne peut pas savoir qui tu es. Tu peux l'éteindre dans Préférences. » Mots retenus : « compteur » et « page », jamais « écran », « suivi » ni « observer les usages ». Ne pas écrire « rien ne sort du navigateur » (faux : le nom de page part). Texte entier dans les deux À propos ; ailleurs, la phrase existante est corrigée et renvoie à l'À propos (versions à soumettre au codage).
- **PLACEMENT VALIDÉ** (Grégoire, 16 déc. 2026, 6 h 33 Toronto ; aperçu https://claude.ai/artifact/VyaFVm82t3r3SoWfk2j1ML) : le texte complet ci-dessus va dans Aide › Codex et archives, carte « Ce qui sort de l'application », sous l'intertitre « Le compteur de pages » ; la première phrase de cette carte devient « Tes données ne quittent pas ton appareil sans un geste de ta part. » L'À propos de l'accueil garde ses quatre colonnes ; la quatrième devient, mot pour mot (et identique sur codexnumeris.org/luciole, à publier avec la 1.278, pas avant) : **Un accès sécuritaire** « Comme Luciole est en développement, l'accès est réservé : tu donnes ton adresse courriel et Cloudflare t'envoie un code pour entrer. Tes données ne passent par aucun serveur : elles demeurent dans ton navigateur, protégées par ton mot de passe de session et tes sauvegardes. Seul un compteur de pages, sans cookie, sert à voir quoi améliorer. » Dans l'app, la dernière phrase porte un lien « En savoir plus » vers la carte d'aide ; sur le blogue, pas de lien. Autres endroits (Réglages › À propos, Aide › Commencer, Réglages › Données et infobulle) : retouches proposées dans l'aperçu, à soumettre au codage.
- **COLONNE 4 FINALE** (Grégoire, 16 déc. 2026, 6 h 44 Toronto ; remplace la version de 6 h 33, déjà publiée par lui sur codexnumeris.org/luciole) : **Un accès sécuritaire** « Comme Luciole est en développement, son accès est réservé. Tu donnes ton adresse courriel et le service de sécurité Cloudflare t'envoie un code pour entrer. Tes données Luciole ne transitent par aucun serveur : elles demeurent localement dans ton navigateur, protégées par ton mot de passe de session et tes sauvegardes. Seul un compteur de pages, sans cookie, relève les pages ouvertes pour voir quoi améliorer. » Mot pour mot ; dans l'app, « En savoir plus » vers la carte d'aide après la dernière phrase.
- **Q2 RÉGLÉE** (16 déc. 2026, 6 h 04 Toronto) : la démo est mesurée à part. Pages sous `/demo/…` (ex. `/demo/etendue/suivi/suivi-groupe`) ; les gestes gardent leur nom et portent l'adresse de la page virtuelle courante, donc le filtre « page commence par /demo » du tableau de bord sépare aussi les gestes (pas de noms doublés).
- **Q3 RÉGLÉE** (16 déc. 2026, 6 h 04 Toronto) : le mode anonymisé est mesuré comme le reste ; le mode ne change rien à ce qui part.
- **Q4 RÉGLÉE** (16 déc. 2026, 6 h 05 Toronto) : Grégoire s'exclut par un réglage visible, le même pour tout le monde (voir Q5).
- **Q5 RÉGLÉE** (avec Q4) : case « Éteindre le compteur » (libellé validé le 16 déc., 6 h 24) dans Réglages › Préférences, décochée par défaut. Choix technique (supposition) : elle vaut pour l'appareil et le navigateur, en localStorage direct comme les autres réglages d'affichage ; elle ne voyage pas avec le codex. Le module la lit avant chaque envoi.
- **Q6 RÉGLÉE** (16 déc. 2026, 6 h 06 Toronto) : liste des 24 gestes validée telle quelle.

**Tout est tranché.** Reste à soumettre au codage (M3) : la phrase de Q1 posée dans chacun des six contextes (ex. « Où vont tes données ? Nulle part. » doit être réécrit autour d'elle), la ligne des Nouvelles. Préalable de Grégoire : créer le site dans Plausible et y déclarer les 24 objectifs.

## 7 bis. Le site Plausible (16 déc. 2026, 6 h 48)

Site créé par Grégoire. Plausible propose son extrait : un script `https://plausible.io/js/pa-yzMxhFcBxYtH4jfQkGcLZ.js` et un script en ligne `plausible.init()`. **On ne l'installe pas** : la CSP refuse le script en ligne et le script externe (§ 2), et le montage retenu (§ 3) envoie lui-même à `/lc/e` avec `domain: 'app.luciole.education'`. La vérification d'installation de Plausible restera donc « non détectée » : c'est attendu. Repli seulement si l'API d'événements refusait nos envois : servir ce `pa-….js` par le relais Netlify comme fichier de l'app.

## 8. Lots de codage (Fable, après validation)

- **M1** `js/mesure-usage.js` (garde d'adresse, table des écrans, liste fermée, envoi) + réécriture `netlify.toml` + bancs Vitest. Aucun appel encore.
- **M2** Les pages virtuelles (observateur d'écran) et les 24 gestes.
- **M3** Les mots (Q1), le réglage (Q5) s'il est retenu, la ligne des Nouvelles.
- Préalable hors code (Grégoire) : site `app.luciole.education` créé dans Plausible, objectifs des 24 événements déclarés dans le tableau de bord (un événement non déclaré est reçu mais n'apparaît pas dans « Objectifs »).
