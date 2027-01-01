/**
 * partage-format.js — Construction d'un package `labo-codex-partage-v1`
 *
 * Chantier #329 Voûte Phase 1, lot P1.
 * Spec : `docs/architecture/PLAN2-PHASE1-SPEC.md` §5.
 * Schémas : `js/partage-schemas.js` (chargé AVANT ce module).
 *
 * API : window.partageFormat.construirePackage(itemPrincipal, options)
 *   - `itemPrincipal` : objet entité interne (ex. une grille de
 *     `grillesTemplates`). L'objet n'est PAS modifié.
 *   - `options` :
 *       type               (REQUIS) — 'grille'|'echelle'|'cartouche'|
 *                          'production'|'pratique'. Les entités internes ne
 *                          portent pas leur type : il doit être explicite
 *                          (écart assumé avec la spec d'avril, qui ne disait
 *                          pas d'où le type venait).
 *       inclureDependances (défaut true) — embarque les entités liées
 *                          (voir « Modèle de dépendances » ci-dessous).
 *       identiteAuteur     (défaut obtenirIdentiteCCUtilisateur()) — chaîne
 *                          (nom) ou objet { nom, courriel, institution,
 *                          discipline }.
 *       lecteurs           (défaut LECTEURS_UTILISATEUR) — d'où lire les
 *                          dépendances : { cartouchesDeGrille(id),
 *                          grilleParId(id) }. Rend la SOURCE injectable, pour
 *                          ré-exporter un item du namespace `partage_*`, dont
 *                          les cartouches vivent dans une collection PLATE.
 *       chaineAttribution  (défaut : déduite de metadata_cc) — chaîne
 *                          explicite, quand l'appelant connaît une provenance
 *                          que l'item ne porte pas (cas d'un partagé, dont la
 *                          trace vit dans `inspireDe`).
 *   - Retourne l'objet package complet (PAS un ZIP — la sérialisation `.lcz`
 *     est le lot P2). Aucune écriture storage.
 *
 * Modèle de dépendances RÉEL (≠ exemple « grille → échelle » de la spec
 * d'avril : les grilles ne référencent pas d'échelle dans le modèle de
 * données — écart documenté dans SESSION.md) :
 *   - grille      → ses cartouches (`cartouches_{grilleId}`, clé globale), et l'échelle que
 *     nomment les descripteurs de ses critères (`criteres[].descripteurs.echelleId`, #1090,
 *     27 nov. 2026). Avant : jamais, et chez qui reçoit l'id ne menait à rien. Une échelle de
 *     démonstration, ou qui ne passerait pas seule la validation d'import, ne part pas : la
 *     grille part alors comme avant (`echellePeutVoyager`).
 *   - cartouche   → sa grille (grilleId), avec ce que la grille emporte
 *   - production  → sa grille (si grilleId non vide), avec ce que la grille emporte
 *   - pratique    → l'échelle que nomme `configuration.echelleId` (#1075, point 9,
 *     22 oct. 2026). Avant : « aucune », sur la foi d'une échelle EMBARQUÉE ; or une
 *     pratique de l'assistant ne porte que la référence, et le paquet partait sans
 *     elle. L'import la rebranche déjà (`rebrancherReferences`, #627).
 *   - echelle     → aucune
 *
 * La projection sur les schémas fermés retire par construction tout champ
 * non déclaré : `auteur`, flags démo, champs locaux (coursId, dateEcheance),
 * champs `_*` — seuls les champs du schéma sont copiés.
 *
 * Le bloc signature du manifeste est présent dès la v1 (D2, anti-dette de
 * format) mais vaut null tant que le lot F (js/signature.js) n'est pas livré.
 */
