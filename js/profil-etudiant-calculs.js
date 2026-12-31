/* ===============================
   MODULE 15b: PROFIL ÉTUDIANT — CALCULS PÉDAGOGIQUES
   Extrait de profil-etudiant.js (zone L3597-5098 résidu post-helpers,
   correspond à L4185-5686 du fichier original) — refactor 18 mai 2026

   Contenu de ce sous-module (14 fonctions, ~1500 LOC) :
   - Conversion IDME : obtenirTableConversionNiveaux, convertirNiveauEnScore
   - Moyennes critères : calculerMoyennesCriteres
   - IPB : calculerIPB (cyc <30, éclaté en helpers privés Cat-B Track 3 phase 2 — 21 mai 2026)
   - Diagnostic apprentissage : diagnostiquerSuiviApprentissage, diagnostiquerForcesChallenges
   - Indices N derniers : calculerIndicesNDerniersArtefacts
   - Progression : calculerProgressionEleve
   - Défi/Pattern : identifierDefiSpecifique, identifierPatternActuel
   - RàI : determinerNiveauRaiPedagogique, determinerAlerteContextuelle,
     determinerCibleIntervention (cyc 58 — éclatement reporté étape 4)

   Tous les calculs sont promus window.X (décision étape 1 b — convention
   systématique cross-zones). Logique pure, faible risque.

   Chargé AVANT profil-etudiant.js (zone résidu) dans index.html, APRÈS
   profil-etudiant-helpers.js (calculerMoyennesCriteres appelle des helpers
   du module précédent).
   =============================== */

