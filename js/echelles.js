/* ===============================
   MODULE 06: ÉCHELLES DE PERFORMANCE
   Index: 50 10-10-2025a → Modularisation
   
   ⚠️ AVERTISSEMENT ⚠️
   Ce module gère les échelles de performance pour les pratiques
   alternatives de notation (PAN/SBG).
   
   Contenu de ce module:
   - Définition des niveaux de performance par défaut
   - Gestion des échelles templates (création, édition, suppression)
   - Affichage du tableau des niveaux
   - Aperçu visuel de l'échelle
   - Conversion notes <-> niveaux
   - Chargement des échelles dans les selects
   =============================== */

(function() {
'use strict';

/* ===============================
   DÉPENDANCES DE CE MODULE
   
   Modules requis (doivent être chargés AVANT):
   - 01-config.js : Variables globales
   
   Fonctions utilisées:
   - echapperHtml() (depuis 01-config.js)
   
   Éléments HTML requis:
   - #nomEchelleTemplate : Input pour le nom
   - #tableauNiveauxEchelle / #apercuEchelleNiveaux : éditeur de niveaux et son aperçu
   - #btnDupliquerEchelle : Bouton dupliquer

   LocalStorage utilisé:
   - 'echellesTemplates' : Array des échelles sauvegardées
   (⚰ #658 : les clés nues 'niveauxEchelle' et 'configEchelle' n'ont plus ni
   lecteur ni écrivain — le stock déjà écrit chez les gens reste, inerte.)
   =============================== */

/* ===============================
   NIVEAUX PAR DÉFAUT
   Échelle SOLO (Structure of Observed Learning Outcomes)
   =============================== */

/**
 * Niveaux de performance par défaut
 * Basés sur la taxonomie SOLO adaptée aux PAN
 * 
 * Structure de chaque niveau:
 * - code: Code court (1-3 lettres)
 * - nom: Nom descriptif du niveau
 * - description: Explication du niveau, en prose — c'est le texte que l'élève
 *   LIT (il part dans les PDF remis, cf. `export-pdf.js`, les cartouches et le
 *   comparateur). Il n'est PAS remplacé par le champ ci-dessous.
 * - niveauSOLO: l'étiquette SOLO STRUCTURÉE du niveau — ce que le calcul sait
 *   lire, là où la `description` est de la prose qu'il ne peut pas lire (#542
 *   lot 2). Facultatif : une échelle en pourcentages ou en lettres n'a pas de
 *   lecture SOLO.
 *   ⚠ POSÉ ICI PARCE QUE C'EST UN SEED — une échelle LIVRÉE, que l'utilisateur
 *   voit et modifie. Ce n'est pas la même chose que deviner l'étiquette d'une
 *   échelle EXISTANTE depuis sa prose : ça, ce serait exactement le défaut B9 —
 *   `obtenirNiveauSOLO()`, qui redevinait SOLO depuis le nom d'un critère et
 *   pouvait contredire le champ configuré. ⮕ **Elle a été supprimée au pas 4 du
 *   lot 3** (`trimestres.js`, 27 août 2026) ; le défaut est nommé ici parce que
 *   c'est le patron à ne pas recréer, pas parce qu'il vit encore. Aucune reprise
 *   automatique n'est faite sur les échelles déjà enregistrées : le champ y naît
 *   vide.
 *   ⚠ « I » reçoit `unistructurel` et NON un composite : le menu ne prend qu'UNE
 *   étiquette (décision du 26 août : pas d'entrée composite, chaque lecteur n'a
 *   qu'une valeur à traiter). ↻ 27 oct. 2026 : la nuance a quitté sa prose — le
 *   préstructurel a son propre niveau, « PS », et « I » dit « Unistructurel ».
 * - min: Pourcentage minimum
 * - max: Pourcentage maximum
 * - couleur: Variable CSS pour la couleur
 * 
 * ⚠️ NE PAS MODIFIER - Utilisé comme référence par défaut
 *
 * ↻ 27 oct. 2026 — LES VALEURS PONCTUELLES DEVIENNENT 40 / 65 / 75 / 100 (au lieu de 32 / 69,5 / 79,5 / 92,5),
 *   celles de l'échelle de Grégoire. Décision de Grégoire, 27 oct., 17 h 48-17 h 49 (« c'est important »), qui
 *   autorise ce changement malgré l'avertissement ci-dessus (VERDICT-RELECTURE-2026-10-27-aide-lot-2b.md, § 4.1).
 *   Seul `valeurCalcul` change ; bornes, codes, noms, paliers SOLO et couleurs restent. TARIR, PAS RÉPARER : seul
 *   le semis lit cette constante, et il n'écrit pas dans un trimestre qui a déjà `ECHELLE_IDME_DEPART` ; une
 *   échelle de départ déjà semée garde ses valeurs (sentinelle-echelle-idme-de-depart-valeurs-1152.test.js).
 * ↻ 27 oct. 2026 — UN CINQUIÈME NIVEAU, EN TÊTE : « PS – Préstructurel », 0 à 39,99 %, valeur ponctuelle 0, palier
 *   SOLO `prestructurel` ; « I » commence à 40 % et sa description devient « Unistructurel ». Décision de Grégoire
 *   (27 oct., 17 h 56-17 h 57, puis 18 h 06 pour le code : « PS », pour ne pas confondre avec l'indice P), même
 *   autorisation (VERDICT-RELECTURE-2026-10-27-aide-lot-2b.md, § 4.3 et § 4.4).
 *   ⚠ LE CODE « 0 » RESTE CELUI DU NON RECEVABLE (intégrité académique) : écarté de la déduction par pourcentage
 *   (`niveauDuPourcentage`), de la couverture des plages et des distributions du tableau de bord. « PS » est un niveau
 *   comme I, D, M et E : un pourcentage de 0 à 39,99 % le donne. ⚠ Sa valeur ponctuelle est un VRAI ZÉRO
 *   (`valeurNumeriqueDuNiveau` la lit telle quelle, plus bas). Couleur : `--gris-moyen`, redéfinie dans les deux modes.
 * ↻ 22 nov. 2026 — L'ÉCHELLE DE DÉPART DEVIENT CELLE DE GRÉGOIRE : « PS – Préstructurel » n'est plus semé ; le premier
 *   niveau est « 0 – Aucun », le NON RECEVABLE, bâti comme le « 0 » de l'échelle « IDME et niv 0 » de la démo (plage
 *   0 à 0, valeur 0, ni description ni palier SOLO) ; « I » commence à 0 % au lieu de 40 %. Décision de Grégoire,
 *   22 nov., 12 h 27 (plans de travail/CONSIGNE-2026-11-22-echelle-de-depart-et-parcours-6-7-8.md, § 1, piste a du
 *   rapport du matin, § B0.4). AUCUN POURCENTAGE NE DONNE « 0 » : `niveauDuPourcentage` l'écarte de la déduction, et « I »
 *   reçoit tout ce qui va de 0 à 64,99 %. Conséquence acceptée : dans un trimestre neuf, un critère à 30 % reçoit « I »
 *   (valeur 40) au lieu de « PS » (valeur 0). Couleur gardée : `--gris-moyen`, celle de l'ancien premier niveau,
 *   redéfinie dans les deux modes (la démo porte un hex, #831100, qui ne suit pas le mode sombre).
 *   AUCUN CALCUL N'EST MODIFIÉ, TARIR PAS RÉPARER : seul le semis lit cette constante ; un trimestre qui a déjà
 *   `ECHELLE_IDME_DEPART` garde « PS – Préstructurel », et les deux lecteurs de « PS » (tableau de bord, archive) le
 *   lisent encore (sentinelle-echelle-de-depart-aucun-1-22-nov.test.js).
 * ↻ 29 nov. 2026 — LE PREMIER NIVEAU RÉUSSI COMMENCE À 60 %, le seuil minimal de réussite de tous les cours (Règlement
 *   sur le régime des études collégiales) ; 65 % était la pratique personnelle de Grégoire, pas une norme. Décision de
 *   Grégoire, 29 nov., 9 h 34 à 9 h 39 : « I » va de 0 à 59,99 % (64,99 avant), valeur 40 inchangée ; « D » va de 60 à
 *   74,99 % (65 avant) et vaut 60 (65 avant). BORNE ET VALEUR DE « D » RESTENT LIÉES : une personne dont tous les
 *   résultats sont au premier niveau réussi obtient exactement la note minimale de réussite. « M » et « E » ne bougent
 *   pas. TARIR, PAS RÉPARER : seul le semis lit cette constante (`assurerEchelleIdmeDeDepart`, plus bas) ; une échelle de
 *   départ déjà semée garde 65, même jamais modifiée, et ses copies (« Mes niveaux », vue simple) aussi
 *   (echelle-de-depart-reussite-60-2026-11-29.test.js ; plans de travail/RAPPORT-2026-11-29-echelle-de-depart-reussite-60.md).
 */
const niveauxDefaut = [
    {
        code: '0',
        nom: 'Aucun',
        min: 0,
        max: 0,
        valeurCalcul: 0,
        couleur: 'var(--gris-moyen)'
    },
    {
        code: 'I',
        nom: 'Incomplet',
        // ↻ 22 nov. 2026, 15 h (consigne de la suite, 3.1, validé par Grégoire) : « Préstructurel, unistructurel », comme le
        // « I » de « IDME et niv 0 » de la démo. `niveauSOLO` GARDÉ : l'interprétation SOLO du profil
        // (profil-etudiant-helpers.js) et l'export au format recherche (trimestres.js) le lisent ; le retirer les changerait.
        description: 'Préstructurel, unistructurel',
        niveauSOLO: 'unistructurel',
        min: 0,
        max: 59.99,
        valeurCalcul: 40,
        couleur: 'var(--niveau-attention-critique)'
    },
    {
        code: 'D',
        nom: 'Développement',
        description: 'Multistructurel',
        niveauSOLO: 'multistructurel',
        min: 60,
        max: 74.99,
        valeurCalcul: 60,
        couleur: 'var(--niveau-attention-modere)'
    },
    {
        code: 'M',
        nom: 'Maîtrise',
        description: 'Relationnel',
        niveauSOLO: 'relationnel',
        min: 75,
        max: 84.99,
        valeurCalcul: 75,
        couleur: 'var(--niveau-attention-minimal)'
    },
    {
        code: 'E',
        nom: 'Étendu',
        description: 'Abstrait étendu',
        niveauSOLO: 'abstrait_etendu',
        min: 85,
        max: 100,
        valeurCalcul: 100,
        couleur: 'var(--niveau-attention-nul)'
    }
];

/* ===============================
   VARIABLE GLOBALE D'ÉTAT
   =============================== */

/**
 * Échelle actuellement en cours d'édition
 * null si nouvelle échelle ou aucune échelle sélectionnée
 * 
 * Structure:
 * {
 *   id: string,
 *   nom: string,
 *   niveaux: Array,
 *   config: Object,
 *   dateCreation: string ISO,
 *   dateModification: string ISO
 * }
 */
let echelleTemplateActuelle = null;

/* ===============================
   ✅ AJOUT (28 janvier 2026) : DÉTECTION DES DOUBLONS
   Fonctions pour identifier les échelles avec des noms similaires
   =============================== */

/* ⚰ #658 (13 sept. 2026) — LA « VUE HIÉRARCHIQUE » EST RETIRÉE, avec
   `ajouterNiveauAEchelle`. Elle rendait dans `#vueEchellesNiveaux`, un <div> vide
   du bloc « Conteneurs cachés pour compatibilité » d'index.html : son rendu, et
   les boutons Modifier / Dupliquer / Supprimer qu'il portait, n'étaient vus par
   personne. Le bloc est parti avec ses huit conteneurs et tout ce qui rendait
   dedans : le sélecteur, le tableau et l'aperçu de l'ancien éditeur de niveaux,
   et les clés nues `niveauxEchelle` et `configEchelle`. L'éditeur vivant est
   celui de la barre latérale : `afficherNiveauxEchelle` → `#tableauNiveauxEchelle`.
   ⚠ `dupliquerEchelle` et `supprimerEchelle`, ci-dessous, n'avaient plus de
   déclencheur visible AVANT ce lot (leurs boutons étaient dans ce rendu caché).
   Elles restent : leurs sentinelles relèvent du chantier duplication (#476,
   arbitrage de #586 du 28 août 2026), pas de ce retrait. */

/**
 * Duplique une échelle spécifique par son ID
 *
 * @param {string} echelleId - ID de l'échelle à dupliquer
 *
 * FONCTIONNEMENT:
 * 1. Trouve l'échelle dans localStorage
 * 2. Crée une copie avec un nouveau nom
 * 3. Sauvegarde la copie
 * 4. Rafraîchit l'affichage
 */
async function dupliquerEchelle(echelleId) {
    // ⚠ La question posée à l'utilisateur ne doit PAS tenir la file ouverte :
    // c'est la plus longue fenêtre possible (le lot 1 l'a mesurée sur
    // `partagerPratique`). On lit donc hors file, uniquement pour proposer un
    // nom — puis la copie est forgée et poussée DANS la file, sur la
    // collection telle qu'elle est à cet instant-là.
    const echellesLues = await db.get(cle('echellesTemplates')) ||  [];
    const source = echellesLues.find(e => e.id === echelleId);

    if (!source) {
        console.error('Échelle introuvable:', echelleId);
        return;
    }

    const nouveauNom = await uiDialogues.demanderSaisie({ titre: 'Dupliquer l\'échelle', message: 'Nom de la nouvelle échelle :',
        valeurInitiale: nommerCopie(source.nom, echellesLues), texteConfirmer: 'Dupliquer' });
    if (!nouveauNom) return;

    let nouvelleEchelleCreee = null;
    await db.modifier(cle('echellesTemplates'), (lues) => {
        const echelles = lues || [];
        const echelle = echelles.find(e => e.id === echelleId);
        if (!echelle) return undefined;

        // ⚠⚠ CECI EST UNE LISTE BLANCHE, ET C'EST DÉLIBÉRÉ : un spread de `echelle`
        // emporterait `idOriginal`, et la COPIE se mettrait à répondre à l'identifiant
        // de la source dans `obtenirEchelleResolue` (le dédoublonnage d'import de
        // #542). Le prix à payer est qu'un champ métier neuf est PERDU tant qu'il
        // n'est pas ajouté ici — et c'est arrivé le 28 août même : les deux repères
        // de maîtrise (#555 lot 1) ne survivaient pas à une duplication.
        // ⮕ TOUT CHAMP MÉTIER AJOUTÉ À UNE ÉCHELLE DOIT ÊTRE AJOUTÉ ICI. Une
        // sentinelle le vérifie pour les repères.
        const nouvelleEchelle = {
            id: genererIdUnique('ECH_'),
            nom: nouveauNom,
            niveaux: JSON.parse(JSON.stringify(echelle.niveaux || [])), // Copie profonde
            config: JSON.parse(JSON.stringify(echelle.config || {})),
            // #555 — les repères désignent des CODES de niveau, et les niveaux sont
            // copiés à l'identique : les repères restent donc valides dans la copie.
            ...(echelle.seuilSuffisance ? { seuilSuffisance: echelle.seuilSuffisance } : {}),
            ...(echelle.seuilMaitrise ? { seuilMaitrise: echelle.seuilMaitrise } : {}),
            dateCreation: new Date().toISOString(),
            dateModification: new Date().toISOString(),
            auteur: BibliothequeUI.obtenirAuteurActif(),
            isDemo: false,
            inspireDe: BibliothequeUI.forgerInspireDe(echelle),
            dansBibliotheque: true  // ✅ AJOUT (8 décembre 2025) - Échelle dupliquée dans bibliothèque par défaut
        };

        echelles.push(nouvelleEchelle);
        nouvelleEchelleCreee = nouvelleEchelle;
        return echelles;
    }, []);

    if (!nouvelleEchelleCreee) return;
    const nouvelleEchelle = nouvelleEchelleCreee;

    // ✅ AJOUT (8 décembre 2025) : Rafraîchir la barre latérale
    await afficherListeEchelles();

    notifications.succes(`Échelle «${nouvelleEchelle.nom}» créée avec succès.`);
}

/* ===============================
   🚀 INITIALISATION DU MODULE
   =============================== */

/**
 * Initialise le module des échelles de performance
 * Appelée automatiquement par 99-main.js au chargement
 * 
 * FONCTIONNEMENT:
 * 1. Vérifie que les éléments DOM existent (section active)
 * 2. Charge les échelles templates dans le select
 * 3. Charge la configuration globale
 * 4. Affiche les niveaux et l'aperçu
 * 
 * RETOUR:
 * - Sortie silencieuse si les éléments n'existent pas
 */
/**
 * ✅ AJOUT (8 décembre 2025) : Migration des échelles existantes vers le système de bibliothèque
 * Ajoute le flag dansBibliotheque=true à toutes les échelles existantes qui n'ont pas ce flag
 */
async function migrerEchellesVersBibliotheque() {
    await db.modifier(cle('echellesTemplates'), (lues) => {
        const echelles = lues || [];

        let nbMigrees = 0;
        echelles.forEach(echelle => {
            if (echelle.dansBibliotheque === undefined) {
                echelle.dansBibliotheque = true;
                nbMigrees++;
            }
        });

        // Rien à migrer : le mutateur rend `undefined`, aucune écriture.
        if (nbMigrees === 0) return undefined;
        return echelles;
    }, []);
}

/* ===============================
   #574 — PLUS AUCUNE ÉCHELLE SEMÉE PAR LE CODE
   =============================== */

// ⮕ #574 (arbitré par Grégoire le 28 août 2026, option B) — `assurerEchelleGenerique`
// est RETIRÉE. Elle semait au boot, dans chaque trimestre, une « Échelle générique
// (exemple) » dont les niveaux portaient `valeur: 45/67/82/95` — pas `valeurCalcul`.
// Depuis #527 (retrait du repli milieu de plage), une évaluation sur cette échelle
// était NON CALCULABLE sur tous ses critères, sans message ciblé. Lui donner des
// `valeurCalcul` choisies par le projet aurait refabriqué l'arbitrage pédagogique
// que #526/#527 interdisent : on n'offre plus que des échelles que l'utilisateur
// complète lui-même. Même sort pour les deux gabarits d'échelle de
// `gabarits-utils.js`. Les échelles génériques DÉJÀ présentes dans les données
// ne sont pas touchées : elles se suppriment comme les autres (tombstone via
// `IDS_GABARITS_HARDCODES`, qui garde leurs ids pour cette raison).
//
// ⚠ Sonde AVANT toute décision sur les données existantes : `await _sonder574()`.

/* ─────────────────────────────────────────────────────────────────────────────
   ⚠⚠ LA CONTRADICTION APPARENTE — À LIRE AVANT DE DÉFAIRE CE SEMIS

   Une session qui lit deux faits du dépôt — « le SOLO codé en dur a été retiré du
   dépistage cet été » et « on sème une échelle SOLO » — peut conclure à une
   incohérence et défaire ce semis EN CROYANT BIEN FAIRE. Ce paragraphe existe
   pour l'en empêcher, et il est écrit ici, à côté du code, pas dans un plan.

   CE N'EST PAS UNE CONTRADICTION. Retirer le code en dur n'est pas retirer la
   proposition. Le dépistage ne doit plus EXIGER SOLO ; l'échelle semée le
   PROPOSE, et l'enseignant la remplace s'il veut. C'est la différence entre
   « imposé par le code » et « offert par défaut », et c'est toute la doctrine du
   chantier de l'été.

   ET CE N'EST PAS NON PLUS UN RENVERSEMENT DE #574. #574 n'interdisait pas de
   semer une échelle : il interdisait de semer une échelle SANS VALEURS
   EXPLOITABLES. L'ancienne `ECHELLE_GENERIQUE` portait `valeur: 45/67/82/95` et
   jamais `valeurCalcul` — c'est ce qui la rendait muette, et c'est exactement le
   défaut des huit échelles disciplinaires retirées le 1er septembre. Grégoire
   avait par ailleurs déjà tranché la règle générale, par écrit, le 26 août
   (BACKLOG.md, règle posée pour #529) :

       « SEEDER est permis : livrer IDME comme valeur de départ, modifiable, dans
         les données. C'est une commodité d'accueil, pas une contrainte.
         CODER EN DUR est interdit : inscrire les codes ou les noms dans la LOGIQUE. »

   ⮕ Semer une échelle IDME MUNIE de `valeurCalcul` est donc l'APPLICATION de
   #574, pas son renversement.

   ⚠ LA SEULE CONTRAINTE QUI SURVIT, et elle tient : les valeurs sont un POINT DE
   DÉPART, jamais une norme du projet. L'échelle est modifiable et supprimable
   comme n'importe quelle autre, son nom le dit, sa description le dit.

   ⮕ Si tu t'apprêtes à retirer ce semis : le motif ne peut pas être « SOLO est
   codé en dur » (il ne l'est pas, il est proposé) ni « #574 l'interdit » (il ne
   l'interdit pas). S'il en existe un autre, il est neuf — écris-le.
   ───────────────────────────────────────────────────────────────────────────── */

/**
 * Sème l'échelle IDME de départ dans le trimestre actif — la pièce manquante du
 * triptyque (§2 du `plans de travail/PLAN-2026-09-01-materiel-seme-et-chemin-d-entree.md`).
 *
 * POURQUOI ELLE EXISTE. `GRILLE_GENERIQUE` et `CART_GENERIQUE` sont semées et
 * fonctionnent ; aucune échelle ne l'était depuis #574. Or sans échelle,
 * `calculerNote` sort en silence et `chargerGrilleSelectionnee` ne rend aucun
 * critère : le nouvel utilisateur avait deux tiers d'un triptyque et un écran qui
 * ne réagissait pas.
 *
 * POURQUOI IDME, et pas une échelle neutre. Deux motifs, et le second est celui
 * de Grégoire :
 *   1. l'application la SUPPOSE DÉJÀ — I/D/M/E est le repli codé en dur
 *      d'`afficherCriteresDepuisGrille` (evaluation-chargement.js) quand aucun
 *      niveau n'est trouvé. La semer ne fait qu'expliciter ce que le code fait
 *      déjà en cachette ;
 *   2. elle introduit la taxonomie SOLO et rend le dépistage possible — ce que
 *      l'application a de singulier. Une échelle neutre priverait le nouvel
 *      utilisateur de la porte d'entrée vers ce qui la distingue.
 *
 * ⚠ LES NIVEAUX SONT UNE COPIE PROFONDE DE `niveauxDefaut`, la forme canonique du
 * module (marquée « NE PAS MODIFIER — référence par défaut »). Aucune valeur n'est
 * inventée ici, et la copie évite qu'une modification de l'utilisateur ne remonte
 * dans la constante partagée par une douzaine de lecteurs.
 *
 * ⚠ IDENTIFIANT NEUF, jamais `ECHELLE_GENERIQUE`. Réutiliser l'ancien ferait se
 * confondre cette échelle avec les copies CASSÉES qui vivent encore dans les
 * données de qui l'a connue — la collision d'identité de #524, rejouée.
 * `ECHELLE_IDME_DEPART` entre dans `IDS_GABARITS_HARDCODES` (main.js) : sans quoi
 * l'utilisateur qui la supprime la verrait revenir au prochain boot, et
 * « ce qu'un utilisateur détruit, il l'a voulu » (énoncé 8) serait faux.
 */
async function assurerEchelleIdmeDeDepart() {
    // 🆕 Garde anti-resemage du global hérité — JUMELLE de celle
    // d'`assurerGrilleDeDepart` (#358). Au boot, avant que `trimestreActif` soit
    // réhydraté, `cle()` retombe sur la clé GLOBALE nue : semer là recréerait
    // l'exemple dans le global que #358 retire. La navigation vers la section
    // rappelle ce module une fois le trimestre actif établi.
    if (cle('echellesTemplates') === 'echellesTemplates') return;

    // Supprimée volontairement : on ne la réinjecte pas. Ce test ne dépend pas de
    // la collection, il reste hors de la file.
    if (window.estRessourceSupprimee && window.estRessourceSupprimee('ECHELLE_IDME_DEPART')) return;

    const echelle = {
        id: 'ECHELLE_IDME_DEPART',
        // §3 : « de départ » d'abord, la précision ensuite — c'est le mot commun
        // aux trois pièces semées, et c'est lui qui doit se voir dans une liste.
        nom: 'Échelle de départ (IDME)',
        // ↻ 27 oct. 2026 : cinq niveaux, avec « PS » (§ 4.4 du verdict du lot 2b de l'Aide). Le stock garde sa description.
        // ↻ 22 nov. 2026 (B1, validé par Grégoire) : « 0 – Aucun » remplace « PS ». Le stock garde sa description.
        description: 'Cinq niveaux : Aucun, Incomplet, Développement, Maîtrise, Étendu. '
            + 'Les valeurs ponctuelles sont un point de départ : modifie-les, ou remplace '
            + 'l\'échelle entière. Rien ici n\'est une norme du projet.',
        // Copie PROFONDE : la constante partagée ne doit jamais devenir mutable
        // par l'utilisateur (une douzaine de lecteurs s'appuient dessus).
        niveaux: JSON.parse(JSON.stringify(niveauxDefaut)),
        // 27 nov. 2026 (décision de Grégoire, 15 h 06, fiche 5 du lot « Suivi ») : la personne part avec ses deux seuils,
        // modifiables comme le reste. Le seuil minimal de réussite sur D, le seuil de maîtrise sur M (75 %). Une échelle de
        // départ semée avant ce jour n'est pas réécrite : l'enseignant·e la lit à D et M (`contexte-qualification.js`),
        // l'élève non.
        // ↻ 29 nov. 2026 (décision de Grégoire, 9 h 34 à 9 h 39) : « D » commence à 60 %, le seuil minimal de réussite de
        // tous les cours, et vaut 60 (`niveauxDefaut`). Les deux seuils restent sur D et sur M. Une échelle de départ semée
        // avant ce jour garde « D » à 65 %.
        seuilSuffisance: 'D',
        seuilMaitrise: 'M',
        verrouille: false,
        dansBibliotheque: true
    };

    await db.modifier(cle('echellesTemplates'), (lues) => {
        const echelles = lues || [];
        // #599 — la présence se vérifie À L'INSTANT DE L'ÉCRITURE. Vérifiée avant,
        // deux boots concurrents sèmeraient deux fois.
        if (echelles.some(e => e && e.id === 'ECHELLE_IDME_DEPART')) return undefined;
        echelles.push(echelle);
        return echelles;
    }, []);
}
window.assurerEchelleIdmeDeDepart = assurerEchelleIdmeDeDepart;
window.niveauxIdmeDeDepart = () => JSON.parse(JSON.stringify(niveauxDefaut));   // 31 déc. 2026 : la démarche « Construire une échelle » en fait une copie

/**
 * Sonde LECTURE SEULE #574 : dans TOUS les trimestres, quelles échelles sont
 * fabriquées par le code (générique semée, copies de gabarits), combien de
 * niveaux d'échelle n'ont PAS de `valeurCalcul` (la mesure promise par #526,
 * jamais faite), et combien d'évaluations, de productions et de cartouches
 * désignent une échelle fabriquée. N'écrit RIEN.
 * À lancer en console : await _sonder574()
 *
 * Lecture inter-trimestres par `await db.get()` (source réelle), copie archivée
 * `{trim}_echellesTemplates` sondée avant la clé globale ; une clé partagée n'est
 * lue qu'une fois. Les cartouches vivent sur des clés globales `cartouches_*`
 * (#593/D3) : énumérées par `db.keys()`.
 *
 * @returns {Promise<{echellesFabriquees:Array, niveauxSansValeur:Array,
 *   usages:{evaluations:number, productions:number, cartouches:number}, lignes:Array}>}
 */
async function _sonder574() {
    var trimestres = [];
    try { trimestres = (db.getSync('trimestres', []) || []).filter(function (t) { return t && t.id; }); } catch (e) {}

    var lire = async function (nomCle, trimestreId) {
        var copie = trimestreId + '_' + nomCle;
        var v = await db.get(copie);
        if (Array.isArray(v)) return { cle: copie, liste: v };
        v = await db.get(nomCle);
        if (Array.isArray(v)) return { cle: nomCle, liste: v };
        return null;
    };
    var estFabriquee = function (e) {
        if (!e || !e.id) return false;
        if (e.id === 'ECHELLE_GENERIQUE') return true;
        if (String(e.id).indexOf('GABARIT_ECHELLE_') === 0) return true;
        if (e.idOriginal && String(e.idOriginal).indexOf('GABARIT_ECHELLE_') === 0) return true;
        return false;
    };
    var sansValeur = function (n) {
        return !n || n.valeurCalcul == null || String(n.valeurCalcul).trim() === '' || isNaN(Number(n.valeurCalcul));
    };

    var clesVues = {};
    var echellesFabriquees = [];
    var niveauxSansValeur = [];
    var idsFabriquees = {};
    for (var i = 0; i < trimestres.length; i++) {
        var t = trimestres[i];
        var ech = await lire('echellesTemplates', t.id);
        if (!ech || clesVues[ech.cle]) continue;
        clesVues[ech.cle] = true;
        ech.liste.forEach(function (e) {
            if (!e) return;
            var nb = (e.niveaux || []).filter(sansValeur).length;
            if (nb > 0) niveauxSansValeur.push({ cle: ech.cle, echelleId: e.id, nom: e.nom || '', niveauxSansValeur: nb, niveaux: (e.niveaux || []).length });
            if (estFabriquee(e)) { echellesFabriquees.push({ cle: ech.cle, echelleId: e.id, nom: e.nom || '', idOriginal: e.idOriginal || '' }); idsFabriquees[e.id] = true; }
        });
    }

    var usages = { evaluations: 0, productions: 0, cartouches: 0 };
    var lignes = [];
    var compter = function (liste, type, cleSrc) {
        (liste || []).forEach(function (item) {
            if (item && item.echelleId && idsFabriquees[item.echelleId]) {
                usages[type]++;
                lignes.push({ type: type, cle: cleSrc, id: item.id || '', echelleId: item.echelleId });
            }
        });
    };
    for (var k = 0; k < trimestres.length; k++) {
        var tid = trimestres[k].id;
        var evals = await db.get(tid + '_evaluationsSauvegardees');
        compter(evals, 'evaluations', tid + '_evaluationsSauvegardees');
        var prods = await db.get(tid + '_productions');
        compter(prods, 'productions', tid + '_productions');
    }
    var toutesCles = [];
    try { toutesCles = await db.keys(); } catch (e) { toutesCles = []; }
    try { toutesCles = toutesCles.concat(Object.keys(localStorage)); } catch (e) {}
    var clesCartouches = {};
    toutesCles.forEach(function (c) { if (typeof c === 'string' && c.indexOf('cartouches_') === 0) clesCartouches[c] = true; });
    var clesC = Object.keys(clesCartouches);
    for (var m = 0; m < clesC.length; m++) {
        var carts = await db.get(clesC[m]);
        compter(Array.isArray(carts) ? carts : (carts ? [carts] : []), 'cartouches', clesC[m]);
    }

    // ⚠ `console.log` assumé et nommé : la sortie console EST le produit de cette
    // sonde (même statut que `_diagnostiquerModeleCours`, `_diagnostiquerEchellesGrilles`).
    if (typeof console !== 'undefined' && console.table) {
        console.table(echellesFabriquees);
        console.table(niveauxSansValeur);
        if (lignes.length) console.table(lignes);
    }
    console.log('[Sonde #574] ' + trimestres.length + ' trimestre(s) · échelles fabriquées par le code : ' + echellesFabriquees.length
        + ' · échelles avec au moins un niveau SANS valeurCalcul : ' + niveauxSansValeur.length);
    console.log('[Sonde #574] désignent une échelle fabriquée — évaluations : ' + usages.evaluations
        + ' · productions : ' + usages.productions + ' · cartouches : ' + usages.cartouches);
    return { echellesFabriquees: echellesFabriquees, niveauxSansValeur: niveauxSansValeur, usages: usages, lignes: lignes };
}

// #464 / décision D2 du triage (21 août 2026) : assurerEchellesPersonnalisees
// RETIRÉE (~200 lignes, 8 échelles « collègues » codées en dur). Elle re-semait
// les 8 échelles dans CHAQUE trimestre à chaque boot et, appelée avant que le
// trimestre actif soit établi, recréait la clé NUE echellesTemplates que #358
// interdit (CO-11 — sa jumelle assurerEchelleGenerique, retirée par #574, portait la garde, pas
// elle). Le contenu est alors devenu du CATALOGUE, versé une fois dans la
// Bibliothèque.
// ↻ **ET CE VERSEMENT EST RETIRÉ À SON TOUR** (1er sept. 2026) : les huit
// échelles n'avaient pas de `valeurCalcul` et ne pouvaient donc rien calculer.
// Plus AUCUN chemin du code ne les sème. Ce qui reste chez les utilisateurs
// existants est de la donnée, pas du semis — pierre tombale complète et sonde
// de mesure dans `js/echelles-bibliotheque.js`.

async function initialiserModuleEchelles() {

    // En trimestre ARCHIVÉ (lecture seule), ne pas auto-migrer ni réinjecter les
    // échelles génériques/personnalisées : une simple consultation ne doit pas
    // modifier la copie d'archive (a2025_echellesTemplates = golden master).
    // Lot B2 namespacing — 26 juin 2026 (jumeau de la garde grilles.js).
    if (!(window.estTrimestreArchive && window.estTrimestreArchive())) {
        // ✅ AJOUT (8 décembre 2025) : Migration vers système de bibliothèque
        await migrerEchellesVersBibliotheque();

        // §2 du PLAN-2026-09-01 : l'échelle IDME de départ est semée ici, sous la
        // MÊME garde archivé que la migration ci-dessus — une consultation d'un
        // trimestre archivé ne doit rien écrire dans sa copie d'archive.
        // ⚠ Ce n'est pas le retour de l'`ECHELLE_GENERIQUE` de #574 : celle-là
        // n'avait pas de `valeurCalcul` et ne pouvait rien calculer. Le motif
        // complet est écrit à côté de `assurerEchelleIdmeDeDepart`, LIS-LE avant
        // de retirer cet appel.
        await assurerEchelleIdmeDeDepart();
    }

    // ⚰ #574 étendu (1er septembre 2026) — LE VERSEMENT DES HUIT ÉCHELLES
    // « COLLÈGUES » EST RETIRÉ, avec la fonction qui le faisait.
    // #464/D2 les avait sorties d'ici pour en faire du catalogue versé une fois
    // dans la Bibliothèque. Mesuré depuis : leurs 32 niveaux portaient
    // `valeur:` et jamais `valeurCalcul:`, donc toute évaluation faite avec l'une
    // d'elles affichait 0,0 % sans un mot. On les retire au lieu de les réparer —
    // leur poser des valeurs refabriquerait l'arbitrage que #526/#527 ont supprimé.
    // Motif complet et sonde de mesure : `js/echelles-bibliotheque.js`.

    // Afficher la sidebar avec la liste des échelles (Beta 80.5+)
    if (typeof afficherListeEchelles === 'function') {
        await afficherListeEchelles();
    }
}

/* ===============================
   📂 GESTION DES ÉCHELLES TEMPLATES
   =============================== */

/**
 * Sauvegarde le nom de l'échelle actuelle
 * Appelée lors du changement de valeur dans #nomEchelleTemplate
 *
 * FONCTIONNEMENT:
 * Met à jour le nom de l'échelle en mémoire ET dans localStorage
 *
 * @returns {Promise<boolean>} true si l'écriture a eu lieu, false sinon. Le
 * verdict est lu par `sauvegarderEchelleComplete` : sans lui, un refus
 * d'écriture produisait quand même une confirmation « sauvegardée ».
 * Cf. #466/CO-16, patron de `sauvegarderGrilleTemplate`.
 */
async function sauvegarderNomEchelle() {
    const nom = document.getElementById('nomEchelleTemplate')?.value?.trim();
    // Lot E1 (D3) : un nom vidé sur une échelle existante le dit, par le témoin.
    if (!nom && echelleTemplateActuelle && echelleTemplateActuelle.id && window.temoinEnregistrement) {
        window.temoinEnregistrement.nonEnregistre('le nom ne peut pas être vide.', 'Modifier l\'échelle', cle('echellesTemplates'));
    }
    if (echelleTemplateActuelle && echelleTemplateActuelle.id && nom) {
        // #957 (26 sept. 2026) — L'ÉCRITURE PART DE L'ÉCHELLE EN BASE, pas de
        // `echelleTemplateActuelle`. La garde qui précédait ne resynchronisait
        // l'objet mémoire que si le NOMBRE de niveaux différait : toute autre
        // écriture partielle (repères, bibliothèque, autres modules) était
        // réécrite par la copie périmée. Même défaut que les grilles (5 → 6 → 5).
        // Ce que ce formulaire possède (nom, description) est posé sur la version
        // en base ; l'objet mémoire est remplacé par ce qui a été écrit.
        const description = document.getElementById('descriptionEchelle')?.value?.trim() || '';
        const idEdite = echelleTemplateActuelle.id;

        // Écrire dans la file : l'échelle relue en base, avec ce que le formulaire possède.
        // security-ok: écriture pré-existante, passée par la file. La source est
        // l'éditeur local, jamais un fichier importé : les imports passent par
        // confirmerImportEchelles.
        let ecrite = false;
        await modifierEtAnnoncer(cle('echellesTemplates'), (lues) => {
            const echelles = lues || [];
            const index = echelles.findIndex(e => e.id === idEdite);
            if (index === -1) return undefined;
            let echelle = { ...echelles[index], nom: nom, description: description, dateModification: new Date().toISOString() };
            // 🆕 Beta 95.4 : Ajouter contributeur si l'utilisateur actif n'est pas l'auteur
            if (typeof ajouterContributeurSiNecessaire === 'function') {
                echelle = ajouterContributeurSiNecessaire(echelle);
            }
            echelles[index] = echelle;
            echelleTemplateActuelle = echelle;
            ecrite = true;
            return echelles;
        }, [], { geste: 'Modifier l\'échelle' });

        if (!ecrite) {
            // 🔧 #466/CO-16 (21 août 2026) : silence total quand l'échelle éditée
            // n'est pas dans le namespace du trimestre actif (édition à cheval
            // sur une bascule). Refus bruyant, patron de la sentinelle horaire.
            console.warn('[Échelles] Sauvegarde refusée : échelle', echelleTemplateActuelle.id, 'absente du trimestre actif', cle('echellesTemplates'));
            notifications.erreur(
                'Impossible d\'enregistrer cette échelle',
                'Elle n\'appartient pas au trimestre actif. Bascule sur son trimestre pour la modifier.'
            );
            return false;
        }

        // Recharger la sidebar pour afficher le nouveau nom
        await afficherListeEchelles();
        await definirEchelleActive(echelleTemplateActuelle.id);
        return true;
    }
    return false;
}

/**
 * Supprime une échelle template
 * 
 * FONCTIONNEMENT:
 * 1. Demande confirmation
 * 2. Retire l'échelle du localStorage
 * 3. Met à jour l'affichage
 * 
 * UTILISÉ PAR:
 * - Bouton supprimer dans la liste des échelles (modal)
 * - Paramètre echelleId: ID de l'échelle à supprimer
 * 
 * SÉCURITÉ:
 * - Confirmation obligatoire avant suppression
 */
async function supprimerEchelle(echelleId) {
    // #648 — un seul chemin : remplacement si quelque chose la nomme, sinon la
    // question d'avant, sans un mot de plus (voir supprimerOuRemplacerEchelle).
    const resultat = await supprimerOuRemplacerEchelle(echelleId, { questionSimple: 'Supprimer cette échelle ?' });
    if (!resultat.supprimee) return;

    // ✅ AJOUT (8 décembre 2025) : Rafraîchir la barre latérale
    await afficherListeEchelles();

    // #468/CO-05 (21 août 2026) : l'appel à afficherEchellesPerformance() est
    // RETIRÉ — la fonction n'a jamais existé dans le dépôt. Il levait un
    // ReferenceError juste AVANT la notification : l'échelle partait vraiment,
    // sans que l'utilisateur en soit averti. Retrait, pas réanimation.
    notifierEchelleSupprimee(resultat);
}

/* ===============================
   CHARGEMENT DANS LES SELECTS
   Pour utilisation dans d'autres modules
   =============================== */

/* ===============================
   🔔 NOTIFICATIONS
   =============================== */

/* ===============================
   📌 NOTES D'UTILISATION
   =============================== */

/*
 * ORDRE D'INITIALISATION:
 * 1. Charger le module 01-config.js (variables globales)
 * 2. Charger ce module 06-echelles.js
 * 3. Appeler initialiserModuleEchelles() depuis 99-main.js
 * 
 * DÉPENDANCES:
 * - echapperHtml() depuis 01-config.js
 * - Classes CSS depuis styles.css
 * 
 * LOCALSTORAGE:
 * - 'echellesTemplates': Array des échelles sauvegardées
 * 
 * MODULES DÉPENDANTS:
 * - 04-productions.js: Utilise les échelles pour l'évaluation
 * - 07-cartouches.js: Utilise les niveaux pour les rétroactions
 *
 * ÉVÉNEMENTS:
 * Tous les événements sont gérés via attributs HTML (onchange, onclick)
 * Pas d'addEventListener requis dans 99-main.js
 *
 * COMPATIBILITÉ:
 * - Nécessite ES6+ pour les arrow functions et template literals
 * - Fonctionne avec tous les navigateurs modernes
 * - Pas de dépendances externes
 */

/* ===============================
   EXPORT/IMPORT AVEC LICENCE CC
   =============================== */

/**
 * Exporte les échelles de performance avec métadonnées Creative Commons
 * Les exports incluent uniquement la structure des échelles et niveaux,
 * JAMAIS les données d'étudiants ou les évaluations
 *
 * FONCTIONNEMENT:
 * 1. Charge toutes les échelles depuis localStorage
 * 2. Ajoute métadonnées CC BY-NC-SA 4.0 (auteur, licence, version)
 * 3. Génère nom de fichier avec watermark CC
 * 4. Télécharge le fichier JSON
 *
 * FORMAT EXPORT:
 * {
 *   metadata: { licence, auteur_original, version, date, ... },
 *   contenu: { echelles: [...] }
 * }
 */
async function exporterEchelles() {
    const toutesEchelles = await db.get(cle('echellesTemplates')) || [];

    // ✅ MODIFIÉ (6 jan 2026) : Utiliser détection heuristique pour filtrer démo + importées
    const echelles = typeof filtrerRessourcesNonDemo === 'function'
        ? filtrerRessourcesNonDemo(toutesEchelles, 'echelle')
        : toutesEchelles.filter(e => !e.estDemo && !e.auteurOriginal);
    const nbExclues = toutesEchelles.length - echelles.length;

    if (echelles.length === 0) {
        if (nbExclues > 0) {
            notifications.warning(`Aucune échelle personnelle à exporter.`, `${nbExclues} échelle(s) exclue(s) car elles proviennent du matériel démo ou d'imports de collègues.`);
        } else {
            notifications.info('Aucune échelle à exporter.');
        }
        return;
    }

    // Informer si des échelles ont été exclues
    let infoExclusion = '';
    if (nbExclues > 0) {
        infoExclusion = ` (${nbExclues} exclue(s) : démo/importées)`;
    }

    // NOUVEAU (Beta 91): Demander métadonnées enrichies
    const metaEnrichies = await demanderMetadonneesEnrichies(
        'Échelles de performance',
        `${echelles.length} échelle(s)${infoExclusion}`
    );

    if (!metaEnrichies) {
        return;
    }

    // Emballer avec métadonnées CC enrichies
    const donnees = ajouterMetadonnéesCC(
        { echelles: echelles },
        'echelles',
        'Échelles de performance',
        metaEnrichies
    );

    // Beta 95.3 : Nommage standardisé via helper unifié (horodaté pour éviter écrasement)
    const nomFichier = genererNomFichierExport('echelles', { inclureLicence: true, precisionDate: 'minute' });

    // Télécharger
    const blob = new Blob([JSON.stringify(donnees, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nomFichier;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    notifications.succes(`${echelles.length} échelle(s) exportée(s) avec succès`);
}

/**
 * Importe des échelles depuis un fichier JSON avec gestion CC
 *
 * FONCTIONNEMENT:
 * 1. Lit le fichier JSON sélectionné
 * 2. Vérifie et affiche la licence CC (si présente)
 * 3. Valide la structure des données
 * 4. Fusionne avec échelles existantes
 * 5. Rafraîchit l'interface
 *
 * GESTION LICENCE:
 * - Affiche badge CC si licence présente
 * - Avertit si pas de licence (droit d'auteur classique)
 * - Demande confirmation avant import
 *
 * @param {Event} event - Événement de changement du file input
 */
async function importerEchelles(eventOuEl) {
    var target = eventOuEl.target || eventOuEl;
    const file = target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const donnees = JSON.parse(e.target.result);

            // Stocker temporairement dans une variable globale pour éviter problèmes sérialisation
            window._echellesImportEnAttente = donnees;

            // Vérifier licence CC et afficher badge
            const estCC = verifierLicenceCC(donnees);

            // Défense A : badge CC rendu dans une iframe sandbox isolée.
            // Voir js/securite-apercu-sandbox.js et MODELE-MENACES.md §D-01.
            // La classe `modal-import-echelles` cible la fermeture sans
            // impacter la bibliothèque ouverte en arrière-plan.
            const modal = document.createElement('div');
            modal.classList.add('modal-import-echelles');
            modal.innerHTML = `
                <div class="modal-js-overlay" style="z-index: 10001;">
                    <div class="modal-js-contenu" style="max-width: 600px;">
                        <div data-apercu-cc-slot class="u-mb-15"></div>
                        <p><strong>Veux-tu importer ces échelles ?</strong></p>
                        <div class="u-flex-gap-10" style="margin-top: 15px; justify-content: flex-end;">
                            <button class="btn btn-annuler" data-action="fermerModalImportEchelles">Annuler</button>
                            <button class="btn btn-confirmer" data-action="confirmerEtFermerImportEchelles">Importer</button>
                        </div>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);

            if (estCC && window.ApercuSandbox) {
                const slot = modal.querySelector('[data-apercu-cc-slot]');
                if (slot) {
                    window.ApercuSandbox.afficher(slot, genererBadgeCC(donnees.metadata), {
                        hauteurMin: 120,
                        hauteurMax: 500
                    });
                }
            } else if (!estCC) {
                avertirSansLicence(donnees);
            }

        } catch (error) {
            console.error('Erreur lors de l\'import:', error);
            notifications.erreur('Erreur lors de la lecture du fichier.', error.message);
        }
    };
    reader.readAsText(file);

    // Réinitialiser l'input pour permettre le même fichier
    event.target.value = '';
}

/**
 * Confirme l'import et fusionne les échelles
 * Fonction helper appelée depuis le modal de confirmation
 */
window.confirmerImportEchelles = async function(donnees) {
    try {
        // Extraire le contenu (supporter ancien format direct et nouveau format avec metadata)
        let echellesImportees;

        if (donnees.contenu) {
            // Nouveau format avec CC metadata
            if (donnees.contenu.echelles) {
                // Batch export: { metadata, contenu: { echelles: [...] } }
                echellesImportees = donnees.contenu.echelles;
            } else {
                // Individual export: { metadata, contenu: { ...échelle... } }
                // Préserver metadata_cc dans l'échelle
                const echelle = { ...donnees.contenu };
                echelle.metadata_cc = donnees.metadata;
                echellesImportees = [echelle];
            }
        } else {
            // Ancien format direct
            echellesImportees = donnees.echelles || [donnees];
        }

        if (!Array.isArray(echellesImportees)) {
            throw new Error('Format invalide: échelles doit être un tableau');
        }
        // #467 — un nom reçu n'entre pas brut dans la Bibliothèque (import-export.js).
        echellesImportees = echellesImportees.map(e => window.assainirImportJson(e, 'echelle'));

        // ✅ CORRIGÉ (8 janvier 2026) : Ajouter UNIQUEMENT dans bibliothequeEchelles
        // L'utilisateur consulte puis choisit lesquelles ajouter à sa barre latérale
        const CLE_BIBLIOTHEQUE = window.CLE_BIBLIOTHEQUE_ECHELLES || 'bibliothequeEchelles';
        // #599 — la fusion passe par la file : la Bibliothèque est
        // relue à l'instant de l'écriture. Hors file, un import et un ajout
        // concurrents s'écrasaient l'un l'autre.
        let nbAjoutees = 0;
        let nbMisesAJour = 0;
        let idsImportes = [];

        const ecritLotF = await db.modifier(CLE_BIBLIOTHEQUE, (lues) => {
            const bibliotheque = lues || [];
            nbAjoutees = 0;
            nbMisesAJour = 0;
            idsImportes = [];
            echellesImportees.forEach(echelle => {
                if (echelle.id) idsImportes.push(echelle.id);
                const indexBiblio = bibliotheque.findIndex(e => e.id === echelle.id);
                if (indexBiblio >= 0) {
                    bibliotheque[indexBiblio] = { ...echelle, dateAjoutBiblio: bibliotheque[indexBiblio].dateAjoutBiblio };
                    nbMisesAJour++;
                } else {
                    bibliotheque.push({ ...echelle, dateAjoutBiblio: new Date().toISOString() });
                    nbAjoutees++;
                }
            });

            return bibliotheque;
        }, []);
        if (ecritLotF !== undefined && window.annoncerEcritureUsager) window.annoncerEcritureUsager(CLE_BIBLIOTHEQUE);   // lot F : geste hors témoin (confirmerImportEchelles)

        // #793 — la bibliothèque ouverte est redessinée, puis l'œil conduit aux cartes importées.
        const ligneMasquee = await BibliothequeUI.conduireAuxImportes(
            'modalBibliothequeEchelles', afficherBibliothequeEchelles, idsImportes);

        const details = [];
        if (nbAjoutees > 0) details.push(`${nbAjoutees} nouvelle(s) échelle(s) ajoutée(s).`);
        if (nbMisesAJour > 0) details.push(`${nbMisesAJour} échelle(s) mise(s) à jour.`);
        details.push(ligneMasquee || 'Elles sont dans ta bibliothèque : « Utiliser dans ce trimestre » les ajoute à ce trimestre.');
        notifications.succes('Import réussi', details.join(' '));

    } catch (error) {
        console.error('Erreur lors de l\'import:', error);
        notifications.erreur('Erreur lors de l\'import.', error.message);
    }
};

/* ===============================
   EXPORTS GLOBAUX
   =============================== */

window.dupliquerEchelle = dupliquerEchelle;
// #1128 (10 déc. 2026) : l'échelle ouverte dans la fiche, en lecture, pour son export PDF (export-pdf.js).
window.echelleOuverte = function() { return echelleTemplateActuelle; };

// Exports des fonctions existantes (pour compatibilité)
window.initialiserModuleEchelles = initialiserModuleEchelles;
// Exposée pour la sentinelle #358 (garde anti-resemage du global hérité).
window._sonder574 = _sonder574;   // sonde console #574 (lecture seule)
window.supprimerEchelle = supprimerEchelle;
window.sauvegarderNomEchelle = sauvegarderNomEchelle;

// Export/Import avec licence CC
window.exporterEchelles = exporterEchelles;
window.importerEchelles = importerEchelles;

/* ===============================
   FONCTIONS SIDEBAR (Beta 80.5+)
   Layout 2 colonnes - Stubs minimaux
   =============================== */

async function afficherListeEchelles() {
    const echelles = await db.get(cle('echellesTemplates')) ||  [];

    const emplacement = document.getElementById('selectionEchelles');
    if (!emplacement) {
        console.warn('   ⚠️ Élément selectionEchelles introuvable');
        return;
    }

    // ✅ AJOUT (8 décembre 2025) : Filtrer uniquement les échelles dans la bibliothèque
    // Beta 99.39 (A.0) : masque les items démo en mode normal
    const echellesDansBibliotheque = BibliothequeUI.filtrerParModeDemo(
        echelles.filter(e => e.dansBibliotheque !== false)
    );

    // #1147 (24 oct. 2026) : la sélection en menu déroulant, le nom seul (le nombre de niveaux est
    // parti avec la barre latérale ; la bibliothèque le montre).
    // Lot 3b1 (17 oct.) : l'objet ouvert reste choisi quand la liste se redessine — l'initialisation
    // de la sous-section la redessine 100 ms après une ouverture venue d'un autre onglet (« Apporter mon matériel »).
    const edition = document.getElementById('conteneurEditionEchelle');
    MenuSelection.rendre(emplacement, {
        idMenu: 'menuEchelles',
        elements: echellesDansBibliotheque.map(e => ({ id: e.id, nom: e.nom })),
        idOuvert: (echelleTemplateActuelle && edition && !edition.classList.contains('u-hide')) ? echelleTemplateActuelle.id : null,
        libelleAucun: 'Aucune échelle ouverte',
        libelleMenu: 'Échelle ouverte',
        phraseVide: 'Crée une nouvelle échelle ou puise dans la bibliothèque',
        ouvrir: ouvrirEchelleDepuisListe
    });
}

/**
 * #1155 (lot 2 des bibliothèques en deux colonnes) — LA LIGNE EN CLAIR D'UNE RANGÉE : le nombre
 * de niveaux, puis l'auteur quand ce n'est pas l'utilisateur actif (même lecture que les grilles,
 * `ligneGrilleBibliotheque`). Remplace « 4 niveau(x) • par … • discipline » et la marque
 * « (gabarit) » (les grilles l'ont perdue au lot 1). Texte brut : la fenêtre l'échappe.
 */
function ligneEchelleBibliotheque(echelle, auteurActif) {
    const nb = (echelle && Array.isArray(echelle.niveaux)) ? echelle.niveaux.filter(Boolean).length : 0;
    const parts = [nb + (nb > 1 ? ' niveaux' : ' niveau')];
    const auteur = (echelle.metadata_cc && echelle.metadata_cc.auteur_original) || echelle.auteur || '';
    if (auteur && auteur !== auteurActif) parts.push('par ' + (window.BibliothequeUI ? window.BibliothequeUI.auteurAffiche(auteur) : auteur));
    return parts.join(' · ');
}

/**
 * #1155 — L'aperçu qu'ouvre le nom d'une rangée : la description, la provenance, puis les niveaux
 * dans l'ordre (nom, code, bornes s'il y en a ; les bornes dites comme dans l'éditeur).
 */
function apercuEchelleBibliotheque(echelle) {
    const niveaux = (echelle && Array.isArray(echelle.niveaux)) ? echelle.niveaux.filter(Boolean) : [];
    const paragraphes = [echelle.description || '', BibliothequeUI.formaterInspireDe(echelle)];
    if (!niveaux.length) paragraphes.push('Aucun niveau.');
    const borne = (v) => (typeof v === 'number' && isFinite(v)) ? formaterPourcentage(v) : '';
    return {
        paragraphes: paragraphes,
        lignes: niveaux.map(n => {
            const min = borne(n.min);
            const max = borne(n.max);
            return [n.nom || 'Sans nom', n.code || '', (min && max) ? min + ' – ' + max : ''];
        })
    };
}

/**
 * Les données de la bibliothèque des échelles. #1155 : des rangées pour la fenêtre en deux
 * colonnes (`BibliothequeUI.creerFenetreDeuxColonnes`), plus aucun HTML. Mêmes gestes, mêmes
 * fonctions de données qu'avant ; seuls la place et le libellé changent.
 */
async function preparerDonneesBibliothequeEchelles() {
    const echelles = await db.get(cle('echellesTemplates')) || [];
    // Beta 99.39 (A.0) : masque les items démo en mode normal
    const echellesDansBibliotheque = BibliothequeUI.filtrerParModeDemo(
        echelles.filter(e => e.dansBibliotheque !== false)
    );
    const toutesBibliotheque = await obtenirToutesLesEchellesBibliotheque();
    const echellesDisponibles = BibliothequeUI.filtrerParModeDemo(toutesBibliotheque);
    // #291 — réunion des deux magasins avant analyse (cf. grilles.js).
    const doublonsDetectes = analyserDoublons(
        reunirSources(echellesDansBibliotheque, echellesDisponibles), 'nom');
    // #291 — la puce d'identifiant ne s'affiche que sur une rangée que le bandeau nomme.
    const idsNommes = new Set();
    doublonsDetectes.forEach(groupe => groupe.exemplaires.forEach(ex => idsNommes.add(ex.id)));

    // #327 — dossiers de classement (couche par-dessus, range par identité).
    const repsEchelles = (window.repertoiresBibliotheque && typeof window.repertoiresBibliotheque.obtenir === 'function')
        ? window.repertoiresBibliotheque.obtenir('echelles')
        : [];
    const repParEchelle = {};
    repsEchelles.forEach(r => (r.itemIds || []).forEach(id => { repParEchelle[id] = r.id; }));

    const auteurActif = BibliothequeUI.obtenirAuteurActif();

    // « Aussi dans ta bibliothèque » : la relation unique (`BibliothequeUI.lieeAExemplaire`), la même
    // que « Déjà dans ce trimestre » plus bas. Pas `dansBibliotheque`, qui veut dire « dans le menu
    // de l'écran » sur une échelle du trimestre.
    const rangeesTrimestre = echellesDansBibliotheque.map(echelle => {
        const rangee = {
            id: echelle.id,
            nom: BibliothequeUI.formaterTitre(echelle.nom || 'Sans titre'),
            ligne: ligneEchelleBibliotheque(echelle, auteurActif),
            afficherId: idsNommes.has(echelle.id),
            apercu: apercuEchelleBibliotheque(echelle),
            dansBibliotheque: toutesBibliotheque.some(ex => BibliothequeUI.lieeAExemplaire(echelle, ex)),
            menu: [
                { label: 'Dupliquer', action: 'dupliquerEchelleBibliotheque', param: echelle.id, title: 'Créer une copie' },
                { label: 'Exporter pour partager', action: 'partageExport.exporterPourPartager', param: 'echelle', param2: echelle.id, title: 'Générer un fichier .luciole signé à transmettre (#329)' },
                { separateur: true },
                { label: 'Retirer de ce trimestre', action: 'retirerEchelleDeBibliotheque', param: echelle.id, classe: 'btn-supprimer', title: 'L\'échelle quitte le menu de l\'écran ; ses données sont conservées' },
                { label: 'Supprimer définitivement', action: 'supprimerEchelleDefinitivement', param: echelle.id, classe: 'btn-supprimer', title: 'Supprimer définitivement' }
            ]
        };
        if (rangee.dansBibliotheque) {
            rangee.etat = 'Aussi dans ta bibliothèque';
        } else {
            rangee.passage = { label: 'Garder dans ma bibliothèque', action: 'garderEchelleDansBibliotheque', param: echelle.id, sens: 'versBibliotheque' };
        }
        return rangee;
    });

    // #327 — rangées à plat, chacune avec son dossier ; le menu de la barre filtre.
    const rangeesBibliotheque = echellesDisponibles.map(echelle => {
        const dejaPresent = echelles.some(e => BibliothequeUI.lieeAExemplaire(e, echelle) && e.dansBibliotheque !== false);
        const repCourant = repParEchelle[echelle.id] || null;
        const menu = [];
        repsEchelles.forEach(r => {
            if (r.id !== repCourant) {
                menu.push({ label: 'Classer dans : ' + r.nom, action: 'BibliothequeUI.repertoires.classer', param: 'echelles', param2: echelle.id, param3: r.id, title: 'Ranger dans ce dossier' });
            }
        });
        if (repCourant) {
            menu.push({ label: 'Retirer du dossier', action: 'BibliothequeUI.repertoires.retirer', param: 'echelles', param2: echelle.id, title: 'Sortir du dossier (repasse en non classées)' });
        }
        if (menu.length) menu.push({ separateur: true });
        menu.push({ label: 'Supprimer de ma bibliothèque', action: 'supprimerEchelleDeBibliothequePartagee', param: echelle.id, classe: 'btn-supprimer', title: 'Supprimer définitivement de la bibliothèque' });

        const rangee = {
            id: echelle.id,
            nom: BibliothequeUI.formaterTitre(echelle.nom || 'Sans titre'),
            ligne: ligneEchelleBibliotheque(echelle, auteurActif),
            afficherId: idsNommes.has(echelle.id),
            dossier: repCourant,
            apercu: apercuEchelleBibliotheque(echelle),
            dejaPresent: dejaPresent,
            menu: menu
        };
        if (dejaPresent) {
            rangee.etat = 'Déjà dans ce trimestre';
        } else {
            rangee.passage = { label: 'Utiliser dans ce trimestre', action: 'ajouterEchelleIndividuelle', param: echelle.id, sens: 'versTrimestre' };
        }
        return rangee;
    });

    // Import trimestre
    const trimestresDisponibles = listerTrimestresAvecEchelles();

    return { rangeesTrimestre, rangeesBibliotheque, doublonsDetectes, trimestresDisponibles, repsEchelles, echellesDansBibliotheque };
}

async function afficherBibliothequeEchelles() {
    // #327 — la biblio « echelles » auprès du moteur des dossiers (idempotent) : ses gestes
    // (créer, renommer, classer…) redessinent la fenêtre par ce rappel. #1155 : plus de
    // « select » de dossier par cartes (`renderLigneDossierSelect`), donc plus de `labelItem`.
    BibliothequeUI.repertoires.enregistrer('echelles', {
        rafraichir: afficherBibliothequeEchelles
    });

    const data = await preparerDonneesBibliothequeEchelles();

    // #293 — « Masquer ce qui est déjà dans ce trimestre » (même préférence qu'avant).
    const rangeesBibliotheque = BibliothequeUI.filtrerParDejaPresent(data.rangeesBibliotheque);
    const toutesMasquees = data.rangeesBibliotheque.length > 0 && rangeesBibliotheque.length === 0;
    const horsBibliotheque = data.rangeesTrimestre.filter(r => !r.dansBibliotheque).length;

    BibliothequeUI.creerFenetreDeuxColonnes({
        modalId: 'modalBibliothequeEchelles',
        titre: 'Bibliothèque d\'échelles de performance',
        menuFichiers: [
            { label: 'Importer des échelles', action: 'ouvrirFilePickerImportEchelles' },
            { label: 'Importer le partage d\'une ou d\'un collègue', action: 'partageImport.ouvrirSelecteurFichier' },
            { separateur: true },
            { label: 'Exporter les échelles de ce trimestre', action: 'exporterEchelles' },
            { note: 'Fichiers .json et .luciole' }
        ],
        champsFichier: [{ id: 'fichier-import-echelles-modal', accept: '.json', onChange: 'importerEchelles' }],
        avantColonnes: BibliothequeUI.renderAvertissementDoublons(data.doublonsDetectes, {
            famille: 'echelles',
            itemsSelection: data.echellesDansBibliotheque,
            mots: { selection: 'Dans ce trimestre', bibliotheque: 'Dans ta bibliothèque', retirer: 'Retirer de ce trimestre (données conservées)' },
            actions: {
                retirer: 'retirerEchelleDeBibliotheque',
                supprimer: 'supprimerEchelleDefinitivement',
                supprimerPartagee: 'supprimerEchelleDeBibliothequePartagee'
            }
        }),
        trimestre: {
            titre: 'Dans ce trimestre',
            phrase: 'Les échelles que le menu de l\'écran te propose pendant ce trimestre. Ce que tu y modifies ne change pas l\'exemplaire de ta bibliothèque.',
            idListe: 'listeEchellesDansBibliotheque',
            rangees: data.rangeesTrimestre,
            vide: 'Aucune échelle dans ce trimestre. Prends-en une dans ta bibliothèque, ou crée-la avec « + Nouvelle échelle ».',
            boutonEntete: horsBibliotheque >= 2
                ? { label: 'Tout garder dans ma bibliothèque', action: 'ajouterMesEchellesALaBibliotheque' }
                : null,
            // #479 (1.296) — au pied de « Dans ce trimestre », comme pour les grilles et les pratiques :
            // l'échelle d'un autre trimestre est copiée dans le trimestre actif (`copierEchelleDepuisTrimestre`).
            importAutreTrimestre: {
                titre: 'Importer depuis un autre trimestre',
                selectId: 'selectTrimestreImportEchelles',
                apercuId: 'previewEchellesTrimestre',
                options: data.trimestresDisponibles.map(t => ({ value: t.id, label: `${t.nom} (${t.nombre} échelle${t.nombre > 1 ? 's' : ''})` })),
                actionVoir: 'afficherEchellesTrimestreModal',
                libelleVoir: 'Voir les échelles',
                actionTout: 'importerToutEchellesTrimestreModal',
                tooltipTout: 'import-trimestre-tout-echelles'
            }
        },
        bibliotheque: {
            titre: 'Dans ta bibliothèque',
            // Sans « C'est d'ici que tu peux les partager. » : même raison qu'au lot 1 (le partage
            // est sur la rangée du trimestre ; l'export depuis la bibliothèque est inscrit au plan).
            phrase: 'Les échelles que tu gardes pour tous tes trimestres.',
            idListe: 'listeEchellesDisponibles',
            compte: data.rangeesBibliotheque.length,
            rangees: rangeesBibliotheque,
            vide: toutesMasquees
                ? 'Toutes les échelles de ta bibliothèque sont déjà dans ce trimestre.'
                : 'Ta bibliothèque est vide. Garde-y une échelle de ce trimestre pour la retrouver plus tard.',
            videFiltre: 'Aucune échelle dans ce dossier.',
            dossiers: {
                biblio: 'echelles',
                reps: data.repsEchelles.map(r => ({ id: r.id, nom: r.nom })),
                refreshFn: 'afficherBibliothequeEchelles',
                masquerLibelle: 'Masquer ce qui est déjà dans ce trimestre',
                labelPluriel: 'échelles'
            },
            partages: window.partageSection ? partageSection.rangeesDeuxColonnes('echelle') : null
        }
    });
}

/**
 * ✅ AJOUT (8 décembre 2025) : Retirer une échelle de la bibliothèque (soft delete)
 * @param {string} id - ID de l'échelle à retirer
 */
/**
 * ✅ AJOUT (8 décembre 2025) : Ajoute une échelle individuelle à la bibliothèque
 */
async function ajouterEchelleIndividuelle(id) {
    try {
        // ⚠ La garde d'identité de #476 doit voir la collection telle qu'elle
        // est AU MOMENT DE L'ÉCRITURE : lue hors file, elle laisserait passer
        // un doublon ajouté entre-temps. Tout le geste entre donc dans la file,
        // et les deux messages sortent APRÈS — la file ne porte que l'écriture.
        let echelle = null;
        let nomEnConflit = null;
        let sourceIntrouvable = false;

        const ecritLotF = await db.modifier(cle('echellesTemplates'), async (lues) => {
            let echelles = lues || [];
            let trouvee = echelles.find(e => e.id === id);
            if (!trouvee) {
                trouvee = echelles.find(e => e.idOriginal === id);
            }

            if (!trouvee) {
                const toutesEchelles = await obtenirToutesLesEchellesBibliotheque();
                const echelleSource = toutesEchelles.find(e => e.id === id);
                if (!echelleSource) {
                    sourceIntrouvable = true;
                    return undefined;
                }
                // Générer un nouvel ID pour éviter les conflits (pattern Productions)
                const nouvelId = genererIdUnique('ECH_');
                // #1298 (19 nov. 2026) — copie PROFONDE (`niveaux`, `config`) : voir `ajouterGrilleIndividuelle`.
                trouvee = {
                    ...JSON.parse(JSON.stringify(echelleSource)),
                    id: nouvelId,
                    idOriginal: echelleSource.id,
                    dansBibliotheque: true,
                    dateImport: new Date().toISOString()
                };
                // #476 — garde d'identité au point d'écriture (cf. grilles.js).
                const gardeEchelle = ajouterAvecGardeIdentite(echelles, trouvee);
                if (!gardeEchelle.ajoute) {
                    nomEnConflit = (gardeEchelle.conflit && gardeEchelle.conflit.nom) || 'Une échelle';
                    return undefined;
                }
                echelles = gardeEchelle.liste;
            } else {
                trouvee.dansBibliotheque = true;
            }

            echelle = trouvee;
            return echelles;
        }, []);
        if (ecritLotF !== undefined && window.annoncerEcritureUsager) window.annoncerEcritureUsager(cle('echellesTemplates'));   // lot F : geste hors témoin (ajouterEchelleIndividuelle)

        if (nomEnConflit) {
            notifications.warning(`« ${nomEnConflit} » est déjà dans ce trimestre.`, `Pour en avoir un second exemplaire, utilise « Dupliquer ».`);
            return;
        }
        if (sourceIntrouvable) {
            notifications.erreur('Échelle introuvable');
            return;
        }
        if (!echelle) return;

        // ⚠ Relecture-vérification : `db.set` refuse en silence (cf. grilles.js).
        const verifEchelle = await db.get(cle('echellesTemplates')) || [];

        fermerModalBibliothequeEchelles();
        await afficherListeEchelles();
        await afficherBibliothequeEchelles();

        if (!verifEchelle.some(e => e.id === echelle.id)) {
            console.error('[echelles] Écriture non confirmée —', echelle.id, 'absente après db.set.');
            notifications.erreur(`« ${echelle.nom || 'Échelle'} » n'a PAS pu être ajoutée.`, `L'enregistrement a été refusé. Ouvre la console pour la raison.`);
            return;
        }

        notifications.succes('Échelle ajoutée à ce trimestre !');
    } catch (error) {
        console.error('Erreur lors de l\'ajout:', error);
        notifications.erreur('Erreur lors de l\'ajout de l\'échelle');
    }
}

// #1160 (1.286) — lu par l'enseignant·e après « Retirer de ce trimestre ». Mots PROPOSÉS, calqués sur ceux des
// pratiques (validés le 6 déc. 2026) ; à valider (RAPPORT-2026-12-22-lot-B-ce-qui-reste.md).
const motEchelleRetireeDuTrimestre = (nom) => `L'échelle « ${nom} » est retirée de ce trimestre. `
    + 'Elle reste dans ta bibliothèque : « Utiliser dans ce trimestre » la ramène.';

/**
 * « Retirer de ce trimestre ».
 * #1160 (1.286, règle approuvée par Grégoire le 22 déc. 2026 : celle des pratiques, #1066) — une échelle sans
 * exemplaire dans la bibliothèque y est d'abord copiée, par l'écriture de « Garder dans ma bibliothèque → », puis
 * retirée : sinon plus aucun écran ne la montrait. Si la copie échoue, rien n'est retiré et l'écran le dit.
 * Source seulement : une échelle retirée ainsi avant la 1.286 reste telle quelle chez les gens.
 * @param {string} id - ID de l'échelle à retirer
 */
async function retirerEchelleDeBibliotheque(id) {
    const visee = (await db.get(cle('echellesTemplates')) || []).find(e => e && e.id === id);
    if (!visee) return;

    const estGardee = async () => (await obtenirToutesLesEchellesBibliotheque() || [])
        .some(ex => BibliothequeUI.lieeAExemplaire(visee, ex));
    try {
        if (!(await estGardee())) {
            await importerEchellesDansBibliotheque([visee]);
            if (!(await estGardee())) throw new Error('exemplaire absent de la bibliothèque après l\'ajout');
        }
    } catch (error) {
        console.error('Erreur lors de la copie dans la bibliothèque avant le retrait :', error);
        notifications.erreur('L\'échelle n\'a pas pu être copiée dans ta bibliothèque : elle n\'est pas retirée de ce trimestre.');
        return;
    }

    let retiree = false;
    const ecritLotF = await db.modifier(cle('echellesTemplates'), (lues) => {
        const echelles = lues || [];
        const echelle = echelles.find(e => e.id === id);
        if (!echelle) return undefined;

        // Soft delete : marquer comme non présente dans la bibliothèque
        echelle.dansBibliotheque = false;
        retiree = true;
        return echelles;
    }, []);
    if (ecritLotF !== undefined && window.annoncerEcritureUsager) window.annoncerEcritureUsager(cle('echellesTemplates'));   // lot F : geste hors témoin (retirerEchelleDeBibliotheque)

    // Rafraîchir les affichages
    await afficherListeEchelles();
    fermerModalBibliothequeEchelles();
    await afficherBibliothequeEchelles();

    if (retiree) notifications.succes(motEchelleRetireeDuTrimestre(visee.nom || 'sans nom'));
}

/**
 * ✅ AJOUT (28 janvier 2026) : Supprimer définitivement une échelle (hard delete)
 * @param {string} id - ID de l'échelle à supprimer
 */
async function supprimerEchelleDefinitivement(id) {
    // #648 (3 septembre 2026) — ce chemin vide l'ancrage ET la Bibliothèque. Le
    // remplacement passe d'abord, par le chemin partagé des trois gestes de
    // Conception (supprimerOuRemplacerEchelle) ; sans porteur, la question
    // d'avant, mot pour mot. Le commentaire #650 qui disait « ce chemin ne
    // vérifie aucune dépendance » n'a plus lieu d'être : il en vérifie autant
    // que les autres, parce que c'est le même code.
    // ⚠ Lecture hors file, pour NOMMER l'échelle dans la question.
    const echelles = await db.get(cle('echellesTemplates')) || [];
    const echelle = echelles.find(e => e.id === id);
    if (!echelle) return;

    //
    // #1155 (25 oct. 2026) — L'EXEMPLAIRE DE LA BIBLIOTHÈQUE RESTE : la décision de Grégoire pour les
    // grilles (#1154), étendue par Cowork aux échelles (consigne du lot 2, § 3.2). Ce chemin le
    // retirait aussi ; la fenêtre en deux colonnes présente deux exemplaires séparés, et
    // « ← Utiliser dans ce trimestre » ramène l'échelle. La question le dit
    // (`_phraseExemplaireEchelle`, dans `supprimerOuRemplacerEchelle`).
    // Stock : les échelles déjà supprimées ont perdu le leur ; rien ne se répare.
    const resultat = await supprimerOuRemplacerEchelle(id, {
        questionSimple: `Supprimer définitivement l'échelle «${echelle.nom}» ?\n\nCette action est irréversible.`
    });
    if (!resultat.supprimee) return;

    // Rafraîchir UI
    fermerModalBibliothequeEchelles();
    await afficherListeEchelles();
    await afficherBibliothequeEchelles();
    notifierEchelleSupprimee(resultat);
}

/**
 * Supprimer une échelle de la Bibliothèque uniquement (Section 2)
 * @param {string} id - ID de l'échelle à supprimer
 */
async function supprimerEchelleDeBibliothequePartagee(id) {
    const biblio = typeof obtenirToutesLesEchellesBibliotheque === 'function'
        ? await obtenirToutesLesEchellesBibliotheque()
        : [];
    const echelle = biblio.find(e => e.id === id);
    if (!echelle) return;

    // #1007 : le codex proposé s'il n'est pas à jour, avant la question habituelle.
    if (typeof Codex !== 'undefined' && !(await Codex.proposerAvantSuppression('echelleBibliotheque'))) return;
    if (!(await uiDialogues.confirmerAction({ message: `Supprimer définitivement «${echelle.nom || 'Sans titre'}» de la Bibliothèque ?\n\nCette action est irréversible.`, preformate: true, texteConfirmer: 'Supprimer', variante: 'danger' }))) return;

    // #468/CO-25 (21 août 2026) : poser le tombstone AVANT le retrait. Sans lui,
    // un gabarit fourni par défaut revenait au prochain chargement — la
    // suppression semblait marcher, puis se défaisait toute seule.
    if (window.IDS_GABARITS_HARDCODES && window.IDS_GABARITS_HARDCODES.includes(id)) {
        window.marquerRessourceSupprimee(id);
    }

    await retirerEchelleDeLaBibliotheque(id);

    fermerModalBibliothequeEchelles();
    await afficherBibliothequeEchelles();
}

/**
 * Ajouter toutes les échelles locales à la Bibliothèque
 */
async function ajouterMesEchellesALaBibliotheque() {
    try {
        const echelles = await db.get(cle('echellesTemplates')) || [];

        if (echelles.length === 0) {
            notifications.warning('Aucune échelle à ajouter.', 'Crée d\'abord des échelles.');
            return;
        }

        if (!(await uiDialogues.confirmerAction({ message: `Veux-tu ajouter tes ${echelles.length} échelle(s) à la Bibliothèque ?\n\nElles seront disponibles dans tous tes trimestres et pourront être partagées avec des collègues.`, preformate: true, texteConfirmer: 'Ajouter' }))) return;

        const resultat = await importerEchellesDansBibliotheque(echelles);

        fermerModalBibliothequeEchelles();
        await afficherBibliothequeEchelles();

        if (resultat.ajoutees > 0) {
            notifications.succes(
                `${resultat.ajoutees} échelle(s) ajoutée(s) à la bibliothèque !`,
                resultat.existantes > 0 ? `${resultat.existantes} étai(en)t déjà présente(s).` : ''
            );
        } else {
            notifications.info('Toutes tes échelles étaient déjà dans la bibliothèque.');
        }
    } catch (error) {
        console.error('Erreur lors de l\'ajout à la bibliothèque:', error);
        notifications.erreur('Erreur lors de l\'ajout des échelles à la bibliothèque.');
    }
}

/**
 * #1155 — « Garder dans ma bibliothèque → » : pour UNE échelle, ce que « Tout garder dans ma
 * bibliothèque » fait pour toutes — la même écriture (`importerEchellesDansBibliotheque`). Sans la
 * confirmation du geste groupé : il n'ajoute qu'un exemplaire, qui se supprime d'un geste.
 * @param {string} id - ID de l'échelle du trimestre
 */
async function garderEchelleDansBibliotheque(id) {
    try {
        const echelles = await db.get(cle('echellesTemplates')) || [];
        const echelle = echelles.find(e => e.id === id);
        if (!echelle) {
            notifications.erreur('Échelle introuvable');
            return;
        }

        const resultat = await importerEchellesDansBibliotheque([echelle]);

        fermerModalBibliothequeEchelles();
        await afficherBibliothequeEchelles();

        if (resultat.ajoutees > 0) {
            notifications.succes('Échelle ajoutée à la bibliothèque !');
        } else {
            notifications.info('Cette échelle était déjà dans la bibliothèque.');
        }
    } catch (error) {
        console.error('Erreur lors de l\'ajout à la bibliothèque:', error);
        notifications.erreur('Erreur lors de l\'ajout de l\'échelle à la bibliothèque.');
    }
}

/**
 * ✅ AJOUT (28 janvier 2026) : Dupliquer une échelle dans la bibliothèque
 * @param {string} id - ID de l'échelle à dupliquer
 */
async function dupliquerEchelleBibliotheque(id) {
    // #476 volet 2 — séquence partagée (BibliothequeUI.dupliquerVersBibliotheque).
    await BibliothequeUI.dupliquerVersBibliotheque({
        id: id,
        prefixeId: 'ECH_',
        modifierListe: (mutateur) => db.modifier(cle('echellesTemplates'), mutateur, []), // security-ok: la liste écrite est la collection lue en stockage, augmentée d'une copie forgée localement — aucune source externe
        nommerLaCopie: (copie, source, liste) => { copie.nom = nommerCopie(source.nom, liste); },
        forgerProvenance: (source) => BibliothequeUI.forgerInspireDe(source),
        siIntrouvable: () => notifications.erreur('Échelle introuvable'),
        rafraichirUI: async () => {
            fermerModalBibliothequeEchelles();
            await afficherListeEchelles();
            await afficherBibliothequeEchelles();
        }
    });
}

// #327 — filtrerEchellesParDiscipline + filtrerEchellesBibliotheque retirés :
// les filtres discipline/pratique n'existent plus (incohérents avec l'organisation
// par dossiers). Remplacés par la zone « Mes dossiers » + le groupage par dossier
// dans afficherBibliothequeEchelles.

/**
 * ✅ AJOUT (8 décembre 2025) : Fermer le modal de bibliothèque
 */
function fermerModalBibliothequeEchelles() {
    BibliothequeUI.fermerModal('modalBibliothequeEchelles');
}

/* ===================================================================
   IMPORT D'UNE ÉCHELLE D'UN AUTRE TRIMESTRE (#479, 1.296)
   Même modèle que les grilles et les pratiques : l'échelle du trimestre source est
   COPIÉE dans le trimestre actif (identifiant neuf, provenance), la source n'est
   jamais écrite. `echellesTemplates` est rangée par trimestre (#358) : `cleSource`
   rend toujours `<trimestre>_echellesTemplates`, et tout trimestre autre que l'actif
   qui a des échelles est une source.

   Avant ce lot, le geste cherchait les clés finissant par `_echelles`, que rien
   n'écrit : aucun trimestre n'était offert, et le magasin des échelles reçues
   (`partage_echelles`) passait pour un trimestre. Ce chemin est retiré.
   =================================================================== */

/**
 * Les trimestres, autres que l'actif, qui ont des échelles.
 * Rien n'est offert quand le trimestre actif est clos : la copie s'y écrirait.
 * @returns {Array<{id:string, nom:string, nombre:number}>}
 */
function listerTrimestresAvecEchelles() {
    if (typeof obtenirTrimestres !== 'function' || typeof cleSource !== 'function') return [];
    if (window.estTrimestreArchive && window.estTrimestreArchive()) return [];
    const actif = (typeof obtenirTrimestreId === 'function') ? obtenirTrimestreId() : (window.trimestreActif || '');
    const resultat = [];
    (obtenirTrimestres() || []).forEach(t => {
        if (!t || !t.id || t.id === actif) return;
        const echelles = lireEchellesDuTrimestre(t.id);
        if (echelles.length > 0) {
            resultat.push({ id: t.id, nom: t.nom || t.id, nombre: echelles.length });
        }
    });
    resultat.sort((a, b) => String(b.id).localeCompare(String(a.id)));
    return resultat;
}

/** Les échelles d'un trimestre nommé, lues sans changer de trimestre. Lecture seule. */
function lireEchellesDuTrimestre(srcId) {
    const echelles = db.getSync(cleSource('echellesTemplates', srcId), []);
    return Array.isArray(echelles) ? echelles.filter(e => e && e.id) : [];
}

/**
 * Prépare la copie d'une échelle d'un autre trimestre. Fonction sans écriture.
 * Copie en profondeur (#1298) : niveaux, valeurs, configuration et repères de maîtrise
 * suivent tels quels, et rien n'est partagé avec la source. La copie porte un identifiant
 * neuf, sa provenance (`inspireDe`, avec l'identifiant de la source) et le trimestre d'où
 * elle vient (`inspireDeTrimestre`). Elle ne garde pas `idOriginal` (#586 : la copie ne
 * répond pas à l'identifiant de sa source).
 */
function forgerCopieEchelleDepuisTrimestre(echelleSource, srcId) {
    const maintenant = new Date().toISOString();
    const copie = {
        ...JSON.parse(JSON.stringify(echelleSource)),
        id: genererIdUnique('ECH_'),
        auteur: BibliothequeUI.obtenirAuteurActif(),
        isDemo: false,
        inspireDe: BibliothequeUI.forgerInspireDe(echelleSource),
        inspireDeTrimestre: srcId,
        dansBibliotheque: true,
        dateCreation: maintenant,
        dateModification: maintenant
    };
    delete copie.metadata_cc;
    delete copie.auteurOriginal;
    delete copie.idOriginal;   // #586 : la copie ne répond pas à l'identifiant de sa source
    delete copie.dateImport;
    delete copie.dateAjoutBiblio;
    return copie;
}

/**
 * Copie une échelle d'un trimestre source dans le trimestre ACTIF.
 * La garde d'identité (#476) joue au moment d'écrire, dans la file de la clé : une
 * échelle déjà là (la même, ou une copie déjà importée de cette source) n'est pas
 * ajoutée une seconde fois, et l'exemplaire en place est rendu pour être nommé.
 * L'écriture passe par le témoin, qui refuse aussi un trimestre clos.
 * @returns {Promise<{ajoutee:boolean, conflit:Object|null, echelle:Object|null}>}
 */
async function copierEchelleDepuisTrimestre(echelleSource, srcId) {
    const copie = forgerCopieEchelleDepuisTrimestre(echelleSource, srcId);
    let garde = null;
    const ecrit = await modifierEtAnnoncer(cle('echellesTemplates'), (lues) => {
        garde = ajouterAvecGardeIdentite(lues || [], copie);
        return garde.ajoute ? garde.liste : undefined;
    }, [], { geste: 'Importer une échelle' });
    if (garde && !garde.ajoute) return { ajoutee: false, conflit: garde.conflit, echelle: null };
    if (ecrit === undefined) return { ajoutee: false, conflit: null, echelle: null };   // écriture refusée : le témoin l'a dit
    return { ajoutee: true, conflit: null, echelle: copie };
}

const MOT_IMPORT_ECHELLE_TRIMESTRE_CLOS = 'Import impossible : le trimestre actif est clos (consultation). Active un trimestre courant pour importer des échelles.';

/** État de la section d'import, à reposer après reconstruction du modal. */
function etatImportEchelles() {
    return BibliothequeUI.capturerImportTrimestre({
        modalId: 'modalBibliothequeEchelles',
        selects: ['selectTrimestreImportEchelles'],
        apercu: 'previewEchellesTrimestre'
    });
}

/** Bouton « Voir les échelles » : la liste des échelles du trimestre choisi, un bouton « Importer » par ligne. */
function afficherEchellesTrimestreModal() {
    const select = document.getElementById('selectTrimestreImportEchelles');
    const preview = document.getElementById('previewEchellesTrimestre');

    if (!select || !preview) return;

    const srcId = select.value;
    if (!srcId) {
        preview.classList.add('u-hide');
        return;
    }

    const echelles = lireEchellesDuTrimestre(srcId);

    if (echelles.length === 0) {
        preview.innerHTML = '<p class="biblio2-phrase">Aucune échelle trouvée.</p>';
        preview.classList.remove('u-hide');
        return;
    }

    // #1155 — l'aperçu vit dans la fenêtre en deux colonnes : des classes, aucun style en ligne.
    let html = '<ul class="biblio2-import-liste">';
    echelles.forEach(echelle => {
        const nbNiveaux = echelle.niveaux?.length || 0;
        const auteur = echelle.auteurOriginal ? ' · ' + echapperHtml(echelle.auteurOriginal) : '';
        html += `
            <li class="biblio2-import-rangee">
                <div>
                    <strong>${echapperHtml(echelle.nom || 'Sans titre')}</strong>${echelle.discipline ? ` - ${echapperHtml(echelle.discipline)}` : ''}
                    <p class="biblio2-rangee-meta">${nbNiveaux} niveau${nbNiveaux > 1 ? 'x' : ''}${auteur}</p>
                </div>
                <button type="button" data-action="importerUneEchelleTrimestre" data-param="${echapperAttribut(srcId)}" data-param2="${echapperAttribut(echelle.id)}" class="btn btn-secondaire">
                    Importer
                </button>
            </li>
        `;
    });
    html += '</ul>';

    preview.innerHTML = html;
    preview.classList.remove('u-hide');
}

/** Bouton « Tout importer » : copie les échelles du trimestre choisi dans le trimestre actif. */
async function importerToutEchellesTrimestreModal() {
    if (window.estTrimestreArchive && window.estTrimestreArchive()) {
        notifications.warning(MOT_IMPORT_ECHELLE_TRIMESTRE_CLOS);
        return;
    }
    const select = document.getElementById('selectTrimestreImportEchelles');
    if (!select || !select.value) {
        notifications.warning('Sélectionne d\'abord un trimestre.');
        return;
    }

    const srcId = select.value;
    const trimestreSource = (obtenirTrimestres() || []).find(t => t && t.id === srcId);
    const nomTrimestre = (trimestreSource && trimestreSource.nom) || srcId;
    const echelles = lireEchellesDuTrimestre(srcId);

    if (echelles.length === 0) {
        notifications.info('Aucune échelle à importer dans ce trimestre.');
        return;
    }

    const confirmation = await uiDialogues.confirmerAction({ texteConfirmer: 'Importer', message:
        `Veux-tu importer les ${echelles.length} échelle(s) de ${nomTrimestre} dans ce trimestre ?\n\n` +
        'Chaque échelle est COPIÉE (l\'original du trimestre source reste intact).'
    });

    if (!confirmation) return;

    // L'import reconstruit le modal : sans capture/restauration, le trimestre
    // choisi, l'aperçu déplié et le défilement disparaissent avec l'ancien DOM.
    const etatSection = etatImportEchelles();

    let ajoutees = 0;
    let existantes = 0;
    for (const echelle of echelles) {
        const res = await copierEchelleDepuisTrimestre(echelle, srcId);
        if (res.ajoutee) ajoutees++;
        else if (res.conflit) existantes++;
    }

    fermerModalBibliothequeEchelles();
    await afficherListeEchelles();
    await afficherBibliothequeEchelles();
    await BibliothequeUI.restaurerImportTrimestre(etatSection, afficherEchellesTrimestreModal);

    // Une écriture refusée (ni copiée ni déjà là) a déjà été dite par le témoin : pas de « terminé » par-dessus.
    if (ajoutees + existantes < echelles.length) return;
    notifications.succes('Import terminé', `${ajoutees} échelle(s) copiée(s) • ${existantes} déjà dans ce trimestre.`);
}

/**
 * Bouton « Importer » d'une ligne de l'aperçu : copie une seule échelle du trimestre source.
 * @param {string} srcId - le trimestre source
 * @param {string} echelleId - l'échelle dans ce trimestre
 */
async function importerUneEchelleTrimestre(srcId, echelleId) {
    if (window.estTrimestreArchive && window.estTrimestreArchive()) {
        notifications.warning(MOT_IMPORT_ECHELLE_TRIMESTRE_CLOS);
        return;
    }
    const echelle = lireEchellesDuTrimestre(srcId).find(e => e.id === echelleId);

    if (!echelle) {
        notifications.erreur('Échelle introuvable.');
        return;
    }

    // L'import reconstruit le modal : sans capture/restauration, le trimestre
    // choisi, l'aperçu déplié et le défilement disparaissent avec l'ancien DOM.
    const etatSection = etatImportEchelles();

    const res = await copierEchelleDepuisTrimestre(echelle, srcId);

    if (res.conflit) {
        notifications.warning(`« ${res.conflit.nom || 'Une échelle'} » est déjà dans ce trimestre.`, `Pour en avoir un second exemplaire, utilise « Dupliquer ».`);
        return;
    }
    if (!res.ajoutee) return;   // écriture refusée : le témoin l'a dit

    fermerModalBibliothequeEchelles();
    await afficherListeEchelles();
    await afficherBibliothequeEchelles();
    await BibliothequeUI.restaurerImportTrimestre(etatSection, afficherEchellesTrimestreModal);
    notifications.succes(`« ${echelle.nom || 'Échelle'} » importée dans ce trimestre.`);
}

async function creerNouvelleEchelle() {
    // Lot E1 (D3) : une échelle en cours de création ne se perd pas sans question.
    if (window.uiDialogues && !(await window.uiDialogues.quitterCreationSiConfirme('echelle'))) return;
    document.getElementById('accueilEchelles').classList.add('u-hide');
    document.getElementById('conteneurEditionEchelle').classList.remove('u-hide');

    // Note: Section optionsImportExportEchelles supprimée (Beta 92)
    // Les boutons Import/Export sont maintenant dans l'en-tête

    // Masquer les boutons Exporter, Importer, Dupliquer et Supprimer (mode création)
    // Note: Export/Import se font maintenant via la bibliothèque
    const btnDupliquer = document.getElementById('btnDupliquerEchelle');
    const btnSupprimer = document.getElementById('btnSupprimerEchelle');
    const btnExporterPDF = document.getElementById('btnExporterPDFEchelle');   // #1128
    if (btnExporterPDF) btnExporterPDF.classList.add('u-hide');
    if (btnDupliquer) btnDupliquer.classList.add('u-hide');
    if (btnSupprimer) btnSupprimer.classList.add('u-hide');
    rendreModeFicheEchelle(true);
    if (window.NotesEchelleCorrigee) window.NotesEchelleCorrigee.rafraichirLigne(null);   // #1080 (3.114) : une échelle en création n'a pas d'évaluation

    // #1042 — un exemple ouvert juste avant a verrouillé ce formulaire : le rouvrir d'abord.
    if (typeof BibliothequeUI !== 'undefined' && BibliothequeUI.quitterModeLectureSeuleDemo) BibliothequeUI.quitterModeLectureSeuleDemo(document.getElementById('conteneurEditionEchelle'));
    // Réinitialiser le formulaire
    document.getElementById('nomEchelleTemplate').value = '';
    document.getElementById('descriptionEchelle').value = '';

    // ✅ AJOUT (6 jan 2026) : Vider le panneau métadonnées (mode création)
    const panneauMeta = document.getElementById('panneauMetadonneesEchelle');
    if (panneauMeta) panneauMeta.innerHTML = '';

    // Initialiser avec 4 niveaux vides par défaut (structure typique)
    window._niveauxNouvelleEchelle = [
        { code: '', nom: '', min: 90, max: 100, valeurCalcul: 95, couleur: '#27ae60' },
        { code: '', nom: '', min: 75, max: 89, valeurCalcul: 82, couleur: '#3498db' },
        { code: '', nom: '', min: 60, max: 74, valeurCalcul: 67, couleur: '#f39c12' },
        { code: '', nom: '', min: 0, max: 59, valeurCalcul: 30, couleur: '#e74c3c' }
    ];

    // #555 lot 2 (e) — les repères d'une échelle NEUVE vivent dans un tampon
    // jusqu'à l'enregistrement, comme ses niveaux. Toujours vide au départ :
    // l'absence est l'état légitime, rien n'est deviné.
    window._reperesNouvelleEchelle = {};

    // Afficher les niveaux avec placeholders
    afficherNiveauxNouvelleEchelle();

    // Réinitialiser la référence à l'échelle actuelle ; une échelle en création n'est pas encore dans le menu
    echelleTemplateActuelle = null;
    MenuSelection.marquer('menuEchelles', null);

}

/**
 * Ajoute le premier niveau lors de la création d'une nouvelle échelle
 * Cette fonction est utilisée quand echelleTemplateActuelle est null
 */
function ajouterPremierNiveau() {
    // Créer une structure temporaire pour la nouvelle échelle
    // #574 — vide : aucune valeur choisie à la place de l'utilisateur (option B,
    // 28 août). L'enregistrement de l'échelle refuse un niveau incomplet.
    const niveauxTemp = [
        { code: '', nom: '', min: '', max: '', valeurCalcul: '', couleur: '#3498db' }
    ];

    // Stocker temporairement les niveaux
    window._niveauxNouvelleEchelle = niveauxTemp;

    // Afficher le tableau des niveaux avec le bouton pour en ajouter d'autres
    afficherNiveauxNouvelleEchelle();
}

/**
 * Affiche les niveaux pour une nouvelle échelle (pas encore sauvegardée)
 * Format identique aux échelles existantes avec placeholders
 */
/* ===============================
   🎓 NIVEAU SOLO ATTEINT — LE MENU DE L'ÉCHELLE (#542 lot 2)
   =============================== */

/**
 * Les cinq niveaux canoniques de la taxonomie SOLO, pour le menu « Niveau SOLO
 * atteint » des DEUX éditeurs d'échelle.
 *
 * ⚠⚠ DEUX SOLO, DEUX QUESTIONS DIFFÉRENTES — ET C'EST VOULU.
 *
 *   · SOLO sur le CRITÈRE de grille (`grilles.js`) : « quelle complexité ce
 *     critère EXIGE-t-il ? » — une VISÉE didactique. TROIS valeurs, parce qu'on
 *     ne conçoit jamais un critère qui vise l'unistructurel. C'est ce champ qui
 *     pilote l'IPB, lequel ne surveille que les critères « multistructurels »,
 *     les FONDATIONS.
 *
 *   · SOLO sur le NIVEAU d'échelle (ici) : « quelle complexité la réponse
 *     ATTEINT-elle ? » — un CONSTAT. CINQ valeurs, parce qu'une réponse, elle,
 *     peut être préstructurelle.
 *
 * ⮕ ON AJOUTE, ON NE DÉPLACE PAS (décision de Grégoire, 26 août 2026).
 *   Déplacer SOLO du critère vers l'échelle ferait perdre l'IPB : un élève qui
 *   bloque sur un critère « fondation » n'a pas les bases, tandis qu'un élève
 *   qui bute sur un critère de nuance bute sur ce qui est difficile pour tout le
 *   monde. Les compter pareil produirait des faux positifs en série.
 *
 * ⮕ QUE LES DEUX MENUS SOIENT VISIBLEMENT DIFFÉRENTS EST UN ACQUIS, PAS UN
 *   DÉFAUT : c'est ce qui apprend à l'utilisateur qu'il ne répond pas à la même
 *   question.
 *
 * ⮕ FACULTATIF, et ça compte : toutes les échelles n'ont pas de lecture SOLO —
 *   une échelle en pourcentages, une échelle A/B/C/D. « aucun » est une réponse
 *   légitime, pas un champ à remplir.
 *
 * ⮕ PAS D'ENTRÉE COMPOSITE, pas de sélection multiple : chaque lecteur du champ
 *   n'a qu'une étiquette à traiter. La nuance « I couvre aussi le
 *   préstructurel » reste dans la `description`, qui est le texte que l'élève
 *   lit.
 */
// ⮕ #542 lot 3, pas 2 — LA DESCRIPTION REJOINT LE LIBELLÉ, DANS LA MÊME SOURCE.
//
// Les quatre premières descriptions ne sont pas neuves : elles étaient écrites
// en dur dans `interpreterScoreIDME` (`profil-etudiant-sections-affichage.js`),
// choisies par une comparaison à 0,64 / 0,75 / 0,85 — les bornes de l'échelle de
// Grégoire recopiées dans le code. Elles sont RAPATRIÉES ici telles quelles :
// c'est leur mode de SÉLECTION qui était fautif, pas leur texte. Désormais elles
// sont attachées à l'étiquette SOLO du niveau, et c'est l'utilisateur qui décide
// quel niveau de SON échelle porte quelle étiquette.
//
// ⚠ « Préstructurel » est la SEULE description que le dépôt n'avait pas :
// l'ancien code n'en produisait que quatre, pour cinq niveaux SOLO. Celle-ci a
// donc été écrite à neuf, d'après la définition de la taxonomie —
// ✅ VALIDÉE PAR GRÉGOIRE le 27 août 2026, telle quelle.
//
// ✅ DÉCISION D4 DE LA PORTE TERRAIN (27 août) : « les longues ». Le dépôt
// portait TROIS formulations concurrentes des mêmes niveaux ; ce sont celles de
// la carte « Observation de la structure » qui sont retenues, reprises mot pour
// mot. Les courtes qui vivaient ici sont retirées — le chantier ne les empile
// pas à côté.
//
// ⏳ DEUX ÉCARTS SIGNALÉS À GRÉGOIRE, NON TRANCHÉS, ET VOLONTAIREMENT LAISSÉS :
//   · « préstructurel » garde sa formulation COURTE — il n'en existait pas de
//     longue à reprendre, et en écrire une serait décider d'un vocabulaire
//     pédagogique à sa place ;
//   · les quatre longues emploient « il/elle », un accord lourd que sa convention
//     d'écriture inclusive demande de reformuler. Elles sont reprises TELLES
//     QUELLES parce que sa décision porte sur ces textes-là ; la reformulation
//     est un geste distinct, et c'est le sien.
const NIVEAUX_SOLO_ECHELLE = [
    { valeur: 'prestructurel', libelle: 'Préstructurel',
      description: 'Aucun aspect pertinent n\'est traité' },
    { valeur: 'unistructurel', libelle: 'Unistructurel',
      description: 'À ce niveau unistructurel, l\'étudiant·e ne traite que d\'un seul aspect du savoir ou d\'un savoir-faire à la fois. L\'étudiant·e n\'a pas encore de réelle compréhension.' },
    { valeur: 'multistructurel', libelle: 'Multistructurel',
      description: 'À ce niveau multistructurel, l\'étudiant·e peut se concentrer sur plusieurs points pertinents à la fois. Cependant, il/elle les considère indépendamment.' },
    { valeur: 'relationnel', libelle: 'Relationnel',
      description: 'À ce niveau relationnel, l\'étudiant·e peut comprendre, lier et intégrer plusieurs aspects d\'une réponse dans un tout cohérent. Il/elle voit plusieurs aspects d\'une situation et sait l\'aborder de différentes façons.' },
    { valeur: 'abstrait_etendu', libelle: 'Abstrait étendu',
      description: 'À ce niveau abstrait étendu, l\'étudiant·e a la capacité de généraliser la structure au-delà de l\'information donnée. Il/elle comprend et il/elle est capable de transférer ses apprentissages à des contextes proches.' }
];

/**
 * #1117 (19 oct. 2026) — LE PALIER SOLO SUIT LE RÉGLAGE. Case « Activer l'observation de la
 * structure des résultats d'apprentissage » décochée (`afficherDescriptionsSOLO`), le champ
 * « Palier SOLO du niveau » n'est pas rendu, dans les deux éditeurs. Masquer n'écrit rien :
 * le `niveauSOLO` enregistré reste tel quel, et revient au menu quand la case est recochée.
 * Sans `obtenirPreference` (bancs), le champ est montré.
 * @param {Object} niveau
 * @param {string} attrs - les attributs `data-*` du `<select>` propres à l'éditeur
 */
function champPalierSOLONiveau(niveau, attrs) {
    if (typeof obtenirPreference === 'function' && obtenirPreference('afficherDescriptionsSOLO') === false) return '';
    return `
                <div class="groupe-form">
                    <label class="echelle-texte-detail">Palier SOLO du niveau
                        <span class="echelle-texte-petit"> (facultatif)</span>
                    </label>
                    <select class="controle-form"
                            ${attrs} data-champ="niveauSOLO">
                        ${optionsNiveauSOLOEchelle(niveau.niveauSOLO)}
                    </select>
                </div>`;
}

/**
 * #1362 (22 déc. 2026) — LA DESCRIPTION D'UN NIVEAU SE LIT ET SE CORRIGE DANS LE FORMULAIRE.
 * Vécu par Grégoire le 21 déc. : une échelle importée gardait ses descriptions (l'import les
 * laisse passer, 500 caractères au plus), le PDF de l'élève et le modèle de cartouche les
 * lisaient, mais aucun des deux éditeurs ne les montrait. UN SEUL producteur pour les deux,
 * comme le palier SOLO. Le champ est sous la grille des autres champs, sur toute la largeur.
 * @param {Object} niveau
 * @param {string} attrs - les attributs `data-*` du champ propres à l'éditeur
 */
const LONGUEUR_MAX_DESCRIPTION_NIVEAU = 500;   // la même borne que `SCHEMAS_IMPORT.echelle`
function champDescriptionNiveau(niveau, attrs) {
    return `
            <div class="groupe-form echelle-niveau-description">
                <label class="echelle-texte-detail">Description du niveau
                    <span class="echelle-texte-petit"> (facultatif)</span>
                </label>
                <textarea class="controle-form" rows="2" maxlength="${LONGUEUR_MAX_DESCRIPTION_NIVEAU}"
                          ${attrs} data-champ="description">${echapperHtml(niveau.description || '')}</textarea>
            </div>`;
}

/**
 * #1362 — écrit un champ dans un niveau. La description est élaguée et rognée à sa borne ;
 * effacée, elle s'écrit vide (#524, A.d : l'effacer est une décision légitime). Les autres
 * champs : tels quels.
 */
function poserChampNiveau(niveau, champ, valeur) {
    niveau[champ] = champ === 'description'
        ? String(valeur == null ? '' : valeur).trim().slice(0, LONGUEUR_MAX_DESCRIPTION_NIVEAU)
        : valeur;
}

/**
 * Rend les <option> du menu SOLO d'un niveau d'échelle.
 *
 * UN SEUL producteur pour les DEUX éditeurs : `echelles.js` en porte deux
 * copies du même formulaire, et toute duplication y a fini par diverger. C'est
 * le patron que #529 a eu à défaire (deux replis aux valeurs différentes selon
 * le chemin emprunté), et celui que #542 a rejoué dans la conversion.
 *
 * @param {string} valeurCourante - `niveauSOLO` du niveau, ou vide
 * @returns {string} les <option>, « aucun » en tête et sélectionné par défaut
 */
function optionsNiveauSOLOEchelle(valeurCourante) {
    const v = String(valeurCourante == null ? '' : valeurCourante);
    let html = `<option value=""${v === '' ? ' selected' : ''}>— aucun —</option>`;
    for (const n of NIVEAUX_SOLO_ECHELLE) {
        // `n` vient de la constante `NIVEAUX_SOLO_ECHELLE` — aucune donnée
        // utilisateur ici. On échappe quand même : la Défense E est un lint
        // STATIQUE, et lui poser une exemption reviendrait à lui apprendre à se
        // taire sur ce patron. Échapper une constante ne coûte rien ; une
        // exemption, elle, survit au jour où le contenu cesse d'être constant.
        html += `<option value="${echapperHtml(n.valeur)}"${v === n.valeur ? ' selected' : ''}>${echapperHtml(n.libelle)}</option>`;
    }
    return html;
}

function afficherNiveauxNouvelleEchelle() {
    rendreChaineEchelle(echelleNouvelleTampon());   // #1149, lot 3b : en création, la chaîne lit le tampon
    const container = document.getElementById('tableauNiveauxEchelle');
    const apercuContainer = document.getElementById('apercuEchelleNiveaux');
    const niveaux = window._niveauxNouvelleEchelle || [];

    if (niveaux.length === 0) {
        container.innerHTML = `
            <div style="padding: 20px; background: var(--bleu-tres-pale); border-radius: 8px; text-align: center; margin-bottom: 15px;">
                <p style="color: var(--gris-moyen); margin-bottom: 15px;">Aucun niveau défini.</p>
                <button class="btn btn-confirmer" data-action="ajouterPremierNiveau">
                    + Ajouter un niveau
                </button>
            </div>
        `;
        if (apercuContainer) apercuContainer.innerHTML = '';
        return;
    }

    // Placeholders pour guider l'utilisateur
    const placeholders = [
        { code: 'A', nom: 'Excellent' },
        { code: 'B', nom: 'Très bien' },
        { code: 'C', nom: 'Satisfaisant' },
        { code: 'D', nom: 'En développement' },
        { code: 'E', nom: 'Insuffisant' }
    ];

    const html = niveaux.map((niveau, index) => {
        const ph = placeholders[index] || { code: 'X', nom: 'Niveau' };
        return `
        <div class="item-liste" style="position: relative; padding: 15px 150px 15px 15px; background: var(--surface-conteneur, #162c36); margin-bottom: 10px;">
            ${/* Lot C (5 sept. 2026) — les chevrons et la corbeille en coin, sur la même ligne (le
                  modèle des productions) ; la cellule « Ordre » de la grille n'existe plus. */''}
            <div class="bloc-coin-outils">
                ${window.boutonsReordonnerBloc({
                    actionHaut: 'deplacerNiveauTempHaut', actionBas: 'deplacerNiveauTempBas',
                    param: index, premier: index === 0, dernier: index === niveaux.length - 1,
                    quoi: 'ce niveau'
                })}
                ${niveaux.length > 1 ? window.boutonRetirerBloc({
                    action: 'supprimerNiveauTemp',
                    param: index,
                    titre: 'Supprimer ce niveau'
                }) : ''}
            </div>
            <div class="echelle-niveau-grille">
                <div class="groupe-form">
                    <label class="echelle-texte-detail">Code <span class="champ-requis" title="Champ obligatoire">*</span></label>
                    <input type="text"
                           class="controle-form"
                           value="${echapperHtml(niveau.code)}"
                           placeholder="Ex: ${ph.code}"
                           maxlength="3"
                           data-on-change="modifierNiveauTempHandler" data-niveau-index="${index}" data-champ="code"
                           style="font-weight: 600; text-align: center;">
                </div>
                <div class="groupe-form">
                    <label class="echelle-texte-detail" data-tooltip="cn-echelle-niveau">Nom du niveau <span class="champ-requis" title="Champ obligatoire">*</span></label>
                    <input type="text"
                           class="controle-form"
                           value="${echapperHtml(niveau.nom)}"
                           placeholder="Ex: ${ph.nom}"
                           data-on-change="modifierNiveauTempHandler" data-niveau-index="${index}" data-champ="nom"
                           style="font-weight: 500;">
                </div>
                <div class="groupe-form">
                    <label class="echelle-texte-detail" data-tooltip="cn-echelle-plage">Min (%) <span class="champ-requis" title="Champ obligatoire">*</span></label>
                    <input type="number"
                           class="controle-form"
                           value="${echapperHtml(niveau.min)}"
                           min="0"
                           max="100"
                           data-on-change="modifierNiveauTempHandler" data-niveau-index="${index}" data-champ="min" data-parse-float>
                </div>
                <div class="groupe-form">
                    <label class="echelle-texte-detail" data-tooltip="cn-echelle-plage">Max (%) <span class="champ-requis" title="Champ obligatoire">*</span></label>
                    <input type="number"
                           class="controle-form"
                           value="${echapperHtml(niveau.max)}"
                           min="0"
                           max="100"
                           data-on-change="modifierNiveauTempHandler" data-niveau-index="${index}" data-champ="max" data-parse-float>
                </div>
                <div class="groupe-form">
                    <label class="echelle-texte-detail" data-tooltip="cn-echelle-valeur-ponctuelle">Valeur ponctuelle <span class="champ-requis" title="Champ obligatoire">*</span></label>
                    <input type="number"
                           class="controle-form"
                           value="${echapperHtml(niveau.valeurCalcul)}"
                           min="0"
                           max="100"
                           step="0.01"
                           data-on-change="modifierNiveauTempHandler" data-niveau-index="${index}" data-champ="valeurCalcul" data-parse-float>
                </div>
                <div class="groupe-form">
                    <label class="echelle-texte-detail">Couleur</label>
                    ${window.travauxOutils.renderPickerCouleur(niveau.couleur, {
                        dataAttrs: {
                            'on-change': 'modifierNiveauTempHandler',
                            'niveau-index': index,
                            'champ': 'couleur'
                        }
                    })}
                </div>
                ${champPalierSOLONiveau(niveau, `data-on-change="modifierNiveauTempHandler" data-niveau-index="${index}"`)}
            </div>
            ${champDescriptionNiveau(niveau, `data-on-change="modifierNiveauTempHandler" data-niveau-index="${index}"`)}
        </div>
    `}).join('');

    // Bouton ajouter niveau
    const btnAjouterNiveau = `
        <button class="sidebar-btn-ajouter" data-action="ajouterNiveauTemp">
            + Ajouter un niveau
        </button>
    `;

    // #555 lot 2 (e) — MÊME bloc de repères que l'éditeur vivant, sur le tampon.
    // Il n'apparaît que lorsque l'ordre des plages est lisible, donc jamais
    // avant que les codes soient saisis : on désigne des niveaux qui existent.
    const tampon = echelleNouvelleTampon();
    container.innerHTML = html + btnAjouterNiveau
        + blocReperesEchelle(tampon, { handler: 'modifierRepereTempHandler' });

    // Afficher l'aperçu visuel — le même que l'éditeur vivant : la zone de
    // chaque niveau s'y lit dès que les deux repères sont posés.
    if (apercuContainer) apercuContainer.innerHTML = apercuNiveauxEchelleHtml(tampon);
}

/**
 * L'échelle NEUVE telle qu'elle est en cours de saisie : ses niveaux et ses
 * repères, réunis en un objet que les mêmes lecteurs (`refusRepereEchelle`,
 * `blocReperesEchelle`, `apercuNiveauxEchelleHtml`) traitent comme une échelle
 * enregistrée. Pas d'`id` : rien n'est en base.
 */
function echelleNouvelleTampon() {
    return Object.assign(
        { id: null, niveaux: window._niveauxNouvelleEchelle || [] },
        window._reperesNouvelleEchelle || {}
    );
}

/**
 * Pose (ou retire) un repère sur l'échelle NEUVE, dans le tampon.
 *
 * ⮕ #555 lot 2 (e). Mêmes refus que `modifierRepereEchelle` — calculés par la
 * même fonction, sur le tampon — et même règle du vide : le vide RETIRE.
 * Rien n'est écrit en base ici ; c'est `sauvegarderEchelleComplete` qui
 * transporte les repères, après les avoir revérifiés contre les niveaux finaux.
 */
function modifierRepereTemp(champ, valeur) {
    if (!REPERES_ECHELLE[champ]) return { refuse: 'Seuil inconnu.' };
    if (!window._reperesNouvelleEchelle) window._reperesNouvelleEchelle = {};

    const code = (valeur == null) ? '' : String(valeur).trim().toUpperCase();
    const refus = refusRepereEchelle(echelleNouvelleTampon(), champ, code);
    if (refus) return { refuse: refus };

    if (code === '') delete window._reperesNouvelleEchelle[champ];
    else window._reperesNouvelleEchelle[champ] = code;

    afficherNiveauxNouvelleEchelle();
    return { ok: true };
}

/**
 * Les repères du tampon, revérifiés contre les niveaux FINAUX de l'échelle
 * neuve. Rend `{ refuse }` au premier repère qui ne tient plus (un code renommé
 * après avoir été désigné, un ordre devenu illisible), sinon `{ reperes }` —
 * les seuls champs à écrire, sans clé vide.
 */
function reperesNouvelleEchellePourEnregistrement() {
    const tampon = echelleNouvelleTampon();
    const reperes = {};
    for (const champ of Object.keys(REPERES_ECHELLE)) {
        const code = tampon[champ];
        if (!code) continue;
        const refus = refusRepereEchelle(tampon, champ, code);
        if (refus) return { refuse: REPERES_ECHELLE[champ] + ' : ' + refus };
        reperes[champ] = code;
    }
    return { reperes };
}

/**
 * Modifie un niveau temporaire
 */
function modifierNiveauTemp(index, champ, valeur) {
    if (!window._niveauxNouvelleEchelle) return;
    // #524 — même règle que sur une échelle existante : un code ou un nom vide
    // n'entre pas. Une échelle neuve deviendra une échelle comme les autres.
    const refus = refusChampNiveau(champ, valeur);
    if (refus) return { refuse: refus };
    poserChampNiveau(window._niveauxNouvelleEchelle[index], champ, valeur);   // #1362
    afficherNiveauxNouvelleEchelle();
    return { ok: true };
}

/**
 * Ajoute un niveau temporaire (vide avec couleur aléatoire)
 */
function ajouterNiveauTemp() {
    if (!window._niveauxNouvelleEchelle) {
        window._niveauxNouvelleEchelle = [];
    }
    // Couleurs prédéfinies pour les niveaux
    const couleurs = ['#27ae60', '#3498db', '#f39c12', '#e74c3c', '#9b59b6', '#1abc9c'];
    const nbNiveaux = window._niveauxNouvelleEchelle.length;
    const couleur = couleurs[nbNiveaux % couleurs.length];

    // #574 — ni plage 0-100 ni valeur 50 : l'utilisateur les pose.
    window._niveauxNouvelleEchelle.push({
        code: '',
        nom: '',
        min: '',
        max: '',
        valeurCalcul: '',
        couleur: couleur
    });
    afficherNiveauxNouvelleEchelle();
}

/**
 * Supprime un niveau temporaire
 */
function supprimerNiveauTemp(index) {
    if (!window._niveauxNouvelleEchelle) return;
    window._niveauxNouvelleEchelle.splice(index, 1);
    afficherNiveauxNouvelleEchelle();
}

/**
 * Déplace un niveau temporaire vers le haut
 */
function deplacerNiveauTempHaut(index) {
    if (!window._niveauxNouvelleEchelle || index <= 0) return;
    const niveaux = window._niveauxNouvelleEchelle;
    [niveaux[index - 1], niveaux[index]] = [niveaux[index], niveaux[index - 1]];
    afficherNiveauxNouvelleEchelle();
}

/**
 * Déplace un niveau temporaire vers le bas
 */
function deplacerNiveauTempBas(index) {
    if (!window._niveauxNouvelleEchelle) return;
    const niveaux = window._niveauxNouvelleEchelle;
    if (index >= niveaux.length - 1) return;
    [niveaux[index], niveaux[index + 1]] = [niveaux[index + 1], niveaux[index]];
    afficherNiveauxNouvelleEchelle();
}

/**
 * Annule l'édition d'une échelle et retourne à l'accueil
 */
/**
 * Lot E1 (D3) — une échelle existante s'enregistre toute seule : son pied ne montre
 * que « Fermer ». En création, « Créer l'échelle » : rien n'est écrit avant ce clic.
 * @param {boolean} enCreation
 */
function rendreModeFicheEchelle(enCreation) {
    const btnCreer = document.getElementById('btnCreerEchelle');
    if (btnCreer) btnCreer.classList[enCreation ? 'remove' : 'add']('u-hide');
}

/** Lot E1 : « ma fiche est en création et porte une saisie » (ui-dialogues.js). */
function echelleEnCreationSaisie() {
    const conteneur = document.getElementById('conteneurEditionEchelle');
    if (echelleTemplateActuelle || !conteneur || conteneur.classList.contains('u-hide')) return false;
    const nom = document.getElementById('nomEchelleTemplate')?.value?.trim();
    const description = document.getElementById('descriptionEchelle')?.value?.trim();
    const niveaux = (window._niveauxNouvelleEchelle || []).some(n => String(n.code || '').trim() || String(n.nom || '').trim());
    return !!(nom || description || niveaux);
}
if (window.uiDialogues) window.uiDialogues.declarerFicheEnCreation('echelle', echelleEnCreationSaisie);

/** Lot E1 (D3) : « Fermer » (il n'annulait rien) — avec la question, en création. */
async function fermerFicheEchelle() {
    if (window.uiDialogues && !(await window.uiDialogues.quitterCreationSiConfirme('echelle'))) return;
    annulerFormEchelle();
}

/** Lot E1 : ouvrir une autre échelle depuis la liste, sans perdre une création en cours. */
async function ouvrirEchelleDepuisListe(id) {
    if (window.uiDialogues && !(await window.uiDialogues.quitterCreationSiConfirme('echelle'))) return;
    await chargerEchellePourModif(id);
}

function annulerFormEchelle() {
    // Nettoyer les niveaux temporaires, et les repères qui vont avec (#555 (e))
    window._niveauxNouvelleEchelle = null;
    window._reperesNouvelleEchelle = null;
    window._niveauEnAttente = null;   // #574 — jamais écrit : rien à perdre en base
    if (window.NotesEchelleCorrigee) window.NotesEchelleCorrigee.rafraichirLigne(null);   // #1080 (3.114) : la ligne part avec la fiche
    // Masquer l'éditeur et réafficher l'accueil
    document.getElementById('conteneurEditionEchelle').classList.add('u-hide');
    // Note: Section optionsImportExportEchelles supprimée (Beta 92)
    document.getElementById('accueilEchelles').classList.remove('u-hide');

    // Réinitialiser les champs
    document.getElementById('nomEchelleTemplate').value = '';
    document.getElementById('descriptionEchelle').value = '';
    document.getElementById('tableauNiveauxEchelle').innerHTML = '';

    // Réinitialiser la référence à l'échelle actuelle ; le menu revient à « Aucune échelle ouverte »
    echelleTemplateActuelle = null;
    MenuSelection.marquer('menuEchelles', null);

}

async function chargerEchellePourModif(id) {
    window._niveauEnAttente = null;   // #574 — le niveau en attente reste à l'échelle quittée
    const echelles = await db.get(cle('echellesTemplates')) ||  [];
    const echelle = echelles.find(e => e.id === id);

    if (!echelle) return;

    // Définir l'échelle comme échelle actuelle pour permettre les modifications
    echelleTemplateActuelle = echelle;

    document.getElementById('accueilEchelles').classList.add('u-hide');
    document.getElementById('conteneurEditionEchelle').classList.remove('u-hide');

    // Note: Section optionsImportExportEchelles supprimée (Beta 92)
    // Les boutons Import/Export sont maintenant dans l'en-tête

    // Note: Export/Import se font maintenant via la bibliothèque
    // Afficher les boutons Dupliquer et Supprimer (mode édition)
    const btnDupliquer = document.getElementById('btnDupliquerEchelle');
    const btnSupprimer = document.getElementById('btnSupprimerEchelle');
    const btnExporterPDF = document.getElementById('btnExporterPDFEchelle');   // #1128 : l'export PDF de l'échelle ouverte
    if (btnExporterPDF) btnExporterPDF.classList.remove('u-hide');
    if (btnDupliquer) btnDupliquer.classList.remove('u-hide');
    if (btnSupprimer) btnSupprimer.classList.remove('u-hide');
    rendreModeFicheEchelle(false);

    // Remplir le formulaire
    document.getElementById('nomEchelleTemplate').value = echelle.nom || '';
    document.getElementById('descriptionEchelle').value = echelle.description || '';

    // ✅ AJOUT (6 jan 2026) : Afficher le panneau métadonnées
    const panneauMeta = document.getElementById('panneauMetadonneesEchelle');
    if (panneauMeta && typeof genererPanneauMetadonnees === 'function') {
        panneauMeta.innerHTML = genererPanneauMetadonnees(echelle, 'echelle');
    }

    // Afficher les niveaux
    afficherNiveauxEchelle(echelle);

    // Phase 4.B : mode lecture seule si item démo
    const conteneur = document.getElementById('conteneurEditionEchelle');
    if (conteneur && typeof BibliothequeUI !== 'undefined' && BibliothequeUI.appliquerModeLectureSeuleDemo) {
        BibliothequeUI.appliquerModeLectureSeuleDemo(conteneur, echelle, 'dupliquerEtEditerEchelle', 'Dupliquer pour créer mon échelle');
    }

    // Rafraîchir le menu, qui montre l'échelle ouverte
    await definirEchelleActive(id);
    await afficherListeEchelles();
}

/**
 * Phase 4.B : fork une échelle démo et charge la copie en édition.
 */
async function dupliquerEtEditerEchelle(id) {
    // #476 volet 2 — séquence partagée ; ne reste que la plomberie des échelles.
    await BibliothequeUI.dupliquerEtEditerItem({
        id: id,
        prefixeId: 'ECH_',
        modifierListe: (mutateur) => db.modifier(cle('echellesTemplates'), mutateur, []), // security-ok: la liste écrite est la collection lue en stockage, augmentée d'une copie forgée localement par forkerItem — aucune source externe
        rafraichirListe: async () => { await afficherListeEchelles(); },
        chargerPourModif: async (idCopie) => { await chargerEchellePourModif(idCopie); },
        champFocus: 'nomEchelleTemplate'
    });
}

/**
 * Une ligne de niveau de l'éditeur d'une échelle ENREGISTRÉE — partagée par ses
 * niveaux et par le niveau en attente (#574), pour qu'ils ne divergent pas.
 * @param {Object} niveau
 * @param {string} attrs - attributs `data-*` des champs (handler, échelle, index)
 * @param {Object} attrsCouleur - les mêmes, pour le sélecteur de couleur
 * @param {string} outils - le coin d'outils (ordre, retrait), déjà rendu
 */
function ligneNiveauEchelleHtml(niveau, attrs, attrsCouleur, outils) {
    return `
        <div class="item-liste" style="position: relative; padding: 15px 150px 15px 15px; background: var(--surface-conteneur, #162c36); margin-bottom: 10px;">
            ${/* Lot C (5 sept. 2026) — les chevrons et la corbeille en coin, sur la même ligne (le
                  modèle des productions) ; la cellule « Ordre » de la grille n'existe plus. */''}
${outils}
            <div class="echelle-niveau-grille">
                <div class="groupe-form">
                    <label class="echelle-texte-detail">Code <span class="champ-requis" title="Champ obligatoire">*</span></label>
                    <input type="text"
                           class="controle-form"
                           value="${echapperHtml(niveau.code)}"
                           maxlength="3"
                           ${attrs} data-champ="code"
                           style="font-weight: 600; text-align: center;">
                </div>
                <div class="groupe-form">
                    <label class="echelle-texte-detail" data-tooltip="cn-echelle-niveau">Nom du niveau <span class="champ-requis" title="Champ obligatoire">*</span></label>
                    <input type="text"
                           class="controle-form"
                           value="${echapperHtml(niveau.nom)}"
                           ${attrs} data-champ="nom"
                           style="font-weight: 500;">
                </div>
                <div class="groupe-form">
                    <label class="echelle-texte-detail" data-tooltip="cn-echelle-plage">Min (%) <span class="champ-requis" title="Champ obligatoire">*</span></label>
                    <input type="number"
                           class="controle-form"
                           value="${echapperHtml(niveau.min)}"
                           min="0"
                           max="100"
                           ${attrs} data-champ="min" data-parse-float>
                </div>
                <div class="groupe-form">
                    <label class="echelle-texte-detail" data-tooltip="cn-echelle-plage">Max (%) <span class="champ-requis" title="Champ obligatoire">*</span></label>
                    <input type="number"
                           class="controle-form"
                           value="${echapperHtml(niveau.max)}"
                           min="0"
                           max="100"
                           ${attrs} data-champ="max" data-parse-float>
                </div>
                <div class="groupe-form">
                    <label class="echelle-texte-detail" data-tooltip="cn-echelle-valeur-ponctuelle">Valeur ponctuelle <span class="champ-requis" title="Champ obligatoire">*</span></label>
                    <input type="number"
                           class="controle-form"
                           value="${echapperHtml(niveau.valeurCalcul)}"
                           min="0"
                           max="100"
                           step="0.01"
                           ${attrs} data-champ="valeurCalcul" data-parse-float>
                </div>
                <div class="groupe-form">
                    <label class="echelle-texte-detail">Couleur</label>
                    ${window.travauxOutils.renderPickerCouleur(niveau.couleur, {
                        dataAttrs: Object.assign({ 'champ': 'couleur' }, attrsCouleur)
                    })}
                </div>
                ${champPalierSOLONiveau(niveau, attrs)}
            </div>
            ${champDescriptionNiveau(niveau, attrs)}
        </div>
`;
}

/**
 * #574 — la ligne du niveau en attente, sous les niveaux de l'échelle. Ses
 * champs écrivent dans le tampon (`modifierNiveauEnAttenteHandler`), pas en base.
 */
function ligneNiveauEnAttenteHtml(echelle) {
    const attente = window._niveauEnAttente;
    if (!attente || !echelle || attente.echelleId !== echelle.id) return '';
    const outils = `<div class="bloc-coin-outils">
                ${window.boutonRetirerBloc({
                    action: 'retirerNiveauEnAttente',
                    param: echelle.id,
                    titre: 'Retirer ce niveau en attente'
                })}
            </div>
            <p class="echelle-texte-petit">Niveau en attente : il rejoint l'échelle quand son code, son nom, ses deux bornes et sa valeur ponctuelle sont remplis.</p>`;
    return ligneNiveauEchelleHtml(
        attente.niveau,
        `data-on-change="modifierNiveauEnAttenteHandler" data-echelle-id="${echelle.id}"`,
        { 'on-change': 'modifierNiveauEnAttenteHandler', 'echelle-id': echelle.id },
        outils
    );
}

function afficherNiveauxEchelle(echelle) {
    rendreChaineEchelle(echelle);   // #1149, lot 3b : chaque modification de l'échelle passe par ici
    // #1080 (3.114) : la ligne des évaluations verrouillées dont la note diffère du calcul actuel suit chaque champ.
    if (window.NotesEchelleCorrigee) window.NotesEchelleCorrigee.rafraichirLigne(echelle);
    const container = document.getElementById('tableauNiveauxEchelle');
    const apercuContainer = document.getElementById('apercuEchelleNiveaux');


    if (!container) {
        console.error('❌ Container tableauNiveauxEchelle introuvable');
        return;
    }

    const enAttente = !!(window._niveauEnAttente && window._niveauEnAttente.echelleId === echelle.id);
    if ((!echelle.niveaux || echelle.niveaux.length === 0) && !enAttente) {
        console.warn('⚠️ Aucun niveau défini pour cette échelle');
        container.innerHTML = '<p style="color: var(--gris-clair); font-style: italic;">Aucun niveau défini</p>';
        if (apercuContainer) apercuContainer.innerHTML = '';
        return;
    }

    // Afficher le tableau des niveaux en mode édition
    const html = (echelle.niveaux || []).map((niveau, index) => ligneNiveauEchelleHtml(
        niveau,
        `data-on-change="modifierNiveauEchelleHandler" data-echelle-id="${echelle.id}" data-niveau-index="${index}"`,
        { 'on-change': 'modifierNiveauEchelleHandler', 'echelle-id': echelle.id, 'niveau-index': index },
        `<div class="bloc-coin-outils">
                ${window.boutonsReordonnerBloc({
                    actionHaut: 'deplacerNiveauEchelleHaut', actionBas: 'deplacerNiveauEchelleBas',
                    param: echelle.id,
                    param2: index,
                    premier: index === 0, dernier: index === echelle.niveaux.length - 1,
                    quoi: 'ce niveau'
                })}
                ${echelle.niveaux.length > 1 ? window.boutonRetirerBloc({
                    action: 'supprimerNiveauEchelle',
                    param: echelle.id,
                    param2: index,
                    titre: 'Supprimer ce niveau'
                }) : ''}
            </div>`
    )).join('')
        + ligneNiveauEnAttenteHtml(echelle);

    // Ajouter un bouton pour ajouter un nouveau niveau
    const btnAjouterNiveau = `
        <button class="sidebar-btn-ajouter" data-action="ajouterNiveauEchelle" data-param="${echelle.id}">
            + Ajouter un niveau
        </button>
    `;

    container.innerHTML = html + btnAjouterNiveau + blocReperesEchelle(echelle);

    // Afficher l'aperçu visuel
    if (apercuContainer) apercuContainer.innerHTML = apercuNiveauxEchelleHtml(echelle);
}

/**
 * #1149, lot 3b (24 oct. 2026) — LES POURCENTAGES D'UNE ÉCHELLE, JUGÉS AVEC LE RANGEMENT DE L'APP.
 * Ici, chaque entier de 0 à 100 : aucune plage le contient, c'est un trou ; deux, un chevauchement. Le premier
 * entier fautif est rendu.
 * ⚠ Depuis le 24 déc. 2026, `niveauDuPourcentage` (evaluation-calcul.js) ne lit plus que le PLANCHER de chaque
 * niveau (la note au dixième, le plus haut plancher atteint) : un trou ou un chevauchement ne laisse plus aucune note
 * sans niveau. Cette étape juge donc la SAISIE de l'échelle (des plages qui se suivent), plus le rangement.
 * Deux écarts assumés avec `niveauDuPourcentage` :
 *  · une borne VIDE est absente (la règle de `valeurNumeriqueDuNiveau`, plus haut) : `Number('')` vaut 0,
 *    et un niveau neuf dont les bornes ne sont pas encore tapées se lirait « 0 à 0 » ;
 *  · le niveau « 0 » est écarté, comme le fait `niveauDuPourcentage` sur ses trois chemins : il est réservé à l'intégrité académique et ne se déduit jamais d'un chiffre.
 * @returns {{etat:'ok'|'trou'|'chevauchement'|'vide', a?:number}}
 */
function couvertureDesPourcentages(niveaux) {
    const brut = (v) => (v == null || String(v).trim() === '') ? NaN : Number(v);
    const plages = (niveaux || [])
        .filter(n => n && n.code !== '0' && n.code !== 0)
        .map(n => ({ min: brut(n.min), max: brut(n.max) }))
        .filter(p => !isNaN(p.min) && !isNaN(p.max));
    if (plages.length === 0) return { etat: 'vide' };
    for (let entier = 0; entier <= 100; entier++) {
        const contiennent = plages.filter(p => entier >= p.min && entier <= p.max).length;
        if (contiennent === 0) return { etat: 'trou', a: entier };
        if (contiennent > 1) return { etat: 'chevauchement', a: entier };
    }
    return { etat: 'ok' };
}

/**
 * #1149, lot 3b — LES QUATRE ÉTAPES D'UNE ÉCHELLE (validées par Grégoire, 24 oct., 19 h 44). Fonction
 * pure : l'échelle (le tampon en création, l'échelle enregistrée sinon) et les productions que le menu
 * des productions montre. Seuls le trou et le chevauchement sont « en attention » ; des repères absents
 * sont un état légitime (#555), « à régler ».
 */
function etapesChaineEchelle(echelle, productions) {
    const e = echelle || {};
    const niveaux = Array.isArray(e.niveaux) ? e.niveaux : [];
    const rempli = (v) => !!String(v == null ? '' : v).trim();
    const nbNiveaux = niveaux.length;
    const couverture = couvertureDesPourcentages(niveaux);
    const reperes = !!(e.seuilSuffisance && e.seuilMaitrise);
    const nbProd = e.id ? (productions || []).filter(p => p && p.echelleId === e.id).length : 0;
    return [
        { id: 'niveaux', libelle: 'Niveaux',
          reglee: nbNiveaux >= 2 && niveaux.every(n => n && rempli(n.code) && rempli(n.nom)),
          info: nbNiveaux === 0 ? 'aucun' : nbNiveaux + (nbNiveaux > 1 ? ' niveaux' : ' niveau') },
        { id: 'pourcentages', libelle: 'Pourcentages', reglee: couverture.etat === 'ok',
          info: couverture.etat === 'ok' ? '0 à ' + formaterPourcentage(100)
              : couverture.etat === 'vide' ? 'à poser'
              : couverture.etat + ' à ' + formaterPourcentage(couverture.a),
          ton: (couverture.etat === 'trou' || couverture.etat === 'chevauchement') ? 'attention' : '' },
        // ↻ 19 nov. 2026 (noms des seuils) : l'étape s'appelait « Repères ».
        { id: 'reperes', libelle: 'Seuils', reglee: reperes,
          info: reperes ? e.seuilSuffisance + ' · ' + e.seuilMaitrise : 'à poser' },
        { id: 'production', libelle: 'Production', arrivee: true, reglee: nbProd > 0,
          info: nbProd === 0 ? 'aucune' : nbProd + ' prod.' }
    ];
}

/** Dessine la chaîne en tête de la fiche (`#chaineEchelle`) ; elle paraît et part avec la fiche. */
function rendreChaineEchelle(echelle) {
    const conteneur = document.getElementById('chaineEchelle');
    if (!conteneur || typeof ChaineEtapes === 'undefined') return;
    const productions = typeof productionsVisiblesPourLaChaine === 'function' ? productionsVisiblesPourLaChaine() : [];
    ChaineEtapes.dessiner(conteneur, etapesChaineEchelle(echelle, productions),
        { libelle: 'Étapes de l\'échelle', surClic: suivreEtapeDeLEchelle });
}

/**
 * Le clic conduit, il n'écrit rien : « Niveaux » descend à la table, « Pourcentages » à la première borne,
 * « Repères » à leur bloc (à la table tant qu'aucun niveau n'a de bornes : le bloc n'existe pas encore),
 * « Production » ouvre les productions.
 */
function suivreEtapeDeLEchelle(idEtape) {
    if (idEtape === 'production') {
        if (typeof afficherSousSection === 'function') afficherSousSection('conception-productions');
        return;
    }
    const table = document.getElementById('tableauNiveauxEchelle');
    if (!table) return;
    let cible = table;
    if (idEtape === 'pourcentages') cible = table.querySelector('[data-champ="min"]') || table;
    if (idEtape === 'reperes') {
        const grille = table.querySelector('.echelle-reperes-grille');
        cible = grille ? grille.parentElement : table;
    }
    cible.scrollIntoView({ behavior: 'smooth', block: cible === table ? 'start' : 'center' });
}

/**
 * L'aperçu des niveaux d'une échelle — UN SEUL producteur pour les DEUX
 * éditeurs (#555 lot 2 (e)) : celui de l'échelle enregistrée et celui de
 * l'échelle neuve rendaient deux aperçus voisins, et seul le premier disait la
 * zone. Même patron que `optionsNiveauSOLOEchelle` : une copie divergerait.
 *
 * #555 — les deux repères se LISENT dans l'aperçu : sans cela, le choix
 * reste un formulaire dont on ne voit jamais l'effet.
 * ⮕ #555 lot 2 (b) — LA RÈGLE N'EST PAS RECOPIÉE ICI. Cet aperçu et
 * `zoneDuNiveau` répondaient à la même question par deux codes parallèles ; le
 * second est parti dans `zoneDuCodeDansNiveaux` (`profil-etudiant-calculs.js`).
 * Ne restent ici que les LIBELLÉS, propres à cet écran : on y parle de
 * l'échelle qu'on édite, pas d'un élève. Règle absente : aucune zone affichée,
 * jamais devinée — même garde que `niveauxRangesDeLEchelle`.
 */
function apercuNiveauxEchelleHtml(echelle) {
    const ranges = niveauxRangesDeLEchelle(echelle);
    const LIBELLE_ZONE = { acquis: 'maîtrisé', signale: 'suffisant', priorite: 'à travailler' };
    const libelleZoneDuCode = (code) => {
        if (typeof window.zoneDuCodeDansNiveaux !== 'function') return '';
        return LIBELLE_ZONE[window.zoneDuCodeDansNiveaux(code, ranges, echelle)] || '';
    };

    return ((echelle && echelle.niveaux) || []).map(niveau => {
        const zone = niveau.code ? libelleZoneDuCode(niveau.code) : '';
        return `
            <div style="text-align: center; flex: 1; padding: 10px; background: ${niveau.couleur}20; border-radius: 4px; margin: 0 2px;">
                <strong style="font-size: var(--taille-titre-carte); color: ${niveau.couleur};">${echapperHtml(niveau.code || '?')}</strong>
                <div class="echelle-texte-petit-mt5">${formaterPourcentage(niveau.min)}-${formaterPourcentage(niveau.max)}</div>
                ${zone ? `<div class="echelle-texte-petit-mt5">${echapperHtml(zone)}</div>` : ''}
            </div>
        `;
    }).join('');
}

/**
 * Le bloc « Seuils de réussite et de maîtrise » (« Repères de maîtrise » avant le 19 nov. 2026) — deux listes, sous les niveaux.
 *
 * ⮕ #555. Il vit SOUS le tableau parce qu'il désigne des niveaux qui doivent
 * déjà exister : le proposer au-dessus reviendrait à demander un choix dans une
 * liste vide. Et il n'apparaît QUE si l'ordre des plages est lisible — sur une
 * échelle dont les bornes manquent, un choix serait sans effet et sans
 * explication.
 */
function blocReperesEchelle(echelle, options) {
    if (niveauxRangesDeLEchelle(echelle).length === 0) return '';
    // #555 lot 2 (e) — le même bloc sert l'échelle enregistrée (écriture en
    // base, par `modifierRepereEchelleHandler`) et l'échelle neuve (tampon, par
    // `modifierRepereTempHandler`). Seul le handler change ; le refus, non.
    const handler = (options && options.handler) || 'modifierRepereEchelleHandler';
    const attrId = echelle.id ? ` data-echelle-id="${echapperHtml(echelle.id)}"` : '';
    const champs = Object.keys(REPERES_ECHELLE).map((champ) => `
        <div class="groupe-form">
            <label class="echelle-texte-detail">${echapperHtml(REPERES_ECHELLE[champ])}</label>
            <select class="controle-form"
                    data-on-change="${handler}"${attrId}
                    data-champ="${champ}">
                ${optionsRepereEchelle(echelle, champ)}
            </select>
        </div>
    `).join('');

    return `
        <div class="carte-white-border" style="margin-top: 15px; padding: 15px;">
            <h4 class="titre-bleu-mb-15">${echapperHtml(TITRE_SEUILS_ECHELLE)}</h4>
            <p class="echelle-texte-detail" data-role="texte-seuils-echelle" style="margin-bottom: 12px;">${echapperHtml(TEXTE_SEUILS_ECHELLE)}</p>
            <p class="echelle-texte-detail" style="margin-bottom: 12px;">
                L'application se sert de ces deux seuils pour choisir les critères
                qu'elle présente à l'étudiant·e comme des priorités. Si tu poses les
                deux seuils sur le même niveau, l'application n'en voit qu'un.
            </p>
            <div class="echelle-reperes-grille">${champs}</div>
        </div>
    `;
}

/**
 * Modifie un champ d'un niveau d'échelle
 * @param {string} echelleId - ID de l'échelle
 * @param {number} niveauIndex - Index du niveau à modifier
 * @param {string} champ - Nom du champ à modifier
 * @param {any} valeur - Nouvelle valeur
 */
/**
 * #524 (26 août 2026) — LE CODE D'UN NIVEAU EST UNE CLÉ, PAS UNE ÉTIQUETTE.
 *
 * ⚠⚠ POURQUOI CE REFUS EXISTE. `niveau.code` sert d'INDEX aux commentaires de
 * cartouche et aux rendus PDF — `${critere.id}_${niveau.code}`, lu à 23 endroits.
 * Un code vide donne la clé `CR_1_` : TOUS les niveaux sans code se retrouvent
 * sur la même case, et le dernier commentaire écrase les autres. Sans un mot.
 *
 * ⚠ Une validation disait déjà « Code et nom obligatoires » — dans
 * `sauvegarderNiveaux()`, dont le bouton vivait dans le bloc « ANCIEN SYSTÈME »
 * masqué (retirés tous deux par #520, 13 sept. 2026), et qui écrivait dans
 * `#tableauNiveaux` quand l'éditeur vivant est
 * `#tableauNiveauxEchelle`. La garde existait, sur un chemin que personne
 * n'emprunte : c'est le motif AP-2, le même que #516 le matin même, sur l'écran
 * voisin. Deux fois en un jour, ce n'est plus un accident.
 *
 * ⮕ Le refus est donc posé ICI, sur le chemin vivant, et il vaut pour les deux
 * éditeurs (échelle neuve et échelle existante).
 */
/* ===============================
   UN NIVEAU SANS SEUILS, UNE NOTE AU-DESSUS DU PLUS HAUT SEUIL (lot « niveau sans seuils », 10 nov. 2026)
   Un niveau ajouté en vue simple n'a ni `min` ni `max` : sa VALEUR dit ce qu'il pèse dans la note, il n'a pas encore de
   plage de pourcentages. La conversion d'un pourcentage l'ignore déjà (`niveauDuPourcentage`, evaluation-calcul.js).
   Mesuré par exécution le 10 nov. : la répartition du Suivi, elle, lui prêtait la plage 0 à 100 et y comptait un·e
   étudiant·e à 0 ; le PDF d'une échelle imprimait « 0 % - 100 % » ; le graphique lui traçait une zone sans bornes.
   Ces fonctions sont la lecture COMMUNE de ces écrans.
   ⚠ « Sans seuils » veut dire SANS AUCUN des deux. Un niveau qui n'en a qu'un garde la lecture d'avant ce lot (0 pour
   un `min` absent, 100 pour un `max` absent) : rien ne change pour lui.
   =============================== */

function _seuilLu(v) {
    return (v == null || String(v).trim() === '') ? NaN : Number(v);
}

/** Un niveau a-t-il au moins un seuil ? Deux champs absents, vides ou qui ne sont pas des nombres : non. */
function niveauADesSeuils(niveau) {
    return !!niveau && (!isNaN(_seuilLu(niveau.min)) || !isNaN(_seuilLu(niveau.max)));
}

/** Les bornes d'un niveau à seuils, telles que la répartition les lisait déjà : `min` absent = 0, `max` absent = 100. */
function _bornesDuNiveau(niveau) {
    return { min: _seuilLu(niveau.min) || 0, max: _seuilLu(niveau.max) || 100 };
}

/**
 * Le niveau qui REÇOIT un pourcentage, pour une répartition : LE PLUS HAUT NIVEAU DONT LE PLANCHER (`min`) EST ATTEINT
 * par le pourcentage lu AU DIXIÈME. C'est la règle de `niveauDuPourcentage` (evaluation-calcul.js) et de
 * `situerPourcentageDansEchelle` (profil-etudiant-helpers.js), étendue ici le 24 déc. 2026 (accord de Grégoire, 6 h 50 :
 * « D'accord pour la règle »). Avant, le pourcentage brut devait tomber ENTRE `min` et `max` : sur des bornes entières
 * (« 60-74 / 75-89 »), une performance de 74,6 n'était comptée nulle part, et la ligne « Distribution » du Suivi
 * comptait moins de personnes que le groupe.
 *   · Le `max` ne ferme plus rien : un trou entre deux plages range au niveau du bas ; une note de 110 va au plus haut
 *     niveau (décision du 9 nov. 2026, tenue ici sans règle à part : `niveauAuDessusDuPlusHautSeuil` est retirée).
 *   · Deux niveaux au même plancher : celui dont la plage monte le plus haut.
 *   · Sous le plus bas plancher (une échelle qui commence à 40, devant 12), ou un nombre négatif : personne ne reçoit.
 *   · Un niveau sans seuils ne reçoit personne. Un niveau qui n'a que son `max` se lit toujours « plancher 0 ».
 * Même expression que `arrondirNoteAuDixieme` (note-pourcentage.js) : le millionième retire le bruit flottant.
 * @param {Array} niveaux - les niveaux d'une échelle, dans n'importe quel ordre
 * @param {number} pourcentage - de 0 à 100, ou davantage
 * @returns {Object|null} le niveau, ou null (aucun niveau à seuils, ou aucun plancher atteint)
 */
function niveauQuiRecoit(niveaux, pourcentage) {
    if (typeof pourcentage !== 'number' || isNaN(pourcentage)) return null;
    const auDixieme = Math.round(Math.round(pourcentage * 10 * 1e6) / 1e6) / 10;
    let recoit = null;
    (niveaux || []).filter(niveauADesSeuils).forEach(n => {
        const bornes = _bornesDuNiveau(n);
        if (auDixieme < bornes.min) return;
        if (!recoit || bornes.min > recoit.bornes.min || (bornes.min === recoit.bornes.min && bornes.max > recoit.bornes.max)) {
            recoit = { niveau: n, bornes: bornes };
        }
    });
    return recoit ? recoit.niveau : null;
}

/**
 * #525 (26 août 2026) — LA VALEUR D'UN NIVEAU, DÉCIDÉE UNE FOIS POUR TOUS.
 *
 * ⚠⚠ DEUX MODULES APPLIQUAIENT DEUX RÈGLES À LA MÊME DONNÉE :
 *   `evaluation-calcul.js`  →  `niveau.valeurCalcul || (min + max) / 2`
 *   (module Consolidation, retiré le 10 sept. 2026)  →  `valeurCalcul != null ? valeurCalcul : (min + max) / 2`
 *
 * Le premier trahit le ZÉRO. `0 || x` rend `x` : une valeur ponctuelle de 0 —
 * parfaitement légitime, et présente dans les échelles « IDME et niv 0 » de
 * Grégoire — était traitée comme ABSENTE et remplacée par le milieu de la plage.
 * Sur un niveau 0 dont la plage irait de 0 à 59, la note valait **29,5 au lieu
 * de 0**. Le pack de démonstration y échappe par chance : son niveau « Aucun »
 * a min 0 et max 0, dont le milieu vaut 0.
 *
 * ⮕ Une seule règle désormais, ici, et les deux lecteurs y passent. `!= null`
 * est la bonne : elle distingue « pas de valeur » de « la valeur zéro ».
 *
 * ⚠ Le repli sur le milieu de plage est RETIRÉ (#527, plus bas) : sans valeur
 * ponctuelle, la fonction rend `null`, jamais `NaN`, jamais un chiffre inventé —
 * et c'est à l'appelant de dire qu'il ne sait pas calculer.
 */
function valeurNumeriqueDuNiveau(niveau) {
    if (!niveau) return null;
    const ponctuelle = Number(niveau.valeurCalcul);
    if (niveau.valeurCalcul != null && niveau.valeurCalcul !== '' && !isNaN(ponctuelle)) {
        return ponctuelle;
    }
    // ⚠⚠ `Number('')` vaut ZÉRO, pas NaN. Sans ce filtre, une borne laissée
    // vide devenait 0 en silence — et deux bornes vides donnaient un niveau qui
    // « vaut 0 », impossible à distinguer d'un vrai niveau zéro. Trouvé par un
    // test qui attendait `null` et recevait `+0` (26 août).
    const brut = (v) => (v == null || String(v).trim() === '') ? NaN : Number(v);
    const min = brut(niveau.min);
    const max = brut(niveau.max);
    if (isNaN(min) || isNaN(max)) return null;   // ⚠ jamais NaN en silence

    // ⚠⚠ #527 (26 août 2026) — LE REPLI SUR LE MILIEU DE PLAGE EST RETIRÉ.
    //
    // Il fabriquait une décision pédagogique que seul l'enseignant peut prendre :
    // « Maîtrise » de 75 à 89 aurait valu 82, alors qu'il en veut peut-être 80.
    // La plage et la valeur ponctuelle sont deux conversions INVERSES (cf. §7 bis
    // du skill `pratiques-notation`) — l'une ne se déduit pas de l'autre.
    //
    // ▣ MESURÉ AVANT DE RETIRER, plutôt que supposé :
    //   · les échelles réelles de Grégoire — « aucun de mes niveaux n'a pas de
    //     valeur ponctuelle, j'ai travaillé tout l'hiver avec » (26 août) ;
    //   · le pack de démarrage — 9 niveaux d'échelle, 9 avec `valeurCalcul` ;
    //   · les échelles semées par le code — c'était FAUX (audit du 27 août) :
    //     l'échelle générique écrivait `valeur`, pas `valeurCalcul`, et les deux
    //     gabarits n'en avaient pas. ⮕ #574 (29 août) : plus AUCUNE échelle n'est
    //     semée par le code ; `_sonder574()` compte ce qui reste dans les données.
    // Le repli ne servait donc à personne, nulle part. Il ne pouvait que
    // fabriquer une note fausse le jour où une valeur manquerait vraiment.
    //
    // ⮕ `null` = « je ne sais pas calculer », et les deux lecteurs le savent :
    // `evaluation-calcul.js` EXCLUT le critère du total (`valeurCritere !==
    // undefined`, pondération comprise — pas de zéro silencieux) et
    // le module Consolidation (retiré) sautait le niveau. C'est la doctrine du projet : non
    // calculable et DIT, jamais un chiffre inventé.
    return null;
}

const REFUS_VALEUR_NIVEAU = 'La valeur ponctuelle du niveau est obligatoire';
const REFUS_MIN_NIVEAU = 'La borne minimale du niveau est obligatoire';
const REFUS_MAX_NIVEAU = 'La borne maximale du niveau est obligatoire';
const REFUS_CODE_NIVEAU = 'Le code du niveau est obligatoire';
const REFUS_NOM_NIVEAU = 'Le nom du niveau est obligatoire';

/** Ce que le champ refuse, ou `null` s'il passe. Partagé par les deux éditeurs. */
function refusChampNiveau(champ, valeur) {
    const vide = !String(valeur == null ? '' : valeur).trim();
    if (champ === 'code' && vide) return REFUS_CODE_NIVEAU;
    if (champ === 'nom' && vide) return REFUS_NOM_NIVEAU;
    // ⚠⚠ #526 (26 août 2026) — LA PLAGE ET LA VALEUR PONCTUELLE SONT DEUX
    // CONVERSIONS INVERSES, ET LES DEUX SONT OBLIGATOIRES.
    //
    // Précision de Grégoire, ce jour-là : « la plage sert aux pratiques de
    // notation alternatives, la note ponctuelle sert à la notation sommative,
    // ou lorsque la note doit être convertie en note chiffrée ».
    //
    //   note chiffrée  →  CODE  : `pourcentage >= n.min && pourcentage <= n.max`
    //                             (evaluation-calcul.js) — c'est la PLAGE qui
    //                             détermine le niveau final d'un·e élève.
    //   CODE  →  note chiffrée  : `valeurCalcul` — c'est elle qui rend un chiffre
    //                             quand la certification en exige un.
    //
    // ⮕ L'une ne se déduit PAS de l'autre. Faire dériver la valeur ponctuelle du
    // milieu de la plage fabrique une décision pédagogique que seul l'enseignant
    // peut prendre : « Maîtrise » de 75 à 89 vaudrait 82, alors qu'il voudrait
    // peut-être 80 ou 85. C'est un fallback arbitraire, et le projet en interdit.
    if ((champ === 'min' || champ === 'max' || champ === 'valeurCalcul')
        && (vide || isNaN(Number(valeur)))) {
        if (champ === 'min') return REFUS_MIN_NIVEAU;
        if (champ === 'max') return REFUS_MAX_NIVEAU;
        return REFUS_VALEUR_NIVEAU;
    }
    return null;
}

/* =====================================================================
   #555 — LES DEUX REPÈRES DE MAÎTRISE D'UNE ÉCHELLE
   =====================================================================

   ⚠⚠ POURQUOI CES CHAMPS EXISTENT. Le code demandait « ce critère est-il un
   défi ? » et « tous les critères sont-ils maîtrisés ? » en testant les codes
   EN TOUTES LETTRES — `=== 'I' || === 'D'`, `=== 'M' || === 'E'` — à quatorze
   endroits. Ces réponses ne sont justes que sur l'échelle IDME de Grégoire.
   Sur l'échelle de quelqu'un d'autre, elles ne veulent rien dire : rien
   n'oblige un·e collègue à employer ces lettres, ni à en faire le même usage.

   ⮕ CE QUI MANQUAIT N'ÉTAIT PAS UN SEUIL CHIFFRÉ, MAIS UN REPÈRE SUR L'ÉCHELLE.
   Un niveau portait déjà `code`, `nom`, `description`, `niveauSOLO`, `min`,
   `max`, `valeurCalcul`, `couleur` — jamais « à partir d'ici, c'est acquis ».
   L'information vivait dans l'enseignement, pas dans l'outil.

   ⮕ DEUX REPÈRES, ET NON UN — décision de Grégoire, 28 août 2026. Sa gradation
   PAN-Standards distingue trois états, pas deux : au-dessous, l'apprentissage
   est insuffisant ; entre les deux, il est réel mais NON DURABLE (« maîtrisé,
   mais en développement ») ; au-dessus, il est acquis. Une seule frontière
   aurait forcé « en développement » dans l'une ou l'autre case, et la
   rétroaction remise à l'élève aurait dit une chose qu'il ne pense pas.

   ⚠ LES DEUX REPÈRES VIVENT SUR L'ÉCHELLE, PAS SUR SES NIVEAUX. Un marqueur
   par niveau autoriserait zéro marque, ou trois : un état incohérent que rien
   ne rattraperait. Ici la donnée ne peut désigner qu'un niveau à la fois.

   ⚠ ÉGALITÉ AUTORISÉE, et c'est voulu : poser les deux repères sur le MÊME
   niveau revient à n'en avoir qu'un — la zone intermédiaire disparaît. Le
   modèle à deux frontières contient donc le modèle à une, sans champ de plus.

   ⚠ L'ABSENCE EST UN ÉTAT LÉGITIME. Aucune échelle existante ne porte ces
   repères, et AUCUNE VALEUR N'EST DEVINÉE À LEUR PLACE — ni par les lettres,
   ni par une position dans la liste, ni par un pourcentage. Une échelle sans
   repères est une échelle dont on ne sait pas où commence la maîtrise, et les
   lecteurs devront le DIRE plutôt que de trancher (`feedback-zero-fallback-arbitraire`).
   ===================================================================== */

/**
 * Les deux champs de repère, et leur libellé à l'écran.
 * ↻ 19 nov. 2026 (décision de Grégoire, 17 h 20 à 17 h 24 ; consigne `CONSIGNE-LOT-2026-11-19-noms-des-seuils.md`) :
 * « Suffisant à partir de » devient « Seuil minimal de réussite », « Maîtrisé à partir de » devient « Seuil de
 * maîtrise ». Les clés ne changent pas (aucune migration) ; seuls les mots qu'une personne lit.
 */
const REPERES_ECHELLE = {
    seuilSuffisance: 'Seuil minimal de réussite',
    seuilMaitrise:   'Seuil de maîtrise'
};
/** Le titre du bloc des deux seuils (« Repères de maîtrise » avant le 19 nov. 2026), une seule source : le bloc, le refus. */
const TITRE_SEUILS_ECHELLE = 'Seuils de réussite et de maîtrise';
/**
 * Ce que sont les deux seuils, en tête de leur bloc (`blocReperesEchelle`) : l'éditeur d'échelle et l'étape des seuils de
 * l'assistant de pratique, les deux endroits où une personne les règle. Texte accepté par Grégoire le 29 nov. 2026, 9 h 38,
 * mot pour mot : ne pas le reformuler. Lu par l'enseignant·e seulement ; aucun document remis à l'élève ne le porte.
 */
const TEXTE_SEUILS_ECHELLE = 'Le seuil minimal de réussite est de 60\u00a0% pour tous les cours. Près de ce seuil, les '
    + 'résultats d\'un·e étudiant·e fluctuent encore\u00a0: ils montent, redescendent ou plafonnent, ce qui montre que '
    + 'l\'apprentissage est en développement. Le seuil de maîtrise est plus élevé. Il marque le point où la qualité des '
    + 'résultats devient stable d\'une production à l\'autre. C\'est toi qui fixes ce seuil de maîtrise\u00a0: 75\u00a0% est '
    + 'une valeur de départ, que tu peux changer.';

/**
 * Les niveaux d'une échelle, rangés du plus faible au plus fort.
 *
 * Passe par `ordonnerNiveauxParPlage` (`profil-etudiant-calculs.js`) : l'ordre
 * des PLAGES, jamais celui de la saisie. Rend `[]` si la règle n'est pas
 * chargée — l'appelant refuse alors, il ne devine pas.
 */
function niveauxRangesDeLEchelle(echelle) {
    if (typeof window.ordonnerNiveauxParPlage !== 'function') return [];
    return window.ordonnerNiveauxParPlage((echelle && echelle.niveaux) || []);
}

/**
 * Refus motivé d'un repère, ou `null` si l'écriture peut avoir lieu.
 *
 * Trois refus, et aucun n'est cosmétique :
 *   · le code désigné n'est pas dans l'échelle — le repère pointerait dans le vide ;
 *   · l'ordre des plages n'est pas lisible — on ne peut rien garantir ;
 *   · la suffisance passerait AU-DESSUS de la maîtrise — un élève serait
 *     « acquis » sans être « suffisant », ce qui n'a pas de sens à l'écran.
 *
 * ⚠ Le vide N'EST PAS un refus : retirer un repère est un geste légitime.
 */
function refusRepereEchelle(echelle, champ, code) {
    if (!REPERES_ECHELLE[champ]) return 'Seuil inconnu.';
    if (code == null || String(code).trim() === '') return null;

    const cible = String(code).trim().toUpperCase();
    const ranges = niveauxRangesDeLEchelle(echelle);
    if (ranges.length === 0) {
        return 'L\'ordre des niveaux n\'est pas lisible : vérifier que chaque niveau a un code et une borne « Min ».';
    }

    const vise = ranges.find((n) => n.code === cible);
    if (!vise) return 'Ce niveau ne fait pas partie de l\'échelle.';

    // L'autre repère, tel qu'il est DÉJÀ enregistré. Absent : rien à comparer.
    const autreChamp = (champ === 'seuilSuffisance') ? 'seuilMaitrise' : 'seuilSuffisance';
    const autreCode = echelle && echelle[autreChamp];
    if (!autreCode) return null;
    const autre = ranges.find((n) => n.code === String(autreCode).trim().toUpperCase());
    if (!autre) return null;

    const rangSuffisance = (champ === 'seuilSuffisance') ? vise.rang : autre.rang;
    const rangMaitrise   = (champ === 'seuilSuffisance') ? autre.rang : vise.rang;
    if (rangSuffisance > rangMaitrise) {
        // ↻ 19 nov. 2026 : « seuil de suffisance » devient le nom affiché, « seuil minimal de réussite ».
        return 'Le seuil minimal de réussite ne peut pas être plus haut que le seuil de maîtrise.';
    }
    return null;
}

/**
 * Écrit un repère sur l'échelle.
 *
 * Même sérialisation que `modifierNiveauEchelle` (#510) : `db.modifier` par
 * clé, jamais lecture-modification-écriture à la main. Le refus est calculé sur
 * l'échelle TELLE QU'ELLE EST EN BASE, à l'intérieur de la transaction — la
 * valider sur un instantané lu avant laisserait passer un ordre inversé posé
 * par un geste concurrent.
 */
async function modifierRepereEchelle(echelleId, champ, valeur) {
    const resultat = await ecrireRepereEchelle(echelleId, champ, valeur);
    if (!resultat.ok) return resultat;

    echelleTemplateActuelle = resultat.echelle;
    afficherNiveauxEchelle(echelleTemplateActuelle);
    return { ok: true };
}

/**
 * L'ÉCRITURE seule d'un repère, sans rafraîchir l'éditeur d'échelle.
 *
 * ⮕ #577 — extraite de `modifierRepereEchelle` pour l'assistant de
 * configuration des pratiques, qui pose les repères de l'échelle choisie sans
 * être l'éditeur d'échelle : il ne doit ni prendre `echelleTemplateActuelle`
 * ni redessiner `#tableauNiveauxEchelle`, qui vit dans un autre écran.
 *
 * @returns {Promise<{ok: true, echelle: Object} | {refuse: string|null}>}
 */
async function ecrireRepereEchelle(echelleId, champ, valeur) {
    if (!REPERES_ECHELLE[champ]) return { refuse: 'Seuil inconnu.' };

    const code = (valeur == null) ? '' : String(valeur).trim().toUpperCase();
    let refus = null;
    let echelleModifiee = null;

    await modifierEtAnnoncer(cle('echellesTemplates'), (lues) => {
        const echelles = lues || [];
        const index = echelles.findIndex((e) => e.id === echelleId);
        if (index === -1) {
            refus = 'Échelle introuvable.';
            return undefined;
        }
        const echelle = echelles[index];

        refus = refusRepereEchelle(echelle, champ, code);
        if (refus) return undefined;

        // Le vide RETIRE le repère plutôt que d'écrire une chaîne creuse : une
        // clé présente et vide se lit « défini », et c'est faux.
        if (code === '') delete echelle[champ];
        else echelle[champ] = code;

        echelle.dateModification = new Date().toISOString();
        echelles[index] = echelle;
        echelleModifiee = echelle;
        return echelles;
    }, [], { geste: 'Modifier l\'échelle' });

    if (refus) return { refuse: refus };
    if (!echelleModifiee) return { refuse: null };
    return { ok: true, echelle: echelleModifiee };
}

/**
 * Le `<select>` d'un repère : les codes de l'échelle, dans l'ordre des plages.
 *
 * ⚠ `code` et `nom` sont SAISIS par l'utilisateur et partent dans un
 * `innerHTML` : les deux sont échappés ici, au plus près de la source.
 */
function optionsRepereEchelle(echelle, champ) {
    const courant = (echelle && echelle[champ]) ? String(echelle[champ]).trim().toUpperCase() : '';
    const options = ['<option value=""' + (courant === '' ? ' selected' : '') + '>— non défini —</option>'];
    niveauxRangesDeLEchelle(echelle).forEach((niveau) => {
        const libelle = niveau.nom ? (niveau.code + ' · ' + niveau.nom) : niveau.code;
        options.push('<option value="' + echapperHtml(niveau.code) + '"'
            + (niveau.code === courant ? ' selected' : '') + '>'
            + echapperHtml(libelle) + '</option>');
    });
    return options.join('');
}

async function modifierNiveauEchelle(echelleId, niveauIndex, champ, valeur) {
    // #524 — on refuse l'ÉCRITURE, on ne bloque pas la frappe (cf. #516).
    const refus = refusChampNiveau(champ, valeur);
    if (refus) return { refuse: refus };

    // #510 (25 août 2026) — MÊME COURSE QUE LES GRILLES, MÊME REMÈDE.
    // Lecture-modification-écriture de la collection entière, sur un champ qui
    // s'enregistre au blur : deux niveaux édités coup sur coup lisaient le même
    // instantané et le second effaçait le premier, en silence. `db.modifier`
    // sérialise la séquence par clé (cf. db.js).
    let echelleModifiee = null;
    await modifierEtAnnoncer(cle('echellesTemplates'), (lues) => {
        const echelles = lues || [];
        const echelleIndex = echelles.findIndex(e => e.id === echelleId);

        if (echelleIndex === -1) {
            console.error('❌ Échelle non trouvée pour modification:', echelleId);
            return undefined;
        }

        const echelle = echelles[echelleIndex];

        if (!echelle.niveaux || !echelle.niveaux[niveauIndex]) {
            console.error('❌ Niveau introuvable à l\'index:', niveauIndex);
            return undefined;
        }

        // Mettre à jour le champ
        poserChampNiveau(echelle.niveaux[niveauIndex], champ, valeur);   // #1362

        // Remettre l'échelle modifiée dans le tableau
        echelles[echelleIndex] = echelle;
        echelleModifiee = echelle;
        return echelles;
    }, [], { geste: 'Modifier l\'échelle' });

    if (!echelleModifiee) return { refuse: null };

    // L'échelle rendue par le mutateur EST celle qui vient d'être écrite : plus
    // besoin de relire la collection pour éviter une référence obsolète — et
    // cette relecture pouvait justement rendre un instantané concurrent.
    echelleTemplateActuelle = echelleModifiee;

    // Réafficher pour mettre à jour l'aperçu visuel et les bordures colorées
    afficherNiveauxEchelle(echelleTemplateActuelle);
    return { ok: true };
}

/* =====================================================================
   #574 — LE NIVEAU NEUF D'UNE ÉCHELLE ENREGISTRÉE EST TENU EN ATTENTE
   =====================================================================

   Avant (11 oct. 2026) : « + Ajouter un niveau » écrivait EN BASE un niveau
   `code: 'N'`, plage 0-100, valeur ponctuelle 50. Tant que l'utilisateur ne
   l'avait pas corrigé, toute note de 0 à 100 tombait aussi dans sa plage, et
   ce « N » valait 50 : des valeurs choisies par le projet, ce que l'option B
   de Grégoire (28 août : n'offrir que des échelles que l'utilisateur
   complète) et #526/#527 interdisent. Le faire naître VIDE en base aurait
   écrit un code vide — la collision de clés de #524.

   ⮕ Patron du tampon des repères (#555 (e)) : le niveau vit ici, hors de la
   base, jusqu'à ce que ses cinq champs obligatoires passent `refusChampNiveau`.
   À ce moment seulement, il rejoint l'échelle, par la file de `db.modifier`.
   Un seul niveau en attente à la fois ; il est oublié si on quitte l'échelle.
   ===================================================================== */

const CHAMPS_REQUIS_NIVEAU = ['code', 'nom', 'min', 'max', 'valeurCalcul'];

/** Le premier refus d'un niveau incomplet, ou `null` s'il peut partir en base. */
function refusNiveauIncomplet(niveau) {
    for (const champ of CHAMPS_REQUIS_NIVEAU) {
        const refus = refusChampNiveau(champ, niveau ? niveau[champ] : '');
        if (refus) return refus;
    }
    return null;
}

/** `{ echelleId, niveau }` ou `null`. */
window._niveauEnAttente = null;

/**
 * « + Ajouter un niveau » : ouvre le niveau en attente, n'écrit RIEN.
 * @param {string} echelleId - ID de l'échelle
 */
async function ajouterNiveauEchelle(echelleId) {
    const echelles = db.getSync(cle('echellesTemplates'), []) || [];
    const echelle = echelles.find(e => e && e.id === echelleId);
    if (!echelle) {
        console.error('❌ Échelle non trouvée:', echelleId);
        notifications.erreur('Erreur: Échelle non trouvée');
        return;
    }
    const attente = window._niveauEnAttente;
    if (!attente || attente.echelleId !== echelleId) {
        window._niveauEnAttente = {
            echelleId: echelleId,
            niveau: { code: '', nom: '', min: '', max: '', valeurCalcul: '', couleur: '#cccccc' }
        };
    }
    afficherNiveauxEchelle(echelleTemplateActuelle && echelleTemplateActuelle.id === echelleId
        ? echelleTemplateActuelle : echelle);
}

/** Retire le niveau en attente : il n'a jamais été dans l'échelle, rien à écrire. */
function retirerNiveauEnAttente(echelleId) {
    window._niveauEnAttente = null;
    if (echelleTemplateActuelle && echelleTemplateActuelle.id === echelleId) {
        afficherNiveauxEchelle(echelleTemplateActuelle);
    }
}

/**
 * Un champ du niveau en attente. Tant qu'il manque un champ obligatoire, seul
 * le tampon change (et l'écran n'est pas redessiné : le curseur reste où il
 * est). Complet, le niveau part en base et le tampon se vide.
 */
async function modifierNiveauEnAttente(echelleId, champ, valeur) {
    const attente = window._niveauEnAttente;
    if (!attente || attente.echelleId !== echelleId) return { refuse: null };

    const refus = CHAMPS_REQUIS_NIVEAU.includes(champ) ? refusChampNiveau(champ, valeur) : null;
    if (refus) return { refuse: refus };
    if (champ === 'niveauSOLO' && !valeur) delete attente.niveau.niveauSOLO;
    else poserChampNiveau(attente.niveau, champ, valeur);   // #1362

    if (refusNiveauIncomplet(attente.niveau)) return { refuse: null };

    const niveau = Object.assign({}, attente.niveau);
    let echelleApres = null;
    await modifierEtAnnoncer(cle('echellesTemplates'), (lues) => {
        const echelles = lues || [];
        const index = echelles.findIndex(e => e.id === echelleId);
        if (index === -1) return undefined;
        const echelle = echelles[index];
        if (!echelle.niveaux) echelle.niveaux = [];
        echelle.niveaux.push(niveau);
        echelles[index] = echelle;
        echelleApres = echelle;
        return echelles;
    }, [], { geste: 'Modifier l\'échelle' });

    if (!echelleApres) {
        console.error('❌ Échelle non trouvée:', echelleId);
        return { refuse: null };
    }
    if (window._niveauEnAttente === attente) window._niveauEnAttente = null;

    // La file rend la valeur ÉCRITE : plus besoin de relire la collection.
    echelleTemplateActuelle = echelleApres;
    afficherNiveauxEchelle(echelleTemplateActuelle);

    // #468/CO-05 (21 août 2026) : l'écriture dans #nbNiveauxEchelle est RETIRÉE —
    // l'élément n'existe nulle part dans index.html.
    await afficherListeEchelles();

    notifications.succes(
        'Niveau ajouté.',
        `L'échelle contient maintenant ${echelleTemplateActuelle.niveaux.length} niveau(x).`
    );
    return { refuse: null };
}

/**
 * Supprime un niveau d'une échelle
 * @param {string} echelleId - ID de l'échelle
 * @param {number} index - Index du niveau à supprimer
 */
async function supprimerNiveauEchelle(echelleId, index) {
    // #1007, lot 2b : un code de niveau qu'une évaluation porte est une note ; le codex est
    // proposé avant la question (lecture seule, evaluation-sauvegarde.js). Une échelle
    // neuve (`_niveauxNouvelleEchelle`) ne passe pas ici et ne propose jamais rien.
    const echelleLue = (db.getSync(cle('echellesTemplates'), []) || []).find(e => e.id === echelleId);
    const niveauLu = (echelleLue && echelleLue.niveaux && echelleLue.niveaux[index]) || null;
    const porteDesNotes = !!niveauLu && typeof window.ligneEmployeeParUneEvaluation === 'function'
        && window.ligneEmployeeParUneEvaluation({ echelleId, niveauCode: niveauLu.code });
    if (porteDesNotes && typeof Codex !== 'undefined' && !(await Codex.proposerAvantSuppression('niveau'))) return;
    if (!(await uiDialogues.confirmerAction({ message: 'Supprimer ce niveau ?', texteConfirmer: 'Supprimer', variante: 'danger' }))) return;

    let echelleApres = null;
    let refusDernierNiveau = false;
    await modifierEtAnnoncer(cle('echellesTemplates'), (lues) => {
        const echelles = lues || [];
        const echelleIndex = echelles.findIndex(e => e.id === echelleId);
        if (echelleIndex === -1 || !echelles[echelleIndex].niveaux) return undefined;

        const echelle = echelles[echelleIndex];

        // Sécurité : ne pas supprimer s'il ne reste qu'un seul niveau
        if (echelle.niveaux.length <= 1) {
            refusDernierNiveau = true;
            return undefined;
        }

        // Relu après l'attente : la ligne a changé de place, rien n'est retiré.
        if (niveauLu && !(echelle.niveaux[index] && echelle.niveaux[index].code === niveauLu.code)) return undefined;

        // Supprimer le niveau
        echelle.niveaux.splice(index, 1);

        // Remettre l'échelle modifiée dans le tableau
        echelles[echelleIndex] = echelle;
        echelleApres = echelle;
        return echelles;
    }, [], { geste: 'Modifier l\'échelle' });

    // Le message vit HORS du mutateur : la file ne doit porter que l'écriture.
    if (refusDernierNiveau) {
        notifications.warning('Impossible de supprimer : une échelle doit avoir au moins 1 niveau.');
        return;
    }
    if (!echelleApres) return;

    echelleTemplateActuelle = echelleApres;

    // Réafficher la liste des niveaux
    afficherNiveauxEchelle(echelleTemplateActuelle);

    // Mettre à jour la sidebar.
    // #468/CO-05 (21 août 2026) : l'écriture dans #nbNiveauxEchelle est RETIRÉE —
    // l'élément n'existe nulle part dans index.html, si bien que chaque ajout ou
    // retrait de niveau levait un TypeError et n'allait jamais jusqu'au bout.
    await afficherListeEchelles();
}

/**
 * Déplace un niveau vers le haut dans l'échelle
 * @param {string} echelleId - ID de l'échelle
 * @param {number} index - Index du niveau à déplacer
 */
async function deplacerNiveauEchelleHaut(echelleId, index) {
    if (index === 0) return;

    let echelleApres = null;
    await modifierEtAnnoncer(cle('echellesTemplates'), (lues) => {
        const echelles = lues || [];
        const echelleIndex = echelles.findIndex(e => e.id === echelleId);
        if (echelleIndex === -1 || !echelles[echelleIndex].niveaux) return undefined;

        const echelle = echelles[echelleIndex];
        if (!echelle.niveaux[index] || !echelle.niveaux[index - 1]) return undefined;

        // Échanger avec le niveau précédent
        [echelle.niveaux[index - 1], echelle.niveaux[index]] = [echelle.niveaux[index], echelle.niveaux[index - 1]];

        // Remettre l'échelle modifiée dans le tableau
        echelles[echelleIndex] = echelle;
        echelleApres = echelle;
        return echelles;
    }, [], { geste: 'Modifier l\'échelle' });

    if (!echelleApres) return;
    echelleTemplateActuelle = echelleApres;

    // Réafficher
    afficherNiveauxEchelle(echelleTemplateActuelle);

}

/**
 * Déplace un niveau vers le bas dans l'échelle
 * @param {string} echelleId - ID de l'échelle
 * @param {number} index - Index du niveau à déplacer
 */
async function deplacerNiveauEchelleBas(echelleId, index) {
    let echelleApres = null;
    await modifierEtAnnoncer(cle('echellesTemplates'), (lues) => {
        const echelles = lues || [];
        const echelleIndex = echelles.findIndex(e => e.id === echelleId);
        if (echelleIndex === -1 || !echelles[echelleIndex].niveaux) return undefined;

        const echelle = echelles[echelleIndex];

        // Le dernier niveau ne descend pas : refus, l'écriture est annulée.
        if (!echelle.niveaux[index] || index === echelle.niveaux.length - 1) return undefined;

        // Échanger avec le niveau suivant
        [echelle.niveaux[index], echelle.niveaux[index + 1]] = [echelle.niveaux[index + 1], echelle.niveaux[index]];

        // Remettre l'échelle modifiée dans le tableau
        echelles[echelleIndex] = echelle;
        echelleApres = echelle;
        return echelles;
    }, [], { geste: 'Modifier l\'échelle' });

    if (!echelleApres) return;
    echelleTemplateActuelle = echelleApres;

    // Réafficher
    afficherNiveauxEchelle(echelleTemplateActuelle);

}

async function definirEchelleActive(id) {
    MenuSelection.marquer('menuEchelles', id);
}

async function dupliquerEchelleDepuisSidebar(id) {
    let copieCreee = null;
    await modifierEtAnnoncer(cle('echellesTemplates'), (lues) => {
        const echelles = lues || [];
        const echelle = echelles.find(e => e.id === id);

        if (!echelle) return undefined;

        // ✅ D1 + D4 + D5 (arbitrage du 24 août) — même correctif que côté grilles :
        // c'était le même angle mort, sur la même voie « barre latérale ». Voir le
        // commentaire de `dupliquerGrilleDepuisSidebar` pour le détail du défaut.
        // ⚠⚠ #1298 (19 nov. 2026) — copie PROFONDE : `{ ...echelle }` partageait `niveaux`
        // et `config` avec la source, et IndexedDB gardait ce partage (mesuré au navigateur).
        const copie = {
            ...JSON.parse(JSON.stringify(echelle)),
            id: genererIdUnique('ECH_'),
            nom: nommerCopie(echelle.nom, echelles),
            auteur: BibliothequeUI.obtenirAuteurActif(),
            isDemo: false,
            inspireDe: BibliothequeUI.forgerInspireDe(echelle),
            verrouille: false
        };
        delete copie.metadata_cc;
        delete copie.auteurOriginal;
        delete copie.idOriginal;   // #586 : la copie ne répond pas à l'identifiant de sa source

        echelles.push(copie);
        copieCreee = copie;
        return echelles;
    }, [], { geste: 'Dupliquer l\'échelle' });

    if (!copieCreee) return;
    const copie = copieCreee;

    await afficherListeEchelles();
    await chargerEchellePourModif(copie.id);

    notifications.succes('Échelle "' + copie.nom + '" dupliquée !');
}

/**
 * Migre les évaluations d'une échelle vers une autre
 * @param {string} ancienneEchelleId - ID de l'échelle à remplacer
 * @param {string} nouvelleEchelleId - ID de la nouvelle échelle
 * @returns {number} Nombre d'évaluations migrées
 */
async function migrerEvaluationsVersNouvelleEchelle(ancienneEchelleId, nouvelleEchelleId) {
    // #650 (31 août 2026) — LA RÉAFFECTATION EST UNE SEULE SÉQUENCE ATOMIQUE.
    //
    // Avant : `db.get` … `db.set`, et entre les deux l'appelant pose DEUX
    // dialogues (le `confirm` « veux-tu migrer ? » puis le `prompt` de choix
    // de l'échelle de remplacement). La collection réécrite était donc celle
    // lue AVANT la réflexion de l'enseignant : tout ce qui s'enregistrait
    // pendant — une note saisie dans un autre onglet du même écran, une
    // auto-sauvegarde — était écrasé sans erreur et sans message.
    //
    // ⚠ Le compte est tenu HORS du mutateur, et c'est le point à ne pas rater :
    // `db.modifier` rend CE QUE LE MUTATEUR REND, or le mutateur doit rendre la
    // liste à écrire. L'appelant, lui, attend un NOMBRE (`nbMigrees`) pour la
    // notification. Compter dans le `return` du mutateur annoncerait un tableau.
    let nbMigrees = 0;

    await modifierEtAnnoncer(cle('evaluationsSauvegardees'), (lues) => {
        const evaluations = lues || [];
        nbMigrees = 0;

        evaluations.forEach(ev => {
            if (ev.echelleId === ancienneEchelleId) {
                ev.echelleId = nouvelleEchelleId;
                nbMigrees++;
            }
        });

        // Aucune évaluation ne référence plus cette échelle : le mutateur rend
        // `undefined`, donc rien n'est écrit. Réécrire la collection « telle
        // quelle » serait une occasion de plus de perdre ce qu'une autre
        // rafale vient d'y poser.
        if (nbMigrees === 0) return undefined;
        return evaluations;
    }, [], { geste: 'Remplacer l\'échelle' });

    return nbMigrees;
}

// =============================================================================
// #648 (3 septembre 2026) — SUPPRIMER UNE ÉCHELLE EST UN REMPLACEMENT.
//
// Décision de Grégoire : « On supprime une échelle pour la remplacer par une
// autre. Une évaluation ne tient pas s'il n'y a pas d'échelle. Le geste est
// incomplet, il doit être suivi d'un remplacement ou d'une correction. »
//
// Trois cas, tous tranchés :
//   · quelque chose la nomme  → remplacement obligatoire : par quoi, puis TOUT ce
//     qui la nomme suit (évaluations, productions, pratiques, grilles, cartouches
//     du trimestre actif), puis retrait ;
//   · trimestre archivé       → refus, en nommant les notes déjà remises ;
//   · rien ne la nomme        → rien de spécial : la question d'avant, sans un
//     mot de plus (« c'est peut-être un projet qui n'est pas terminé »).
//
// Ce que « ses notes suivent » exige, MESURÉ : une évaluation stocke le niveau de
// chaque critère par son CODE (evaluation-sauvegarde.js, `niveauSelectionne`), et
// la note le relit dans l'échelle désignée par `ev.echelleId`
// (evaluation-calcul.js:1264). Un successeur n'est donc proposé que s'il porte
// tous les codes de l'ancienne ; sinon la note tomberait à « -- » sans que
// personne le voie. Décision Grégoire : refuser et dire pourquoi, plutôt que
// d'inventer une correspondance.
//
// Le périmètre est le TRIMESTRE ACTIF : évaluations et échelles sont préfixées
// par trimestre (#358) ; un trimestre archivé garde sa copie et ses évaluations.
//
// Trois gestes de Conception passent ici (la liste, la zone d'édition, la
// section 1 de la bibliothèque modale) ; l'onglet Données fait la même mesure et
// le même remplacement avec sa propre modal (donnees-v2.js). La section 2 ne
// touche que la Bibliothèque : rien à remplacer, rien à dire.
// =============================================================================

/**
 * Les codes de niveaux de `nouvelle` couvrent-ils ceux d'`ancienne` ? Pure.
 * Les codes vides ne comptent pas : une évaluation ne stocke jamais un code vide.
 * @returns {{compatibles: boolean, manquants: string[]}}
 */
function comparerCodesEchelles(ancienne, nouvelle) {
    const codesDe = (e) => new Set(((e && e.niveaux) || [])
        .map(n => (n && n.code != null) ? String(n.code).trim() : '')
        .filter(c => c !== ''));
    const nouveaux = codesDe(nouvelle);
    const manquants = [...codesDe(ancienne)].filter(c => !nouveaux.has(c));
    return { compatibles: manquants.length === 0, manquants };
}

/**
 * Tout ce qui nomme une échelle, dans des magasins déjà lus. Pure.
 * @param {string} echelleId
 * @param {{evaluations: Array, productions: Array, pratiques: Array, grilles: Array, cartouchesParGrille: Object}} magasins
 * @returns {{evaluations: number, productions: number, pratiques: number, grilles: number, cartouches: number, total: number}}
 */
function compterPorteursEchelleDans(echelleId, magasins) {
    const liste = (x) => Array.isArray(x) ? x : (x ? [x] : []);
    const m = magasins || {};
    const nommeLEchelle = (x) => !!x && x.echelleId === echelleId;
    const nb = {
        evaluations: liste(m.evaluations).filter(nommeLEchelle).length,
        productions: liste(m.productions).filter(nommeLEchelle).length,
        // Une pratique range son échelle sous `configuration.echelleId`
        // (pratiques-gestion.js). L'ancienne garde de l'onglet Données lisait
        // `p.echelleId` : le mauvais référent, d'où le compte faux de #648.
        pratiques: liste(m.pratiques).filter(p => !!p && ((p.configuration && p.configuration.echelleId === echelleId) || p.echelleId === echelleId)).length,
        grilles: liste(m.grilles).filter(nommeLEchelle).length,
        cartouches: Object.values(m.cartouchesParGrille || {}).reduce((somme, ancrage) => somme + liste(ancrage).filter(nommeLEchelle).length, 0)
    };
    nb.total = nb.evaluations + nb.productions + nb.pratiques + nb.grilles + nb.cartouches;
    return nb;
}

/** Les magasins du trimestre actif, lus hors file — pour compter, jamais pour écrire. */
async function lireMagasinsEchelle() {
    const grilles = await db.get(cle('grillesTemplates')) || [];
    const cartouchesParGrille = {};
    for (const g of (Array.isArray(grilles) ? grilles : [])) {
        if (g && g.id) cartouchesParGrille[g.id] = await db.get(cle(`cartouches_${g.id}`)) || [];
    }
    return {
        evaluations: await db.get(cle('evaluationsSauvegardees')) || [],
        productions: await db.get(cle('productions')) || [],
        pratiques: await db.get(cle('pratiquesConfigurables')) || [],
        grilles,
        cartouchesParGrille
    };
}

/** Même lecture, synchrone — pour la modal de l'onglet Données, qui n'attend pas. */
function lireMagasinsEchelleSync() {
    const grilles = db.getSync(cle('grillesTemplates'), []) || [];
    const cartouchesParGrille = {};
    (Array.isArray(grilles) ? grilles : []).forEach(g => {
        if (g && g.id) cartouchesParGrille[g.id] = db.getSync(cle(`cartouches_${g.id}`), []) || [];
    });
    return {
        evaluations: db.getSync(cle('evaluationsSauvegardees'), []) || [],
        productions: db.getSync(cle('productions'), []) || [],
        pratiques: db.getSync(cle('pratiquesConfigurables'), []) || [],
        grilles,
        cartouchesParGrille
    };
}

/**
 * #967 — les porteurs réunis des homonymes qu'« Écraser » retirerait (trimestre actif).
 * Lecture hors file : elle sert à refuser, jamais de base à une écriture.
 */
async function compterPorteursHomonymesEchelle(homonymes) {
    const magasins = await lireMagasinsEchelle();
    const nb = { evaluations: 0, productions: 0, pratiques: 0, grilles: 0, cartouches: 0, total: 0 };
    (homonymes || []).forEach(h => {
        const n = compterPorteursEchelleDans(h.id, magasins);
        Object.keys(nb).forEach(k => { nb[k] += n[k]; });
    });
    return nb;
}

/** « 12 évaluations, 2 productions et 1 pratique de notation » — pour l'enseignant. */
function decrirePorteursEchelle(nb) {
    const n = nb || {};
    const p = (k, s, pl) => `${k} ${k >= 2 ? pl : s}`;
    const parts = [];
    if (n.evaluations) parts.push(p(n.evaluations, 'évaluation', 'évaluations'));
    if (n.productions) parts.push(p(n.productions, 'production', 'productions'));
    if (n.pratiques) parts.push(p(n.pratiques, 'pratique de notation', 'pratiques de notation'));
    if (n.grilles) parts.push(p(n.grilles, 'grille', 'grilles'));
    if (n.cartouches) parts.push(p(n.cartouches, 'cartouche', 'cartouches'));
    if (n.copies) parts.push(p(n.copies, 'production reçue', 'productions reçues'));   // #1075, point 3 : les copies d'une production
    if (parts.length === 0) return 'rien';
    if (parts.length === 1) return parts[0];
    return parts.slice(0, -1).join(', ') + ' et ' + parts[parts.length - 1];
}

/** Réécrit un magasin par la file ; rend le nombre d'objets touchés (0 = rien écrit). */
async function _repointerEchelle(cleMagasin, estCible, appliquer) {
    let n = 0;
    await modifierEtAnnoncer(cleMagasin, (lues) => {
        const liste = Array.isArray(lues) ? lues : (lues ? [lues] : []);
        n = 0;
        liste.forEach(x => { if (x && estCible(x)) { appliquer(x); n++; } });
        return n === 0 ? undefined : liste;
    }, [], { geste: 'Remplacer l\'échelle' });
    return n;
}

/**
 * Tout ce qui nomme `ancienneId` dans le trimestre actif nomme désormais
 * `nouvelleId`. Chaque magasin par la file (#522) ; rend les comptes RÉELLEMENT
 * écrits — c'est eux que l'écran annonce après coup, pas ceux d'avant.
 */
async function remplacerEchellePartout(ancienneId, nouvelleId) {
    const nb = { evaluations: 0, productions: 0, pratiques: 0, grilles: 0, cartouches: 0 };
    nb.evaluations = await migrerEvaluationsVersNouvelleEchelle(ancienneId, nouvelleId);
    const nommeAncienne = (x) => x.echelleId === ancienneId;
    const versNouvelle = (x) => { x.echelleId = nouvelleId; };
    nb.productions = await _repointerEchelle(cle('productions'), nommeAncienne, versNouvelle);
    nb.pratiques = await _repointerEchelle(cle('pratiquesConfigurables'),
        p => (p.configuration && p.configuration.echelleId === ancienneId) || p.echelleId === ancienneId,
        p => {
            if (p.configuration && p.configuration.echelleId === ancienneId) p.configuration.echelleId = nouvelleId;
            if (p.echelleId === ancienneId) p.echelleId = nouvelleId;
        });
    const grilles = await db.get(cle('grillesTemplates')) || [];
    nb.grilles = await _repointerEchelle(cle('grillesTemplates'), nommeAncienne, versNouvelle);
    for (const g of (Array.isArray(grilles) ? grilles : [])) {
        if (g && g.id) nb.cartouches += await _repointerEchelle(cle(`cartouches_${g.id}`), nommeAncienne, versNouvelle);
    }
    nb.total = nb.evaluations + nb.productions + nb.pratiques + nb.grilles + nb.cartouches;
    return nb;
}

/**
 * Le chemin partagé par lequel une échelle quitte l'ancrage depuis Conception.
 * Rend { supprimee, nb, successeur } ; ne supprime JAMAIS sans successeur quand
 * quelque chose la nomme ; refuse dans un trimestre archivé ; sans porteur, pose
 * `options.questionSimple` et rien de plus.
 * ⚠ Lit hors file pour poser ses questions, écrit DANS la file (#522) : l'index
 * est recalculé au moment d'écrire, celui d'avant les questions ne vaut rien.
 */
async function supprimerOuRemplacerEchelle(id, options = {}) {
    const echelles = await db.get(cle('echellesTemplates')) || [];
    const echelle = echelles.find(e => e && e.id === id);
    if (!echelle) return { supprimee: false };
    const nomEchelle = echelle.nom || 'cette échelle';
    const phraseBibliotheque = await _phraseExemplaireEchelle(echelle);

    const nb = compterPorteursEchelleDans(id, await lireMagasinsEchelle());
    let successeur = null;
    let ecrits = null;

    if (nb.total === 0) {
        // Témoin négatif : rien ne la nomme — la question d'avant, sans un mot de plus.
        // #1007 : le codex proposé s'il n'est pas à jour, avant la question habituelle.
        if (typeof Codex !== 'undefined' && !(await Codex.proposerAvantSuppression('echelle'))) return { supprimee: false, annulee: true };
        if (!(await uiDialogues.confirmerAction({ message: (options.questionSimple || 'Supprimer cette échelle ?') + phraseBibliotheque, preformate: true, texteConfirmer: 'Supprimer', variante: 'danger' }))) return { supprimee: false, annulee: true };
    } else {
        if (window.estTrimestreArchive && window.estTrimestreArchive()) {
            await uiDialogues.informer({ titre: 'Rien n\'a été modifié.', preformate: true,
                message: `Ce trimestre est clos : remplacer l'échelle «${nomEchelle}» toucherait ${decrirePorteursEchelle(nb)}, dont des notes déjà remises.` });
            return { supprimee: false, refusee: 'archive', nb };
        }
        const autres = echelles.filter(e => e && e.id !== id);
        const candidats = autres.filter(e => comparerCodesEchelles(echelle, e).compatibles);
        const ecartes = autres.length - candidats.length;
        if (candidats.length === 0) {
            const codes = (echelle.niveaux || []).map(n => n && n.code).filter(c => c != null && String(c).trim() !== '').join(', ');
            await uiDialogues.informer({ titre: 'Rien n\'a été modifié.', preformate: true,
                message: `L'échelle «${nomEchelle}» est employée par ${decrirePorteursEchelle(nb)} : la supprimer, c'est la remplacer.\n\nAucune autre échelle de ce trimestre ne porte ses niveaux (${codes || 'aucun code'}). Crée d'abord une échelle aux mêmes niveaux, ou corrige celle-ci.` });
            return { supprimee: false, refusee: 'aucun-successeur', nb };
        }
        // #678 (lot A de la 1.301) : l'échelle de remplacement se COCHE dans une liste ; plus de numéro à taper.
        // Rien n'est présélectionné, et fermer la fenêtre ne change rien.
        let question = `Supprimer l'échelle «${nomEchelle}», c'est la remplacer : ${decrirePorteursEchelle(nb)} suivront.\n\nPar quelle échelle la remplacer ?`;
        if (ecartes > 0) {
            question += `\n\n(${ecartes} autre(s) échelle(s) du trimestre n'ont pas les mêmes niveaux et ne sont pas proposées.)`;
        }
        question += phraseBibliotheque;
        // #1007 : le codex proposé s'il n'est pas à jour, avant la question habituelle.
        if (typeof Codex !== 'undefined' && !(await Codex.proposerAvantSuppression('echelle'))) return { supprimee: false, annulee: true };
        const choix = await uiDialogues.demanderChoix({ message: question, preformate: true,
            choix: candidats.map((e, i) => ({ valeur: String(i + 1), libelle: e.nom || 'Sans titre' })), texteConfirmer: 'Remplacer' });
        const numero = parseInt(choix, 10);
        if (!numero || numero < 1 || numero > candidats.length) return { supprimee: false, annulee: true, nb };
        successeur = candidats[numero - 1];
        ecrits = await remplacerEchellePartout(id, successeur.id);
    }

    if (window.IDS_GABARITS_HARDCODES && window.IDS_GABARITS_HARDCODES.includes(id)) {
        window.marquerRessourceSupprimee(id);
    }
    let supprimee = false;
    await modifierEtAnnoncer(cle('echellesTemplates'), (lues) => {
        const liste = lues || [];
        const restants = liste.filter(e => !(e && e.id === id));
        if (restants.length === liste.length) return undefined;
        supprimee = true;
        return restants;
    }, [], { geste: 'Supprimer l\'échelle' });
    return { supprimee, nb: ecrits, successeur };
}

/**
 * #1155 (25 oct. 2026) — L'EXEMPLAIRE DE LA BIBLIOTHÈQUE RESTE, ET LES DEUX QUESTIONS DE LA
 * SUPPRESSION (sans porteur : la confirmation ; avec : le choix du remplaçant) LE DISENT quand il y
 * en a un, selon la relation des deux colonnes (`BibliothequeUI.lieeAExemplaire`). Aucun des trois
 * appelants de `supprimerOuRemplacerEchelle` ne le retire : la phrase est vraie par tous les chemins.
 * @returns {Promise<string>} la phrase, précédée d'une ligne vide, ou ''.
 */
async function _phraseExemplaireEchelle(echelle) {
    if (typeof obtenirToutesLesEchellesBibliotheque !== 'function') return '';
    const biblio = await obtenirToutesLesEchellesBibliotheque() || [];
    return biblio.some(ex => BibliothequeUI.lieeAExemplaire(echelle, ex)) ? '\n\nSon exemplaire de ta bibliothèque reste.' : '';
}

/** Le message d'après dit ce qui est parti — et, s'il y a eu remplacement, ce qui a suivi. */
function notifierEchelleSupprimee(resultat) {
    if (resultat && resultat.successeur) {
        notifications.succes('Échelle remplacée et supprimée', `«${resultat.successeur.nom || 'Sans titre'}» prend la place : ${decrirePorteursEchelle(resultat.nb)} suivent.`);
    } else {
        notifications.succes('Échelle supprimée');
    }
}

async function supprimerEchelleDepuisSidebar(id) {
    // #648 — le remplacement vit dans supprimerOuRemplacerEchelle, partagé par les
    // trois gestes de Conception ; ce qui reste ici est l'écran.
    const resultat = await supprimerOuRemplacerEchelle(id, { questionSimple: 'Supprimer cette échelle ?' });
    if (!resultat.supprimee) return;

    await afficherListeEchelles();
    document.getElementById('conteneurEditionEchelle')?.classList.add('u-hide');
    // Note: Section optionsImportExportEchelles supprimée (Beta 92)
    document.getElementById('accueilEchelles')?.classList.remove('u-hide');
    notifierEchelleSupprimee(resultat);
}

/**
 * Duplique l'échelle actuellement en cours d'édition
 */
async function dupliquerEchelleActive() {
    if (!echelleTemplateActuelle) {
        notifications.info('Aucune échelle à dupliquer');
        return;
    }
    await dupliquerEchelleDepuisSidebar(echelleTemplateActuelle.id);
}

/**
 * Supprime l'échelle actuellement en cours d'édition
 */
async function supprimerEchelleActive() {
    if (!echelleTemplateActuelle) {
        notifications.info('Aucune échelle à supprimer');
        return;
    }
    await supprimerEchelleDepuisSidebar(echelleTemplateActuelle.id);
}

/**
 * Sauvegarde complète de l'échelle en cours d'édition
 */
async function sauvegarderEchelleComplete() {
    let nom = document.getElementById('nomEchelleTemplate').value.trim();

    // Vérifier le nom
    if (!nom) {
        notifications.warning('Donne un nom à l\'échelle.');
        return;
    }

    // ✅ AJOUT (6 jan 2026) : Vérification des doublons
    // ⚠ Cette lecture sert à POSER LA QUESTION du doublon, pas de base à une
    // écriture : `verifierEtGererDoublon` peut attendre l'utilisateur. Les deux
    // écritures ci-dessous relisent la collection dans la file.
    let echelles = await db.get(cle('echellesTemplates')) || [];
    const idActuel = echelleTemplateActuelle?.id || null;
    const isCreation = !echelleTemplateActuelle;
    const isNameChange = echelleTemplateActuelle && echelleTemplateActuelle.nom !== nom;
    let ecraserHomonyme = false;

    if ((isCreation || isNameChange) && typeof verifierEtGererDoublon === 'function') {
        // #967 — un homonyme employé est refusé par la question elle-même.
        const resultat = await verifierEtGererDoublon('echelle', nom, echelles, idActuel, {
            porteursHomonymes: (homonymes) => compterPorteursHomonymesEchelle(homonymes)
        });

        if (resultat === null) {
            // Utilisateur a annulé
            return;
        }

        if (resultat && resultat.action === 'renommer') {
            nom = resultat.nouveauNom;
            document.getElementById('nomEchelleTemplate').value = nom;
        }

        // Relecture du lot E1, trouvaille 1 (a) : « Écraser » ne retire plus l'homonyme
        // ICI, avant les vérifications — une échelle sans niveau (ou aux repères refusés)
        // supprimait l'ancienne sans créer la nouvelle. Le retrait part dans l'écriture
        // de création, comme pour la grille. #967 : seul un homonyme que rien n'emploie
        // arrive ici ; il part sans laisser de référence.
        if (resultat && resultat.action === 'ecraser') ecraserHomonyme = true;
    }

    // Cas 1: Création d'une nouvelle échelle (echelleTemplateActuelle est null)
    if (!echelleTemplateActuelle && window._niveauxNouvelleEchelle) {
        const niveaux = window._niveauxNouvelleEchelle;

        if (niveaux.length === 0) {
            notifications.warning('Ajoute au moins un niveau de performance.');
            return;
        }

        // #574 — un niveau incomplet ne part pas en base : un code vide y ferait
        // collision (#524), une borne ou une valeur vide le rendrait non calculable.
        const incomplet = niveaux.findIndex(n => refusNiveauIncomplet(n));
        if (incomplet !== -1) {
            notifications.warning('Niveau ' + (incomplet + 1) + ' — ' + refusNiveauIncomplet(niveaux[incomplet]) + '.');
            return;
        }

        // #555 lot 2 (e) — les repères posés dans le tampon, revérifiés contre
        // les niveaux FINAUX : un code renommé après avoir été désigné ne part
        // pas en base en silence. Le refus se dit, et l'enregistrement attend.
        const transport = reperesNouvelleEchellePourEnregistrement();
        if (transport.refuse) {
            notifications.warning(TITRE_SEUILS_ECHELLE + ' — ' + transport.refuse);   // ↻ 19 nov. 2026 : le titre du bloc
            return;
        }

        // 🆕 Beta 95.3 : Capturer discipline depuis infoCours
        const infoCours = typeof db !== 'undefined' && db.getSync ? db.getSync('infoCours', {}) : {};
        const discipline = infoCours?.discipline || '';

        // Auteur CC = identité de l'utilisateur (Plan 1 §4.4)
        const identiteUtilisateur = obtenirIdentiteCCUtilisateur();

        // Créer la nouvelle échelle
        const nouvelleEchelle = {
            id: genererIdUnique('ECH_'),
            nom: nom,
            niveaux: niveaux,
            // #555 lot 2 (e) — uniquement les repères posés : jamais de clé vide.
            ...transport.reperes,
            description: document.getElementById('descriptionEchelle')?.value?.trim() || '',
            discipline: discipline, // 🆕 Beta 95.3
            dansBibliotheque: true,
            dateCreation: new Date().toISOString(),
            dateModification: new Date().toISOString(),
            metadata_cc: {
                auteur_original: identiteUtilisateur,
                date_creation: new Date().toISOString().split('T')[0],
                contributeurs: []
            }
        };

        // Sauvegarder dans la base. La file relit : la collection écrite est
        // celle de l'instant, pas celle lue avant la question du doublon.
        await modifierEtAnnoncer(cle('echellesTemplates'), (lues) => {
            let liste = lues || [];
            if (ecraserHomonyme) liste = liste.filter(e => e.nom !== nom);
            liste.push(nouvelleEchelle);
            return liste;
        }, [], { geste: 'Créer l\'échelle' });

        // Nettoyer les niveaux temporaires, et les repères qui vont avec
        window._niveauxNouvelleEchelle = null;
        window._reperesNouvelleEchelle = null;

        // Définir comme échelle actuelle
        echelleTemplateActuelle = nouvelleEchelle;

        // Message de confirmation (lot E1, D3 : le geste de création a son message)
        notifications.succes(`Échelle «\u00a0${nom}\u00a0» créée.`);
    } else {
        // Lot E1 (D3) : une échelle existante s'enregistre toute seule, champ par
        // champ ; « Créer l'échelle » ne paraît qu'en création. L'ancienne branche
        // « Enregistrer » d'une échelle existante est retirée avec son bouton.
        return;
    }

    // Recharger la liste pour refléter les changements
    await afficherListeEchelles();

    // 🆕 BETA 95.1 : Réouvrir l'échelle en mode édition pour qu'elle reste visible
    const idSauvegarde = echelleTemplateActuelle?.id;
    if (idSauvegarde && typeof chargerEchellePourModif === 'function') {
        setTimeout(() => {
            chargerEchellePourModif(idSauvegarde);
        }, 100);
    }
}

/* ===============================
   WRAPPERS DELEGATION (Phase 5)
   =============================== */

/** Handler délégué pour modifierNiveauTemp(index, champ, valeur) */
/**
 * #524 — le champ refusé se voit, et ne le dit qu'une fois (cf. #516).
 * ⚠ Sans la garde `dejaMarque`, vider un champ puis cliquer trois fois ailleurs
 * produirait trois bandeaux pour un seul problème.
 */
function marquerChampRefuseEchelle(el, raison) {
    if (!el || !el.classList) return;
    if (!raison) { el.classList.remove('champ-refuse'); return; }
    const dejaMarque = el.classList.contains('champ-refuse');
    el.classList.add('champ-refuse');
    // Lot E1 (D3) : un seul message, par le témoin commun — « Non enregistré : ‹raison› ».
    // Avant : un panneau d'erreur à deux phrases, en plus du champ marqué. Le témoin
    // s'efface à la prochaine écriture réussie de la même clé.
    if (!dejaMarque && window.temoinEnregistrement) {
        window.temoinEnregistrement.nonEnregistre(window.raisonPourTemoin(raison), undefined, cle('echellesTemplates'));
    }
}

function modifierNiveauTempHandler(el) {
    var index = parseInt(el.dataset.niveauIndex);
    var champ = el.dataset.champ;
    var valeur = el.hasAttribute('data-parse-float') ? parseFloat(el.value) : el.value;
    var resultat = modifierNiveauTemp(index, champ, valeur);
    marquerChampRefuseEchelle(el, resultat && resultat.refuse);
}

/** Handler délégué pour modifierNiveauEchelle(echelleId, index, champ, valeur) */
function modifierNiveauEchelleHandler(el) {
    var echelleId = el.dataset.echelleId;
    var index = parseInt(el.dataset.niveauIndex);
    var champ = el.dataset.champ;
    var valeur = el.hasAttribute('data-parse-float') ? parseFloat(el.value) : el.value;
    Promise.resolve(modifierNiveauEchelle(echelleId, index, champ, valeur))
        .then(function (resultat) { marquerChampRefuseEchelle(el, resultat && resultat.refuse); });
}

/** #574 — un champ du niveau en attente ; le refus se voit sur le champ. */
function modifierNiveauEnAttenteHandler(el) {
    var valeur = el.hasAttribute('data-parse-float') ? parseFloat(el.value) : el.value;
    Promise.resolve(modifierNiveauEnAttente(el.dataset.echelleId, el.dataset.champ, valeur))
        .then(function (resultat) { marquerChampRefuseEchelle(el, resultat && resultat.refuse); });
}

/** #555 lot 2 (e) — pose un repère sur l'échelle NEUVE (tampon), et rend visible un refus. */
function modifierRepereTempHandler(el) {
    var resultat = modifierRepereTemp(el.dataset.champ, el.value);
    marquerChampRefuseEchelle(el, resultat && resultat.refuse);
}

/** #555 — écrit un repère de maîtrise, et rend visible un refus. */
function modifierRepereEchelleHandler(el) {
    Promise.resolve(modifierRepereEchelle(el.dataset.echelleId, el.dataset.champ, el.value))
        .then(function (resultat) { marquerChampRefuseEchelle(el, resultat && resultat.refuse); });
}

/** Annuler import échelles (fermer modal + cleanup) */
function fermerModalImportEchelles() {
    // Cibler le wrapper d'import par sa classe dédiée (pas `.modal-js-overlay`,
    // qui matche aussi la bibliothèque ouverte en arrière-plan dont le parent
    // est `<body>` → `.remove()` effacerait toute l'application).
    var wrapper = document.querySelector('.modal-import-echelles');
    if (wrapper) wrapper.remove();
    delete window._echellesImportEnAttente;
}

/** Confirmer import + fermer modal */
function confirmerEtFermerImportEchelles() {
    window.confirmerImportEchelles(window._echellesImportEnAttente);
    fermerModalImportEchelles();
}

/** Ouvrir le file picker pour import échelles */
function ouvrirFilePickerImportEchelles() {
    var input = document.getElementById('fichier-import-echelles-modal');
    if (input) input.click();
}

// Export global
window.afficherListeEchelles = afficherListeEchelles;
// 🆕 #466/CO-16 (21 août 2026) : appelé par changerTrimestreActifV2 (même patron
// que grilles) — le pointeur d'édition ne survit pas à la bascule.
// 🔧 #625 (31 août 2026) : les TAMPONS DE CRÉATION non plus. #466 ne purgeait que le
// pointeur, alors que la branche création de `sauvegarderEchelleComplete`
// (`!echelleTemplateActuelle && window._niveauxNouvelleEchelle`) restait armée : les
// niveaux saisis dans l'ancien trimestre partaient en base dans le namespace du
// NOUVEAU. Les deux tampons vont par PAIRE — des repères sans leurs niveaux sont
// tout aussi fantômes (#555 lot 2 (e)), et `annulerFormEchelle` les nettoie déjà
// ensemble. Constat S3 de l'audit du 30 août, angle mort §4.5.
function reinitialiserEditeurEchellesApresBascule() {
    echelleTemplateActuelle = null;
    window._niveauxNouvelleEchelle = null;
    window._reperesNouvelleEchelle = null;
    // #1079 (2.11, 2.21) : l'éditeur ouvert se ferme aussi (même geste que « Fermer », sans question).
    const conteneur = document.getElementById('conteneurEditionEchelle');
    if (conteneur && !conteneur.classList.contains('u-hide') && document.getElementById('accueilEchelles')
        && document.getElementById('nomEchelleTemplate')) annulerFormEchelle();
}
window.reinitialiserEditeurEchellesApresBascule = reinitialiserEditeurEchellesApresBascule;
window.creerNouvelleEchelle = creerNouvelleEchelle;
window.annulerFormEchelle = annulerFormEchelle;
window.fermerFicheEchelle = fermerFicheEchelle;
window.ouvrirEchelleDepuisListe = ouvrirEchelleDepuisListe;
window.chargerEchellePourModif = chargerEchellePourModif;
window.dupliquerEtEditerEchelle = dupliquerEtEditerEchelle;
window.dupliquerEchelleDepuisSidebar = dupliquerEchelleDepuisSidebar;
window.supprimerEchelleDepuisSidebar = supprimerEchelleDepuisSidebar;
window.dupliquerEchelleActive = dupliquerEchelleActive;
window.supprimerEchelleActive = supprimerEchelleActive;
window.sauvegarderEchelleComplete = sauvegarderEchelleComplete;
window.deplacerNiveauEchelleHaut = deplacerNiveauEchelleHaut;
window.deplacerNiveauEchelleBas = deplacerNiveauEchelleBas;
window.ajouterNiveauEchelle = ajouterNiveauEchelle;
window.modifierNiveauEnAttente = modifierNiveauEnAttente;                     // #574
window.retirerNiveauEnAttente = retirerNiveauEnAttente;                       // #574
window.ajouterPremierNiveau = ajouterPremierNiveau;
window.afficherNiveauxNouvelleEchelle = afficherNiveauxNouvelleEchelle;
window.etapesChaineEchelle = etapesChaineEchelle;           // #1149, lot 3b
window.couvertureDesPourcentages = couvertureDesPourcentages;
window.rendreChaineEchelle = rendreChaineEchelle;
window.afficherNiveauxEchelle = afficherNiveauxEchelle;                     // #505 — pour que la sentinelle puisse EXÉCUTER ce rendu
window.modifierNiveauTemp = modifierNiveauTemp;
window.ajouterNiveauTemp = ajouterNiveauTemp;
window.supprimerNiveauTemp = supprimerNiveauTemp;
window.deplacerNiveauTempHaut = deplacerNiveauTempHaut;
window.deplacerNiveauTempBas = deplacerNiveauTempBas;
window.supprimerNiveauEchelle = supprimerNiveauEchelle;
window.modifierNiveauEchelle = modifierNiveauEchelle;
window.refusChampNiveau = refusChampNiveau;                                 // #524
window.valeurNumeriqueDuNiveau = valeurNumeriqueDuNiveau;                   // #525 — LA règle, pour tous les lecteurs
window.niveauADesSeuils = niveauADesSeuils;                                 // lot « niveau sans seuils » (10 nov. 2026)
window.niveauQuiRecoit = niveauQuiRecoit;                                   // lot « niveau sans seuils » (10 nov. 2026)
window.optionsNiveauSOLOEchelle = optionsNiveauSOLOEchelle;                 // #542 lot 2 — UN seul producteur pour les deux éditeurs
window.ligneNiveauEchelleHtml = ligneNiveauEchelleHtml;                   // #1117 — la ligne de l'échelle enregistrée, éprouvée par sa sentinelle
window.NIVEAUX_SOLO_ECHELLE = NIVEAUX_SOLO_ECHELLE;                         // #542 lot 2 — les cinq niveaux canoniques
window.REFUS_MIN_NIVEAU = REFUS_MIN_NIVEAU;
window.REFUS_VALEUR_NIVEAU = REFUS_VALEUR_NIVEAU;                           // #526
window.REFUS_MAX_NIVEAU = REFUS_MAX_NIVEAU;
window.marquerChampRefuseEchelle = marquerChampRefuseEchelle;               // #524
window.REFUS_CODE_NIVEAU = REFUS_CODE_NIVEAU;
window.REFUS_NOM_NIVEAU = REFUS_NOM_NIVEAU;
window.migrerEvaluationsVersNouvelleEchelle = migrerEvaluationsVersNouvelleEchelle;
// #648 — supprimer une échelle est un remplacement : le cœur partagé, exposé pour
// l'onglet Données (donnees-v2.js) et pour les sentinelles.
window.comparerCodesEchelles = comparerCodesEchelles;
window.compterPorteursEchelleDans = compterPorteursEchelleDans;
window.lireMagasinsEchelle = lireMagasinsEchelle;
window.lireMagasinsEchelleSync = lireMagasinsEchelleSync;
window.decrirePorteursEchelle = decrirePorteursEchelle;
window.compterPorteursHomonymesEchelle = compterPorteursHomonymesEchelle;
window.remplacerEchellePartout = remplacerEchellePartout;
window.supprimerOuRemplacerEchelle = supprimerOuRemplacerEchelle;
window.notifierEchelleSupprimee = notifierEchelleSupprimee;

// ✅ AJOUT (8 décembre 2025) : Exports fonctions bibliothèque
window.afficherBibliothequeEchelles = afficherBibliothequeEchelles;
window.retirerEchelleDeBibliotheque = retirerEchelleDeBibliotheque;
window.fermerModalBibliothequeEchelles = fermerModalBibliothequeEchelles;
window.ajouterEchelleIndividuelle = ajouterEchelleIndividuelle;
window.dupliquerEchelleBibliotheque = dupliquerEchelleBibliotheque;
window.garderEchelleDansBibliotheque = garderEchelleDansBibliotheque;      // #1155
window.supprimerEchelleDefinitivement = supprimerEchelleDefinitivement;
window.supprimerEchelleDeBibliothequePartagee = supprimerEchelleDeBibliothequePartagee;
window.ajouterMesEchellesALaBibliotheque = ajouterMesEchellesALaBibliotheque;

// 🆕 Beta 95.3 : Exports fonctions import depuis trimestre
window.afficherEchellesTrimestreModal = afficherEchellesTrimestreModal;
window.importerToutEchellesTrimestreModal = importerToutEchellesTrimestreModal;
window.importerUneEchelleTrimestre = importerUneEchelleTrimestre;
window.listerTrimestresAvecEchelles = listerTrimestresAvecEchelles;
window.copierEchelleDepuisTrimestre = copierEchelleDepuisTrimestre;

// Phase 5 : Exports wrappers délégation
window.modifierNiveauTempHandler = modifierNiveauTempHandler;
window.modifierNiveauEchelleHandler = modifierNiveauEchelleHandler;
window.modifierNiveauEnAttenteHandler = modifierNiveauEnAttenteHandler;       // #574
window.modifierRepereEchelleHandler = modifierRepereEchelleHandler;          // #555
window.modifierRepereTempHandler = modifierRepereTempHandler;                // #555 lot 2 (e)
window.modifierRepereTemp = modifierRepereTemp;                              // #555 lot 2 (e)
window.reperesNouvelleEchellePourEnregistrement = reperesNouvelleEchellePourEnregistrement; // #555 lot 2 (e) — testabilité
window.apercuNiveauxEchelleHtml = apercuNiveauxEchelleHtml;                  // #555 lot 2 (e) — testabilité
window.modifierRepereEchelle = modifierRepereEchelle;                        // #555
window.REPERES_ECHELLE = REPERES_ECHELLE;                                    // 19 nov. 2026 : les noms des seuils, une source (étiquettes de l'éditeur de grilles)
window.ecrireRepereEchelle = ecrireRepereEchelle;                            // #577 — l'assistant écrit sans redessiner l'éditeur
// 🔧 #625 / M11 (31 août 2026) : le second `window.marquerChampRefuseEchelle` vivait
// ici (doublon exact de l'export #524, ~230 lignes plus haut). Retiré. Son commentaire
// « #577 — le même marquage de refus dans l'assistant » disait la même chose que celui
// de #524 ; en revanche la ligne portait aussi, concaténé après un long blanc, le
// commentaire ORPHELIN d'`ecrireRepereEchelle` — rendu ci-dessus à sa fonction.
window.blocReperesEchelle = blocReperesEchelle;                              // #577 — le même bloc dans l'assistant
window.refusRepereEchelle = refusRepereEchelle;                              // #555
window.optionsRepereEchelle = optionsRepereEchelle;                          // #555
window.niveauxRangesDeLEchelle = niveauxRangesDeLEchelle;                    // #555
window.fermerModalImportEchelles = fermerModalImportEchelles;
window.confirmerEtFermerImportEchelles = confirmerEtFermerImportEchelles;
window.ouvrirFilePickerImportEchelles = ouvrirFilePickerImportEchelles;

// ================================================================
// API SSOT — Point d'écriture centralisé pour `echellesTemplates`
// Tier 6.4 : Les modules externes doivent passer par cette fonction.
// ================================================================

/**
 * Importe des échelles depuis une source externe.
 *
 * @param {Array} nouvellesEchelles - Échelles à importer
 * @param {Object} [options] - Options d'import
 * @param {boolean} [options.remplacer=false] - Remplacer si même ID
 * @param {boolean} [options.silencieux=false] - Ne pas rafraîchir l'UI
 * @returns {number} nombre d'échelles ajoutées/mises à jour
 */
window.importerEchellesExternes = function(nouvellesEchelles, options) {
    if (!nouvellesEchelles || nouvellesEchelles.length === 0) return 0;
    options = options || {};

    var echelles = db.getSync(cle('echellesTemplates'), []);
    var compteur = 0;

    for (var i = 0; i < nouvellesEchelles.length; i++) {
        var echelle = nouvellesEchelles[i];
        var index = echelles.findIndex(function(e) { return e.id === echelle.id; });

        if (index >= 0) {
            if (options.remplacer) {
                echelles[index] = echelle;
                compteur++;
            }
        } else {
            echelles.push(echelle);
            compteur++;
        }
    }

    if (compteur > 0) {
        db.setSync(cle('echellesTemplates'), echelles);

        if (!options.silencieux) {
            if (typeof afficherListeEchelles === 'function') afficherListeEchelles();
        }
    }

    return compteur;
};

})();