(function () {
    'use strict';

    var partageFormat = {};

    function clonerProfond(v) {
        return JSON.parse(JSON.stringify(v));
    }

    function estObjetPlat(v) {
        return v !== null && typeof v === 'object' && !Array.isArray(v);
    }

    /**
     * Clone un objet libre en retirant les clés préfixées `_` (état interne)
     * à tous les niveaux. Les autres valeurs sont clonées telles quelles.
     */
    function clonerObjetLibre(noeud) {
        if (Array.isArray(noeud)) return noeud.map(clonerObjetLibre);
        if (estObjetPlat(noeud)) {
            var copie = {};
            Object.keys(noeud).forEach(function (k) {
                if (k.charAt(0) === window.partageSchemas.PREFIXE_CHAMP_INTERDIT) return;
                copie[k] = clonerObjetLibre(noeud[k]);
            });
            return copie;
        }
        return noeud;
    }

    /**
     * Projette une valeur selon son descripteur de schéma. Asymétrie voulue
     * export/import : l'export ÉLAGUE tout ce qui n'est pas déclaré (les
     * données réelles portent des résidus de cycles legacy), l'import
     * (partage-validation) REJETTE tout champ inconnu.
     */
    function projeterValeur(valeur, desc) {
        if (valeur === null) return null;
        switch (desc.type) {
            case 'objet':
                if (!estObjetPlat(valeur)) return undefined;
                return projeterChamps(valeur, desc.schema);
            case 'objet-libre':
                if (!estObjetPlat(valeur)) return undefined;
                return clonerObjetLibre(valeur);
            case 'tableau':
                if (!Array.isArray(valeur)) return undefined;
                if (desc.schema) {
                    return valeur
                        .filter(estObjetPlat)
                        .map(function (item) { return projeterChamps(item, desc.schema); });
                }
                if (desc.element === 'chaine') {
                    return valeur.filter(function (item) { return typeof item === 'string'; });
                }
                return clonerProfond(valeur);
            case 'dictionnaire-chaines':
                if (!estObjetPlat(valeur)) return undefined;
                var dict = {};
                Object.keys(valeur).forEach(function (k) {
                    if (k.charAt(0) === window.partageSchemas.PREFIXE_CHAMP_INTERDIT) return;
                    if (typeof valeur[k] === 'string') dict[k] = valeur[k];
                });
                return dict;
            case 'contenu-tableau':
                return estObjetPlat(valeur) ? clonerProfond(valeur) : undefined;
            default:
                // chaine / nombre / booleen : copie par valeur.
                return valeur;
        }
    }

    /** Projette un objet sur un schéma fermé { champ: descripteur }. */
    function projeterChamps(objet, schemaChamps) {
        var projection = {};
        Object.keys(schemaChamps).forEach(function (champ) {
            if (objet[champ] === undefined) return;
            var valeur = projeterValeur(objet[champ], schemaChamps[champ]);
            if (valeur !== undefined) projection[champ] = valeur;
        });
        return projection;
    }

    /**
     * Projette une entité interne sur son schéma fermé, RÉCURSIVEMENT :
     * seuls les champs déclarés sont copiés, à tous les niveaux (les données
     * réelles portent des champs hérités de cycles legacy que la validation
     * fermée rejetterait — bug terrain du 10 juin, grilles réelles H2026).
     */
    function projeterEntite(item, type) {
        var schema = window.partageSchemas.SCHEMA_ENTITE[type];
        if (!schema) {
            throw new Error('[partage-format] Type d\'entité inconnu : ' + type);
        }
        var projection = projeterChamps(item, schema.champs);
        // Lot 4 des standards sans portfolio (29 oct. 2026) : les productions exclues d'une pratique sont des ids de
        // productions de l'AUTEUR, posés par son geste. Elles ne partent pas : chez qui reçoit, tout compte par défaut.
        // (`configuration` est un objet-libre, déjà copié en profondeur : le retrait ne touche pas la pratique source.)
        if (type === 'pratique' && projection.configuration) delete projection.configuration.productionsExclues;
        // #1259 (1.287) : d'un critère relié à des objectifs, seuls les liens vers un DEVIS partent. Un lien vers la
        // carte d'alignement désigne un bloc d'une carte de l'auteur·e, qui n'existe pas chez l'autre : il est retiré
        // ici (la projection est une copie : la grille source garde tous ses liens).
        if (type === 'grille' && Array.isArray(projection.criteres)) {
            projection.criteres.forEach(function (c) {
                if (!c || !Array.isArray(c.objectifs)) return;
                c.objectifs = c.objectifs.filter(function (l) { return l && l.source === 'devis' && l.codeDevis && l.elementId; });
                if (c.objectifs.length === 0) delete c.objectifs;
            });
        }
        if (type === 'production') allegerConsignes(projection);
        return projection;
    }
    partageFormat.projeterEntite = projeterEntite;

    /** Les trois blocs ancrés d'une fiche de production, dans l'ordre d'origine (`BLOCS_ANCRES`, productions.js). */
    var ORDRE_BLOCS_ANCRES = ['objectif', 'tache', 'detailTache'];

    /**
     * #329 — une production sans bloc ajouté, sans titre réécrit et dans l'ordre d'origine part comme avant : la
     * fiche écrit toujours `champsPersonnalises: []`, `titresBlocs: {}` et l'ordre des trois blocs ancrés, et une
     * Luciole plus ancienne refuserait le fichier pour ces seuls noms (schéma fermé). Ce qui vaut le défaut ne dit
     * rien : il ne part pas. Dès qu'un bloc, un titre ou un ordre a été posé, tout part.
     */
    function allegerConsignes(p) {
        if (p.detailTache === '') delete p.detailTache;
        var sansBloc = !Array.isArray(p.champsPersonnalises) || p.champsPersonnalises.length === 0;
        if (sansBloc) delete p.champsPersonnalises;
        if (p.titresBlocs && Object.keys(p.titresBlocs).length === 0) delete p.titresBlocs;
        if (Array.isArray(p.ordreBlocs) && sansBloc) {
            var utile = p.ordreBlocs.filter(function (ref) { return ORDRE_BLOCS_ANCRES.indexOf(ref) !== -1; });
            if (utile.join('|') === ORDRE_BLOCS_ANCRES.join('|') || utile.length === 0) delete p.ordreBlocs;
        }
    }

    /**
     * Lecture défensive d'une collection du storage. Retourne [] si db
     * n'est pas disponible (contexte de test sans stub) ou si la clé est vide.
     */
    function lireCollection(cle) {
        if (typeof db === 'undefined' || !db.getSync) return [];
        var valeur = db.getSync(cle, []);
        return Array.isArray(valeur) ? valeur : [];
    }

    /**
     * Lecteurs par DÉFAUT : les collections de l'utilisateur. Les grilles vivent
     * dans le pool de travail de TOUS les trimestres (#358) ; les cartouches, elles,
     * sont namespacées depuis S5/#623 (`<trim>_cartouches_{grilleId}`). Les deux
     * portées ne coïncident donc plus : une grille peut exister dans plusieurs
     * trimestres avec des cartouches différentes. Règle tranchée par Grégoire le
     * 31 août 2026 — on lit celles du trimestre ACTIF, et `confirmerExport`
     * (`partage-export.js`) le DIT quand la grille existe ailleurs aussi.
     */
    var LECTEURS_UTILISATEUR = {
        cartouchesDeGrille: function (grilleId) {
            // S5/#623 : `cartouches_<grilleId>` est namespacée. Le `cle()` est posé
            // ICI, au site d'appel — surtout PAS dans `lireCollection` (:150), dont
            // le paramètre s'appelle `cle` et y masquerait la fonction globale.
            var brute = 'cartouches_' + grilleId;
            return lireCollection((typeof window.cle === 'function') ? window.cle(brute) : brute);
        },
        grilleParId: function (grilleId) {
            var trouvee = null;
            var grillesTravail = (typeof window.toutesGrillesTravail === 'function')
                ? window.toutesGrillesTravail() : lireCollection('grillesTemplates');
            grillesTravail.forEach(function (g) {
                if (g.id === grilleId) trouvee = g;
            });
            return trouvee;
        },
        // #1075, point 9 : la résolution de la pratique elle-même (`pratique-registre.js`) —
        // le trimestre actif, puis le pool de travail (#358).
        echelleParId: function (echelleId) {
            if (typeof window.resoudreModeleParId === 'function') return window.resoudreModeleParId('echelle', echelleId);
            var cleT = (typeof window.cle === 'function') ? window.cle('echellesTemplates') : 'echellesTemplates';
            return lireCollection(cleT).find(function (e) { return e && e.id === echelleId; }) || null;
        }
    };
    partageFormat.LECTEURS_UTILISATEUR = LECTEURS_UTILISATEUR;

    /**
     * Rassemble les dépendances d'un item selon le modèle réel.
     *
     * `lecteurs` rend la SOURCE injectable (25 août 2026, décision 3.2 de la
     * porte #490 : « oui » à l'export d'un item partagé). Un item du namespace
     * `partage_*` a les mêmes dépendances logiques, rangées autrement — les
     * cartouches y vivent dans une collection PLATE filtrée par `grilleId`, pas
     * sous `cartouches_{grilleId}`. Mesuré avant d'écrire : sans injection,
     * `rassemblerDependances` sur une grille partagée rendait **0 cartouche
     * alors que 2 étaient liées**, et le package serait parti amputé, en
     * silence. C'est le défaut que cette signature ferme.
     *
     * @param {Object} item
     * @param {string} type
     * @param {Object} [lecteurs] - { cartouchesDeGrille(id), grilleParId(id), echelleParId(id) } ;
     *                 défaut = les collections de l'utilisateur. Un jeu de lecteurs sans
     *                 `echelleParId` lit l'échelle d'une pratique chez l'utilisateur.
     */
    function rassemblerDependances(item, type, lecteurs) {
        var resultat = { entites: {}, references: [] };
        var lire = (lecteurs && typeof lecteurs.cartouchesDeGrille === 'function'
            && typeof lecteurs.grilleParId === 'function') ? lecteurs : LECTEURS_UTILISATEUR;

        function ajouterCartouchesDeGrille(grilleId) {
            var cartouches = lire.cartouchesDeGrille(grilleId) || [];
            if (!cartouches.length) return;
            resultat.entites.cartouches = (resultat.entites.cartouches || []);
            cartouches.forEach(function (c) {
                resultat.entites.cartouches.push(projeterEntite(c, 'cartouche'));
                resultat.references.push({
                    depuis: { type: 'cartouche', id: c.id },
                    vers: { type: 'grille', id: grilleId },
                    nature: 'utilise'
                });
            });
        }

        function ajouterGrille(grilleId, depuisType, depuisId) {
            var grille = lire.grilleParId(grilleId);
            if (!grille) return;
            resultat.entites.grilles = (resultat.entites.grilles || []);
            resultat.entites.grilles.push(projeterEntite(grille, 'grille'));
            resultat.references.push({
                depuis: { type: depuisType, id: depuisId },
                vers: { type: 'grille', id: grilleId },
                nature: 'utilise'
            });
            ajouterCartouchesDeGrille(grilleId);
            ajouterEchellesDeGrille(grille);
        }

        // #1075, point 9 : l'échelle nommée par une pratique part avec elle.
        // #1090 : `garde` (facultative) dit si l'échelle lue peut partir.
        function ajouterEchelle(echelleId, depuisType, depuisId, garde) {
            var lireEchelle = typeof lire.echelleParId === 'function' ? lire.echelleParId : LECTEURS_UTILISATEUR.echelleParId;
            var echelle = lireEchelle(echelleId);
            if (!echelle) return;
            if (typeof garde === 'function' && !garde(echelle)) return;
            resultat.entites.echelles = (resultat.entites.echelles || []);
            resultat.entites.echelles.push(projeterEntite(echelle, 'echelle'));
            resultat.references.push({
                depuis: { type: depuisType, id: depuisId },
                vers: { type: 'echelle', id: echelle.id },
                nature: 'utilise'
            });
        }

        // #1090 : l'échelle des descripteurs d'une grille part avec elle, une fois par échelle.
        function ajouterEchellesDeGrille(grille) {
            echellesDesDescripteurs(grille).forEach(function (echelleId) {
                ajouterEchelle(echelleId, 'grille', grille.id, echellePeutVoyager);
            });
        }

        if (type === 'grille') {
            ajouterCartouchesDeGrille(item.id);
            ajouterEchellesDeGrille(item);
        } else if (type === 'cartouche' && item.grilleId) {
            ajouterGrille(item.grilleId, 'cartouche', item.id);
        } else if (type === 'production') {
            if (item.grilleId) ajouterGrille(item.grilleId, 'production', item.id);
            // #329 (Grégoire, 1er janv. 2027) : l'échelle choisie pour la production part avec elle, sous la même
            // garde que celle des descripteurs (#1090). Déjà emportée par la grille, elle n'entre qu'une fois
            // (`construirePackage` écarte le doublon). La cartouche choisie, elle, part avec la grille.
            if (item.echelleId) ajouterEchelle(item.echelleId, 'production', item.id, echellePeutVoyager);
        } else if (type === 'pratique' && item.configuration && item.configuration.echelleId) {
            ajouterEchelle(item.configuration.echelleId, 'pratique', item.id);
        }
        // echelle : aucune dépendance référencée.

        return resultat;
    }
    partageFormat.rassemblerDependances = rassemblerDependances;

    /**
     * #1090 — les échelles que nomment les descripteurs d'une grille, sans doublon, dans l'ordre des
     * critères. Tous les critères comptent : un critère en points peut porter des textes liés à une échelle
     * (assistant d'avant #1125), et `rebrancherReferences` (type grille) les suit tous à l'import.
     * @param {Object} grille
     * @returns {string[]}
     */
    function echellesDesDescripteurs(grille) {
        var ids = [];
        ((grille && Array.isArray(grille.criteres)) ? grille.criteres : []).forEach(function (c) {
            var d = c && c.descripteurs;
            var id = d && typeof d === 'object' ? d.echelleId : null;
            if (typeof id === 'string' && id && ids.indexOf(id) === -1) ids.push(id);
        });
        return ids;
    }
    partageFormat.echellesDesDescripteurs = echellesDesDescripteurs;

    /**
     * #1090 — une échelle peut-elle partir avec la grille qui la nomme ? Deux refus, et ils ne coûtent
     * rien à la grille, qui part alors comme avant ce lot :
     *   · une échelle de démonstration (`estItemDemo`) : la même règle qu'à l'export d'un item seul
     *     (`partage-export.js`, « Le matériel de démonstration ne s'exporte pas ») ;
     *   · une échelle qui, SEULE, ne passerait pas la validation d'import (onze niveaux, un id `demo-`…) :
     *     l'éditeur ne borne pas tout ce que le schéma borne, et l'auto-contrôle de l'export refuse le paquet
     *     ENTIER. Sans cette garde, une grille qui se partageait avant ne se partagerait plus.
     * La validation est celle de `partage-validation.js`, appelée telle quelle : aucune règle recopiée ici.
     * Sans ce module (banc qui ne le charge pas), l'échelle part : l'auto-contrôle de l'export, lui, l'exige.
     * @param {Object} echelle - telle que lue chez l'émettrice
     * @returns {boolean}
     */
    function echellePeutVoyager(echelle) {
        var bibliotheque = window.BibliothequeUI;
        if (bibliotheque && typeof bibliotheque.estItemDemo === 'function' && bibliotheque.estItemDemo(echelle)) return false;
        var validation = window.partageValidation;
        if (!validation || typeof validation.validerPackage !== 'function') return true;
        try {
            var seule = partageFormat.construirePackage(echelle, {
                type: 'echelle', inclureDependances: false, identiteAuteur: 'Contrôle', chaineAttribution: []
            });
            return validation.validerPackage(seule).valide === true;
        } catch (e) {
            return false;
        }
    }

    /**
     * Normalise `identiteAuteur` (chaîne ou objet) vers le schéma
     * manifest.auteur. Fallback : obtenirIdentiteCCUtilisateur() (cc-license.js).
     */
    function normaliserAuteur(identiteAuteur) {
        if (typeof identiteAuteur === 'string' && identiteAuteur) {
            return { nom: identiteAuteur };
        }
        if (identiteAuteur && typeof identiteAuteur === 'object' && identiteAuteur.nom) {
            var auteur = { nom: String(identiteAuteur.nom) };
            ['courriel', 'institution', 'discipline'].forEach(function (k) {
                if (identiteAuteur[k]) auteur[k] = String(identiteAuteur[k]);
            });
            return auteur;
        }
        if (typeof obtenirIdentiteCCUtilisateur === 'function') {
            return { nom: obtenirIdentiteCCUtilisateur() };
        }
        return { nom: (typeof AUTEUR_SANS_PROFIL === 'string' ? AUTEUR_SANS_PROFIL : 'Inconnu') };   // #1079 (2.115) : le mot du point unique (cc-license.js)
    }

    /**
     * Chaîne d'attribution minimale v1 : un seul maillon, l'auteur original
     * tracé par metadata_cc s'il existe. La chaîne multi-niveaux complète
     * (préservation au fork, condensation) est le lot P5.
     */
    /**
     * Chaîne d'attribution DÉDUITE d'un item de l'utilisateur : elle vit dans
     * `metadata_cc.auteur_original`.
     *
     * ⚠ Elle rend `[]` pour un item du namespace `partage_*` — mesuré au
     * navigateur le 25 août 2026 : un item importé n'a PAS de `metadata_cc`,
     * sa provenance vit dans `inspireDe`. Tant qu'on n'exportait que ses
     * propres affaires, une chaîne vide était EXACTE (on est l'auteur). En
     * ouvrant l'export aux partagés (décision 3.2), le vide deviendrait un
     * mensonge de licence : le travail d'un collègue ré-émis sous le seul nom
     * de qui le transmet. C'est pourquoi `construirePackage` accepte
     * `options.chaineAttribution` — l'appelant qui connaît la provenance
     * (partage-section.js) la fournit explicitement.
     */
    function construireChaineAttribution(item) {
        var meta = item.metadata_cc;
        if (!meta || !meta.auteur_original) return [];
        return [{
            niveau: 0,
            auteur: String(meta.auteur_original),
            nomItem: String(item.nom || item.titre || '')
        }];
    }

    /**
     * Construit un package `labo-codex-partage-v1` complet. Voir l'en-tête
     * du fichier pour le contrat. Lance une Error si `options.type` est
     * absent ou inconnu, ou si l'item n'a pas d'id.
     */
    partageFormat.construirePackage = function (itemPrincipal, options) {
        var schemas = window.partageSchemas;
        options = options || {};

        if (!itemPrincipal || typeof itemPrincipal !== 'object') {
            throw new Error('[partage-format] itemPrincipal absent ou non-objet');
        }
        if (!options.type || schemas.TYPES_ENTITES.indexOf(options.type) === -1) {
            throw new Error('[partage-format] options.type requis, parmi : ' + schemas.TYPES_ENTITES.join(', '));
        }
        if (!itemPrincipal.id) {
            throw new Error('[partage-format] itemPrincipal.id requis');
        }

        var type = options.type;
        var inclureDependances = options.inclureDependances !== false;

        var entites = {};
        schemas.TYPES_ENTITES.forEach(function (t) {
            entites[schemas.CLES_ENTITES[t]] = [];
        });
        // Lot pratique-std-voyage (21 nov. 2026) : une pratique « Par standards » part avec ses cibles et son échelle
        // (`configuration.ciblesEmportees`, dans l'objet libre ; jamais une inscription).
        var aProjeter = (type === 'pratique' && window.EnsemblesCibles) ? window.EnsemblesCibles.emporter(itemPrincipal) : itemPrincipal;
        entites[schemas.CLES_ENTITES[type]].push(projeterEntite(aProjeter, type));

        var references = [];
        if (inclureDependances) {
            var deps = rassemblerDependances(itemPrincipal, type, options.lecteurs);
            Object.keys(deps.entites).forEach(function (clePluriel) {
                deps.entites[clePluriel].forEach(function (entite) {
                    // Pas de doublon si la dépendance est déjà présente
                    // (ex. item principal lui-même).
                    var dejaLa = entites[clePluriel].some(function (e) { return e.id === entite.id; });
                    if (!dejaLa) entites[clePluriel].push(entite);
                });
            });
            references = deps.references;
        }
        garderChoixEmportes(type, entites, schemas);

        var manifest = {
            licence: schemas.LICENCE,
            licence_url: schemas.LICENCE_URL,
            dateExport: new Date().toISOString(),
            auteur: normaliserAuteur(options.identiteAuteur),
            item_principal: { type: type, id: String(itemPrincipal.id) },
            chaineAttribution: Array.isArray(options.chaineAttribution)
                ? clonerProfond(options.chaineAttribution)
                : construireChaineAttribution(itemPrincipal),
            signature: null,
            clePublique: null,
            algorithme: null
        };

        // #643 — DIRE D'OÙ VIENNENT LES CARTOUCHES, dans le fichier et plus seulement
        // dans la modale de l'émettrice. Seulement quand elles sont lues par les
        // lecteurs par défaut (le trimestre actif) : un ré-export de « Partagés »
        // (`options.lecteurs`) tire les siennes d'une collection plate, sans trimestre.
        // Toujours, et pas seulement quand la grille vit dans plusieurs trimestres :
        // la destinataire ne voit pas cette condition, elle ne doit pas en dépendre.
        // #840 (1.296, lot C) — LA NATURE DU CONTEXTE. Donnée par l'appelant (`options.natureContexte` : le
        // ré-export d'un partagé reprend celle d'origine, ou `null` s'il n'en avait pas), sinon lue du contexte
        // actif. Jamais devinée pour un ré-export (`options.lecteurs`) : le contexte de qui retransmet n'est pas
        // celui d'où vient le document. Rien ne s'écrit dans l'item : la nature ne vit qu'au manifeste.
        var nature = natureAPorter(options);
        if (nature) manifest.natureContexte = nature;

        var nomTrimestre = options.lecteurs ? '' : nomTrimestreActif();
        if (nomTrimestre && entites[schemas.CLES_ENTITES.cartouche].length > 0) {
            manifest.trimestreCartouches = nomTrimestre;
        }

        return {
            format: schemas.FORMAT,
            manifest: manifest,
            entites: entites,
            references: references,
            // Lot C2-b : les images d'un tableau modèle (leurs fiches ; les octets vont dans `medias/` du conteneur).
            medias: mediasAPorter(type, options.medias)
        };
    };

    /**
     * #329 — l'échelle et la cartouche choisies pour une production ne partent QUE si le document qu'elles
     * désignent est dans le paquet. Sinon le choix est retiré du fichier (la production source n'est pas
     * touchée) : qui reçoit n'hérite jamais d'un identifiant qui ne désigne rien chez lui.
     */
    function garderChoixEmportes(type, entites, schemas) {
        if (type !== 'production') return;
        var production = entites[schemas.CLES_ENTITES.production][0];
        var contient = function (type, id) {
            return entites[schemas.CLES_ENTITES[type]].some(function (e) { return e.id === id; });
        };
        if (production.echelleId !== undefined && !contient('echelle', production.echelleId)) delete production.echelleId;
        if (production.cartoucheId !== undefined && !contient('cartouche', production.cartoucheId)) delete production.cartoucheId;
    }

    /** Lot C2-b — les fiches des médias du paquet ; aucune hors d'un tableau. */
    function mediasAPorter(type, medias) {
        if (type !== window.partageSchemas.TYPE_A_MEDIAS || !Array.isArray(medias)) return [];
        return medias.map(function (m) { return clonerProfond(m.descripteur); });
    }

    /** Nom lisible du trimestre actif (« Automne 2026 »), '' si inconnu — jamais son id. */
    function nomTrimestreActif() {
        var actif = (typeof window.obtenirTrimestreActif === 'function') ? window.obtenirTrimestreActif() : null;
        var nom = actif && typeof actif.nom === 'string' ? actif.nom.trim() : '';
        return nom.slice(0, 200);
    }

    /**
     * #840 — le code de la nature du contexte actif : 'cours', 'service' ou 'centre-aide' ; '' sans cours actif
     * (ou sans modes.js : banc qui ne le charge pas). Les tests sont ceux de modes.js, appelés tels quels.
     * @returns {string}
     */
    function natureContexteActif() {
        if (typeof window.coursDuContexteActif !== 'function' || typeof window.typeServiceDe !== 'function') return '';
        var cours = window.coursDuContexteActif();
        if (!cours) return '';
        var typeService = window.typeServiceDe(cours);
        if (typeService === null) return 'cours';
        return typeService === 'centre-aide' ? 'centre-aide' : 'service';
    }
    partageFormat.natureContexteActif = natureContexteActif;

    /** #840 — le code que le manifeste portera pour ces options de `construirePackage`, ou '' (rien à porter). */
    function natureAPorter(options) {
        var nature = options.natureContexte !== undefined ? options.natureContexte
            : (options.lecteurs ? '' : natureContexteActif());
        var connue = typeof nature === 'string' && window.partageSchemas.NATURES_CONTEXTE.indexOf(nature) !== -1;
        return connue ? nature : '';
    }

    /**
     * #840 — le MOT d'une nature de contexte portée par un manifeste (« Enseignement », « Orthopédagogie »,
     * « Centre d'aide »), lu au point unique js/mots-nature.js. '' pour un code absent ou inconnu : l'écran
     * ne dit alors rien.
     * @param {string} code - `manifest.natureContexte`
     * @returns {string}
     */
    partageFormat.motNatureContexte = function (code) {
        if (typeof code !== 'string' || window.partageSchemas.NATURES_CONTEXTE.indexOf(code) === -1) return '';
        if (typeof window.motNature !== 'function') return '';
        if (code === 'centre-aide') return window.motNature({ nature: 'service', typeService: 'centre-aide' });
        return window.motNature(code);
    };

    /** #840 — la ligne affichée à la réception et dans « Partagés » : « Provenance : Orthopédagogie », ou ''. */
    partageFormat.TEXTE_PROVENANCE = 'Provenance : ';
    partageFormat.ligneProvenance = function (code) {
        var mot = partageFormat.motNatureContexte(code);
        return mot ? partageFormat.TEXTE_PROVENANCE + mot : '';
    };

    /**
     * Variante signée : construit le package puis le signe avec l'identité
     * locale (signature.js, lot F — décision D2). Chemin que P2 utilisera ;
     * les mises à jour d'un package déjà publié repassent ici (R3), il n'y
     * a qu'un seul chemin de signature. Retourne une Promise<package signé>.
     */
    partageFormat.construirePackageSigne = function (itemPrincipal, options) {
        var pkg;
        try {
            pkg = partageFormat.construirePackage(itemPrincipal, options);
        } catch (e) {
            return Promise.reject(e);
        }
        if (!window.signaturePartage) {
            return Promise.reject(new Error('[partage-format] signature.js non chargé — package signé impossible'));
        }
        return window.signaturePartage.signerPackage(pkg);
    };

    window.partageFormat = partageFormat;
})();