(function() {
'use strict';

/**
 * Table « code de niveau -> score 0-1 », construite depuis l'échelle de
 * l'utilisateur. AUCUN code de niveau n'est présumé.
 *
 * ⚠⚠ CE QUI A ÉTÉ RETIRÉ ICI, ET POURQUOI (#529, 26 août 2026).
 *
 * 1. UN FILTRE NOMINAL. La version précédente ne retenait que les niveaux dont
 *    le code appartenait à `['0','I','D','M','E']`, et choisissait même
 *    l'échelle en cherchant ces codes-là. Une échelle A/B/C/D — ou toute
 *    échelle que l'utilisateur a nommée autrement — produisait une table VIDE,
 *    donc aucun score, donc un profil muet, sans message.
 *
 * 2. UN REPLI FABRIQUÉ : `{0:0, I:0.40, D:0.65, M:0.75, E:1.00}`. Ces cinq
 *    nombres n'étaient les valeurs de PERSONNE — ni de l'échelle lue, ni d'un
 *    réglage. Ils rendaient impossible de distinguer « l'échelle dit 0.65 » de
 *    « on n'a rien trouvé ». Pire : `pratique-pan-standards.js` portait un
 *    SECOND repli aux valeurs DIFFÉRENTES (I:0.55, D:0.70, M:0.80, E:0.90) —
 *    selon le chemin emprunté, un même niveau valait 0.40 ou 0.55.
 *
 * ⮕ RÈGLE APPLIQUÉE (Grégoire, 26 août) : « rien ne doit être codé en dur,
 *   mais l'échelle IDME peut être seedée ». Un seed est une ÉCHELLE LIVRÉE,
 *   que l'utilisateur voit et modifie — pas des nombres qu'un calcul invente
 *   quand il ne trouve rien. En l'absence d'échelle exploitable : `null`, et
 *   l'appelant doit le dire plutôt que d'afficher un chiffre inventé.
 *
 * @param {string} [echelleId] - échelle à lire. Sans elle, l'échelle n'est
 *   résolue que s'il n'y a AUCUNE ambiguïté (une seule échelle disponible).
 * @returns {Object|null} - { <code>: score 0-1 }, ou null si rien d'exploitable
 */
/**
 * Résout une échelle EMBARQUÉE dans une pratique configurable.
 *
 * ⚠⚠ LE DÉFAUT CORRIGÉ ICI : LE DÉPISTAGE ÉTAIT MUET SUR TOUTE ÉVALUATION
 * PRODUITE AVEC UNE PRATIQUE CONFIGURABLE (#542 lot 1, défaut A2 du plan SOLO).
 *
 * Une évaluation faite sous une pratique configurable enregistre
 * `echelleId = 'pratique-<id>'` (`evaluation-chargement.js:251`,
 * `_resoudreEchellePratique`). Or son échelle ne vit PAS dans
 * `echellesTemplates` : elle est embarquée dans
 * `pratiquesConfigurables[].config.echelle`. `obtenirTableConversionNiveaux` ne
 * lisait que le premier gisement — donc, pour ces évaluations, elle rendait
 * `null`, tous les scores valaient `null`, et le profil affichait : aucun défi,
 * pattern « Stable », RàI calculé sur P seul. Sans message.
 *
 * ⮕ ON CONVERGE, ON N'INVENTE PAS. Ce chemin de résolution existe déjà, mot
 * pour mot, dans `evaluation-calcul.js:526` (`calculerNote`). Le dépistage
 * lisait simplement l'autre moitié du monde. Aucune valeur n'est fabriquée :
 * si la pratique ou son échelle a disparu, on rend `null`, comme avant.
 *
 * @param {string} echelleId - identifiant de la forme `pratique-<id>`
 * @returns {Object|null} l'échelle embarquée, ou null si non résolue
 */
function _echelleDePratiqueConfigurable(echelleId) {
    var pratiqueId = String(echelleId).slice('pratique-'.length);
    if (!pratiqueId) return null;
    var pratiques = db.getSync(cle('pratiquesConfigurables'), null) || [];
    if (!Array.isArray(pratiques)) return null;
    var pratique = pratiques.find(function (p) { return p && p.id === pratiqueId; });
    if (!pratique || !pratique.config || !pratique.config.echelle) return null;
    // #579 (8 déc. 2026) : l'échelle que la pratique lit (`echelleLueDeLaPratique`, pratique-registre.js) ;
    // ses repères arrivent avec elle quand elle suit l'échelle nommée.
    var echelle = (typeof window.echelleLueDeLaPratique === 'function') ? window.echelleLueDeLaPratique(pratique) : pratique.config.echelle;
    if (!Array.isArray(echelle.niveaux) || echelle.niveaux.length === 0) return null;
    return echelle;
}

/**
 * Résout l'échelle désignée et la rend TELLE QUELLE — ses niveaux, donc ses
 * PLAGES (`min`/`max`) et leurs étiquettes `niveauSOLO`.
 *
 * ⮕ #542 lot 3, pas 3a. Extraite de `obtenirTableConversionNiveaux`, qui faisait
 * DEUX choses : résoudre une échelle, puis la réduire à une table
 * `{ code: score }`. Le dépistage a maintenant besoin des deux moitiés
 * séparément — la table pour convertir un niveau en note, les PLAGES pour situer
 * une moyenne (`situerPourcentageDansEchelle`) et l'étiquette pour l'interpréter
 * (`interpreterNiveauAtteint`).
 *
 * ⚠ **CE QUI N'A PAS BOUGÉ, ET C'EST LE POINT** : la RÉSOLUTION est désormais
 * écrite à UN SEUL endroit. La recopier pour obtenir les plages aurait recréé
 * exactement le patron que #529 a passé une session à défaire — deux chemins
 * parallèles qui finissent par diverger, et un même identifiant qui résout
 * différemment selon l'appelant. Les deux gisements (`echellesTemplates` et
 * l'échelle embarquée d'une pratique configurable, #542 A2), la reconnaissance
 * par `idOriginal`, et le refus de deviner quand plusieurs échelles existent :
 * tout cela vit ici, et `obtenirTableConversionNiveaux` le lit.
 *
 * @param {string} [echelleId] - échelle à lire. Sans elle, l'échelle n'est
 *   résolue que s'il n'y a AUCUNE ambiguïté (une seule échelle utilisable).
 * @returns {Object|null} - l'échelle, avec son tableau `niveaux`, ou `null`
 */
function obtenirEchelleResolue(echelleId = null) {
    // #542 A2 — les échelles de pratique AVANT tout : elles ne vivent pas dans
    // `echellesTemplates`, et le garde-fou « aucune échelle template » plus bas
    // les aurait écartées d'entrée sur un trimestre qui n'en compte aucune.
    if (echelleId && String(echelleId).indexOf('pratique-') === 0) {
        return _echelleDePratiqueConfigurable(echelleId);
    }

    var echelles = db.getSync(cle('echellesTemplates'), []) || [];
    if (!Array.isArray(echelles) || echelles.length === 0) return null;

    var echelle = null;
    if (echelleId) {
        echelle = echelles.find(function (e) {
            return e && (e.id === echelleId || e.idOriginal === echelleId);
        }) || null;
    } else {
        // Sans désignation : on ne DEVINE pas. Une seule échelle = pas
        // d'ambiguïté ; plusieurs = l'appelant doit dire laquelle (chaque
        // évaluation porte son `echelleId`, cf. _lireChampsDOMAutoSave).
        var utilisables = echelles.filter(function (e) {
            return e && Array.isArray(e.niveaux) && e.niveaux.length > 0;
        });
        if (utilisables.length === 1) echelle = utilisables[0];
    }

    // Une échelle SANS aucun niveau ne sert à personne — ni à situer, ni à
    // convertir. C'est le comportement historique de la table, préservé ici.
    if (!echelle || !Array.isArray(echelle.niveaux) || echelle.niveaux.length === 0) return null;

    return echelle;
}

function obtenirTableConversionNiveaux(echelleId = null) {
    var echelle = obtenirEchelleResolue(echelleId);
    return echelle ? _tableDepuisNiveaux(echelle.niveaux) : null;
}

/**
 * Les niveaux d'une échelle, du plus faible au plus fort, chacun avec son rang.
 *
 * ⮕ #575 (lot 4 du plan SOLO). L'ORDRE DES NIVEAUX NE SE DEVINE PAS. Deux
 * modules l'écrivaient en dur — `{ I:1, D:2, M:3, E:4 }` pour le tri de la
 * colonne « Niveau » (`liste-evaluations.js`) et `{ E:4, M:3, D:2, I:1 }` pour
 * le bilan de rétroaction (`evaluation-retroaction.js`). Hors IDME, les deux
 * rendent le même rang à tout le monde : le tri ne trie plus, et le bilan
 * n'annonce plus aucun progrès.
 *
 * ⚠ Et il ne se lit pas non plus dans l'ordre de SAISIE de l'utilisateur : rien
 * ne l'oblige à saisir ses niveaux du plus faible au plus fort. Le seul ordre
 * qui ne soit pas inventé est celui des PLAGES — `min` croissant, la conversion
 * « note chiffrée → code » du §7 bis du skill `pratiques-notation`. C'est déjà
 * la convention du dépôt : `graphiques-progression.js` et `tableau-bord-apercu.js`
 * trient par `min`.
 *
 * ⚠ ON NE SE RABAT PAS SUR `valeurCalcul` quand la borne manque. Ce serait un
 * second chemin, aux résultats parfois différents du premier — le patron exact
 * que #529 a passé une session à défaire. La plage et la valeur ponctuelle sont
 * deux conversions INVERSES ; l'une ne se déduit pas de l'autre. Un niveau sans
 * borne inférieure exploitable n'a donc PAS de rang, et l'appelant doit le dire.
 *
 * @param {string} [echelleId] - échelle à lire (résolue par `obtenirEchelleResolue`)
 * @returns {Array} `[{ code, nom, min, max, rang }]`, `rang` 1 = le plus faible.
 *   Tableau VIDE quand aucune échelle ne se résout — jamais un ordre par défaut.
 */
function niveauxOrdonnesDeLEchelle(echelleId = null) {
    var echelle = (typeof obtenirEchelleResolue === 'function')
        ? obtenirEchelleResolue(echelleId)
        : null;
    return ordonnerNiveauxParPlage((echelle && Array.isArray(echelle.niveaux)) ? echelle.niveaux : []);
}

/**
 * Le même ordre, à partir d'un TABLEAU de niveaux déjà en main.
 *
 * ⮕ #555. `echelles.js` doit ranger les niveaux d'une échelle qu'il tient
 * (pour valider les deux repères de maîtrise) sans passer par la résolution :
 * pendant une écriture, le cache synchrone n'est pas une source fiable, et
 * relire ce qu'on est en train de modifier invite la course. Recopier le tri
 * aurait donné deux ordres pouvant diverger — le patron que #529 a défait.
 *
 * @param {Array} brut - niveaux tels que saisis
 * @returns {Array} `[{ code, nom, min, max, rang }]`, `rang` 1 = le plus faible
 */
function ordonnerNiveauxParPlage(brut) {
    brut = Array.isArray(brut) ? brut : [];

    // ⚠ `Number('')` vaut ZÉRO, pas NaN : sans ce filtre, une borne laissée vide
    // ferait passer son niveau pour le plancher de l'échelle. Même garde que
    // `valeurNumeriqueDuNiveau` (#525).
    var borne = function (v) {
        return (v == null || String(v).trim() === '') ? NaN : Number(v);
    };

    return brut
        .filter(function (n) {
            return n && n.code != null && String(n.code).trim() !== ''
                && Number.isFinite(borne(n.min));
        })
        .map(function (n) {
            return {
                code: String(n.code).trim().toUpperCase(),
                nom: (n.nom == null ? '' : String(n.nom)),
                min: borne(n.min),
                max: borne(n.max),
                rang: 0
            };
        })
        // ⚠ DEUX NIVEAUX PEUVENT PARTAGER LA MÊME BORNE INFÉRIEURE, et le cas
        // n'est pas théorique : les échelles « IDME et niv 0 » de Grégoire
        // portent un « Suspendu » de 0 à 0 à côté d'un « Insuffisant » de 0 à
        // 64. Départager par la borne SUPÉRIEURE range le plus étroit d'abord —
        // une dérivation de plus, pas une règle inventée. Sans elle, l'ordre de
        // SAISIE tranchait, ce qui est exactement ce que ce helper refuse.
        .sort(function (a, b) {
            if (a.min !== b.min) return a.min - b.min;
            var maxA = Number.isFinite(a.max) ? a.max : Infinity;
            var maxB = Number.isFinite(b.max) ? b.max : Infinity;
            return maxA - maxB;
        })
        .map(function (n, i) { n.rang = i + 1; return n; });
}

/**
 * Le niveau que désigne un code, dans SON échelle — nom et rang compris.
 *
 * ⮕ #575. Le point d'entrée des appelants qui tiennent un code enregistré
 * (`niveauFinal`, `niveauSelectionne`) et l'`echelleId` de l'évaluation qui l'a
 * produit. Rendre `null` plutôt qu'un rang de repli est le comportement voulu :
 * un code étranger à l'échelle n'a pas de place dans son ordre.
 *
 * @param {string} code - le code enregistré (comparé sans casse ni espaces)
 * @param {string} [echelleId] - l'échelle de l'évaluation qui porte ce code
 * @returns {Object|null} `{ code, nom, min, max, rang }`, ou `null`
 */
function niveauDuCodeDansEchelle(code, echelleId = null) {
    if (code == null || String(code).trim() === '') return null;
    var cible = String(code).trim().toUpperCase();
    var niveaux = niveauxOrdonnesDeLEchelle(echelleId);
    for (var i = 0; i < niveaux.length; i++) {
        if (niveaux[i].code === cible) return niveaux[i];
    }
    return null;
}

/**
 * La zone d'un code, à partir de niveaux DÉJÀ rangés et de l'échelle qui les porte.
 *
 * ⮕ #555 lot 2 (b) — LA RÈGLE, EXTRAITE DE SON RÉSOLVEUR. Elle était écrite
 * DEUX fois : ici, pour `zoneDuNiveau` ; et dans l'aperçu de l'éditeur d'échelle
 * (`echelles.js`), qui la recopiait sous un autre vocabulaire (« maîtrisé »,
 * « suffisant », « à travailler »). Deux copies d'une même règle finissent par
 * diverger — c'est exactement le patron des replis `|| 0.70` / `|| 0.75` que ce
 * même item a passé la journée à défaire.
 *
 * ⮕ POURQUOI DES NIVEAUX ET UNE ÉCHELLE, PLUTÔT QU'UN IDENTIFIANT. L'éditeur
 * tient une échelle en cours de saisie, parfois JAMAIS ENREGISTRÉE : la résoudre
 * par son id rendrait `null` là où l'utilisateur voit ses niveaux à l'écran.
 * Même motif que `ordonnerNiveauxParPlage` (#555 lot 1), et même remède.
 *
 * Le sens des trois zones et celui de `null` sont documentés sur `zoneDuNiveau`,
 * juste dessous : c'est le point d'entrée de qui tient un `echelleId`.
 *
 * @param {string} code - le code dont on cherche la zone
 * @param {Array} niveauxRanges - `[{ code, rang }]` rangés par `ordonnerNiveauxParPlage`
 * @param {Object} echelle - l'échelle qui porte `seuilSuffisance` / `seuilMaitrise`
 * @returns {'priorite'|'signale'|'acquis'|null} `null` = refus de répondre
 */
function zoneDuCodeDansNiveaux(code, niveauxRanges, echelle) {
    if (code == null || String(code).trim() === '') return null;
    if (!Array.isArray(niveauxRanges) || niveauxRanges.length === 0) return null;
    if (!echelle) return null;

    var rangDuCode = function (valeur) {
        if (valeur == null || String(valeur).trim() === '') return null;
        var cible = String(valeur).trim().toUpperCase();
        for (var i = 0; i < niveauxRanges.length; i++) {
            if (niveauxRanges[i].code === cible && niveauxRanges[i].rang != null) {
                return niveauxRanges[i].rang;
            }
        }
        return null;
    };

    var rang = rangDuCode(code);
    if (rang == null) return null;

    var rangMaitrise = rangDuCode(echelle.seuilMaitrise);
    var rangSuffisance = rangDuCode(echelle.seuilSuffisance);

    // Aucun repère lisible : l'échelle ne dit pas où commence la maîtrise.
    if (rangMaitrise == null && rangSuffisance == null) return null;

    if (rangMaitrise != null && rang >= rangMaitrise) return 'acquis';
    if (rangSuffisance != null && rang >= rangSuffisance) return 'signale';
    return 'priorite';
}

/**
 * La ZONE d'un code dans son échelle : priorité, signalé, ou acquis.
 *
 * ⮕ #555 lot 2 — LE LECTEUR UNIQUE DE LA MARQUE DE MAÎTRISE. Jusqu'ici, « ce
 * critère est-il un défi ? » et « tous les critères sont-ils maîtrisés ? » se
 * répondaient en testant les codes EN TOUTES LETTRES : `=== 'I' || === 'D'`,
 * `=== 'M' || === 'E'`, à quatorze endroits du PDF remis à l'élève et dix-huit
 * du bilan à l'écran. Ces réponses ne valaient que sur l'échelle de Grégoire.
 *
 * ⮕ LES TROIS ZONES SONT CELLES QU'IL A CHOISIES le 28 août 2026, et elles
 * viennent de sa pratique, pas d'une convention d'ici : sa gradation
 * PAN-Standards distingue **trois** états — insuffisant ; réel mais NON DURABLE
 * (« maîtrisé, mais en développement ») ; acquis.
 *
 *   `'priorite'` — sous le seuil de suffisance
 *   `'signale'`  — entre les deux repères : à nommer, sans être prioritaire
 *   `'acquis'`   — au seuil de maîtrise ou au-dessus
 *
 * ⚠⚠ `null` N'EST PAS UNE QUATRIÈME ZONE, C'EST UN REFUS DE RÉPONDRE, et
 * l'appelant doit le traiter comme tel — ne rien afficher plutôt que de ranger
 * l'élève dans une case au hasard. Trois causes, toutes légitimes :
 *   · l'échelle ne se résout pas ;
 *   · le code lui est étranger (il n'a donc pas de rang) ;
 *   · l'échelle ne porte AUCUN des deux repères — le cas de toute échelle
 *     antérieure au lot 1. Aucune valeur n'est devinée à leur place : ni par
 *     les lettres, ni par une position dans la liste, ni par un pourcentage.
 *
 * ⚠ UN SEUL REPÈRE SUFFIT À RÉPONDRE, et la réponse reste honnête :
 *   · maîtrise seule → `'acquis'` au-dessus, `'priorite'` en dessous. C'est le
 *     modèle à UNE frontière, que le modèle à deux contient.
 *   · suffisance seule → `'priorite'` en dessous, `'signale'` au-dessus. On sait
 *     ce qui est insuffisant ; on ne sait PAS où commence l'acquis, donc on ne
 *     le dit pas.
 *
 * @param {string} code - le code enregistré (`niveauSelectionne`, `niveauFinal`)
 * @param {string} [echelleId] - l'échelle de l'évaluation qui porte ce code
 * @returns {'priorite'|'signale'|'acquis'|null}
 */
function zoneDuNiveau(code, echelleId = null) {
    var echelle = (typeof obtenirEchelleResolue === 'function')
        ? obtenirEchelleResolue(echelleId || null)
        : null;
    if (!echelle) return null;

    // La règle vit dans `zoneDuCodeDansNiveaux` ; ici, on ne fait que RÉSOUDRE
    // l'échelle et lui ranger ses niveaux. #555 lot 2 (b).
    return zoneDuCodeDansNiveaux(code, niveauxOrdonnesDeLEchelle(echelleId), echelle);
}

/* ===============================
   DIAGNOSTIC — LES DEUX RÉSOLVEURS D'ÉCHELLE SONT-ILS D'ACCORD ?
   Audit du 28 août 2026 : Rapports/AUDIT-copies-echelle-reperes-2026-08-28.md
   =============================== */

/**
 * Diagnostic LECTURE SEULE : combien d'identifiants d'échelle, portés par des
 * données réelles, les DEUX résolveurs du dépôt traitent-ils différemment ?
 * N'écrit RIEN (aucun db.set/setSync) — uniquement des lectures + console.
 * À lancer en console : _diagnostiquerResolutionEchelles()
 *
 * ⚠ POURQUOI CE DIAGNOSTIC EXISTE. Le dépôt a DEUX résolveurs, et leur
 * divergence est CROISÉE — chacun sait ce que l'autre ignore :
 *
 *   | capacité                      | obtenirEchelleResolue | resoudreModeleParId |
 *   |-------------------------------|-----------------------|---------------------|
 *   | `idOriginal` (échelle importée)| oui                  | oui (#590)          |
 *   | identifiant `pratique-*`      | oui                   | NON                 |
 *   | repli pool inter-trimestre    | NON                   | oui                 |
 *   | refus d'une échelle sans niveaux | oui                | non                 |
 *
 * `resoudreModeleParId` n'est appelé pour une ÉCHELLE que par
 * `pratique-registre.js` (`construireConfigComplete`) depuis le retrait du
 * module « Consolidation » (10 septembre 2026) — il en avait un second
 * appelant, `consolidation.js`, parti avec lui.
 *
 * ⮕ #590 (11 oct. 2026, option A de Grégoire) : `resoudreModeleParId` reconnaît
 * `idOriginal`, et la pratique dont l'échelle est introuvable ne retombe plus sur
 * une IDME codée en dur. Restent deux causes : `echelle-de-pratique` et
 * `pool-inter-trimestre`. La seconde n'a pas été réconciliée : `echellesComparables`
 * lit une échelle introuvable comme une absence (rétroaction « Progrès ») — la
 * rendre trouvable au pool changerait ce que lisent des élèves.
 *
 * ⮕ CE QUE CE DIAGNOSTIC TRANCHE, ET QU'AUCUNE LECTURE DE CODE NE PEUT DIRE :
 * si la divergence touche des données RÉELLES, ou si elle reste théorique.
 * Réconcilier les deux résolveurs est un chantier ; on ne l'ouvre pas sans ce
 * chiffre.
 *
 * Les DEUX gisements d'identifiants sont examinés, car ils n'ont pas les mêmes
 * contraintes : le sélecteur d'une PRODUCTION (`peuplerEchellesProduction`) ne
 * propose que des `echellesTemplates`, tandis que celui d'une ÉVALUATION
 * (`chargerEchellePerformance`) propose EN PLUS l'échelle de la pratique active,
 * sous un identifiant `pratique-<id>` que l'auto-save persiste tel quel.
 *
 * @returns {{total:number, divergents:Array, parCause:Object, lignes:Array}}
 */
function _diagnostiquerResolutionEchelles() {
    var lireCollection = function (nomCle) {
        try {
            var cleReelle = (nomCle === 'productions' && typeof getCleProductions === 'function')
                ? getCleProductions()
                : ((typeof cle === 'function') ? cle(nomCle) : nomCle);
            return db.getSync(cleReelle, []) || [];
        } catch (e) {
            return [];
        }
    };

    var productions = lireCollection('productions');
    var evaluations = lireCollection('evaluationsSauvegardees');

    // id -> { productions, evaluations }
    var usages = {};
    var recenser = function (liste, champ) {
        (liste || []).forEach(function (item) {
            var id = item && item.echelleId;
            if (!id) return;
            if (!usages[id]) usages[id] = { productions: 0, evaluations: 0 };
            usages[id][champ]++;
        });
    };
    recenser(productions, 'productions');
    recenser(evaluations, 'evaluations');

    var lignes = Object.keys(usages).map(function (id) {
        var parResolue = (typeof obtenirEchelleResolue === 'function')
            ? !!obtenirEchelleResolue(id) : null;
        var parRegistre = (typeof resoudreModeleParId === 'function')
            ? !!resoudreModeleParId('echelle', id) : null;

        // La CAUSE se nomme, elle ne se devine pas : chaque hypothèse est
        // vérifiée sur les données, et « indéterminée » reste une réponse.
        var cause = null;
        if (parResolue !== parRegistre) {
            if (String(id).indexOf('pratique-') === 0) {
                cause = 'echelle-de-pratique';
            } else if (parRegistre && !parResolue) {
                cause = 'pool-inter-trimestre';
            } else {
                cause = 'indeterminee';
            }
        }

        return {
            echelleId: id,
            productions: usages[id].productions,
            evaluations: usages[id].evaluations,
            resolueParRetroaction: parResolue,
            resolueParRegistre: parRegistre,
            divergent: parResolue !== parRegistre,
            cause: cause
        };
    });

    var divergents = lignes.filter(function (l) { return l.divergent; });
    var parCause = {};
    divergents.forEach(function (l) { parCause[l.cause] = (parCause[l.cause] || 0) + 1; });

    // ⚠ `console.log` ASSUMÉ ICI, contre la règle 5 de CLAUDE.md (« zéro
    // console.log dans le nouveau code »), et l'exception est NOMMÉE plutôt que
    // subie : pour un outil de diagnostic, la SORTIE CONSOLE EST LE PRODUIT —
    // il n'a pas d'autre interface. Même statut que `_diagnostiquerModeleCours`
    // (`cours.js`) et que les `diagnostiquer*` de `travaux-resolution.js`, dont
    // l'audit du 28 août a établi qu'ils ne sont pas de la dette : les retirer
    // casserait l'outil. `warn`/`error` seraient sémantiquement faux — rien
    // n'est anormal quand un diagnostic rend son compte.
    if (typeof console !== 'undefined' && console.table) console.table(lignes);
    console.log('[Diagnostic résolveurs] ' + lignes.length + ' identifiant(s) d\'échelle porté(s) par des données.');
    console.log('[Diagnostic résolveurs] DIVERGENTS : ' + divergents.length + (divergents.length ? '' : ' — la divergence est théorique sur ces données.'));
    divergents.forEach(function (l) {
        console.log('  · ' + l.echelleId + ' — ' + l.productions + ' production(s), ' + l.evaluations
            + ' évaluation(s) — rétroaction: ' + l.resolueParRetroaction
            + ' · registre: ' + l.resolueParRegistre + ' — cause : ' + l.cause);
    });

    return { total: lignes.length, divergents: divergents, parCause: parCause, lignes: lignes };
}

/**
 * Deux évaluations parlent-elles du MÊME barème ?
 *
 * ⮕ #575 B10 — EXTRAIT, PAS ÉCRIT. Ce raisonnement a été livré le 28 août dans
 * `evaluation-retroaction.js` (`_memeEchelleBilan`), après la porte terrain 2.7 ;
 * `synthese-retroaction-data.js` en a besoin du mot pour mot pour la ligne
 * « Progrès » du PDF. Le recopier, c'est le patron des replis divergents que
 * #529 a passé une session à défaire — et que #555 constate encore aujourd'hui
 * (`|| 0.70` d'un côté, `|| 0.75` de l'autre).
 *
 * ⮕ LES DEUX RÈGLES VIENNENT D'`obtenirEchelleCommuneDesEvaluations` (#542 lot 3),
 * pas d'une invention :
 *   1. la comparaison porte sur l'échelle RÉSOLUE, jamais sur l'id désigné —
 *      c'est ce qui dédoublonne un import ou une restauration. Chez Grégoire,
 *      l'échelle courante est « IDME et niv 0 (restaurée) », recréée par la
 *      réparation de #542 sous un identifiant NEUF, pendant que ses évaluations
 *      d'H2026 en désignent un ancien : comparer les ids bruts effaçait la
 *      ligne « Progrès » de tous ses élèves ;
 *   2. « une échelle introuvable n'est pas une AUTRE échelle : c'est une
 *      absence. » Une évaluation qui n'en désigne aucune, ou qui en désigne une
 *      disparue, se lit dans l'échelle courante — la seule qui existe.
 *
 * ⚠ LA FONCTION EST ASYMÉTRIQUE, ET C'EST VOULU. L'absence est tolérée du côté
 * ANCIEN (on lit alors dans l'échelle courante) mais pas du côté COURANT : sans
 * échelle courante, il n'y a aucun ordre où situer quoi que ce soit. Ce qui
 * reste refusé est le seul cas qui empêche vraiment de conclure — deux échelles
 * qui existent TOUTES LES DEUX et diffèrent. Le 3e niveau d'un barème à cinq et
 * le 3e d'un barème à trois ne disent pas la même chose.
 *
 * @param {string} idAncien - l'`echelleId` de l'évaluation la plus ancienne
 * @param {string} idCourant - l'`echelleId` de l'évaluation de référence
 * @returns {boolean} `true` quand les deux rangs sont comparables
 */
function echellesComparables(idAncien, idCourant) {
    if (!idAncien) return true;
    var resoudre = function (id) {
        return (typeof obtenirEchelleResolue === 'function') ? obtenirEchelleResolue(id || null) : null;
    };
    var ancienne = resoudre(idAncien);
    if (!ancienne) return true;
    var courante = resoudre(idCourant);
    if (!courante) return false;
    return ancienne.id === courante.id;
}

/**
 * Construit la table `{ <code>: score 0-1 }` à partir des niveaux d'une échelle.
 *
 * Extrait le 27 août 2026 (#542 A2) pour que les DEUX gisements d'échelles —
 * `echellesTemplates` et l'échelle embarquée d'une pratique configurable —
 * produisent leur table par le MÊME code. Deux constructions parallèles auraient
 * fini par diverger, ce qui est exactement le patron que #529 a eu à défaire
 * (deux replis aux valeurs différentes selon le chemin emprunté).
 *
 * Un niveau SANS `valeurCalcul` exploitable est volontairement absent de la
 * table : il ne produit pas de note, et le critère sort du calcul. C'est le
 * mécanisme « jugement suspendu », déjà en place de bout en bout.
 *
 * @param {Array} niveaux - niveaux de l'échelle
 * @returns {Object|null} table de conversion, ou null si aucun niveau exploitable
 */
function _tableDepuisNiveaux(niveaux) {
    if (!Array.isArray(niveaux)) return null;
    var table = {};
    niveaux.forEach(function (niveau) {
        if (!niveau || niveau.code == null) return;
        var code = String(niveau.code).trim().toUpperCase();
        if (!code) return;
        // `valeurCalcul` = la note ponctuelle du niveau (CODE -> note chiffrée).
        // C'est la conversion qui sert la notation sommative ; les plages
        // min/max servent l'inverse (note -> code) et ne conviennent pas ici.
        var brut = niveau.valeurCalcul;
        if (brut == null || String(brut).trim() === '') return;
        var valeur = parseFloat(brut);
        if (isNaN(valeur)) return;
        table[code] = valeur / 100;
    });

    return Object.keys(table).length > 0 ? table : null;
}

/**
 * Convertit un niveau IDME en score numérique 0-1 selon l'échelle configurée
 * @param {string} niveau - I, D, M ou E
 * @param {Object} tableConversion - Table de conversion IDME
 * @returns {number} - Score 0-1
 */
function convertirNiveauEnScore(niveau, tableConversion) {
    // #529 — la table peut désormais valoir `null` (aucune échelle
    // exploitable). Avant, elle était toujours un objet grâce à un repli
    // fabriqué ; ce repli est retiré, donc ce garde-fou n'est pas décoratif.
    if (!tableConversion || niveau == null) return null;
    var code = String(niveau).trim().toUpperCase();
    if (!code) return null;
    var score = tableConversion[code];
    // `0` est un score LÉGITIME (niveau « 0 » d'une échelle 0-IDME) : tester
    // la présence, jamais la véracité — `|| null` le transformait en absence.
    return (score === undefined || score === null) ? null : score;
}

/**
 * Le score 0-1 d'UN critère d'une évaluation, dans l'échelle de CETTE évaluation.
 *
 * ⮕ #752 (lot 4 du cadrage 11, 11 sept. 2026). Les graphiques de progression
 * convertissaient I/D/M/E en 40 / 65 / 75 / 100 écrits en dur, et lisaient tout
 * nombre ≤ 4 comme une note sur 4. Ici, une seule règle, sans rien inventer :
 *   - un critère analytique porte ses POINTS (`points` / `ponderation`, lot 2 du
 *     4 sept.) : sa valeur est sa fraction (21 / 30 → 0,70), pas le niveau déduit ;
 *   - sinon, `niveauSelectionne` converti par la table de l'évaluation
 *     (`tableConversionPourEvaluation`), comme le dépistage ;
 *   - sans valeur convertible : `null`, et l'appelant le DIT (jamais deviné —
 *     décision de Grégoire du 11 sept., 17 h 15).
 * ⮕ #739 (lot B du cadrage du 16 sept. 2026, tranché par Grégoire) : le dépistage
 * lit ICI aussi — moyennes par critère (barres), IPB, défi spécifique, directions.
 * Un critère à 22/30 vaut 0,73 partout sur le profil, plus 0,65 (son niveau « D »)
 * pour le dépistage et 0,73 pour les courbes. UNE source pour ce chiffre : aucun
 * lecteur du profil n'appelle plus `convertirNiveauEnScore` sur un critère.
 *
 * @param {Object} critere - une entrée de `evaluation.criteres[]`
 * @param {Object|null} tableConversion - table de l'évaluation (code → 0-1)
 * @returns {number|null} score 0-1
 */
function scoreCritereEvaluation(critere, tableConversion) {
    if (!critere) return null;
    if (typeof critere.points === 'number' && !isNaN(critere.points)) {
        var max = Number(critere.ponderation);
        return (Number.isFinite(max) && max > 0) ? critere.points / max : null;
    }
    return convertirNiveauEnScore(critere.niveauSelectionne, tableConversion);
}

/**
 * Calcule les moyennes par critère SRPNF pour un étudiant
 * Parse les rétroactions finales pour extraire les niveaux IDME
 * @param {string} da - Numéro de DA
 * @returns {Object} - { structure, rigueur, plausibilite, nuance, francais } (scores 0-1)
 */
/**
 * Table de conversion applicable à UNE évaluation : celle de l'échelle qui a
 * servi à la produire.
 *
 * POURQUOI PAR ÉVALUATION, ET PAS UNE FOIS POUR TOUTES (#529). Chaque
 * évaluation enregistre son `echelleId` (cf. `_lireChampsDOMAutoSave`). Les
 * calculs lisaient pourtant UNE table globale, résolue en cherchant des codes
 * IDME parmi les échelles : deux évaluations produites avec des échelles
 * différentes étaient donc converties avec la même table — celle de l'une des
 * deux, au hasard de l'ordre de stockage.
 *
 * @param {Object} evaluation - évaluation sauvegardée
 * @param {Map} cache - mémo par echelleId (une échelle relue N fois sinon)
 * @returns {Object|null} table de conversion, ou null si non résolue
 */
function tableConversionPourEvaluation(evaluation, cache) {
    var id = (evaluation && evaluation.echelleId) || '';
    if (cache && cache.has(id)) return cache.get(id);
    // Sans `echelleId` (évaluation ancienne), `obtenirTableConversionNiveaux`
    // ne résout que s'il n'y a AUCUNE ambiguïté. Elle ne devine jamais.
    var table = obtenirTableConversionNiveaux(id || null);
    if (cache) cache.set(id, table);
    return table;
}

/**
 * Dit si le dépistage a pu convertir les évaluations d'un élève — et sinon,
 * POURQUOI.
 *
 * ⚠⚠ CE QUE CETTE FONCTION EXISTE POUR EMPÊCHER (#542 lot 1, défaut A3 du plan
 * SOLO). Quand la table de conversion n'est pas résolue, tous les scores valent
 * `null`, donc aucun défi n'est détecté, donc le pattern rendu est « Stable » et
 * le RàI se calcule sur P seul. **Un dépistage muet qui affiche « Stable » est
 * pire qu'un dépistage qui s'avoue aveugle** : le premier ment par omission, et
 * l'enseignant n'a aucun moyen de le savoir.
 *
 * Le choix de #529 — ne pas DEVINER l'échelle quand plusieurs existent — reste
 * juste et n'est pas rouvert ici. C'est son SILENCE qu'on corrige, pas lui.
 *
 * LECTURE SEULE, et volontairement sans `console.warn` : un avertissement de
 * console n'atteint pas Grégoire devant son écran. Le rendu est destiné à
 * l'affichage.
 *
 * @param {string} da - Numéro de DA
 * @returns {Object|null} `null` si tout est convertible (le cas normal, aucun
 *   message à afficher) ; sinon
 *   `{ total, nonConverties, raisons: {pratiqueIntrouvable, echelleIntrouvable,
 *      echelleNonDesignee}, message }`
 */
/**
 * L'échelle commune aux évaluations retenues d'un élève, ou la raison pour
 * laquelle il n'y en a pas.
 *
 * ⮕ #542 lot 3, pas 3b. Sert aux pratiques qui établissent leur note globale
 * PAR NIVEAUX — elles convertissent déjà évaluation par évaluation, chacune avec
 * son `echelleId` ; c'est cette même échelle qui doit relire la moyenne.
 *
 * ⚠ POURQUOI CE HELPER N'EST PAS DANS UNE PRATIQUE. Deux pratiques en ont besoin
 * (PAN-Standards et toute configurable travaillant par niveaux) et elles ne
 * partagent pas de classe de base. L'écrire deux fois, c'est le patron que #529
 * a défait — et le geste que le pas 3a vient d'éviter pour la résolution.
 *
 * ⚠ IL NE DEVINE PAS. Si les évaluations désignent des échelles DIFFÉRENTES, il
 * n'en choisit aucune : la moyenne n'est alors située dans rien, et l'appelant
 * doit le DIRE. C'est la même règle que #529 pour une évaluation isolée, portée
 * à l'échelle du portrait — et le même refus que `obtenirEchelleResolue(null)`
 * oppose à l'ambiguïté.
 *
 * Mêmes exclusions que `diagnostiquerConversionNiveaux` : une évaluation
 * remplacée porte l'état d'AVANT une reprise.
 *
 * @param {string} da - Numéro de DA
 * @returns {Object} `{ echelle, raison, message }` — `echelle` non nulle et
 *   `raison` nulle quand une seule échelle est en jeu et qu'elle se résout.
 */
function obtenirEchelleCommuneDesEvaluations(da) {
    // #718 (lot A, 16 sept. 2026) — une copie enregistrée situe une note, texte ou pas.
    var evaluations = (obtenirDonneesSelonMode('evaluationsSauvegardees') || [])
        .filter(function (e) {
            return e && e.etudiantDA === da && window.evaluationEntreDansLaNote(e);
        });

    if (evaluations.length === 0) {
        return {
            echelle: null,
            raison: 'aucune-evaluation',
            message: 'Aucune évaluation retenue pour cet·te étudiant·e : il n\'y a pas de note globale à situer.'
        };
    }

    var ids = [];
    evaluations.forEach(function (e) {
        var id = (e && e.echelleId) || '';
        if (ids.indexOf(id) === -1) ids.push(id);
    });

    // ⚠⚠ ON NE COMPTE QUE LES ÉCHELLES RÉSOLUES, ET C'EST TOUT LE SUJET.
    //
    // Défaut trouvé le 27 août 2026 par la porte terrain, sur les données
    // réelles de Grégoire — pas par une fixture. Un élève avait 10 évaluations :
    // 9 sur son échelle, 1 désignant une échelle disparue du trimestre. La
    // première version comptait les IDENTIFIANTS distincts, trouvait « 2 », et
    // concluait « échelles divergentes » : plus aucun niveau ne s'affichait.
    //
    // ⮕ C'était incohérent avec le reste de l'application. Cette 10e évaluation
    // est DÉJÀ écartée du calcul — la performance globale est calculée sur les 9
    // autres, et `diagnostiquerConversionNiveaux` l'annonce à l'écran
    // (« Dépistage incomplet · 1 des 10 évaluations n'a pas pu être convertie »).
    // La compter ici comme une échelle concurrente, c'est refuser de situer une
    // moyenne à cause d'une donnée qui n'entre pas dans cette moyenne.
    //
    // ⮕ Une échelle introuvable n'est pas une AUTRE échelle : c'est une absence,
    // et l'absence est déjà dite ailleurs. La divergence qui empêche vraiment de
    // conclure, c'est deux échelles qui existent toutes les deux.
    //
    // ⮕ Effet de bord voulu : deux identifiants qui pointent vers la MÊME
    // échelle (par `idOriginal`, après un import) se dédoublonnent ici, puisque
    // la comparaison porte sur l'échelle résolue et non sur l'id désigné.
    var resolues = [];
    ids.forEach(function (id) {
        var e = obtenirEchelleResolue(id || null);
        if (e && !resolues.some(function (x) { return x.id === e.id; })) resolues.push(e);
    });

    if (resolues.length === 0) {
        return {
            echelle: null,
            raison: 'echelle-non-resolue',
            message: 'Aucune des échelles désignées par les évaluations de cet·te étudiant·e n\'est '
                + 'trouvable dans ce trimestre. Sa note globale ne peut pas être située tant '
                + 'qu\'elles ne sont pas rétablies.'
        };
    }

    if (resolues.length > 1) {
        return {
            echelle: null,
            raison: 'echelles-divergentes',
            message: 'Les évaluations de cet·te étudiant·e emploient ' + resolues.length + ' échelles '
                + 'différentes, toutes les deux présentes dans ce trimestre. Sa note globale '
                + 'n\'est donc située dans aucune — choisir la « bonne » reviendrait à en '
                + 'écarter une autre sans le dire.'
        };
    }

    return { echelle: resolues[0], raison: null, message: null };
}

function diagnostiquerConversionNiveaux(da) {
    var evaluations = (obtenirDonneesSelonMode('evaluationsSauvegardees') || [])
        .filter(function (e) {
            // Mêmes exclusions que les calculs (lot A, 16 sept. 2026) : la règle
            // unique #706 — les remplacées portent l'état d'AVANT une reprise, les
            // brouillons ne sont pas encore le jugement de l'enseignant.
            return e && e.etudiantDA === da && window.evaluationEntreDansLaNote(e);
        });

    if (evaluations.length === 0) return null;

    var cache = new Map();
    var nonConverties = 0;
    var raisons = { pratiqueIntrouvable: 0, echelleIntrouvable: 0, echelleNonDesignee: 0 };

    evaluations.forEach(function (evaluation) {
        if (tableConversionPourEvaluation(evaluation, cache)) return;
        nonConverties++;
        var id = evaluation.echelleId || '';
        if (id.indexOf('pratique-') === 0) raisons.pratiqueIntrouvable++;
        else if (id) raisons.echelleIntrouvable++;
        else raisons.echelleNonDesignee++;
    });

    if (nonConverties === 0) return null;

    // Le message NOMME la cause, parce qu'elles ne se réparent pas pareil :
    // une échelle non désignée se règle en rouvrant l'évaluation, une échelle
    // introuvable se règle en la recréant (cf. la réparation du 5 août).
    var causes = [];
    if (raisons.echelleNonDesignee > 0) {
        causes.push(raisons.echelleNonDesignee + ' ne désigne'
            + (raisons.echelleNonDesignee > 1 ? 'nt' : '')
            + ' aucune échelle, et ce trimestre en compte plusieurs');
    }
    if (raisons.echelleIntrouvable > 0) {
        causes.push(raisons.echelleIntrouvable + ' désigne'
            + (raisons.echelleIntrouvable > 1 ? 'nt' : '')
            + ' une échelle introuvable dans ce trimestre');
    }
    if (raisons.pratiqueIntrouvable > 0) {
        causes.push(raisons.pratiqueIntrouvable + ' désigne'
            + (raisons.pratiqueIntrouvable > 1 ? 'nt' : '')
            + ' l\'échelle d\'une pratique qui n\'existe plus');
    }

    var toutes = (nonConverties === evaluations.length);
    return {
        total: evaluations.length,
        nonConverties: nonConverties,
        raisons: raisons,
        message: (toutes
            ? 'Aucune des ' + evaluations.length + ' évaluations de cet·te étudiant·e n\'a pu être convertie'
            : nonConverties + ' des ' + evaluations.length + ' évaluations de cet·te étudiant·e n\'ont pas pu être converties')
            + ' : ' + causes.join(' ; ') + '. '
            + (toutes
                ? 'Les critères, les défis et le pattern ci-dessous ne reposent donc sur AUCUNE donnée de performance — ne les lis pas comme un portrait de l\'étudiant·e.'
                : 'Le portrait ci-dessous est calculé sur les autres seulement.')
    };
}

/**
 * Nom de critère normalisé pour l'appariement et les clés de moyennes :
 * minuscules, sans accents, sans espaces. ⚠ MÊME règle que `cleCritere`
 * (`profil-etudiant-helpers.js`), qui construit les clés côté affichage.
 */
function _normaliserNomCritere(nom) {
    return String(nom || '').toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, '');
}

/**
 * #1322 — DEUX NOMS NORMALISÉS VALENT-ILS LE MÊME CRITÈRE POUR LE DÉPISTAGE ? Seulement à l'égalité : majuscules,
 * accents et espaces mis à part, rien de plus. C'est la règle des noms du suivi (27 nov. 2026, `cleCritere`).
 * ↻ 1.300 (décision de Grégoire du 24 déc. 2026, 8 h 48) : le rapprochement « l'un commence par l'autre »
 * (« structure » répondait à « structuredutexte ») est retiré des deux lecteurs qui passent par ici
 * (`trouverCritereDepistage` et le suivi des fondations).
 * LE STOCK : rien n'est réécrit. Une évaluation dont un critère ne répondait à la grille de dépistage que par le début
 * de son nom n'est plus lue pour ce critère ; l'avis de Suivi › Dépistage le nomme (#1391,
 * js/depistage-criteres-voisins.js). L'outil de console et le rappel de l'ancienne règle sont partis avec lui
 * (lot B de janvier, 28 déc. 2026).
 */
function _nomsDeCritereSeRepondent(nomA, nomB) {
    return nomA === nomB;
}

/**
 * Le critère de la grille de référence qui répond à un critère d'ÉVALUATION —
 * ou `null` si le dépistage ne le lit pas.
 *
 * Deux raisons de rendre `null`, et une seule est signalée :
 *   - le nom n'est dans la grille de référence sous aucune forme (évaluation
 *     produite avec une autre grille) : avertissement console, comme avant ;
 *   - le critère est réglé « Aucun » au menu SOLO (#740) : silence — c'est un
 *     réglage, pas une anomalie. La règle vit dans `estCritereSurveilleParDepistage`.
 *
 * L'appariement : l'égalité des deux noms normalisés (`_nomsDeCritereSeRepondent`,
 * #1322). « Français » ne répond plus à « Français écrit ».
 *
 * @param {string} nomCritere - `critereNom` d'une entrée de `evaluation.criteres[]`
 * @param {Object} grille - la grille de référence du dépistage
 * @returns {Object|null}
 */
function trouverCritereDepistage(nomCritere, grille) {
    if (!grille || !Array.isArray(grille.criteres)) return null;
    const nomEval = _normaliserNomCritere(nomCritere);
    if (!nomEval) return null;
    const reference = grille.criteres.find(c => {
        const nomRef = _normaliserNomCritere(c && c.nom);
        return !!nomRef && _nomsDeCritereSeRepondent(nomRef, nomEval);
    });
    if (!reference) {
        console.warn(`  ⚠️ Critère "${nomCritere}" non trouvé dans grille de référence`);
        return null;
    }
    return estCritereSurveilleParDepistage(reference) ? reference : null;
}

/* ===============================
   #1259 (1.287, 23 déc. 2026) — LES OBJECTIFS DES CRITÈRES. La règle vit dans `ObjectifsDesCriteres`
   (js/pratiques/objectifs-des-criteres.js) ; ici, seulement la lecture du stockage, une fois par lot de calculs.
   =============================== */

const _correspondanceObjectifsParLot = new WeakMap();

/**
 * La correspondance « critère d'une grille → objectif suivi » du trimestre, ou `null` quand aucun critère d'aucune
 * grille ne porte de lien : alors rien n'est lu de plus, et tous les lecteurs calculent comme avant ce lot.
 * @returns {Object|null} voir `ObjectifsDesCriteres.creer`
 */
function correspondanceObjectifsDesCriteres() {
    if (!window.ObjectifsDesCriteres) return null;
    const simule = typeof obtenirDonneesSimulationOuNull === 'function' && obtenirDonneesSimulationOuNull('evaluationsSauvegardees');
    const lot = (!simule && typeof jetonCacheLecture === 'function') ? jetonCacheLecture() : null;
    if (lot && _correspondanceObjectifsParLot.has(lot)) return _correspondanceObjectifsParLot.get(lot);
    const correspondance = _lireCorrespondanceObjectifs(db.getSync(cle('grillesTemplates'), []) || []);
    if (lot) _correspondanceObjectifsParLot.set(lot, correspondance);
    return correspondance;
}

/** Une grille au moins porte-t-elle un critère relié ? Sinon ni les cartes ni les devis ne sont lus. */
function _uneGrillePorteUnLien(grilles) {
    return Array.isArray(grilles) && grilles.some((g) => g && Array.isArray(g.criteres)
        && g.criteres.some((c) => c && Array.isArray(c.objectifs) && c.objectifs.length > 0));
}

function _lireCorrespondanceObjectifs(grilles) {
    if (!_uneGrillePorteUnLien(grilles)) return null;
    const pd = window.planificationDonnees;
    const L = window.devisLecture;
    const enDemo = typeof window.estEnModeDemo === 'function' && window.estEnModeDemo();
    const correspondance = window.ObjectifsDesCriteres.creer({
        grilles,
        productions: obtenirDonneesSelonMode('productions') || [],
        cartes: (pd && typeof pd.lireCartes === 'function') ? pd.lireCartes() : {},
        // La réserve de devis : celle de la démonstration quand on y est, sinon la vraie (la règle de materiel-devis.js).
        devis: L ? L.reserveSure(db.getSync(enDemo ? L.CLE_RESERVE_DEMO : L.CLE_RESERVE, [])) : []
    });
    return (correspondance && correspondance.aDesLiens) ? correspondance : null;
}

/** Le critère de la grille de dépistage qui porte EXACTEMENT ce nom (majuscules, accents et espaces mis à part), ou null. */
function _critereDepistageDeCeNom(nomCritere, grille) {
    const nom = _normaliserNomCritere(nomCritere);
    if (!nom || !grille || !Array.isArray(grille.criteres)) return null;
    return grille.criteres.find((c) => c && _normaliserNomCritere(c.nom) === nom) || null;
}

/**
 * #1259 — un critère RELIÉ est-il lu par le dépistage ? Sa complexité SOLO se lit dans la grille de dépistage quand elle
 * porte ce nom (#1117), sinon dans la grille de sa copie. Réglé « Aucun », il ne nourrit pas le dépistage, même relié (#740).
 * @returns {Object|null} le critère de grille lu, ou null s'il est hors du dépistage
 */
function _critereRelieLuParDepistage(correspondance, evaluation, entree, grilleDepistage) {
    const critere = _critereDepistageDeCeNom(entree.critereNom, grilleDepistage) || correspondance.critereDeGrille(evaluation, entree);
    return (critere && estCritereSurveilleParDepistage(critere)) ? critere : null;
}

/**
 * Moyenne par critère surveillé, sur un lot d'évaluations. Le corps de
 * `calculerMoyennesCriteres` (toutes les évaluations) ; `calculerMoyennesCriteresRecents`
 * (les N dernières), qui l'avait en double, est retirée (1.278).
 *
 * Lit chaque critère par `scoreCritereEvaluation` (#739 : les points d'abord, le
 * niveau sinon), dans l'échelle de SON évaluation (#529), et n'accumule que ce
 * que `trouverCritereDepistage` reconnaît (#740).
 *
 * @param {Array} evaluations - évaluations de l'élève, déjà filtrées
 * @param {Object} grille - grille de référence (non nulle, avec critères)
 * @returns {Object|null} - { <cleNormalisee>: 0-1 | null }, ou null si rien n'a été lu
 */
function _moyennesCriteresDepistage(evaluations, grille, correspondance) {
    const cacheTables = new Map();
    const scoresCriteres = {};
    criteresSurveillesParDepistage(grille).forEach(c => {
        scoresCriteres[_normaliserNomCritere(c.nom)] = [];
    });
    // #1259 : les objectifs rencontrés (clé → libellé) et les critères de la grille qu'un lien a déplacés sous un objectif.
    const objectifs = new Map();
    const relies = new Set();

    evaluations.forEach(evaluation => {
        if (!evaluation.criteres || !Array.isArray(evaluation.criteres)) {
            console.warn(`  ⚠️ ${evaluation.productionNom}: pas de tableau criteres[], ignorée`);
            return;
        }
        const table = tableConversionPourEvaluation(evaluation, cacheTables);
        const plusBas = new Map();   // QE1 : dans une production, l'objectif prend la valeur la plus basse de ses critères
        evaluation.criteres.forEach(critereSauvegarde => {
            if (!critereSauvegarde) return;
            const score = scoreCritereEvaluation(critereSauvegarde, table);
            if (score === null) return;
            const suivis = correspondance ? correspondance.suivis(evaluation, critereSauvegarde).filter(s => s.objectif) : [];
            if (suivis.length > 0) {
                const deLaGrille = _critereDepistageDeCeNom(critereSauvegarde.critereNom, grille);
                if (deLaGrille) relies.add(_normaliserNomCritere(deLaGrille.nom));
                if (!_critereRelieLuParDepistage(correspondance, evaluation, critereSauvegarde, grille)) return;
                suivis.forEach(s => {
                    objectifs.set(s.cle, s.objectif.etiquette);
                    if (!plusBas.has(s.cle) || score < plusBas.get(s.cle)) plusBas.set(s.cle, score);
                });
                return;
            }
            const reference = trouverCritereDepistage(critereSauvegarde.critereNom, grille);
            if (!reference) return;
            scoresCriteres[_normaliserNomCritere(reference.nom)].push(score);
        });
        plusBas.forEach((score, cleObjectif) => {
            if (!scoresCriteres[cleObjectif]) scoresCriteres[cleObjectif] = [];
            scoresCriteres[cleObjectif].push(score);
        });
    });

    // #553 — la clé d'un critère est son nom normalisé, ENTIER. Ce site rabotait
    // « francaisecrit » en « francais » : `diagnostiquerForcesChallenges`, qui
    // cherche le nom entier, écartait alors le critère sans un mot, et deux
    // critères « Français… » (oral, écrit) n'en faisaient qu'un, le dernier
    // écrasant l'autre (banc de l'audit du 21 sept. 2026).
    const moyennes = {};
    let aucuneDonnee = true;
    Object.keys(scoresCriteres).forEach(cleCritereNorm => {
        const scores = scoresCriteres[cleCritereNorm];
        if (scores.length > 0) {
            moyennes[cleCritereNorm] = scores.reduce((somme, s) => somme + s, 0) / scores.length;
            aucuneDonnee = false;
        } else {
            moyennes[cleCritereNorm] = null;
        }
    });
    if (aucuneDonnee) return null;
    // Un critère de la grille de dépistage que ses liens ont entièrement déplacé sous un objectif (aucune valeur par son nom).
    const remplaces = new Set(Array.from(relies).filter(cleNom => moyennes[cleNom] === null));
    return { moyennes, objectifs, remplaces };
}

/**
 * Calcule les moyennes des critères SRPNF sur TOUTES les évaluations de l'étudiant
 * Utilisé pour la pratique sommative (SOM) qui considère toutes les évaluations
 * @param {string} da - Numéro DA de l'étudiant
 * @returns {Object|null} - Moyennes par critère ou null
 */
function calculerMoyennesCriteres(da, options) {
    const lecture = lireMoyennesSuivies(da, options);
    return lecture ? lecture.moyennes : null;
}

/**
 * #1259 (1.287) — les moyennes de `calculerMoyennesCriteres`, avec ce qu'il faut pour les montrer : le libellé des
 * objectifs rencontrés, et les critères de la grille de dépistage que leurs liens ont déplacés sous un objectif.
 *   · Un critère relié à un objectif nourrit la clé de cet objectif (`OBJ:…`), et non plus celle de son nom. Dans une même
 *     production, l'objectif prend la valeur la plus basse de ses critères (QE1) ; puis la moyenne des productions.
 *   · Un objectif entre dès qu'un de ses critères est lu par le dépistage, même absent de la grille de dépistage.
 *   · `{ parNom: true }` : la lecture d'avant ce lot, par le nom seul. Les « avant » déjà figés des interventions sont
 *     rangés par nom de critère : leur bilan continue de se lire ainsi (plan du 22 déc., « Le stock »).
 * @param {string} da
 * @param {{parNom?:boolean}} [options]
 * @returns {{moyennes:Object, objectifs:Map<string,string>, remplaces:Set<string>}|null}
 */
function lireMoyennesSuivies(da, options) {
    // #1055 (15 oct. 2026, verdict de Cowork de 15 h 07) : sans le travail diagnostique. Ces moyennes
    // donnent la « Progression par critère » du profil (depuis la 1.278, le défi qui mène au pattern et
    // au palier RàI se lit dans l'objet suivi, qui écarte le diagnostic de la même façon) : un diagnostic n'y
    // entre pas (décisions de Grégoire du 7 sept. et du 15 oct.). La règle des paliers ne bouge pas.
    const evaluations = window.ProductionDiagnostique.filtrerEvaluations(
        obtenirDonneesSelonMode('evaluationsSauvegardees') || [], obtenirDonneesSelonMode('productions'));

    // Les copies qui COMPTENT (#741, lot A du 16 sept. 2026) : la règle unique #706 — enregistrées,
    // non remplacées (#730 : l'originale d'une reprise porte l'état d'avant), avec ou sans commentaire final.
    // #1228 (décision de Grégoire, 4 nov. 2026, « même règle partout ») : une copie non recevable (plagiat, IA) ne dit
    // rien des habiletés de l'élève ; ses niveaux sortent des moyennes, de l'IPB, du défi et des directions par critère,
    // comme ils sortent déjà des graphiques. Sa note, elle, reste ce que la pratique en fait (`noteRetenueParLeCalcul`).
    const evaluationsEleve = evaluations.filter(e => e.etudiantDA === da && window.evaluationEntreDansLaNote(e) && !window.evaluationNonRecevable(e));


    if (evaluationsEleve.length === 0) {
        return null;
    }

    // Lire la grille de référence configurée
    const grille = obtenirGrilleReferenceDepistage();
    if (!grille || !grille.criteres || grille.criteres.length === 0) {
        if (!window._avertiGrilleMoyennes) {
            console.warn('⚠️ Pas de grille de référence - calcul moyennes impossible');
            window._avertiGrilleMoyennes = true;
        }
        return null;
    }

    return _moyennesCriteresDepistage(evaluationsEleve, grille, (options && options.parNom) ? null : correspondanceObjectifsDesCriteres());
}

// Lot C des traces (1.278, 16 déc. 2026) : `calculerMoyennesCriteresRecents` (les moyennes par critère des 6 derniers
// artefacts, lues par le dépistage en PAN-maîtrise) et sa constante `NB_ARTEFACTS_RECENTS_DEFAUT` sont retirées. Le défi
// se lit sur l'objet suivi (`diagnostiquerForcesChallenges`), dans toutes les pratiques ; plus aucun appelant.

// [Phase 6] calculerIndiceBlocage() supprimé — remplacé par calculerIPB() + diagnostiquerSuiviApprentissage()
// [Phase 6] calculerProgressionBlocage() supprimé — utilisait calculerIndiceBlocage() retiré ci-dessus

// #553 — `_normaliserNomCritereIPB` est retirée : copie de `_normaliserNomCritere` qui
// rabotait en plus « francais… » vers « francais ». Une seule règle : le nom normalisé entier.

function _filtrerEtTrierEvaluationsIPB(evaluations, da, productionsIds) {
    var filtrees = evaluations.filter(function (e) {
        return e.etudiantDA === da &&
            window.evaluationEntreDansLaNote(e) &&   // #741 (lot A) : la règle unique #706 ; #730 — l'IPB comptait l'originale ET la reprise
            !window.evaluationNonRecevable(e) &&     // #1228 : ses niveaux ne disent rien des habiletés
            e.sansGrille !== true &&                 // tableau de notation (9 nov. 2026) : sans critères, l'IPB lisait « Maîtrise acquise »
            productionsIds.indexOf(e.productionId) >= 0 &&
            e.criteres && Array.isArray(e.criteres);
    });
    // Trier chronologiquement (plus récent d'abord)
    filtrees.sort(function (a, b) {
        var dateA = a.dateEvaluation || a.dateCreation || '';
        var dateB = b.dateEvaluation || b.dateCreation || '';
        return dateA > dateB ? -1 : dateA < dateB ? 1 : 0;
    });
    return filtrees;
}

/* ===============================
   L'INDICE DE PERSISTANCE DU BLOCAGE (IPB), PAR CRITÈRE — décision de Grégoire du 16 déc. 2026 (« règle C », carte
   de 13 h 32, Toronto ; mesure sur la démo au rapport plans de travail/RAPPORT-2026-12-16-ipb-par-critere.md).
   AVANT : une moyenne pondérée des critères de fondation, par artefact, comparée au seuil de défi ; l'IPB comptait les
   artefacts consécutifs sous ce seuil. Une moyenne masquait le critère qui bloque (un « D » noyé parmi des « M »).
   MAINTENANT : pour CHAQUE critère de fondation, la série des artefacts consécutifs les plus récents où CE critère
   n'est pas maîtrisé (son niveau est sous le seuil de maîtrise de l'échelle de la copie) ; l'IPB est la plus longue
   série, et il nomme son critère. Plus de score, plus de seuil en pourcentage : le niveau, lu dans l'échelle de la copie.
     · Un artefact où le critère est absent, sans niveau, ou dont l'échelle n'a pas de seuil de maîtrise lisible ne
       compte pas et ne rompt pas la série : il ne dit rien de ce critère.
     · La direction est celle du critère nommé, entre ses deux lectures les plus récentes : son niveau monte (↗),
       descend (↘) ou reste (→). Sans critère nommé (IPB 0) ou avec une seule lecture : →.
     · À série égale, le critère le plus pondéré dans la grille de dépistage est nommé, puis l'ordre de la grille.
   Le rapprochement des noms est celui du suivi : l'égalité (`_nomsDeCritereSeRepondent`, #1322).
   =============================== */

/** L'échelle d'une copie, lue une fois par calcul : ses niveaux rangés et le rang de son seuil de maîtrise (null : illisible). */
function _echellePourIPB(echelleId, cache) {
    var id = echelleId || '';
    if (cache.has(id)) return cache.get(id);
    var echelle = (typeof obtenirEchelleResolue === 'function') ? obtenirEchelleResolue(echelleId || null) : null;
    var niveaux = echelle ? niveauxOrdonnesDeLEchelle(echelleId || null) : [];
    var lue = { echelle: echelle, niveaux: niveaux, rangMaitrise: echelle ? _rangDuCodeIPB(echelle.seuilMaitrise, niveaux) : null };
    cache.set(id, lue);
    return lue;
}

function _rangDuCodeIPB(code, niveaux) {
    if (code == null || String(code).trim() === '') return null;
    var cible = String(code).trim().toUpperCase();
    var n = (niveaux || []).find(function (x) { return x.code === cible && x.rang != null; });
    return n ? n.rang : null;
}

/**
 * Ce qu'une copie dit d'un critère de fondation : `{ rang, maitrise }`, ou null si elle n'en dit rien.
 * #1259 : un critère que la grille de cette copie relie à un objectif n'est plus lu par son nom (`correspondance`).
 */
function _lectureDuCritereIPB(ev, nomCritere, cache, correspondance) {
    var cs = ev.criteres.find(function (c) {
        return c && _nomsDeCritereSeRepondent(nomCritere, _normaliserNomCritere(c.critereNom))
            && !(correspondance && correspondance.suivis(ev, c).some(function (s) { return s.objectif; }));
    });
    if (!cs) return null;
    var lue = _echellePourIPB(ev.echelleId, cache);
    var code = _codeDuCritereIPB(cs, lue.echelle);
    var rang = _rangDuCodeIPB(code, lue.niveaux);
    if (rang == null || lue.rangMaitrise == null) return null;
    return { rang: rang, maitrise: rang >= lue.rangMaitrise, code: String(code).trim().toUpperCase() };
}

/** Le niveau d'un critère sur une copie : celui qui y est inscrit ; à défaut, celui de ses points dans l'échelle (#739). */
function _codeDuCritereIPB(cs, echelle) {
    if (cs.niveauSelectionne != null && String(cs.niveauSelectionne).trim() !== '') return cs.niveauSelectionne;
    var score = scoreCritereEvaluation(cs, null);
    if (score === null || !echelle || typeof window.niveauDuPourcentage !== 'function') return null;
    return window.niveauDuPourcentage(score * 100, echelle.niveaux);
}

/**
 * #1259 — les objectifs que le suivi des fondations lit pour un·e étudiant·e : ceux qu'au moins un critère de fondation
 * nourrit dans ses copies, même si ce critère est absent de la grille de dépistage. La pondération, qui ne départage que
 * deux séries égales : la plus forte de ses critères (SA1).
 * @returns {{objectifs:Array<{cle, nom, ponderation}>, relies:Array<string>}} `relies` : les noms normalisés des critères reliés
 */
function _objectifsDuSuiviDesFondations(correspondance, evaluationsEleve, grille) {
    var parCle = new Map();
    var relies = new Set();
    evaluationsEleve.forEach(function (ev) {
        ev.criteres.forEach(function (c) {
            if (!c) return;
            var suivis = correspondance.suivis(ev, c).filter(function (s) { return s.objectif; });
            if (suivis.length === 0) return;
            relies.add(_normaliserNomCritere(c.critereNom));
            var critere = _critereRelieLuParDepistage(correspondance, ev, c, grille);
            if (!critere) return;
            var fondation = criteresSuiviFondations({ criteres: [critere] }).length > 0;
            suivis.forEach(function (s) {
                var o = parCle.get(s.cle) || { cle: s.cle, nom: s.objectif.etiquette, ponderation: 0, fondation: false };
                o.fondation = o.fondation || fondation;
                o.ponderation = Math.max(o.ponderation, Number(critere.ponderation) || 0);
                parCle.set(s.cle, o);
            });
        });
    });
    return { objectifs: Array.from(parCle.values()).filter(function (o) { return o.fondation; }), relies: Array.from(relies) };
}

/** Une série du suivi des fondations : celle d'un critère resté à son nom, ou celle d'un objectif (#1259). */
function _enSerieIPB(cleSuivie, nom, ponderation, ordre, lectures, objectif) {
    var s = serieDuCritereIPB(lectures);
    var derniere = lectures.filter(Boolean)[0] || null;
    return { cle: cleSuivie, nom: nom, ponderation: ponderation, ordre: ordre, serie: s.serie, direction: s.direction,
        lectures: s.lectures, dernierNiveau: derniere ? derniere.code : null, objectif: objectif };
}

/** Les séries de la fenêtre : une par critère de fondation de la grille de dépistage, puis une par objectif (#1259). */
function _seriesDuSuiviDesFondations(recentes, criteresMulti, relie, correspondance, grille) {
    var cacheEchelles = new Map();   // #529 — une échelle par évaluation
    var series = criteresMulti.map(function (c, ordre) {
        var nom = _normaliserNomCritere(c.nom);
        var lectures = recentes.map(function (ev) { return _lectureDuCritereIPB(ev, nom, cacheEchelles, correspondance); });
        return _enSerieIPB(nom, c.nom, Number(c.ponderation) || 0, ordre, lectures, false);
    }).filter(function (s) {
        // Un critère de la grille que ses liens ont déplacé sous un objectif ne garde pas une série vide à son nom.
        return s.lectures > 0 || !relie.relies.some(function (n) { return _nomsDeCritereSeRepondent(s.cle, n); });
    });
    relie.objectifs.forEach(function (o, i) {
        var lectures = recentes.map(function (ev) { return _lectureDeLObjectifIPB(ev, o.cle, cacheEchelles, correspondance, grille); });
        series.push(_enSerieIPB(o.cle, o.nom, o.ponderation, criteresMulti.length + i, lectures, true));
    });
    return series;
}

/** Ce qu'une copie dit d'un objectif : le niveau le plus bas de ses critères lus par le dépistage (QE1), ou null. */
function _lectureDeLObjectifIPB(ev, cleObjectif, cache, correspondance, grille) {
    var lue = _echellePourIPB(ev.echelleId, cache);
    if (lue.rangMaitrise == null) return null;
    var plusBas = null;
    ev.criteres.forEach(function (c) {
        if (!c || !correspondance.suivis(ev, c).some(function (s) { return s.cle === cleObjectif; })) return;
        if (!_critereRelieLuParDepistage(correspondance, ev, c, grille)) return;
        var code = _codeDuCritereIPB(c, lue.echelle);
        var rang = _rangDuCodeIPB(code, lue.niveaux);
        if (rang == null) return;
        if (!plusBas || rang < plusBas.rang) plusBas = { rang: rang, maitrise: rang >= lue.rangMaitrise, code: String(code).trim().toUpperCase() };
    });
    return plusBas;
}

/**
 * La série d'un critère. Pure.
 * @param {Array<{rang:number, maitrise:boolean}|null>} lectures - du plus récent au plus ancien ; null : la copie n'en dit rien
 * @returns {{serie:number, direction:string, lectures:number}}
 */
function serieDuCritereIPB(lectures) {
    var dites = (lectures || []).filter(Boolean);
    var serie = 0;
    for (var i = 0; i < dites.length; i++) {
        if (dites[i].maitrise) break;
        serie++;
    }
    var direction = '→';
    if (dites.length > 1) {
        if (dites[0].rang > dites[1].rang) direction = '↗';
        else if (dites[0].rang < dites[1].rang) direction = '↘';
    }
    return { serie: serie, direction: direction, lectures: dites.length };
}

/**
 * Calcule l'Indice de Persistance du Blocage (IPB) sur les critères de fondation (voir le bloc ci-dessus).
 * Observation SOLO désactivée : sur tous les critères (#1117, suite — `criteresSuiviFondations`).
 * @param {string} da - Numéro de DA
 * @returns {Object|null} - { ipb, direction, critereBloque, criteresNonMaitrises, criteresMulti, fenetre, nbArtefacts, series }
 */
function calculerIPB(da) {
    var grille = obtenirGrilleReferenceDepistage();
    // #1259 : une série par clé suivie. Sans aucun lien (`null`), tout se lit comme avant.
    var correspondance = correspondanceObjectifsDesCriteres();
    if (!correspondance && (!grille || !grille.criteres)) return null;

    // Les critères du suivi des fondations : les multistructurels (défaut si pas de
    // tag) parmi ceux que le dépistage lit — ou tous, observation SOLO désactivée
    // (#1117, suite). La règle vit dans `criteresSuiviFondations`, que lit aussi
    // le sous-titre de la barre au tableau de bord.
    var criteresMulti = criteresSuiviFondations(grille);   // sans grille : aucun
    if (!correspondance && criteresMulti.length === 0) return null;

    var fenetreN = obtenirNombreProductionsPourPatterns() || 3;
    var evaluations = obtenirDonneesSelonMode('evaluationsSauvegardees') || [];
    var productions = obtenirDonneesSelonMode('productions') || [];
    var productionsIds = obtenirIdsProductionsEvaluables(productions);

    var evaluationsEleve = _filtrerEtTrierEvaluationsIPB(evaluations, da, productionsIds);
    if (evaluationsEleve.length === 0) return null;

    // #1259 : un objectif entre dès qu'un de ses critères est une fondation, même absent de la grille de dépistage.
    // Sans grille de dépistage, les objectifs seuls sont lus (SUPPOSÉ, dit au rapport du lot).
    var relie = correspondance ? _objectifsDuSuiviDesFondations(correspondance, evaluationsEleve, grille) : { objectifs: [], relies: [] };
    if (criteresMulti.length === 0 && relie.objectifs.length === 0) return null;

    var recentes = evaluationsEleve.slice(0, fenetreN);
    var series = _seriesDuSuiviDesFondations(recentes, criteresMulti, relie, correspondance, grille);

    return _resultatIPB(series, recentes.length, evaluationsEleve.length);
}

/** Ce que rend `calculerIPB`, à partir des séries de la fenêtre. */
function _resultatIPB(series, fenetre, nbCopiesLues) {
    var bloquees = series.filter(function (s) { return s.serie > 0; })
        .sort(function (a, b) { return (b.serie - a.serie) || (b.ponderation - a.ponderation) || (a.ordre - b.ordre); });
    var bloque = bloquees[0] || null;

    return {
        ipb: bloque ? bloque.serie : 0,
        direction: bloque ? bloque.direction : '→',
        critereBloque: bloque ? bloque.nom : null,
        cleBloquee: bloque ? bloque.cle : null,   // #1259 : la clé suivie (le nom normalisé, ou la clé de l'objectif)
        criteresNonMaitrises: bloquees.map(function (s) { return s.nom; }),
        criteresMulti: series.map(function (s) { return s.cle; }),
        fenetre: fenetre,
        nbArtefacts: fenetre,
        nbCopiesLues: nbCopiesLues,   // toutes les copies que le suivi lit, hors de la fenêtre aussi
        series: series.map(function (s) {
            var r = { nom: s.nom, serie: s.serie, direction: s.direction, lectures: s.lectures, dernierNiveau: s.dernierNiveau };
            if (s.objectif) { r.objectif = true; r.cle = s.cle; }
            return r;
        })
    };
}

/**
 * Diagnostique le portrait de suivi de l'apprentissage.
 * Croise l'IPB (persistance) avec la direction pour produire un diagnostic en langage clair.
 *
 * #744 (lot C du cadrage du 16 sept. 2026) — CE DIAGNOSTIC NE REND PLUS DE PALIER.
 * Règle tranchée par Grégoire : la carte RàI (`determinerNiveauRaiPedagogique`) donne
 * SEULE le palier d'intervention, partout ; le suivi des fondations décrit la
 * PERSISTANCE (IPB × direction). Le champ `niveauRaI` qu'il portait disait un second
 * palier, que la cible d'intervention suivait. Le mot « Difficulté récente » (IPB = 1,
 * direction → ou ↘) est celui de Grégoire, choisi le 17 sept. : « Difficulté émergente »
 * reste le pattern de la carte RàI (sous le repère de maîtrise, et un défi), et lui seul.
 * Sept diagnostics : la matrice de l'aide (index.html) et celle du skill `depistage-rai` les listent.
 * @param {string} da - Numéro de DA
 * @returns {Object|null} - { diagnostic, ipb, direction, critereBloque, criteresNonMaitrises, couleur }
 */
function diagnostiquerSuiviApprentissage(da) {
    var ipbData = calculerIPB(da);
    if (!ipbData) return null;

    var ipb = ipbData.ipb;
    var dir = ipbData.direction;
    var diagnostic, couleur;

    if (ipb === 0) {
        diagnostic = 'Maîtrise acquise';
        couleur = '#28a745';
    } else if (ipb === 1) {
        // « Difficulté résolue » (IPB = 1, ↗) est retirée (décision de Grégoire, 23 déc. 2026, revue des calculs,
        // point 1) : depuis la règle par critère, un IPB de 1 veut dire que la production d'avant était au seuil de
        // maîtrise ou au-dessus ; la direction ne peut donc pas monter. Vérifié sur 780 séries à la revue.
        diagnostic = 'Difficulté récente';
        couleur = '#ff9800';
    } else if (ipb === 2 && dir === '↗') {
        diagnostic = 'Progression';
        couleur = '#2196f3';
    } else if (ipb === 2 && dir === '→') {
        diagnostic = 'Plateau';
        couleur = '#ff9800';
    } else if (ipb === 2) {
        diagnostic = 'Difficulté constante';
        couleur = '#dc3545';
    } else if (dir === '↗') {
        // ipb >= 3. « En consolidation » et non plus « Progression lente » (décision de Grégoire, 13 oct. 2026 ; #1084, 7.14).
        diagnostic = 'En consolidation';
        couleur = '#2196f3';
    } else {
        diagnostic = 'Difficulté persistante';
        couleur = '#dc3545';
    }

    return {
        diagnostic: diagnostic,
        ipb: ipb,
        direction: dir,
        critereBloque: ipbData.critereBloque,
        cleBloquee: ipbData.cleBloquee,
        criteresNonMaitrises: ipbData.criteresNonMaitrises,
        criteresMulti: ipbData.criteresMulti,
        couleur: couleur,
        fenetre: ipbData.fenetre,
        nbArtefacts: ipbData.nbArtefacts
    };
}

/* ===============================
   L'OBJET SUIVI — lot C des traces d'apprentissage, 1.278 (16 déc. 2026)
   Consigne : plans de travail/CONSIGNE-2026-12-16-traces-lot-C-objet-suivi-1.278.md.
   Forces et défis, le pattern, le palier 3 « fondation », la cible d'intervention et le compte « en défi » des
   interventions lisent UN lecteur : `ObjetSuivi` (js/pratiques/objet-suivi.js). Ici, seulement la lecture du stockage.
   =============================== */

const _fondsDeLObjetSuiviParLot = new WeakMap();

/** L'observation SOLO est-elle lue par le dépistage (#1117) ? La règle de `etiquettesSOLOLuesParDepistage` (helpers) ; sans elle : oui. */
function _etiquettesSOLOLues() {
    return typeof etiquettesSOLOLuesParDepistage !== 'function' || etiquettesSOLOLuesParDepistage();
}

/** La configuration de la pratique active si elle est « Par standards » (`type: 'cibles'`), sinon null. */
function _configurationParStandards() {
    const d = (typeof window.designerPratiqueActive === 'function') ? window.designerPratiqueActive() : null;
    const conf = d && d.etat === 'ok' && d.donnees ? (d.donnees.configuration || null) : null;
    return (conf && conf.type === 'cibles') ? conf : null;
}

/**
 * Ce que l'objet suivi lit du stockage, UNE fois par lot de calculs (`jetonCacheLecture`, comme `_lireLesCopiesDuDepistage`) :
 * le dépistage tourne sur toute la classe. Hors lot, relu à chaque appel.
 * Les copies qui comptent : la règle des moyennes par critère (#741, #1055, #1228) — enregistrées, non remplacées,
 * recevables, hors production diagnostique.
 */
/** Le lecteur « clé du nom → critère de la grille de dépistage » ; `null` quand aucune grille n'est désignée. */
function _critereDeLaGrilleDeDepistage() {
    const grille = (typeof obtenirGrilleReferenceDepistage === 'function') ? obtenirGrilleReferenceDepistage() : null;
    if (!grille || !Array.isArray(grille.criteres) || typeof window.cleCritere !== 'function') return null;
    const parCle = new Map();
    grille.criteres.forEach((c) => { if (c && c.nom && !parCle.has(window.cleCritere(c.nom))) parCle.set(window.cleCritere(c.nom), c); });
    return (id) => parCle.get(id) || null;
}

/**
 * Ce qu'on suit dans le cours. QC4 : tous ses critères, par leur nom — la liste même de l'écran Observer (lot B).
 * #1259 : un critère relié y laisse sa place à son objectif ; sans aucun lien, la liste est celle des critères, telle quelle.
 */
function _criteresSuivisDuCours(productions, grilles, evaluations, correspondance) {
    const criteres = window.CriteresDuCours ? window.CriteresDuCours.lister({ productions, grilles, evaluations }) : [];
    if (!correspondance || !window.ObjectifsDesCriteres) return criteres;
    return window.ObjectifsDesCriteres.listerSuivis({ criteres, correspondance, productions, grilles, evaluations });
}

function _fondsDeLObjetSuivi() {
    const simule = typeof obtenirDonneesSimulationOuNull === 'function' && obtenirDonneesSimulationOuNull('evaluationsSauvegardees');
    const lot = (!simule && typeof jetonCacheLecture === 'function') ? jetonCacheLecture() : null;
    if (lot && _fondsDeLObjetSuiviParLot.has(lot)) return _fondsDeLObjetSuiviParLot.get(lot);

    const productions = obtenirDonneesSelonMode('productions') || [];
    const brutes = obtenirDonneesSelonMode('evaluationsSauvegardees') || [];
    const sansDiagnostic = window.ProductionDiagnostique ? window.ProductionDiagnostique.filtrerEvaluations(brutes, productions) : brutes;
    const copiesParEleve = new Map();
    sansDiagnostic.forEach((e) => {
        if (!e || !window.evaluationEntreDansLaNote(e, brutes) || window.evaluationNonRecevable(e)) return;
        const cleEleve = String(e.etudiantDA);
        if (!copiesParEleve.has(cleEleve)) copiesParEleve.set(cleEleve, []);
        copiesParEleve.get(cleEleve).push(e);
    });
    const grilles = db.getSync(cle('grillesTemplates'), []) || [];
    const echelles = new Map();
    const correspondance = correspondanceObjectifsDesCriteres();
    const fonds = {
        productions,
        grilles,
        copiesParEleve,
        correspondance,
        criteres: _criteresSuivisDuCours(productions, grilles, brutes, correspondance),
        inscriptions: window.InscriptionsCibles ? window.InscriptionsCibles.lireToutes() : [],
        ensemblesCriteres: window.ObserverCriteres ? window.ObserverCriteres.ensemblesDuCours() : [],
        configurationCibles: _configurationParStandards(),
        echelleDe(id) {
            const cleId = id || '';
            if (!echelles.has(cleId)) echelles.set(cleId, obtenirEchelleResolue(id || null));
            return echelles.get(cleId);
        },
        // La grille de dépistage, quand l'enseignant·e en a désigné une, reste l'endroit où se lit la complexité SOLO d'un
        // critère qu'elle porte (par son nom) : c'est le réglage d'avant ce lot, et une grille bâtie par l'assistant met
        // « Aucun » partout (#1117). Elle n'est plus une CONDITION (QC4) : un critère qu'elle ne porte pas est lu quand
        // même, à l'étiquette de la grille de sa copie.
        critereDeReference: _critereDeLaGrilleDeDepistage(),
        // #740, #1117 : le prédicat du dépistage, son seul endroit (helpers). Absent (bancs) : tout est lu.
        estSurveille: (typeof estCritereSurveilleParDepistage === 'function') ? estCritereSurveilleParDepistage : null
    };
    if (lot) _fondsDeLObjetSuiviParLot.set(lot, fonds);
    return fonds;
}

/**
 * #1259, étape 4 (lot B de la 1.287) — CE QU'UNE INTERVENTION PEUT CIBLER EN PLUS DES CRITÈRES : les objectifs suivis du
 * cours, chacun avec les critères de grille qui le nourrissent. Même liste que « Forces et défis » (`_criteresSuivisDuCours`).
 *   · `objectifs` : ceux que le dépistage lit (un de leurs critères au moins n'est pas réglé « Aucun », #740) ;
 *   · `remplaces` : les clés des critères qui ont laissé TOUTE leur place à un objectif (plus aucune grille employée,
 *     plus aucune production ne les suit par leur nom).
 * Sans aucun lien : `{ objectifs: [], remplaces: <vide> }`.
 * @returns {{objectifs:Array<{cle:string, etiquette:string, criteres:Array<string>, fondation:boolean}>, remplaces:Set<string>}}
 */
function objectifsSuivisDuCours() {
    const fonds = window.ObjetSuivi ? _fondsDeLObjetSuivi() : null;
    if (!fonds || !fonds.correspondance) return { objectifs: [], remplaces: new Set() };
    const nomsSuivis = new Set();
    const nourrissent = new Set();
    const objectifs = [];
    (fonds.criteres || []).forEach((c) => {
        if (!c || !c.id) return;
        if (!c.objectif) { nomsSuivis.add(c.id); return; }
        const sources = Array.isArray(c.sources) ? c.sources.filter((s) => s && s.cle) : [];
        sources.forEach((s) => nourrissent.add(s.cle));
        // La complexité SOLO d'un critère se lit dans la grille de dépistage quand elle porte ce nom (#1117), sinon dans
        // la grille qui porte le lien : la règle de `_lireObjectif` (objet-suivi.js).
        const lus = sources.map((s) => (fonds.critereDeReference && fonds.critereDeReference(s.cle)) || s.critere || null);
        const lu = lus.some((critere) => !(fonds.estSurveille && critere && !fonds.estSurveille(critere)));
        if (sources.length > 0 && !lu) return;
        objectifs.push({
            cle: c.id, etiquette: c.etiquette, criteres: sources.map((s) => s.nom).filter(Boolean),
            // Suivi comme fondation dès qu'un de ses critères l'est (la règle de `calculerIPB`, lot A).
            fondation: typeof criteresSuiviFondations === 'function' && criteresSuiviFondations({ criteres: lus.filter(Boolean) }).length > 0
        });
    });
    return { objectifs, remplaces: new Set(Array.from(nourrissent).filter((k) => !nomsSuivis.has(k))) };
}

/**
 * L'objet suivi d'un·e étudiant·e : ses critères (cumulative, hybride, spécifications, sommative) ou ses cibles
 * (« Par standards »). Lecture seule.
 * @param {string} da
 * @param {('criteres'|'cibles')} [mode] - absent : celui de la pratique active. « criteres » se demande aussi en
 *   « Par standards » (QD1 : la fondation en difficulté se lit sur les critères des copies).
 * @param {{avecPlaces?:boolean}} [options] - `avecPlaces` : la place de chaque niveau dans son échelle (graphique du profil)
 * @returns {{mode:string, objets:Array}} voir `ObjetSuivi.lire`
 */
function lireObjetSuivi(da, mode, options) {
    if (!window.ObjetSuivi) return { mode: 'criteres', objets: [] };
    const fonds = _fondsDeLObjetSuivi();
    const enCibles = !!fonds.configurationCibles && mode !== 'criteres';
    const avecPlaces = !!(options && options.avecPlaces);
    if (enCibles && window.NoteCibles) {
        return window.ObjetSuivi.lire({ mode: 'cibles', avecPlaces, lectureCibles: window.NoteCibles.lireEleve(fonds.configurationCibles, da, fonds.inscriptions) });
    }
    return window.ObjetSuivi.lire({
        mode: 'criteres',
        avecPlaces,
        da,
        criteres: fonds.criteres,
        evaluations: fonds.copiesParEleve.get(String(da)) || [],
        productions: fonds.productions,
        grilles: fonds.grilles,
        echelleDe: fonds.echelleDe,
        inscriptions: fonds.inscriptions,
        ensemblesCriteres: fonds.ensemblesCriteres,
        estSurveille: fonds.estSurveille,
        critereDeReference: fonds.critereDeReference,
        correspondance: fonds.correspondance
    });
}

/**
 * #1420 (30 déc. 2026) — ce que « Évolution » trace en « Par standards » : les cibles de la pratique, dans l'ordre de
 * « Forces et défis », et chaque niveau inscrit (pas le niveau retenu : avec « le meilleur », une baisse n'y paraîtrait pas).
 * @param {string} da
 * @returns {{cibles:Array<{id:string, etiquette:string}>, niveaux:Array, echelle:(Object|null)}|null} null hors « Par standards »
 */
function lireNiveauxDesCibles(da) {
    const configuration = _configurationParStandards();
    if (!configuration || !window.NoteCibles || !window.InscriptionsCibles) return null;
    const { inscriptions } = _fondsDeLObjetSuivi();
    const lecture = window.NoteCibles.lireEleve(configuration, da, inscriptions);
    return {
        cibles: ((lecture.retenue && lecture.retenue.lignes) || []).map((l) => l.cible),
        niveaux: window.InscriptionsCibles.niveauxInscrits(inscriptions, { da, ensembleId: configuration.ensembleCiblesId, codeSansDonnee: configuration.niveauSansDonnee }),
        echelle: lecture.echelle || null
    };
}

/**
 * Les forces et les défis d'un·e étudiant·e, lus sur l'objet suivi (lot C, 16 déc. 2026).
 *
 * ⮕ CE QUI A CHANGÉ. Avant : la moyenne 0-1 de chaque critère de la grille de référence, comparée à UN seuil en
 * pourcentage (`defiSpecifique`). Maintenant (Q7, QC1 à QC5) : le NIVEAU RETENU de chaque critère du cours (ou de chaque
 * cible), situé devant les deux seuils de son échelle. La forme de retour est gardée pour ses lecteurs (`forces`,
 * `defis`, `principaleForce`, `principalDefi` ; chaque entrée porte `nom`, `cle`, `ponderation`, `niveauSOLO`), avec deux
 * listes neuves : `progression` et `sansRepere`. Il n'y a plus de `score` ni de `moyennesCriteres`.
 *
 * ⮕ LE DÉPISTAGE NE LIT PAS un critère réglé « Aucun » (#740) : il sort des défis et des forces rendus ici.
 * L'onglet du profil, lui, lit `lireObjetSuivi` et garde sa ligne.
 *
 * @param {string} da - Numéro de DA
 * @param {{mode?:('criteres'|'cibles')}} [options] - `mode: 'criteres'` : les critères des copies, même en « Par standards »
 * @returns {{mode:string, forces:Array, progression:Array, defis:Array, sansRepere:Array, principaleForce:(Object|null), principalDefi:(Object|null)}}
 */
function diagnostiquerForcesChallenges(da, options) {
    const lecture = lireObjetSuivi(da, options && options.mode);
    const classes = window.ObjetSuivi
        ? window.ObjetSuivi.classer(lecture.objets, { pourDepistage: true })
        : { forces: [], progression: [], defis: [], sansRepere: [] };
    const entree = (o) => Object.assign({ cle: o.id }, o);
    const forces = classes.forces.map(entree);
    const defis = classes.defis.map(entree);
    return {
        mode: lecture.mode,
        forces,
        progression: classes.progression.map(entree),
        defis,
        sansRepere: classes.sansRepere.map(entree),
        principaleForce: forces.length > 0 ? forces[0] : null,
        principalDefi: defis.length > 0 ? defis[0] : null
    };
}

/* ===============================
   🎯 SYSTÈME DE CIBLES D'INTERVENTION
   Calcul du Pattern actuel et détermination des cibles d'intervention
   basé sur les indices A-C-P et les critères SRPNF
   =============================== */

/**
 * Calcule les indices sur les N DERNIERS artefacts (chronologiquement)
 *
 * DISTINCTION IMPORTANTE :
 * - Dépistage (pourDepistage=true) : Utilise nombreProductionsAnalyse (défaut 3)
 *   → Détection précoce des patterns pour intervenir à temps
 * - Performance finale (pourDepistage=false) : Utilise nombreARetenir (défaut 4)
 *   → Calcul de la note finale du portfolio
 *
 * @param {string} da - Numéro de DA
 * @param {boolean} pourDepistage - Si true, utilise fenêtre de dépistage (3). Si false, utilise N pour note finale (4)
 * @returns {Object} - { performance, nbArtefacts }
 */
function calculerIndicesNDerniersArtefacts(da, pourDepistage = false) {
    // Déterminer le nombre d'artefacts selon l'usage
    let nombreArtefacts;
    if (pourDepistage) {
        // Pour dépistage : fenêtre glissante (défauts interpretation-config.js — plus d'UI de réglage, #299)
        nombreArtefacts = obtenirNombreProductionsPourPatterns(); // Défaut 3
    } else {
        // Pour performance finale : N meilleurs artefacts (config portfolio de la pratique active).
        // G2-b (#436) : lu à la SSOT `pratiquesConfigurables` via obtenirConfigPratiqueActive,
        // comme le calcul de la note (G2-a). Le miroir `configPAN.portfolio` qu'on lisait ici
        // ne se rafraîchit qu'à l'APPLICATION d'une pratique : éditer le N dans les réglages
        // changeait la note du profil sans changer ce nombre-ci.
        const cfgActive = typeof obtenirConfigPratiqueActive === 'function' ? obtenirConfigPratiqueActive() : null;
        nombreArtefacts = cfgActive?.portfolio?.nombreARetenir || 4; // Défaut 4
    }

    const evaluations = obtenirDonneesSelonMode('evaluationsSauvegardees') || [];
    // ✅ CORRECTION (29 déc 2025): Utiliser obtenirDonneesSelonMode() au lieu de db.getSync()
    // pour respecter le namespace du trimestre archivé et le filtrage par coursId
    const productions = obtenirDonneesSelonMode('productions') || [];

    // Filtrer les productions évaluables selon la pratique active
    const productionsIds = obtenirIdsProductionsEvaluables(productions);

    // #1176 : la règle de la pratique active pour une copie non recevable — écartée, elle sort comme une copie non
    // remise ; gardée, elle compte à 0 (avant ce lot : sa note calculée, brute).
    const regleNonRecevable = window.sortCopieNonRecevableDeLaPratiqueActive();
    const evaluationsEleve = evaluations.filter(e =>
        e.etudiantDA === da &&
        window.evaluationEntreDansLaNote(e) &&   // #737 (lot A) : un brouillon ne compte nulle part ; #730 — la performance du RàI lisait 50, 75, 55 là où la note du cours lit 50, 75, 70
        !window.copieNonRecevableEcartee(e, regleNonRecevable) &&
        productionsIds.includes(e.productionId)
    );

    if (evaluationsEleve.length === 0) {
        return { performance: 0, nbArtefacts: 0 };
    }

    // Trier par date de création (la plus récente d'abord)
    // Si pas de date, utiliser l'ordre inverse d'ajout (derniers ajoutés = plus récents)
    evaluationsEleve.sort((a, b) => {
        const dateA = a.dateEvaluation || a.dateCreation || 0;
        const dateB = b.dateEvaluation || b.dateCreation || 0;
        return new Date(dateB) - new Date(dateA);
    });

    // Prendre les N derniers (selon config PAN, ou moins si pas assez d'artefacts)
    const troisDerniers = evaluationsEleve.slice(0, nombreArtefacts);

    // Calculer la performance moyenne (notes)
    const performance = troisDerniers.reduce((sum, e) => sum + window.noteRetenueParLeCalcul(e, regleNonRecevable), 0) / troisDerniers.length / 100;

    // #536 (11 oct. 2026) — `idmeMoyen` RETIRÉ. Il rendait 0 quand aucun niveau final
    // n'était convertible (le zéro conservé par #529 en attendant cette fiche), mais
    // `grep` ne lui trouve AUCUN lecteur : les appelants lisent `performance` et
    // `nbArtefacts`. Un champ que personne ne lit n'a pas à dire « pas de donnée » :
    // il part, avec sa conversion des niveaux finaux.

    // ⚠⚠ #537 (27 août 2026) — LE CALCUL DE `francaisMoyen` A ÉTÉ RETIRÉ, ET
    // AVEC LUI LA DERNIÈRE RECONNAISSANCE D'UN CRITÈRE PAR SON NOM DANS CE
    // FICHIER.
    //
    // Ce qui vivait ici : `const NOM_CRITERE_LANGUE = 'francais'`, un
    // `nom.startsWith(NOM_CRITERE_LANGUE)` sur chaque critère de chaque
    // évaluation, et une moyenne en pourcentage rendue sous le nom
    // `francaisMoyen`. Le commentaire qui l'accompagnait disait pourquoi il
    // n'avait pas été tranché en #529 : « `_resoudreCibleDefiSpecifique` lui
    // réserve des cibles d'intervention que les autres critères n'ont pas ».
    //
    // ⮕ CE QUI A CHANGÉ, ET QUI AUTORISE LE RETRAIT. Ces résolveurs n'existent
    // plus (#552), et Grégoire a tranché le 27 août 2026 : le critère de langue
    // est un critère comme un autre, sans statut propre et sans désignation par
    // l'utilisateur. `francaisMoyen` disparaît comme notion — pas remplacé par
    // un réglage, retiré.
    //
    // ⚠ CE QUI SUBSISTE AILLEURS, et qu'il ne faut pas croire réglé : une
    // SECONDE implémentation de ces indices vit dans
    // `js/pratiques/pratique-pan-standards.js` et calcule encore son propre
    // `francaisMoyen`. Elle appartient au système de pratiques (#307), dont le
    // câblage n'est pas fini et dont le contrat `IPratique` est verrouillé.
    // Geste distinct, item distinct.

    return {
        performance: performance,
        nbArtefacts: troisDerniers.length
    };
}

/**
 * Calcule la progression (direction) selon le Guide de monitorage
 * Compare la performance des N artefacts les plus récents (AM) vs les N suivants avec chevauchement (AL)
 * Le nombre N vient des seuils d'interprétation (interpretation-config.js — plus d'UI de réglage, #299)
 *
 * Fenêtre glissante: Si artefacts = A, B, C, ..., N, N+1 (du plus récent au plus ancien)
 * - AM = moyenne(A, B, ..., N)
 * - AL = moyenne(B, C, ..., N+1)
 *
 * Formule: SI(AM > AL + seuil; "↗"; SI(AM < AL - seuil; "↘"; "→"))
 *
 * @param {string} da - Numéro de DA
 * @returns {Object} - { direction: '↗'|'→'|'↘', interpretation, AM, AL, difference }
 */
function calculerProgressionEleve(da) {
    // 🆕 NOUVELLE LOGIQUE : Basée sur les critères individuels plutôt que sur la note globale
    // Obtenir les directions pour chaque critère
    const directionsCriteres = calculerDirectionsCriteres(da);

    // Vérifier si nous avons suffisamment de données
    const criteres = Object.keys(directionsCriteres);
    const criteresAvecDonnees = criteres.filter(c => directionsCriteres[c].symbole !== '');

    if (criteresAvecDonnees.length === 0) {
        return {
            direction: null,
            interpretation: 'Données insuffisantes',
            AM: null,
            AL: null,
            difference: null,
            nbCriteres: 0,
            criteresDetail: directionsCriteres
        };
    }

    // Compter les critères en amélioration, en baisse, et en plateau
    let nbAmelioration = 0;
    let nbBaisse = 0;
    let nbPlateau = 0;

    criteresAvecDonnees.forEach(critere => {
        const symbole = directionsCriteres[critere].symbole;
        if (symbole === '→') {
            nbAmelioration++;
        } else if (symbole === '←') {
            nbBaisse++;
        } else if (symbole === '—') {
            nbPlateau++;
        }
    });

    // Déterminer la direction globale selon la majorité
    let direction, interpretation;
    if (nbAmelioration > nbBaisse && nbAmelioration > nbPlateau) {
        direction = '↗';
        interpretation = 'Progression';
    } else if (nbBaisse > nbAmelioration && nbBaisse > nbPlateau) {
        direction = '↘';
        interpretation = 'Régression';
    } else {
        direction = '—';
        interpretation = 'Plateau';
    }

    // Calculer une moyenne pondérée des différences pour information
    let sommeDifferences = 0;
    let nbDifferences = 0;
    criteresAvecDonnees.forEach(critere => {
        const diff = parseFloat(directionsCriteres[critere].difference);
        if (!isNaN(diff)) {
            sommeDifferences += diff;
            nbDifferences++;
        }
    });
    const differenceGlobale = nbDifferences > 0 ? (sommeDifferences / nbDifferences).toFixed(1) : '0.0';


    return {
        direction,
        interpretation,
        AM: null, // Non utilisé dans la nouvelle logique
        AL: null, // Non utilisé dans la nouvelle logique
        difference: differenceGlobale,
        nbCriteres: criteresAvecDonnees.length,
        nbAmelioration,
        nbBaisse,
        nbPlateau,
        criteresDetail: directionsCriteres
    };
}

/**
 * Identifie le défi spécifique (critère SRPNF le plus faible) sur les N derniers artefacts
 * Le nombre N et le seuil viennent tous deux des seuils d'interprétation
 * (interpretation-config.js) et se règlent dans Suivi › Dépistage :
 * « Fenêtre d'analyse des patterns » et « Seuil de défi spécifique » (défaut 70 %).
 * #817 — la mention « défaut: 71.25% » qui vivait ici était fausse : ce nombre
 * n'apparaît nulle part dans interpretation-config.js. Il venait des deux copies
 * en dur de l'AFFICHAGE (diagnostics par critère et badges de critères), depuis
 * alignées elles aussi sur `defiSpecifique`. La mention « plus d'UI de réglage,
 * #299 » était périmée : les deux réglages ont retrouvé une UI.
 *
 * @param {string} da - Numéro de DA
 * @returns {Object} - { defi: <nom du critère le plus faible, tel qu'il est
 *   écrit dans la grille de l'utilisateur> | 'Aucun', score (0-1) | null }
 */
function identifierDefiSpecifique(da) {
    const evaluations = obtenirDonneesSelonMode('evaluationsSauvegardees') || [];
    const productions = obtenirDonneesSelonMode('productions') || [];

    // Obtenir le nombre de productions configuré pour l'analyse des patterns
    const N = obtenirNombreProductionsPourPatterns() || 3;

    // Filtrer les productions évaluables selon la pratique active
    const productionsIds = obtenirIdsProductionsEvaluables(productions);

    const evaluationsEleve = evaluations.filter(e =>
        e.etudiantDA === da &&
        window.evaluationEntreDansLaNote(e) &&   // #741 (lot A) : la règle unique #706 ; #730
        !window.evaluationNonRecevable(e) &&     // #1228 : ses niveaux ne disent rien des habiletés
        e.sansGrille !== true &&                 // tableau de notation (9 nov. 2026) : sans critères, aucun défi à y lire
        productionsIds.includes(e.productionId)
    );

    if (evaluationsEleve.length === 0) {
        return { defi: 'Aucun', score: null };
    }

    // Trier par date (plus récent d'abord)
    evaluationsEleve.sort((a, b) => {
        const dateA = a.dateEvaluation || a.dateCreation || 0;
        const dateB = b.dateEvaluation || b.dateCreation || 0;
        return new Date(dateB) - new Date(dateA);
    });

    // Prendre les N plus récents
    const derniers = evaluationsEleve.slice(0, N);

    // #529 (26 août 2026) — CE QUI A DISPARU D'ICI : une expression régulière.
    //
    //   /(STRUCTURE|RIGUEUR|PLAUSIBILIT[ÉE]|NUANCE|FRAN[ÇC]AIS\s+[ÉE]CRIT)\s*\(([IDME])\)/gi
    //
    // Elle relisait la PROSE de la rétroaction pour y retrouver des scores qui
    // avaient été enregistrés structurés quelques lignes plus tôt, dans
    // `evaluation.criteres[]` (critereId, critereNom, niveauSelectionne — cf.
    // `_collecterCriteresAutoSave`). Trois défauts, du plus visible au plus
    // profond :
    //
    //   1. Les cinq noms de critères de Grégoire y étaient écrits. Une grille
    //      « Méthode / Résultats / Discussion » ne produisait AUCUN score : le
    //      bloc « Forces et défis » restait muet, sans expliquer pourquoi.
    //   2. Les quatre codes IDME aussi. Une échelle A/B/C/D ne matchait rien —
    //      alors que ces libellés sont configurables par l'utilisateur.
    //   3. Même pour Grégoire, la moindre reformulation d'un libellé de
    //      rétroaction cassait le calcul EN SILENCE : plus de match, plus de
    //      score, aucune erreur.
    //
    // La donnée structurée existe depuis la création du dépôt (octobre 2025).
    // Le patron de lecture est celui qu'utilisent déjà `calculerMoyennesCriteres`
    // et le calcul de l'IPB dans ce même fichier : on converge, on n'invente pas.
    const cacheTables = new Map();

    // #740 — le défi spécifique lit les mêmes critères que les moyennes et l'IPB :
    // ceux de la grille de référence, sans les « Aucun ». Sans grille configurée,
    // il n'y a rien pour reconnaître un critère : tout est lu, comme avant.
    const grille = obtenirGrilleReferenceDepistage();

    // Accumulation par critereId — identifiant STABLE, contrairement au nom qui
    // peut être renommé d'une grille à l'autre. Le nom n'est gardé que pour
    // l'affichage, et c'est le dernier vu qui l'emporte (le plus récent, les
    // évaluations étant triées).
    const scoresParCritere = new Map();

    derniers.forEach(evaluation => {
        if (!Array.isArray(evaluation.criteres)) return;
        const table = tableConversionPourEvaluation(evaluation, cacheTables);
        evaluation.criteres.forEach(critereSauvegarde => {
            if (!critereSauvegarde) return;
            if (grille && !trouverCritereDepistage(critereSauvegarde.critereNom, grille)) return;
            const score = scoreCritereEvaluation(critereSauvegarde, table);   // #739
            if (score === null) return;
            const id = critereSauvegarde.critereId || critereSauvegarde.critereNom;
            if (!id) return;
            if (!scoresParCritere.has(id)) {
                scoresParCritere.set(id, { nom: critereSauvegarde.critereNom || String(id), scores: [] });
            }
            scoresParCritere.get(id).scores.push(score);
        });
    });

    // Identifier le critère le plus faible sous le seuil.
    const seuil = obtenirSeuil('defiSpecifique');
    let defiMinimum = null;
    let scoreMinimum = null;

    scoresParCritere.forEach(entree => {
        if (entree.scores.length === 0) return;
        const moyenne = entree.scores.reduce((somme, s) => somme + s, 0) / entree.scores.length;
        if (moyenne >= seuil) return;
        // `scoreMinimum === null` au départ, et non 1.0 : un critère à 1.0 sous
        // un seuil supérieur à 1 doit pouvoir être retenu. L'ancienne borne
        // rendait ce cas invisible.
        if (scoreMinimum === null || moyenne < scoreMinimum) {
            scoreMinimum = moyenne;
            defiMinimum = entree.nom;
        }
    });


    return {
        defi: defiMinimum || 'Aucun',
        score: defiMinimum ? scoreMinimum : null
    };
}

/**
 * Identifie le Pattern actuel selon la formule pédagogique
 *
 * Formule: SI(AH≤0,4;"Difficulté persistante";
 *             SI(ET(AH≤0,5;N≠"Aucun");"Difficulté émergente";
 *                SI(ET(AH≤0,75;N≠"Aucun");"Défi spécifique";"Stable")))
 *
 * @param {number} performancePAN3 - Performance sur 3 derniers artefacts (0-1)
 * @param {boolean} aUnDefi - True si un défi est identifié
 * @returns {string} - Pattern: 'Difficulté persistante', 'Difficulté émergente', 'Défi spécifique', 'Stable'
 */
function identifierPatternActuel(performancePAN3, aUnDefi, bornes = window.bornesDepistage()) {
    // Les repères de l'échelle de l'enseignant (30 oct. 2026) : `maitrise` vaut null quand il n'est pas posé.

    // Difficulté persistante : sous le repère de suffisance (ou sous la note de passage, sans ce repère)
    if (performancePAN3 < bornes.bas) {
        return 'Difficulté persistante';
    }

    // Difficulté émergente : sous le repère de maîtrise ET a un défi
    if (bornes.maitrise !== null && performancePAN3 < bornes.maitrise && aUnDefi) {
        return 'Difficulté émergente';
    }

    // Défi spécifique : Performance acceptable mais a un défi récurrent
    if (aUnDefi) {
        return 'Défi spécifique';
    }

    // Stable : Pas de défi ou performance maîtrisée
    return 'Stable';
}

/**
 * #731 — Le groupe permet-il de juger la « non-participation » d'un élève qui n'a rien remis ?
 *
 * RÈGLE ARRÊTÉE PAR GRÉGOIRE (5 septembre 2026, au mot) : un élève qui n'a rien remis n'est
 * « Non-participation » que lorsqu'un travail est dû ET qu'au moins une copie du groupe est
 * évaluée ; avant, tout le monde reste « En attente ».
 *
 * CE QUE ÇA CORRIGE (audit de l'onglet Suivi, constats D-2 et D-3). La règle « aucun artefact ET
 * assiduité > 0 → Non-participation, niveau 3 » ne regardait ni si un travail était dû, ni si une
 * copie était évaluée : au retour de la première séance, TOUTE la classe était en palier intensif —
 * carte RàI, cible d'intervention, barre RàI et barre des patterns du groupe, alerte nommée. Et un
 * élève à zéro donnée l'était aussi dès qu'un écran du Suivi avait calculé les indices, parce
 * qu'une assiduité sans séance vaut 100 % (`indices.js`, non touché ici : la garde le couvre).
 *
 * UNE FONCTION, TROIS LECTEURS — `determinerNiveauRaiPedagogique`, `determinerCibleIntervention`,
 * `afficherAlerteNonParticipation` (tableau-bord-apercu.js) — plutôt que trois copies qui divergeraient.
 *
 * « Un travail dû » : une production non facultative, hors conteneur portfolio, assignée au groupe-cours,
 * dont l'échéance effective est passée (`obtenirEcheanceEffective`, productions.js). « Une copie
 * évaluée » : une évaluation du groupe non remplacée qui porte une note.
 *
 * @returns {{possible: boolean, raison: (string|null)}} `raison` : 'aucun-travail-du' | 'aucune-copie-evaluee'
 */
function depistagePeutJugerLaNonParticipation() {
    const productions = obtenirDonneesSelonMode('productions') || [];
    const aujourdhui = (typeof window.dateLocaleYMD === 'function') ? window.dateLocaleYMD() : new Date().toISOString().slice(0, 10);
    const infoCours = db.getSync('infoCours', null);
    const groupeCoursId = obtenirIdContexteActif(infoCours);
    // #790, PORTE 4 — LA PLUS FACILE À OUBLIER, ET CELLE QUI ANNULE LES TROIS AUTRES.
    // En première semaine, la production diagnostique remplit à elle seule les DEUX
    // conditions ci-dessous dès que l'enseignant a corrigé une première copie : elle
    // est un travail dû, et elle fournit une copie évaluée. Un élève arrivé en retard
    // pour une raison d'horaire basculerait donc en « Non-participation → niveau 3 »
    // par CETTE porte, sans que son exclusion de C ni de la note n'y change rien.
    // ⚠ IL FAUT L'ÉCARTER DES DEUX CÔTÉS, pas d'un seul : si un AUTRE travail est dû
    // mais que la seule copie corrigée est celle du diagnostique, le verdict passerait
    // encore. Les deux conditions se valident indépendamment.
    const dsp = window.ProductionDiagnostique;
    const productionsJugeables = dsp ? dsp.filtrerProductions(productions) : productions;
    const travailDu = productionsJugeables.some(p => {
        if (!p || p.facultatif || p.type === 'portfolio') return false;
        const echeance = (typeof obtenirEcheanceEffective === 'function')
            ? obtenirEcheanceEffective(p, groupeCoursId)
            : { date: p.dateEcheance || null, assignee: true };
        return echeance.assignee && !!echeance.date && echeance.date <= aujourdhui;
    });
    if (!travailDu) return { possible: false, raison: 'aucun-travail-du' };

    const evaluationsBrutes = obtenirDonneesSelonMode('evaluationsSauvegardees') || [];
    const evaluations = dsp ? dsp.filtrerEvaluations(evaluationsBrutes, productions) : evaluationsBrutes;
    // #737 (lot A, 16 sept. 2026) — « copie évaluée » = copie qui compte : un brouillon commencé ne rend
    // pas la classe jugeable (réserve de la relecture croisée du 5 sept., tranchée avec #737).
    // #1421 : en « Par standards », un niveau de cible tiré d'une production vaut une production évaluée (la règle de la complétion).
    const copieEvaluee = evaluations.some(e => window.evaluationEntreDansLaNote(e)) || _unNiveauEstTireDe(productionsJugeables);
    if (!copieEvaluee) return { possible: false, raison: 'aucune-copie-evaluee' };

    return { possible: true, raison: null };
}

function _unNiveauEstTireDe(productions) {
    const configuration = _configurationParStandards();
    if (!configuration || !window.InscriptionsCibles) return false;
    const tirees = window.InscriptionsCibles.productionsAvecNiveau(_fondsDeLObjetSuivi().inscriptions,
        { ensembleId: configuration.ensembleCiblesId, codeSansDonnee: configuration.niveauSansDonnee });
    return productions.some(p => p && tirees.has(String(p.id)));
}

/* ===============================
   LE NIVEAU AU CRITÈRE — décisions de Grégoire, 30 oct. 2026 (lot 3 des seuils)
   Consigne : plans de travail/CONSIGNE-LOT-2026-10-30-niveau-rai-critere.md.
   Mesuré avant d'être codé : scripts/mesures-depistage/niveau-rai-critere.mjs.

   La ligne : le seuil minimal de réussite que l'enseignant·e a posé (`ligneDeReussite`).
   Le résultat comparé : la note provisoire que l'écran montre, c'est-à-dire P, le minimum de la pratique atteint.

   Note affichée :
     niveau 3, sous la ligne avec une difficulté sur un critère de fondation ;
     niveau 2, sous la ligne, ou « Difficulté persistante » même au-dessus ;
     niveau 1, le reste. Le signalement diagnostique reste affiché à côté, il ne fixe plus rien.
   Avant la note : au plus le niveau 2 par « Difficulté persistante » ; le signalement diagnostique fixe le niveau
     que son palier porte (2 ou 3) ; sinon, « En attente ».
   Dans les deux cas, « Non-participation » reste au niveau 3.
   Jamais : la « Mesure d'aide » de la fiche, et le groupe. Une moyenne de groupe sous la ligne n'enlève aucun signal.
   =============================== */

/**
 * La règle nue, sans lecture du stockage.
 * @param {Object} lecture
 * @param {(number|null)} lecture.note - la note provisoire affichée, 0-100 ; null : pas encore
 * @param {number} lecture.ligne - 0-100
 * @param {boolean} lecture.persistante - le pattern « Difficulté persistante »
 * @param {boolean} lecture.fondationEnDifficulte - un critère de fondation sous la ligne
 * @param {(2|3|null)} lecture.niveauDiagnostic - le niveau que porte un signalement levé
 * @returns {{niveau:(0|1|2|3), motif:string}}
 */
function classerNiveauAuCritere({ note, ligne, persistante, fondationEnDifficulte, niveauDiagnostic }) {
    if (note !== null) {
        if (note < ligne) return fondationEnDifficulte ? { niveau: 3, motif: 'sous-la-ligne-fondation' } : { niveau: 2, motif: 'sous-la-ligne' };
        return persistante ? { niveau: 2, motif: 'persistante' } : { niveau: 1, motif: 'au-dessus-de-la-ligne' };
    }
    if (niveauDiagnostic === 3) return { niveau: 3, motif: 'diagnostic' };
    if (persistante) return { niveau: 2, motif: 'persistante-avant-la-note' };
    if (niveauDiagnostic === 2) return { niveau: 2, motif: 'diagnostic' };
    return { niveau: 0, motif: 'en-attente' };
}

const _lectureDesCopiesParLot = new WeakMap();

/**
 * Les copies de chaque élève et leur compte au minimum de la pratique. Gardés le temps d'un lot de calculs
 * (`jetonCacheLecture`, même raison que l'index de pratique-registre.js) ; reconstruits à chaque lecture hors lot.
 */
function _lireLesCopiesDuDepistage() {
    const simule = typeof obtenirDonneesSimulationOuNull === 'function' && obtenirDonneesSimulationOuNull('evaluationsSauvegardees');
    const lot = (!simule && typeof jetonCacheLecture === 'function') ? jetonCacheLecture() : null;
    if (lot && _lectureDesCopiesParLot.has(lot)) return _lectureDesCopiesParLot.get(lot);

    // Un lot, même court : `evaluationEntreDansLaNote` n'y reconstruit pas son index à chaque copie remplacée.
    if (typeof demarrerCacheLecture === 'function') demarrerCacheLecture();
    try {
        const minimum = _minimumDeLaNoteProvisoire();
        const lecture = {
            copies: _copiesDuDepistage(),
            minimum,
            comptes: minimum > 0
                ? window.compterEvaluationsPourMinimum(obtenirDonneesSelonMode('productions') || [], obtenirDonneesSelonMode('evaluationsSauvegardees') || [])
                : new Map()
        };
        if (lot) _lectureDesCopiesParLot.set(lot, lecture);
        return lecture;
    } finally {
        if (typeof terminerCacheLecture === 'function') terminerCacheLecture();
    }
}

/** Les copies qui comptent, par élève : celles que la note retient, hors « non remises ». */
function _copiesDuDepistage() {
    const productions = obtenirDonneesSelonMode('productions') || [];
    const brutes = obtenirDonneesSelonMode('evaluationsSauvegardees') || [];
    const diag = window.ProductionDiagnostique;
    const evaluations = diag ? diag.filtrerEvaluations(brutes, productions) : brutes;
    const evaluables = new Set(obtenirIdsProductionsEvaluables(productions));

    // #1176 : une copie non recevable écartée par la règle sort comme une non remise ; gardée, elle compte à 0.
    const regle = window.sortCopieNonRecevableDeLaPratiqueActive();
    const copies = new Map();
    evaluations.forEach((c) => {
        if (!evaluables.has(c.productionId) || !window.evaluationEntreDansLaNote(c, brutes) || window.evaluationNonRemise(c)) return;
        if (window.copieNonRecevableEcartee(c, regle)) return;
        const lignes = copies.get(c.etudiantDA) || { remises: 0, notes: [] };
        lignes.remises++;
        const note = window.noteRetenueParLeCalcul(c, regle);
        if (typeof note === 'number') lignes.notes.push(note);
        copies.set(c.etudiantDA, lignes);
    });
    return copies;
}

/**
 * Le minimum de copies avant que l'écran montre la note provisoire ; 0 : la note se montre dès la première copie.
 * Le minimum est une règle du portfolio des standards. Une sommative n'en a pas : ses productions ne sont pas des
 * « Artefact », et le compte la laisserait sous le minimum tout le trimestre.
 */
function _minimumDeLaNoteProvisoire() {
    const type = (typeof obtenirTypePratiqueActive === 'function') ? obtenirTypePratiqueActive() : null;
    const config = (typeof obtenirConfigPratiqueActive === 'function') ? obtenirConfigPratiqueActive() : null;
    const portfolio = config && config.portfolio;
    if (type !== 'standards' || !portfolio || portfolio.actif === false) return 0;
    return portfolio.minimumCompletion || 3;
}

/**
 * La note provisoire que l'écran montre : P, tel que la pratique le construit, le minimum atteint.
 * @param {string} da
 * @param {Object} indices - `calculerTousLesIndices(da)`
 * @returns {(number|null)} 0-100 ; null : pas de note, ou pas encore
 */
/**
 * #1203 / #1206 (14 déc. 2026, décision de Grégoire du 10 déc., 8 h 55) : le compte de copies d'un·e élève et le
 * minimum de la note provisoire, pour les écrans qui écrivent « — » à la place de la note (fiche Performance du
 * profil, liste des étudiant·es). Une seule règle, celle du niveau : le minimum ne vaut qu'en standards ; ailleurs
 * (cumulative comprise), `minimum` vaut 0 et la note se montre dès la première copie. Aucune note ne change.
 * @param {string} da
 * @returns {{compte:number, minimum:number, sousLeMinimum:boolean}}
 */
function minimumDeLaNoteProvisoire(da) {
    const { comptes, minimum } = _lireLesCopiesDuDepistage();
    const compte = comptes.get(da) || 0;
    return { compte, minimum, sousLeMinimum: minimum > 0 && compte < minimum };
}

function noteDuCoursAffichee(da, indices) {
    // #1421 : en « Par standards », la note de l'onglet « Cibles », quand chaque cible en a une ; une copie n'y change rien.
    // La note PROVISOIRE n'est pas celle-ci : la RàI la lit à part (`_noteLueAuxCibles`).
    const configuration = _configurationParStandards();
    if (configuration) return _noteLueAuxCibles(_lectureDesCibles(configuration, da).note).definitive;
    const { copies, comptes, minimum } = _lireLesCopiesDuDepistage();
    if (!(copies.get(da) || { notes: [] }).notes.length) return null;
    if (indices.noteConstructible === false || typeof indices.P !== 'number') return null;
    return (comptes.get(da) || 0) >= minimum ? indices.P : null;
}

/**
 * Un critère de fondation en défi (lot C, 16 déc. 2026) : son niveau retenu est sous le seuil minimal de réussite de son
 * échelle. Fondation : la règle de `criteresSuiviFondations` (multistructurel, défaut sans étiquette ; observation SOLO
 * désactivée, tous les critères). QD1 : toujours lu sur les CRITÈRES DES COPIES, même en « Par standards » (une cible
 * n'a pas de niveau SOLO) ; sans copie notée, pas de palier 3 par cette voie.
 * ⚠ Le défi ne dépend plus de la ligne : sous un seuil simulé (`ligneSimulee`, la sensibilité du réglage), la fondation
 * en défi reste celle de l'échelle des copies ; seule la comparaison de la note au seuil simulé bouge.
 */
function _fondationEnDifficulte(da) {
    const lues = _etiquettesSOLOLues();
    return diagnostiquerForcesChallenges(da, { mode: 'criteres' }).defis
        .some((c) => !lues || (c.niveauSOLO || 'multistructurel') === 'multistructurel');
}

/** Le niveau que fixent les signalements de l'élève ; null : aucun, ou aucun palier réglé (un palier coché sans niveau n'en fixe pas). */
function _niveauFixeParLeDiagnostic(da) {
    if (!window.SignalementDepistage) return null;
    const niveaux = window.SignalementDepistage.pourEleve(da, {
        evaluations: obtenirDonneesSelonMode('evaluationsSauvegardees') || [],
        grilles: db.getSync(cle('grillesTemplates'), []) || []
    }).map((s) => s.niveauFixe).filter(Boolean);
    return niveaux.length ? Math.max(...niveaux) : null;
}

const DESCRIPTION_DU_MOTIF = {
    'sous-la-ligne-fondation': 'Note du cours à ce jour sous le seuil minimal de réussite, avec une difficulté sur un critère de fondation.',
    'sous-la-ligne': 'Note du cours à ce jour sous le seuil minimal de réussite.',
    'persistante': 'Note du cours à ce jour au seuil minimal de réussite ou au-dessus, mais ses derniers résultats sont sous ce seuil.',
    'persistante-avant-la-note': 'Ses derniers résultats sont sous le seuil minimal de réussite. La note du cours ne s\'affiche pas encore.',
    'diagnostic': 'Signalement de la production diagnostique : il fixe le niveau jusqu\'à ce que la note du cours s\'affiche.',
    'au-dessus-de-la-ligne': 'Note du cours à ce jour au seuil minimal de réussite ou au-dessus. Suivi régulier en classe.',
    'en-attente': 'La note du cours ne s\'affiche pas encore : le niveau l\'attend.'
};
const AFFICHAGE_DU_NIVEAU = {
    1: { label: 'Niveau 1 - Universel', badgeClasse: 'badge-rai-1' },
    2: { label: 'Niveau 2 - Préventif', badgeClasse: 'badge-rai-2' },
    3: { label: 'Niveau 3 - Intensif', badgeClasse: 'badge-rai-3' }
};
const BADGE_DU_PATTERN = {
    'Difficulté persistante': 'badge-pattern-difficulte-persistante',
    'Difficulté émergente': 'badge-pattern-difficulte-emergente',
    'Défi spécifique': 'badge-pattern-defi-specifique'
};

/**
 * Détermine le niveau de la Réponse à l'intervention (RàI) : la note provisoire et la trajectoire de l'élève,
 * devant le seuil minimal de réussite (voir le bloc ci-dessus). Sans tenir compte de la mobilisation A-C.
 * @param {string} da - Numéro de DA
 * @param {number} [ligneSimulee] - 0-100 : ce que donnerait ce seuil s'il était posé dans l'échelle (la sensibilité du réglage)
 * @returns {Object} - Modèle de la Réponse à l'intervention (RàI) avec pattern et descriptif ; `motif` et `noteAffichee` : ce qui le fixe
 */
/**
 * « En attente de données » au suivi d'un élève : ni assiduité CONNUE, ni copie, ni P.
 * Une complétion INCONNUE (`null`, sans pratique assignée) se juge sur les copies elles-mêmes (lot N1b).
 * #1205 (8 nov. 2026) : une seule règle, lue par la carte RàI du profil et par la colonne RàI de la liste —
 * sans elle, la liste disait un niveau là où le profil dit « En attente de données ».
 * Parcours 7 (9 nov. 2026, décision de Cowork dans la ligne de #743, « l'absent total, 0 %, CONNU ») : une
 * assiduité de 0 % est une donnée. Avant, l'élève absent·e à toutes les séances, sans production, tombait
 * « En attente de données » : son Accompagnement n'avait ni ses cartes ni « + Nouvelle intervention ».
 * Seule l'assiduité INCONNUE (`null`) compte maintenant comme absence de donnée.
 * @param {string} da
 * @param {{A:(number|null), C:(number|null), P:number}} indices
 * @returns {boolean}
 */
function aucuneDonneeDeSuivi(da, indices) {
    const completionVide = (indices.C === null)
        ? calculerIndicesNDerniersArtefacts(da, true).nbArtefacts === 0
        : indices.C === 0;
    return indices.A === null && completionVide && indices.P === 0 && !aDesNiveauxAuxCibles(da);   // #1421 : un niveau inscrit à une cible en est une
}

function determinerNiveauRaiPedagogique(da, ligneSimulee) {
    // Récupérer les indices
    const indices = calculerTousLesIndices(da);

    // #1421 (30 déc. 2026) : en « Par standards », les pièces viennent des cibles. Le reste de la fonction ne les connaît pas.
    const configuration = _configurationParStandards();
    if (configuration) return _niveauRaiDesCibles(da, configuration, indices, ligneSimulee);

    // Détecter les défis : l'objet suivi (lot C, 16 déc. 2026), les critères du cours ou les cibles de la pratique.
    const diagnostic = diagnostiquerForcesChallenges(da);

    const indices3Derniers = calculerIndicesNDerniersArtefacts(da, true);

    const copies = _lireLesCopiesDuDepistage().copies.get(da) || { remises: 0, notes: [] };
    const fenetreAnalyse = obtenirNombreProductionsPourPatterns();

    // 🆕 BETA 98.9: Vérifier si données suffisantes avant interprétation
    // Lot 2 (30 oct. 2026) : une copie « non remise » n'est pas une production remise.
    const sansCopie = indices3Derniers.nbArtefacts === 0 || copies.remises === 0;

    // Aucune production → Non-participation (signal prioritaire) : `_seLitEnNonParticipation`.
    if (_seLitEnNonParticipation(da, indices, sansCopie)) {
        return _niveauNonParticipation(fenetreAnalyse, indices.A === 0);
    }

    const ligne = ligneSimulee ?? window.ligneDeReussite();
    const besoin = sansCopie ? _besoinSansCopie() : _besoinDesCopies(indices3Derniers, diagnostic, _bornesDeLaLecture(ligneSimulee));
    const note = noteDuCoursAffichee(da, indices);
    const { niveau, motif } = classerNiveauAuCritere({
        note,
        ligne,
        // Des copies remises sans aucune note chiffrée ne disent aucune difficulté.
        persistante: copies.notes.length > 0 && besoin.pattern === 'Difficulté persistante',
        fondationEnDifficulte: note !== null && note < ligne && _fondationEnDifficulte(da),
        niveauDiagnostic: note === null ? _niveauFixeParLeDiagnostic(da) : null
    });

    const noteAffichee = note !== null;
    if (niveau === 0) {
        return { niveau: 0, motif, noteAffichee, label: 'En attente', ...besoin, description: _descriptionEnAttente(sansCopie, copies), badgeClasse: 'badge-attente', donneesSuffisantes: false, fenetreAnalyse };
    }
    return { niveau, motif, noteAffichee, label: AFFICHAGE_DU_NIVEAU[niveau].label, ...besoin, description: DESCRIPTION_DU_MOTIF[motif], badgeClasse: AFFICHAGE_DU_NIVEAU[niveau].badgeClasse, fenetreAnalyse };
}

/* ===============================
   LA RàI EN « PAR STANDARDS » (#1421, 30 déc. 2026, dépistage lot 3)
   Règle acceptée par Grégoire le 29 déc. 2026 (21 h 37, 22 h 00) ; consigne : plans de travail/CONSIGNE-2026-12-29-lot-3-rai-lit-les-cibles.md.

   La note lue : celle de l'onglet « Cibles » ; en attente, la note provisoire à partir de trois cibles évaluées (toutes, s'il y en
     a moins de trois). La persistance : parmi les derniers niveaux inscrits à une cible (la fenêtre d'analyse, 3 au départ), au moins deux sous le seuil minimal
     de réussite, à deux dates différentes. On lit l'historique, pas le niveau retenu : avec « le meilleur », une baisse récente
     n'y paraîtrait pas.
   Le classement est celui des autres familles (`classerNiveauAuCritere`) ; « cible essentielle en difficulté persistante » y tient
     la place du critère de fondation. Aucune cible cochée « essentielle » : toutes comptent.
   La ligne : le seuil minimal de l'échelle de la pratique (`reperesDeLaRai`) ; un niveau s'y compare par sa valeur.
   Une production évaluée par grille n'y entre pas (S4) : seules les cibles comptent, comme pour la note du cours.
   =============================== */

const CIBLES_POUR_LA_NOTE = 3;
const NIVEAUX_D_UNE_PERSISTANCE = 2;
const NOMBRE_EN_MOTS = { 2: 'deux', 3: 'trois', 4: 'quatre', 5: 'cinq', 6: 'six', 7: 'sept', 8: 'huit', 9: 'neuf', 10: 'dix', 11: 'onze', 12: 'douze' };
const _niveauxDesCiblesParLot = new WeakMap();

function _lectureDesCibles(configuration, da) {
    return window.NoteCibles.lireEleve(configuration, da, _fondsDeLObjetSuivi().inscriptions);
}

/** Les niveaux inscrits de chaque cible, du plus ancien au plus récent. La classe n'est lue qu'une fois par lot de calculs. */
function _niveauxDesCibles(configuration, da) {
    const fonds = _fondsDeLObjetSuivi();
    if (!_niveauxDesCiblesParLot.has(fonds)) {
        const parEleve = new Map();
        window.InscriptionsCibles.niveauxInscrits(fonds.inscriptions, { ensembleId: configuration.ensembleCiblesId, codeSansDonnee: configuration.niveauSansDonnee })
            .forEach((n) => {
                if (!parEleve.has(String(n.da))) parEleve.set(String(n.da), new Map());
                const parCible = parEleve.get(String(n.da));
                parCible.set(n.cibleId, (parCible.get(n.cibleId) || []).concat(n));
            });
        _niveauxDesCiblesParLot.set(fonds, parEleve);
    }
    return _niveauxDesCiblesParLot.get(fonds).get(String(da)) || new Map();
}

/**
 * La note que la RàI lit, arrondie comme l'écran l'arrondit (#1076).
 * @param {Object} note - `NoteCibles.lireEleve(…).note`
 * @returns {{valeur:(number|null), definitive:(number|null), provisoire:boolean, evaluees:number, requises:number, motif:(string|null)}}
 */
function _noteLueAuxCibles(note) {
    const arrondie = (n) => (typeof n === 'number' && isFinite(n) ? arrondirNoteAuDixieme(n) : null);
    const definitive = note.etat === window.NoteCibles.ETATS.NOTE ? arrondie(note.note) : null;
    const p = note.provisoire;
    const requises = Math.min(CIBLES_POUR_LA_NOTE, note.lignes.length);
    const evaluees = p ? p.evaluees : 0;
    const provisoire = definitive === null && !!p && evaluees >= requises;
    return { valeur: provisoire ? arrondie(p.note) : definitive, definitive, provisoire, evaluees, requises,
        motif: note.etat === window.NoteCibles.ETATS.NON_CALCULABLE ? note.motif : null };
}

/** Au moins `concernes` des `regardes` derniers niveaux lisibles passent `test`, à deux dates s'il en faut plus d'un : `{ nombre, lus }` ; sinon null. */
function _parmiLesDerniersNiveaux(niveaux, test, { regardes, concernes }) {
    const derniers = niveaux.slice(-regardes);
    const retenus = derniers.filter((n) => test(n.valeur));
    return retenus.length >= concernes && new Set(retenus.map((n) => n.date)).size >= Math.min(2, concernes) ? { nombre: retenus.length, lus: derniers.length } : null;
}

/** Sous le seuil minimal : la difficulté persistante de la RàI (deux niveaux) et le constat (#1422, son nombre réglé) la lisent ici. */
function _sousLaLigneALaCible(niveaux, ligne, combien) {
    return _parmiLesDerniersNiveaux(niveaux, (valeur) => valeur < ligne, combien);
}

/** Les niveaux inscrits de chaque cible qui ont une valeur dans l'échelle, du plus ancien au plus récent. */
function _niveauxLisiblesParCible(configuration, da, lecture) {
    const { parCode } = lecture.retenue.ordre;
    const niveaux = _niveauxDesCibles(configuration, da);
    const lire = (n) => {
        const lu = parCode && parCode.get(window.NoteCibles.codeNorme(n.niveau));
        const valeur = lu ? valeurNumeriqueDuNiveau(lu.niveau) : null;
        return { code: n.niveau, date: n.date, valeur: typeof valeur === 'number' && isFinite(valeur) ? valeur : null };
    };
    return new Map(lecture.cibles.map((c) => [c.id, (niveaux.get(c.id) || []).map(lire).filter((n) => n.valeur !== null)]));
}

/**
 * #1422 (30 déc. 2026, dépistage lot 4) — ce que les constats lisent des cibles. `null` hors « Par standards ».
 * `sousLeSeuil` est la règle de la difficulté persistante de la RàI, la même fonction ; `auSeuilDeMaitrise`, la même en haut
 * (null sans seuil de maîtrise à l'échelle de la pratique). `nombres` : ceux de Suivi › Dépistage (`Constats.nombresRegles`, #1424).
 * @returns {(Array<{nom:string, niveaux:Array<{code:string, date:string, valeur:number}>, sousLeSeuil:?Object, auSeuilDeMaitrise:?Object}>|null)}
 */
function ciblesPourLesConstats(da, nombres) {
    const configuration = _configurationParStandards();
    if (!configuration) return null;
    const reperes = window.reperesDeLaRai();
    const ligne = window.ligneDeReussite(reperes);
    const lecture = _lectureDesCibles(configuration, da);
    const lisibles = _niveauxLisiblesParCible(configuration, da, lecture);
    const combien = { regardes: nombres.resultatsRegardes, concernes: nombres.resultatsConcernes };
    return lecture.cibles.map((c) => {
        const niveaux = lisibles.get(c.id);
        return { nom: c.etiquette, niveaux, sousLeSeuil: _sousLaLigneALaCible(niveaux, ligne, combien),
            auSeuilDeMaitrise: reperes.maitrise === null ? null : _parmiLesDerniersNiveaux(niveaux, (valeur) => valeur >= reperes.maitrise, combien) };
    });
}

/** Ce que les cibles d'un·e étudiant·e donnent au classement : la note lue, les difficultés persistantes, le besoin. */
function _piecesDesCibles(da, configuration, ligne, maitrise) {
    const lecture = _lectureDesCibles(configuration, da);
    const lisibles = _niveauxLisiblesParCible(configuration, da, lecture);
    const uneEstCochee = lecture.cibles.some((c) => c.essentielle);
    const combien = { regardes: obtenirNombreProductionsPourPatterns(), concernes: NIVEAUX_D_UNE_PERSISTANCE };
    const persistantes = lecture.cibles
        .map((c) => ({ nom: c.etiquette, essentielle: !uneEstCochee || c.essentielle === true, compte: _sousLaLigneALaCible(lisibles.get(c.id), ligne, combien) }))
        .filter((c) => c.compte)
        .sort((a, b) => Number(b.essentielle) - Number(a.essentielle));   // les essentielles d'abord, puis l'ordre de la pratique
    const note = _noteLueAuxCibles(lecture.note);
    return { note, persistantes, uneEstCochee, sansTrace: _niveauxDesCibles(configuration, da).size === 0, besoin: _besoinDesCibles(da, note, persistantes, lecture.note.lignes, ligne, maitrise) };
}

/**
 * Le pattern et la cible en cause. Une difficulté persistante l'emporte ; sinon, la règle des autres familles, avec la note lue et
 * les défis par cible. Une note sous la ligne sans persistance ne se lit jamais « Stable » : elle est « émergente », et la cible la
 * plus basse est nommée même quand l'échelle n'a pas de seuil pour en faire un défi.
 */
function _besoinDesCibles(da, note, persistantes, lignes, ligne, maitrise) {
    if (persistantes.length === 0 && note.valeur === null) return _besoinSansCopie();
    const sousLaLigne = lignes.filter((l) => l.compte === 'retenu' && l.valeur !== null && l.valeur < ligne).sort((a, b) => a.valeur - b.valeur);
    const principal = diagnostiquerForcesChallenges(da).principalDefi;
    const defi = persistantes.length ? persistantes[0].nom
        : ((principal && principal.nom) || (sousLaLigne.length ? sousLaLigne[0].cible.etiquette : null));
    const pattern = persistantes.length ? 'Difficulté persistante'
        : identifierPatternActuel(note.valeur / 100, defi !== null, { bas: 0, maitrise: Math.max(ligne, maitrise === null ? 0 : maitrise) / 100 });
    return { pattern, defi: defi || 'Aucun', defiCriteres: [], patternBadge: BADGE_DU_PATTERN[pattern] || 'badge-pattern-stable', nbArtefacts: lignes.filter((l) => l.compte === 'retenu').length };
}

/** « La rédaction : deux des trois derniers niveaux sous ce seuil » ; tous sous la ligne : « les trois derniers niveaux ». */
function _phraseDesPersistantes(persistantes, seuil) {
    return persistantes.map(({ nom, compte }) => {
        const lus = NOMBRE_EN_MOTS[compte.lus];
        return `${nom} : ${compte.nombre === compte.lus ? 'les ' + lus : NOMBRE_EN_MOTS[compte.nombre] + ' des ' + lus} derniers niveaux sous ${seuil}`;
    }).join(' ; ') + '.';
}

/** « trois cibles évaluées », « une cible évaluée » : ce qu'il faut pour que la note se lise. */
function _ciblesRequises(n) {
    return n === 1 ? 'd’une cible évaluée' : `de ${NOMBRE_EN_MOTS[n]} cibles évaluées`;
}

/** Les textes R3 à R7 et R9 de la consigne (PROPOSÉS à Grégoire). En texte brut : ils nomment des cibles, l'écran les échappe. */
const DESCRIPTION_AUX_CIBLES = {
    'sous-la-ligne-cible': ({ persistantes, uneEstCochee }) => {
        const enCause = persistantes.filter((c) => c.essentielle).map((c) => c.nom);
        const plusieurs = enCause.length > 1;
        const adjectif = uneEstCochee ? (plusieurs ? ' essentielles' : ' essentielle') : '';
        return `Note du cours à ce jour sous le seuil minimal de réussite, avec une difficulté persistante sur ${plusieurs ? 'des cibles' : 'une cible'}${adjectif} : ${enCause.join(', ')}.`;
    },
    'sous-la-ligne': ({ persistantes }) => DESCRIPTION_DU_MOTIF['sous-la-ligne'] + (persistantes.length ? ' ' + _phraseDesPersistantes(persistantes, 'ce seuil') : ''),
    'persistante': ({ persistantes }) => `Note du cours à ce jour au seuil minimal de réussite ou au-dessus. ${_phraseDesPersistantes(persistantes, 'ce seuil')}`,
    'persistante-avant-la-note': ({ note, persistantes }) =>
        `${_phraseDesPersistantes(persistantes, 'le seuil minimal de réussite')} ${note.motif || `La note se lit à partir ${_ciblesRequises(note.requises)}.`}`,
    'en-attente': ({ note, sansTrace }) => note.motif
        || (sansTrace ? 'Aucun niveau inscrit aux cibles.' : `La RàI lit la note à partir ${_ciblesRequises(note.requises)} : ${note.evaluees} sur ${note.requises}.`)
};

function _niveauRaiDesCibles(da, configuration, indices, ligneSimulee) {
    const reperes = window.reperesDeLaRai();
    const ligne = ligneSimulee ?? window.ligneDeReussite(reperes);
    const pieces = _piecesDesCibles(da, configuration, ligne, reperes.maitrise);
    const fenetreAnalyse = obtenirNombreProductionsPourPatterns();
    const { note, persistantes, sansTrace, besoin } = pieces;

    // Ni production évaluée ni niveau inscrit (R8) : le signal des autres familles, à la même garde.
    const copies = _lireLesCopiesDuDepistage().copies.get(da) || { remises: 0 };
    if (_seLitEnNonParticipation(da, indices, sansTrace && copies.remises === 0)) {
        return { ..._niveauNonParticipation(fenetreAnalyse, indices.A === 0), enCibles: true, sansTrace, description: indices.A === 0
            ? 'Absent·e à toutes les séances passées, aucune production remise et aucun niveau inscrit aux cibles.'
            : 'Présent·e en classe, mais aucune production remise et aucun niveau inscrit aux cibles.' };
    }

    const lu = classerNiveauAuCritere({
        note: note.valeur,
        ligne,
        persistante: persistantes.length > 0,
        fondationEnDifficulte: persistantes.some((c) => c.essentielle),
        niveauDiagnostic: note.valeur === null ? _niveauFixeParLeDiagnostic(da) : null
    });
    const motif = lu.motif === 'sous-la-ligne-fondation' ? 'sous-la-ligne-cible' : lu.motif;
    const affichage = AFFICHAGE_DU_NIVEAU[lu.niveau] || { label: 'En attente', badgeClasse: 'badge-attente', donneesSuffisantes: false };
    return { niveau: lu.niveau, motif, noteAffichee: note.valeur !== null, ...affichage, ...besoin, description: DESCRIPTION_AUX_CIBLES[motif] ? DESCRIPTION_AUX_CIBLES[motif](pieces) : DESCRIPTION_DU_MOTIF[motif],
        enCibles: true, sansTrace, noteProvisoire: note.provisoire, fenetreAnalyse };
}

/** La cible d'intervention, au palier de la carte (#744) : la cible en cause, nommée. */
function _cibleDInterventionAuxCibles(carte) {
    const couleur = { 1: '#28a745', 2: '#ffc107', 3: '#dc3545' }[carte.niveau] || '#8aa4b0';
    if (carte.niveau === 0) return { cible: 'En attente', pattern: 'Données insuffisantes', niveau: 0, couleur };
    if (carte.motif === 'diagnostic') return { cible: 'Signalement diagnostique', pattern: carte.pattern, niveau: carte.niveau, couleur };
    return { cible: carte.defi === 'Aucun' ? carte.pattern : `${carte.pattern} — ${carte.defi}`, pattern: carte.pattern, niveau: carte.niveau, couleur };
}

/* ===============================
   LA RÉPONSE DU GROUPE — décisions de Grégoire, 30 et 31 oct. 2026
   Consigne : plans de travail/CONSIGNE-LOT-2026-10-30-reponse-du-groupe.md.
   Une lecture de la répartition, activée par l'enseignant·e : elle ne change le niveau de personne.
   =============================== */

/**
 * La répartition, sans lecture du stockage. Décision de Grégoire du 31 oct. 2026 : la part se calcule sur les étudiant·es
 * dont la note du cours s'affiche, plus « Non-participation ». Sans note, personne ne peut être au niveau 1 : compter les
 * seuls signaux abaisserait la part au niveau 1. Les autres, signal ou non, restent en attente, hors des pourcentages.
 * @param {Array<{niveau:(0|1|2|3), motif:string, noteAffichee:boolean}>} lectures
 * @returns {{comptes:Object, classes:number, enAttente:number, signauxSansNote:Object, parts:Object, aUneNote:boolean}} `parts` : 0-100, non arrondies
 */
function repartitionDuGroupe(lectures) {
    const comptes = { 1: 0, 2: 0, 3: 0 };
    const signauxSansNote = { 2: 0, 3: 0 };
    lectures.forEach((l) => {
        if (l.noteAffichee || l.motif === 'non-participation') comptes[l.niveau]++;
        else if (l.niveau) signauxSansNote[l.niveau]++;
    });
    const classes = comptes[1] + comptes[2] + comptes[3];
    const part = (n) => (classes ? n / classes * 100 : 0);
    return {
        comptes,
        classes,
        enAttente: lectures.length - classes,
        signauxSansNote,
        parts: { 1: part(comptes[1]), 2: part(comptes[2]), 3: part(comptes[3]) },
        // Sans note affichée, personne ne peut être au niveau 1 : la part au niveau 1 ne dirait rien du groupe.
        aUneNote: lectures.some((l) => l.noteAffichee)
    };
}

/**
 * Les étudiant·es hors des pourcentages : une phrase, dans la carte de l'Aperçu et dans le réglage. Texte validé par Grégoire,
 * 31 oct. 2026. Elle compte aussi les signalé·es sans note : « en attente » reste réservé à l'étiquette de la barre RàI.
 */
function phraseHorsDesPourcentages(n) {
    return n > 1
        ? `Hors des pourcentages : ${n} étudiant·es dont la note du cours ne s'affiche pas encore.`
        : 'Hors des pourcentages : 1 étudiant·e dont la note du cours ne s\'affiche pas encore.';
}

/** Pourquoi aucune échelle n'est lue (`reperesPerformance().raison`) : le seuil est alors la note de passage. */
const ORIGINE_SANS_ECHELLE_LUE = {
    'echelles-divergentes': 'la note de passage (tes productions n\'ont pas d\'échelle unique)',
    'aucune-copie': 'la note de passage (aucune échelle de tes productions ne le fixe encore)',
    'sans-pratique': 'la note de passage (aucune échelle de tes productions ne le fixe encore)'
};

/**
 * La ligne d'en-tête du réglage, après le geste « Voir ». Sans repère, le seuil est la note de passage (`ligneDeReussite`) :
 * dire qu'il vient de l'échelle serait faux. Textes validés par Grégoire, 31 oct. 2026 : quatre cas.
 * @param {{effectif:number, ligne:number, ligneVientDuRepere:boolean, raisonSansEchelle:(string|null)}} r - `ceQueTesSeuilsDonnent()`
 */
function phraseDuSeuilDuGroupe(r) {
    const groupe = `${r.effectif} ${window.pluriel(r.effectif, 'étudiant·e', 'étudiant·es')} dans ce groupe.`;
    // ↻ 19 nov. 2026 (noms des seuils, décision de Grégoire) : le « repère « Suffisant à partir de » » s'appelle désormais
    // le seuil minimal de réussite, le mot même de la phrase ; il suffit de dire d'où il vient.
    const origine = r.ligneVientDuRepere
        ? 'celui de ton échelle'
        : (ORIGINE_SANS_ECHELLE_LUE[r.raisonSansEchelle] || 'la note de passage (ton échelle n\'a pas de seuil minimal de réussite)');
    return `${groupe} Seuil minimal de réussite\u00a0: ${formaterPourcentage(r.ligne)}, ${origine}.`;
}

/**
 * Ce que le seuil posé donne sur le groupe à l'écran : la répartition, d'où viennent les niveaux 2 et 3, et ce que
 * donnerait le seuil à 5 points au-dessus et au-dessous. Rien n'y propose un seuil. Les exclus par statut n'y entrent pas (#745).
 */
function ceQueTesSeuilsDonnent() {
    const etudiants = obtenirEtudiantsCoursActif().filter((e) => !estEtudiantExclu(e));
    const reperes = window.reperesDeLaRai();
    const ligne = window.ligneDeReussite(reperes);
    if (typeof demarrerCacheLecture === 'function') demarrerCacheLecture();
    try {
        const lectures = etudiants.map((e) => determinerNiveauRaiPedagogique(e.da));
        const sources = { 2: {}, 3: {} };
        lectures.filter((l) => l.niveau >= 2).forEach((l) => {
            sources[l.niveau][l.motif] = (sources[l.niveau][l.motif] || 0) + 1;
        });
        const signales = (seuil) => etudiants.filter((e) => determinerNiveauRaiPedagogique(e.da, seuil).niveau >= 2).length;
        const signalesAuSeuil = lectures.filter((l) => l.niveau >= 2).length;
        const haut = Math.min(100, ligne + 5);
        const bas = Math.max(0, ligne - 5);
        return {
            ...repartitionDuGroupe(lectures),
            effectif: etudiants.length,
            ligne,
            ligneVientDuRepere: reperes.suffisance !== null,
            raisonSansEchelle: reperes.raison,
            sources,
            sensibilite: {
                haut: { seuil: haut, dePlus: signales(haut) - signalesAuSeuil },
                bas: { seuil: bas, deMoins: signalesAuSeuil - signales(bas) }
            }
        };
    } finally {
        if (typeof terminerCacheLecture === 'function') terminerCacheLecture();
    }
}

/** Les bornes de l'échelle ; ou, pour la sensibilité du réglage, le seuil simulé à la place du repère de suffisance. */
function _bornesDeLaLecture(ligneSimulee) {
    const bornes = window.bornesDepistage();
    return typeof ligneSimulee === 'number' ? { ...bornes, bas: ligneSimulee / 100 } : bornes;
}

/**
 * Aucune production → Non-participation (signal prioritaire, niveau 3).
 * #731 — seulement si le groupe permet de le juger : un travail dû ET une copie évaluée (règle de Grégoire, 5 sept.
 * 2026). Sinon « En attente », ou le niveau d'un signalement.
 * Décision de Grégoire du 9 nov. 2026 (13 h 44) : il suffit d'au moins une séance passée connue (une assiduité CONNUE,
 * #743) ; l'absent·e à toutes les séances passées en fait partie (avant : « présent·e », A > 0). Avant la première
 * séance (assiduité inconnue, `null`), rien ne change : « En attente ». Une personne hors des calculs du groupe
 * (inactivité, décrochage, abandon : `estEtudiantExclu`) absente partout reste hors des signaux, comme avant : sans
 * cette garde, elle passait au niveau 3 dans Suivi › Liste (mesuré le 9 nov.).
 */
function _seLitEnNonParticipation(da, indices, sansCopie) {
    if (!sansCopie || typeof indices.A !== 'number') return false;
    if (indices.A === 0 && _estHorsDesCalculsDuGroupe(da)) return false;
    return depistagePeutJugerLaNonParticipation().possible;
}

/**
 * La fiche de la personne, dans le groupe-cours actif, la met-elle hors des calculs du groupe (`estEtudiantExclu`) ?
 * Sans suite (relecture du 9 nov.) : seules les fiches du groupe-cours actif sont lues. `calculerEtStockerPatternsGroupe`
 * (profil-etudiant-actions.js) parcourt tout le trimestre : une personne exclue d'un autre groupe, à 0 %, y serait lue en
 * non-participation, dans un cache qui n'est lu qu'en repli d'erreur.
 */
function _estHorsDesCalculsDuGroupe(da) {
    if (typeof obtenirEtudiantsCoursActif !== 'function' || typeof estEtudiantExclu !== 'function') return false;
    const fiche = (obtenirEtudiantsCoursActif() || []).find(e => e && e.da === da);
    return !!fiche && estEtudiantExclu(fiche);
}

// 9 nov. 2026 (validé par Grégoire, deux phrases) : la carte dit ce qui est vrai pour cette personne-là — présente au
// moins une fois, ou absente à toutes les séances passées (A = 0, lue en non-participation depuis la retouche de 13 h 44).
function _niveauNonParticipation(fenetreAnalyse, absentePartout) {
    return {
        niveau: 3,
        motif: 'non-participation',
        noteAffichee: false,
        label: 'Non-participation',
        pattern: 'Non-participation',
        defi: 'Aucun',
        description: absentePartout
            // #1088 (validé par Grégoire le 22 déc. 2026) : on décrit, on ne conseille pas.
            ? 'Absent·e à toutes les séances passées, et aucune production remise.'
            : 'Présent·e en classe, mais aucune production remise.',
        badgeClasse: 'badge-rai-3',
        patternBadge: 'badge-pattern-difficulte-persistante',
        donneesSuffisantes: false,
        nbArtefacts: 0,
        fenetreAnalyse
    };
}

function _besoinSansCopie() {
    return { pattern: 'Données insuffisantes', defi: 'Aucun', patternBadge: 'badge-attente', nbArtefacts: 0 };
}

/** Le pattern nomme le besoin, sur les N derniers artefacts. */
function _besoinDesCopies(indices3Derniers, diagnostic, bornes) {
    const pattern = identifierPatternActuel(indices3Derniers.performance, diagnostic.principalDefi !== null, bornes);
    return {
        pattern,
        defi: diagnostic.principalDefi?.nom || 'Aucun',
        // #1259, lot B : quand le défi principal est un objectif, les critères qui l'ont nourri (nom, niveau), pour la carte RàI.
        defiCriteres: (diagnostic.principalDefi && diagnostic.principalDefi.objectif && Array.isArray(diagnostic.principalDefi.criteres)) ? diagnostic.principalDefi.criteres : [],
        patternBadge: BADGE_DU_PATTERN[pattern] || 'badge-pattern-stable',
        nbArtefacts: indices3Derniers.nbArtefacts
    };
}

/**
 * #1419 (30 déc. 2026, supposition S1) : au moins un niveau inscrit aux cibles de la pratique « Par standards » du groupe, par
 * une production, une observation ou une conversation. L'élève a laissé une trace : il ne se lit pas en « Non-participation ».
 * Trois lecteurs : la carte RàI (`_niveauRaiDesCibles`), `aucuneDonneeDeSuivi` et l'alerte nommée de l'Aperçu (tableau-bord-apercu.js).
 */
function aDesNiveauxAuxCibles(da) {
    return !!(window.ProfilCibles && window.ProfilCibles.niveauInscrit(da));
}

function _descriptionEnAttente(sansCopie, copies) {
    if (sansCopie) return 'Aucune production évaluée. L\'interprétation sera disponible après la première évaluation.';
    return copies.notes.length ? DESCRIPTION_DU_MOTIF['en-attente'] : 'Aucune note à comparer pour l\'instant.';
}

/**
 * Détermine l'alerte contextuelle basée UNIQUEMENT sur A et C
 * (sans tenir compte de la performance P). La règle : `qualifierContexteApprentissage`.
 * @param {string} da - Numéro de DA
 * @returns {Object} - Alerte contextuelle avec niveau d'engagement
 */
function determinerAlerteContextuelle(da) {
    // Récupérer les indices de mobilisation
    const indices = calculerTousLesIndices(da);
    // #743 (lot D, 19 sept. 2026) : une assiduité INCONNUE reste `null` — `null / 100` vaudrait 0.
    const assiduiteInconnue = indices.A === null || indices.A === undefined;
    const A = assiduiteInconnue ? null : indices.A / 100; // décimal 0-1, ou null
    // Lot N1b (21 sept. 2026) : une complétion INCONNUE (`null`, sans pratique assignée) reste `null` —
    // `null / 100` vaut 0, et tout le groupe se lisait « Fragile » sur un zéro qui n'existe pas.
    const completionInconnue = indices.C === null || indices.C === undefined;
    const C = completionInconnue ? null : indices.C / 100; // décimal 0-1, ou null
    const texteA = assiduiteInconnue ? '—' : formaterPourcentage(A * 100, 0);

    // Lot N1b — SANS COMPLÉTION, LE CONTEXTE NE SE QUALIFIE PAS (même forme que l'assiduité inconnue,
    // #743) : un tiret à la place du palier. La phrase est celle du diagnostic du profil — aucun mot neuf.
    if (completionInconnue) {
        return {
            niveau: 'inconnu',
            label: '—',
            description: '',
            badgeClasse: 'badge-attente',
            A: texteA,
            C: '—',
            ceQuiManque: (typeof window._diagnostiquerNoteNonCalculable === 'function') ? window._diagnostiquerNoteNonCalculable() : '',
            donneesSuffisantes: false
        };
    }

    // 🆕 BETA 96.1: Vérifier si données suffisantes pour C
    const indices3Derniers = calculerIndicesNDerniersArtefacts(da, true);
    const cEstCalculable = indices3Derniers.nbArtefacts > 0 || C > 0;

    // 🆕 BETA 96.1: Si C n'est pas calculable, retourner un état "en attente"
    // #1083 (6.37, 1.300 ; validé par Grégoire le 24 déc. 2026) — LA RÈGLE DU GROUPE, LUE ICI AUSSI. « En attente »
    // ne tient que tant que le groupe ne permet pas de juger (aucun travail dû, ou aucune copie du groupe évaluée :
    // `depistagePeutJugerLaNonParticipation`, la règle de la barre RàI et de la carte RàI). Ensuite, l'élève qui n'a
    // rien remis est qualifié·e avec sa complétion de 0 % : avant, sa carte disait « En attente des premières
    // remises » à côté d'une carte RàI qui disait « Non-participation ».
    if (!cEstCalculable && !depistagePeutJugerLaNonParticipation().possible) {
        return {
            niveau: 'attente',
            label: 'En attente',
            description: 'Données insuffisantes pour évaluer le contexte. En attente des premières remises.',
            badgeClasse: 'badge-attente',
            A: texteA,
            C: 'En attente',
            ceQuiManque: 'L\'interprétation du contexte d\'apprentissage sera disponible après les premières remises.',
            donneesSuffisantes: false
        };
    }

    // #743 (lot D) — SANS ASSIDUITÉ, LE CONTEXTE NE SE QUALIFIE PAS. Les quatre paliers sont une
    // conjonction sur A ET C : avec un A inconnu, « Très favorable » (l'ancien A = 100 %) était une donnée
    // qui n'existe pas. Un tiret à la place du palier ; C, lui, se lit. La phrase sous le tiret est
    // de Grégoire (validée le 19 sept. 2026, « s'affichera ») : rangée dans `ceQuiManque`, le ton
    // gris de la carte — `description` s'y dessine en couleur d'alerte, et ceci n'en est pas une.
    if (assiduiteInconnue) {
        return {
            niveau: 'inconnu',
            label: '—',
            description: '',
            badgeClasse: 'badge-attente',
            A: texteA,
            C: formaterPourcentage(C * 100, 0),
            ceQuiManque: 'L\'assiduité n\'est pas encore connue : le contexte s\'affichera dès qu\'une séance sera saisie pour cet·te étudiant·e.',
            donneesSuffisantes: false
        };
    }

    // #821 lot A (10 sept. 2026) — LA RÈGLE N'EST PLUS ICI. Les quatre paliers
    // par conjonction sur A et C (bornes 85 / 75 / 65) vivent dans
    // `contexte-qualification.js`, à côté des trois autres mécanismes qui
    // qualifient un contexte — pour qu'on puisse les comparer. Cette fonction
    // lit les indices, décide si C est calculable, puis délègue.
    // Retiré au passage : un appel à `interpreterMobilisation(A, C)` dont le
    // résultat n'était lu nulle part.
    return qualifierContexteApprentissage(A, C);
}

/**
 * Le libellé lisible d'un niveau SOLO configuré sur un critère de grille.
 *
 * ⮕ POURQUOI UN HELPER PLUTÔT QUE LA CORRESPONDANCE ÉCRITE DEUX FOIS. La même
 * table vivait inline dans `interventions.js` (badge du sélecteur de critères
 * ciblés). Deux écritures d'une seule table, c'est deux endroits à changer le
 * jour où un niveau s'ajoute — et un des deux qu'on oublie.
 *
 * ⚠ NE PAS CONFONDRE avec le `niveauSOLO` d'un NIVEAU D'ÉCHELLE (`js/echelles.js`),
 * qui porte le même vocabulaire sur un autre objet. Ici : l'étiquette d'un
 * CRITÈRE, saisie dans l'éditeur de grilles.
 *
 * @param {string} niveauSOLO - Étiquette configurée du critère
 * @returns {string} Libellé lisible
 */
function libelleNiveauSOLO(niveauSOLO) {
    // Même défaut que `calculerIPB`, `typeCritereSelonSOLO` et l'éditeur de
    // grilles : un critère sans étiquette est une fondation.
    // Lot 4, volet B (4 sept. 2026) : « Aucun » n'a PAS de libellé — ce critère ne
    // nourrit pas la lecture SOLO, et un badge « multistructurel » mentirait. Les
    // lecteurs sautent un libellé vide (badge, parenthèse du défi).
    if (niveauSOLO === 'aucun') return '';
    if (niveauSOLO === 'relationnel') return 'relationnel';
    if (niveauSOLO === 'abstrait_etendu') return 'abstrait étendu';
    return 'multistructurel';
}

/**
 * Le nom d'un défi, suivi de son étiquette SOLO entre parenthèses — sauf quand le
 * critère n'en a pas (« Aucun », lot 4) : alors le nom seul, pas « Langue () ».
 * @param {{nom: string, niveauSOLO: string}} defi
 * @returns {string}
 */
function nommerDefiAvecSOLO(defi) {
    // #1117 (19 oct. 2026) : observation SOLO désactivée, le nom seul — l'étiquette du critère
    // suit le réglage, comme son menu dans l'éditeur de grilles.
    const soloActive = typeof obtenirPreference !== 'function' || obtenirPreference('afficherDescriptionsSOLO') !== false;
    // Lot C (16 déc. 2026) : une cible de « Par standards » n'a pas de niveau SOLO (`null`) — le nom seul.
    const libelle = (soloActive && defi && defi.niveauSOLO !== null) ? libelleNiveauSOLO(defi.niveauSOLO) : '';
    return libelle ? defi.nom + ' (' + libelle + ')' : String((defi && defi.nom) || '');
}

/**
 * Ce que le dépistage OBSERVE chez un élève, et à quelle intensité.
 *
 * ⚠⚠ #552 · #535 · #537 (27 août 2026) — CE QUI VIVAIT ICI ÉTAIT LE CONTEXTE
 * DE GRÉGOIRE, ÉCRIT DANS LE CODE.
 *
 * Quatre résolveurs (`_resoudreCibleDifficultePersistante`, `...Emergente`,
 * `...DefiSpecifique`, `...Stable`) branchaient sur le NOM du critère en défi
 * — « Structure », « Rigueur », « Plausibilité », « Nuance », « Français » —
 * croisé avec `I`, la moyenne de l'élève au critère de langue, comparée aux
 * seuils 17 / 18 / 20 / 21 / 25 / 27. Ils rendaient un vocabulaire
 * d'intervention (« CAF », « Dépistage SA », « Remédiation en X », « Pratique
 * guidée en X ») et une intensité RàI 1/2/3.
 *
 * ⮕ TROIS DÉFAUTS SUPERPOSÉS, mesurés le 27 août :
 *   1. `I` conditionnait les branches de TOUS les critères, pas seulement
 *      celles du français. Trois élèves de performance identique, tous en défi
 *      sur le même critère, recevaient trois cibles différentes selon leur
 *      seule note de langue — et la difficulté des deux derniers n'était même
 *      plus nommée.
 *   2. Les seuils étaient des NOTES BRUTES SUR 30 (17/30 = seuil d'échec)
 *      comparées à un POURCENTAGE 0-100 (`scoresFrancais.push(score * 100)`).
 *      Même patron que la correction 1.102. Sur une pondération de 20, la bande
 *      `I >= 21 && I <= 27` ne pouvait plus jamais correspondre à une note réelle.
 *   3. Le vocabulaire d'intervention était celui de son réseau. Un enseignant
 *      qui n'a pas de CAF recevait une prescription qui ne le concerne pas.
 *
 * ⮕ CE QUI LES REMPLACE, et pourquoi ce n'est pas un autre arbitraire :
 *   · L'INTENSITÉ vient de la carte RàI (`determinerNiveauRaiPedagogique`),
 *     et d'elle SEULE — #744, lot C du cadrage du 16 sept. 2026, règle tranchée
 *     par Grégoire. Jusqu'au 17 sept. elle venait du suivi des fondations
 *     (`suivi.niveauRaI`) : deux paliers pour un même élève, selon l'écran.
 *   · LA PERSISTANCE vient de `diagnostiquerSuiviApprentissage` — le croisement
 *     IPB × direction, qui compte les artefacts consécutifs sous le seuil de
 *     défi CONFIGURÉ et lit une tendance. Aucun nom de critère, aucun seuil
 *     écrit ici. Elle NOMME la cible ; elle ne rend plus de palier.
 *   · LA CAUSE est NOMMÉE, pas prescrite : le critère en défi — dont le nom
 *     vient de la grille de l'utilisateur — et son niveau SOLO configuré.
 *     « L'app fournit les données ; l'enseignant prend les décisions »
 *     (`depistage-rai`). C'est le geste de #550 et du lot 3 de #542 : nommer
 *     plutôt que deviner.
 *
 * ⚠ CE QUI RESTE À TRAITER, et qu'il ne faut pas croire réglé :
 *   · Le seuil de défi (`obtenirSeuil('defiSpecifique')`) a un défaut à 0,70 et
 *     des replis en dur qui divergent selon les fichiers (0,70 ici et dans
 *     `interventions.js`, 0,75 dans `sections-affichage.js` et
 *     `pratique-pan-standards.js`). C'est le point de convergence du §6 de la
 *     consigne #552/#537/#535.
 *   · #554 (11 oct. 2026) : la branche « Décrochage » reçoit le statut de la
 *     fiche (Cadre › Trimestre, `trimestre-v2-etudiants.js`). Rien ne change à
 *     l'écran aujourd'hui : le seul appelant vivant (`tableau-bord-apercu.js`)
 *     écarte déjà les élèves exclus (`estEtudiantExclu`) et ne lit que `.pattern`.
 *
 * @param {string} da - Le DA de l'élève
 * @returns {Object} { cible, pattern, niveau, couleur }
 */
function _cibleSansCopie(carte) {
    // Lot 3 des seuils : un signalement diagnostique peut fixer le niveau avant toute autre copie.
    if (carte.pattern === 'Données insuffisantes' && carte.niveau > 0) {
        return { cible: 'Signalement diagnostique', pattern: carte.pattern, niveau: carte.niveau, couleur: '#8aa4b0' };
    }
    // #731 — même garde que la carte RàI : sans travail dû ou sans copie évaluée dans le groupe,
    // « En attente » (niveau 0), pas un palier inventé.
    if (!depistagePeutJugerLaNonParticipation().possible) {
        return { cible: 'En attente', pattern: 'Données insuffisantes', niveau: 0, couleur: '#8aa4b0' };
    }
    // #744 : la carte RàI décide (décision du 9 nov. 2026 : une assiduité connue, 0 % compris, hors des personnes
    // hors du groupe) ; la cible ne recopie plus sa règle.
    return carte.motif === 'non-participation' ? { cible: 'Non-participation', pattern: 'Non-participation', niveau: 3, couleur: '#dc3545' } : null;
}

/**
 * L'enseignant·e a-t-il posé le statut « décrochage » dans la fiche de la personne, au groupe-cours actif (#554) ?
 * Une seule règle, lue par la cible d'intervention et par la carte RàI du profil, qui la nomme (#1084, 7.19).
 * @param {string} da
 * @returns {boolean}
 */
function eleveEnDecrochage(da) {
    if (typeof obtenirEtudiantsCoursActif !== 'function') return false;
    const fiche = obtenirEtudiantsCoursActif().find(e => e.da === da);
    return !!fiche && fiche.statut === 'décrochage';
}

/** Rien à lire : aucune production remise ; en « Par standards », aucun niveau inscrit aux cibles. */
function _rienARegarder(da, carte, indices3Derniers) {
    if (carte.enCibles) return carte.sansTrace;
    return indices3Derniers.nbArtefacts === 0 || !(_lireLesCopiesDuDepistage().copies.get(da) || { remises: 0 }).remises;
}

function determinerCibleIntervention(da) {
    const indices = calculerTousLesIndices(da);
    const diagnostic = diagnostiquerForcesChallenges(da);   // l'objet suivi (lot C, 16 déc. 2026)
    const indices3Derniers = calculerIndicesNDerniersArtefacts(da, true);

    // #744 — LE PALIER EST CELUI DE LA CARTE RàI, dans toutes les sorties ci-dessous.
    const carte = determinerNiveauRaiPedagogique(da);

    // Élève présent, aucune production remise : il n'y a rien à mesurer, et
    // c'est en soi le signal le plus fort. Conséquence logique, pas seuil.
    if (_rienARegarder(da, carte, indices3Derniers)) {
        const sansCopie = _cibleSansCopie(carte);
        if (sansCopie) return sansCopie;
    }

    // Le pattern de la carte, comme son palier : sans copie, « Données insuffisantes », et non le pattern d'une performance à 0.
    const M = carte.pattern;

    // La mobilisation prime sur le dépistage : un élève décroché ne se lit pas
    // dans ses critères. #554 : le statut vient de la fiche du groupe-cours actif.
    const interpMobilisation = interpreterMobilisation(indices.A / 100, indices.C / 100, eleveEnDecrochage(da));
    if (interpMobilisation.code === 'decrochage') {
        return { cible: 'Décrochage', pattern: M, niveau: 3, couleur: '#9e9e9e' };
    }
    if (carte.enCibles) return _cibleDInterventionAuxCibles(carte);   // #1421 : la cible en cause, pas le suivi des fondations

    const suivi = (typeof diagnostiquerSuiviApprentissage === 'function')
        ? diagnostiquerSuiviApprentissage(da)
        : null;

    const palierCarte = carte.niveau;

    // ⮕ SANS SUIVI, ON NOMME LA CAUSE — on n'invente pas une persistance.
    // `diagnostiquerSuiviApprentissage` rend `null` quand aucune grille de
    // référence n'est utilisable ou qu'aucune évaluation n'est comparable.
    // Le palier, lui, ne dépend plus du suivi : la carte le donne (#744).
    // ⚠ Conséquence nommée : un élève sans assiduité connue (aucune séance passée, `null`) et sans copie passe
    // par ici ; la carte le dit « En attente » (niveau 0), et la barre des patterns du groupe l'écarte comme la
    // barre RàI (#731). Depuis le 9 nov. 2026, l'absent·e à toutes les séances (A = 0) est en non-participation.
    if (!suivi) {
        return {
            cible: 'Persistance non calculable — aucun suivi des fondations disponible',
            pattern: M,
            niveau: palierCarte,
            couleur: '#8aa4b0'
        };
    }

    // ⮕ CE QUI N'EST PLUS MÊLÉ ICI : le contexte de mobilisation. Il avait sa
    // branche de repli (« Risque de démotivation », niveau 2, sur `fragile` ou
    // `critique`), qui mêlait une lecture d'ENGAGEMENT à une intensité
    // PÉDAGOGIQUE. Le skill `depistage-rai` les tient séparés, et l'écran aussi :
    // `determinerAlerteContextuelle` a sa propre carte.
    // 1.279 (décision de Grégoire, 16 déc. 2026) : quand l'IPB a compté une série, la cible nomme LE CRITÈRE DE CETTE
    // SÉRIE, pas le premier défi de « Forces et défis » (les deux divergeaient : « Difficulté constante — Français écrit »
    // pour une série de Nuance). Sans série (IPB 0), rien ne change : le premier défi, s'il y en a un.
    // Son étiquette SOLO est celle que « Forces et défis » lui donne (même objet suivi) ; le nom seul si l'objet suivi
    // ne le connaît pas.
    let defi = diagnostic.principalDefi;
    if (suivi.critereBloque) {
        // #1259 : la série peut être celle d'un objectif ; sa clé suivie est alors celle de l'objet suivi.
        const cleBloque = suivi.cleBloquee;   // `calculerIPB` la donne avec le nom
        const connu = [].concat(diagnostic.defis || [], diagnostic.progression || [], diagnostic.forces || [], diagnostic.sansRepere || [])
            .find((c) => c && c.cle === cleBloque);
        defi = connu || { nom: suivi.critereBloque, niveauSOLO: null };
    }
    const cible = defi
        ? suivi.diagnostic + ' — ' + nommerDefiAvecSOLO(defi)
        : suivi.diagnostic;

    return { cible: cible, pattern: M, niveau: palierCarte, couleur: suivi.couleur };
}

// Exporter vers window (décision étape 1 b — convention systématique).
// Le compte est retiré : il disait 14 et le module en exporte davantage depuis
// #552 — un chiffre juste sous un mauvais libellé est un chiffre faux.
window.obtenirEchelleResolue = obtenirEchelleResolue;
window.obtenirEchelleCommuneDesEvaluations = obtenirEchelleCommuneDesEvaluations;
window.obtenirTableConversionNiveaux = obtenirTableConversionNiveaux;
// #575 — l'ordre des niveaux, dérivé de l'échelle. Consommées par
// `liste-evaluations.js` (tri de la colonne « Niveau ») et
// `evaluation-retroaction.js` (bilan : libellés, défis, progrès).
window.niveauxOrdonnesDeLEchelle = niveauxOrdonnesDeLEchelle;
window.ordonnerNiveauxParPlage = ordonnerNiveauxParPlage;
window.niveauDuCodeDansEchelle = niveauDuCodeDansEchelle;
window.echellesComparables = echellesComparables;
window.zoneDuNiveau = zoneDuNiveau;                                           // #555 lot 2
window._diagnostiquerResolutionEchelles = _diagnostiquerResolutionEchelles;   // diagnostic console (audit du 28 août)
// #555 lot 2 (b) — la règle nue, pour qui tient déjà son échelle plutôt qu'un
// identifiant : l'aperçu de l'éditeur (`echelles.js`), sur une échelle en cours
// de saisie que `obtenirEchelleResolue` ne peut pas résoudre.
window.zoneDuCodeDansNiveaux = zoneDuCodeDansNiveaux;
window.convertirNiveauEnScore = convertirNiveauEnScore;
// #752 — consommées par `graphiques-progression.js` (courbes par critère du profil,
// trajectoires par habileté) : la même conversion que le dépistage, par évaluation.
window.tableConversionPourEvaluation = tableConversionPourEvaluation;
window.scoreCritereEvaluation = scoreCritereEvaluation;
window.trouverCritereDepistage = trouverCritereDepistage;   // #740 — l'appariement partagé des lecteurs
// #542 A3 — consommée par `profil-etudiant-sections-affichage.js` (carte RàI).
window.diagnostiquerConversionNiveaux = diagnostiquerConversionNiveaux;
window.calculerMoyennesCriteres = calculerMoyennesCriteres;
window.objectifsSuivisDuCours = objectifsSuivisDuCours;                               // #1259, lot B : les objectifs qu'une intervention peut cibler
window.lireMoyennesSuivies = lireMoyennesSuivies;                                   // #1259 : les moyennes, avec le libellé des objectifs
window.correspondanceObjectifsDesCriteres = correspondanceObjectifsDesCriteres;   // #1259 : la correspondance du trimestre, lue une fois par lot
window.calculerIPB = calculerIPB;
window.serieDuCritereIPB = serieDuCritereIPB;
window.diagnostiquerSuiviApprentissage = diagnostiquerSuiviApprentissage;
window.diagnostiquerForcesChallenges = diagnostiquerForcesChallenges;
window.lireNiveauxDesCibles = lireNiveauxDesCibles;   // #1420 : « Évolution » en « Par standards »
window.lireObjetSuivi = lireObjetSuivi;   // lot C (16 déc. 2026) : l'onglet Forces et défis du profil
window.calculerIndicesNDerniersArtefacts = calculerIndicesNDerniersArtefacts;
window.calculerProgressionEleve = calculerProgressionEleve;
window.identifierDefiSpecifique = identifierDefiSpecifique;
window.identifierPatternActuel = identifierPatternActuel;
window.determinerNiveauRaiPedagogique = determinerNiveauRaiPedagogique;
window.ciblesPourLesConstats = ciblesPourLesConstats;   // #1422
window.aucuneDonneeDeSuivi = aucuneDonneeDeSuivi;
window.classerNiveauAuCritere = classerNiveauAuCritere;         // lot 3 des seuils : la règle nue
window.repartitionDuGroupe = repartitionDuGroupe;               // la carte « La réponse du groupe »
window.ceQueTesSeuilsDonnent = ceQueTesSeuilsDonnent;           // Suivi › Dépistage
window.phraseHorsDesPourcentages = phraseHorsDesPourcentages;
window.phraseDuSeuilDuGroupe = phraseDuSeuilDuGroupe;
window.noteDuCoursAffichee = noteDuCoursAffichee;               // la carte RàI lit la même note affichée que le niveau
window.minimumDeLaPratiqueActive = _minimumDeLaNoteProvisoire;   // #1206, le reste (23 déc. 2026) : le seuil de l'Aperçu du groupe lit la même règle
window.minimumDeLaNoteProvisoire = minimumDeLaNoteProvisoire;   // #1203/#1206 : le « — » de la fiche Performance et de la liste
window.determinerAlerteContextuelle = determinerAlerteContextuelle;
window.libelleNiveauSOLO = libelleNiveauSOLO;
window.nommerDefiAvecSOLO = nommerDefiAvecSOLO;   // lot 4, volet B
window.determinerCibleIntervention = determinerCibleIntervention;
window.eleveEnDecrochage = eleveEnDecrochage;
window.depistagePeutJugerLaNonParticipation = depistagePeutJugerLaNonParticipation;   // #731 — la garde partagée des trois lecteurs
window.aDesNiveauxAuxCibles = aDesNiveauxAuxCibles;   // #1419

})();
