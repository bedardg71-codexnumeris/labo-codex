/**
 * LA FICHE D'UNE PRATIQUE QUI CUMULE PAR SÉLECTION : LES DEUX BLOCS (29 nov. 2026, calcul hybride unique).
 *
 * Ce module porte ce que le bloc « Construction de la note » de la fiche LIT et ÉCRIT, sans toucher au DOM ni au
 * stockage : il est pur, et les bancs le jugent sans navigateur. L'écran (js/pratiques-gestion.js) le pose.
 *
 *   - `etatDepuisConfiguration`  : la configuration d'une pratique → l'état des deux cartes (lecture seule).
 *   - `ecrireDansConfiguration`  : l'état des deux cartes → `portfolio` et `categories`, au geste de l'enseignant·e.
 *   - `rangerLesProductions`     : où va chaque production (« Sélection », « Obligatoires », « Hors de la note »).
 *   - `planActiverSecondBloc`, `planRevenirAUnBloc` : ce que le geste « Utiliser ce bloc » écrit (décision 4 du 29 nov.).
 *   - `lignesDEtat`, `phrasesEnClair`, `texteDuTotal`, `raisonPartsEgales` : les mots.
 *
 * Le modèle est celui du calcul (`lireModeleDeuxBlocs`, pratique-registre.js) : la fiche montre ce que la note fait.
 * Le rangement se lit où il était déjà écrit : la catégorie de la production quand les deux blocs sont actifs,
 * `configuration.productionsExclues` quand un seul bloc l'est. Aucun autre magasin.
 *
 * Textes : ceux de la maquette acceptée par Grégoire le 28 nov. 2026 (8 h 54) ne sont pas reformulés ; les variantes
 * écrites ici sont listées au rapport du lot pour sa relecture.
 */
(function () {
    'use strict';

    const REGLES = ['meilleurs', 'recents', 'recents-meilleurs'];
    const POIDS_SELECTION_PAR_DEFAUT = 65;
    const POIDS_OBLIGATOIRES_PAR_DEFAUT = 35;
    const CATEGORIE_DU_BLOC = { selection: 'selection', obligatoires: 'obligatoire' };
    const NOM_DU_BLOC = { selection: 'Sélection', obligatoires: 'Obligatoires' };
    const INSECABLE = '\u00a0';

    const lireModele = (configuration) => window.lireModeleDeuxBlocs(configuration || {});
    // Sans décimales fixes : deux au plus, sans zéro final (« 16,25 % », « 17,5 % », comme la maquette).
    const pourcent = (valeur) => window.formaterPourcentage(valeur);

    /**
     * L'état des deux cartes pour une pratique enregistrée. Rien n'est écrit : une pratique d'avant le lot s'y lit.
     * @param {Object} configuration - la `configuration` de la pratique
     * @returns {{selection: {actif: boolean, regle: ?string, nombre: number, poids: number},
     *            obligatoires: {actif: boolean, repartition: string, nonRemise: string, poids: number}}}
     *   `selection.regle` vaut null quand la méthode enregistrée n'est aucune des trois règles (une valeur inconnue) :
     *   aucun bouton n'est coché, et l'enregistrement la garde telle quelle.
     */
    function etatDepuisConfiguration(configuration) {
        const config = configuration || {};
        const modele = lireModele(config);
        const obligatoires = modele.obligatoires;
        const poids = _poidsDesCartes(config, modele);
        return {
            selection: { actif: modele.selection !== null, regle: _regleDeLaCarte(modele), nombre: _nombreDeLaCarte(config, modele), poids: poids.selection },
            obligatoires: {
                actif: obligatoires !== null,
                repartition: obligatoires ? obligatoires.repartition : 'egales',
                // Un bloc Obligatoires qu'on active par un geste est celui d'une pratique NEUVE où ce bloc compte : la
                // non-remise y vaut 0 (décision 1 du 29 nov. 2026). Une pratique « Toutes » déjà créée se lit « ignoree ».
                nonRemise: obligatoires ? obligatoires.nonRemise : 'zero',
                poids: poids.obligatoires
            }
        };
    }

    /** La règle cochée dans la carte Sélection : celle du modèle, ou null quand elle n'est aucune des trois. */
    function _regleDeLaCarte(modele) {
        if (!modele.selection) return 'meilleurs';
        const regle = modele.selection.regle === 'hybride' ? 'meilleurs' : modele.selection.regle;
        return REGLES.indexOf(regle) >= 0 ? regle : null;
    }

    /** Le nombre à retenir montré : celui du bloc Sélection ; sans ce bloc, celui que le portfolio porte encore. */
    function _nombreDeLaCarte(config, modele) {
        const portfolio = config.portfolio || {};
        const nombre = modele.selection ? modele.selection.nombreARetenir : portfolio.nombreARetenir;
        return nombre || window.NOMBRE_A_RETENIR_PAR_DEFAUT;
    }

    /** Les poids montrés : ceux du calcul quand les deux blocs sont utilisés, sinon ceux que la pratique porte (ou 65 et 35). */
    function _poidsDesCartes(config, modele) {
        if (modele.rangement === 'categorie') return { selection: modele.selection.poids, obligatoires: modele.obligatoires.poids };
        const categories = config.categories || {};
        return {
            selection: (categories.selection && categories.selection.ponderation) || POIDS_SELECTION_PAR_DEFAUT,
            obligatoires: (categories.obligatoires && categories.obligatoires.ponderation) || POIDS_OBLIGATOIRES_PAR_DEFAUT
        };
    }

    /**
     * Écrit l'état des deux cartes dans la configuration (mutée). Appelée au seul geste de l'enseignant·e.
     *   - les deux blocs : `categories.actif`, la règle et le nombre dans `categories.selection`, la répartition et la
     *     non-remise dans `categories.obligatoires` ; la méthode du portfolio dit « hybride », comme avant le lot ;
     *   - le bloc Sélection seul : la règle EST la méthode du portfolio, le nombre est le sien ;
     *   - le bloc Obligatoires seul : la méthode « tous », la répartition et la non-remise dans `categories.obligatoires`.
     * Les réglages d'un bloc inactif ne s'écrivent pas (ses poids restent, comme avant le lot).
     * @param {Object} configuration
     * @param {Object} etat - la forme de `etatDepuisConfiguration`
     * @param {number} minimumCompletion
     * @returns {Object} la configuration
     */
    function ecrireDansConfiguration(configuration, etat, minimumCompletion) {
        const avant = configuration.portfolio || {};
        const methodeAvant = avant.methodeSelection;
        const deuxBlocs = etat.selection.actif && etat.obligatoires.actif;
        // Une règle qu'aucun bouton ne porte (méthode inconnue) : la méthode enregistrée reste.
        const regle = etat.selection.regle || (deuxBlocs ? 'meilleurs' : (methodeAvant || 'meilleurs'));
        let methodeSelection;
        if (deuxBlocs) methodeSelection = 'hybride';
        else if (etat.selection.actif) methodeSelection = regle;
        else methodeSelection = 'tous';

        configuration.portfolio = {
            methodeSelection,
            // À deux blocs, le nombre à retenir est celui du bloc Sélection ; celui du portfolio reste tel qu'il était.
            nombreARetenir: deuxBlocs ? (avant.nombreARetenir || etat.selection.nombre)
                : (etat.selection.actif ? etat.selection.nombre : (avant.nombreARetenir || etat.selection.nombre)),
            minimumCompletion
        };
        if (avant.reglesConformite !== undefined) configuration.portfolio.reglesConformite = avant.reglesConformite;

        const selection = { nombreARetenir: etat.selection.nombre, ponderation: etat.selection.poids };
        if (deuxBlocs) selection.regle = regle;
        const obligatoires = { ponderation: etat.obligatoires.poids };
        if (etat.obligatoires.actif) {
            obligatoires.repartition = etat.obligatoires.repartition;
            obligatoires.nonRemise = etat.obligatoires.nonRemise;
        }
        configuration.categories = { actif: deuxBlocs, selection, obligatoires };
        return configuration;
    }

    /**
     * Où va chaque production du cours, pour une pratique.
     * @param {Object} configuration
     * @param {Array} productions - celles du cours actif, diagnostiques retirées (`lireProductionsStdDuCoursActif`)
     * @param {?string} terminalId
     * @returns {{avecArtefacts: boolean, deuxBlocs: boolean, blocSeul: ?string, lignes: Array}}
     *   une ligne : `{ production, position ('selection'|'obligatoires'|'hors'), offertes: {selection, obligatoires, hors} }`.
     *   `offertes` : les positions que le geste peut écrire pour cette production.
     */
    function rangerLesProductions(configuration, productions, terminalId) {
        const config = configuration || {};
        const modele = lireModele(config);
        const liste = (productions || []).filter(p => p && p.type !== 'portfolio' && p.id !== terminalId && p.type !== 'terminale');
        const avecArtefacts = window.poolStdFaitDArtefacts(productions || [], terminalId);
        // Les productions que le pool peut contenir : les artefacts s'il y en a, sinon toutes.
        const auPool = (p) => !avecArtefacts || p.type === 'artefact-portfolio';
        const deuxBlocs = modele.rangement === 'categorie';

        if (deuxBlocs) {
            const lignes = liste
                // Hors du pool, seule une marque « obligatoire » agit (elle vaut 0 une fois les notes finales cochées) :
                // la production se montre pour qu'on puisse la sortir du bloc.
                .filter(p => auPool(p) || p.categorie === 'obligatoire')
                .map(p => {
                    const position = p.categorie === 'obligatoire' ? 'obligatoires'
                        : (p.categorie === 'selection' && auPool(p) ? 'selection' : 'hors');
                    return { production: p, position, offertes: { selection: auPool(p), obligatoires: auPool(p) || position === 'obligatoires', hors: true } };
                });
            return { avecArtefacts, deuxBlocs, blocSeul: null, lignes };
        }

        const blocSeul = modele.selection ? 'selection' : 'obligatoires';
        const exclues = new Set(Array.isArray(config.productionsExclues) ? config.productionsExclues : []);
        const comptees = liste.filter(p => auPool(p) && (avecArtefacts || !exclues.has(p.id)));
        const lignes = liste.filter(auPool).map(p => {
            const compte = avecArtefacts || !exclues.has(p.id);
            // Avec des artefacts, les productions écartées n'agissent pas : chaque artefact est dans le bloc utilisé.
            // La dernière production qui compte ne sort pas du bloc : un pool vide n'a pas de note.
            const peutSortir = !avecArtefacts && !(compte && comptees.length === 1);
            return {
                production: p, position: compte ? blocSeul : 'hors',
                offertes: { selection: blocSeul === 'selection', obligatoires: blocSeul === 'obligatoires', hors: peutSortir || !compte }
            };
        });
        return { avecArtefacts, deuxBlocs, blocSeul, lignes };
    }

    /** Les productions d'un bloc, dans un rangement. */
    const duBloc = (rangement, bloc) => rangement.lignes.filter(l => l.position === bloc).map(l => l.production);

    /**
     * DÉCISION 4 DU 29 NOV. 2026 — activer le second bloc. Le rangement se lisait dans le pool de la pratique ; il se
     * lira dans la catégorie de chaque production, que toutes les pratiques du trimestre partagent. Pour garder ce que
     * l'enseignant·e voyait, le geste écrit le bloc d'origine sur les productions qui y étaient. Rien n'est écrasé :
     * une production qui porte déjà une catégorie la garde.
     * @param {Object} rangementAvant - `rangerLesProductions` AVANT le geste (un seul bloc)
     * @returns {{aEcrire: Array<{id, titre, categorie}>, gardees: Array<{id, titre, categorie}>}}
     *   `gardees` : les productions du cours qui portaient déjà une catégorie, dans le bloc d'origine ou hors de la note.
     */
    function planActiverSecondBloc(rangementAvant) {
        const categorie = CATEGORIE_DU_BLOC[rangementAvant.blocSeul];
        const aEcrire = [];
        const gardees = [];
        rangementAvant.lignes.forEach(({ production, position }) => {
            const porte = production.categorie === 'selection' || production.categorie === 'obligatoire';
            const entree = { id: production.id, titre: production.titre || 'Sans titre', categorie: porte ? production.categorie : categorie };
            if (porte) gardees.push(entree);
            else if (position !== 'hors') aEcrire.push(entree);
        });
        return { aEcrire, gardees };
    }

    /**
     * Le geste inverse : ne garder qu'un bloc. Le rangement se lira dans le pool de la pratique. Sans artefact, les
     * productions qui n'étaient pas dans le bloc gardé sont écartées (`productionsExclues`), pour que le bloc garde les
     * siennes. Avec des artefacts, les productions écartées n'agissent pas : tous les artefacts entrent dans le bloc gardé.
     * Aucune catégorie n'est retirée des productions.
     * @param {Object} rangementAvant - `rangerLesProductions` AVANT le geste (les deux blocs)
     * @param {string} blocGarde - 'selection' | 'obligatoires'
     * @returns {{exclues: ?Array<string>, sortent: Array<{id, titre}>, entrent: Array<{id, titre}>}}
     *   `exclues` : la liste à écrire, ou null avec des artefacts ; `sortent` : les productions de l'autre bloc qui passent
     *   hors de la note ; `entrent` : avec des artefacts, celles qui entrent dans le bloc gardé.
     */
    function planRevenirAUnBloc(rangementAvant, blocGarde) {
        const nomme = (p) => ({ id: p.id, titre: p.titre || 'Sans titre' });
        const auPool = rangementAvant.lignes.filter(l => l.offertes.selection);   // les productions que le pool peut contenir
        const ailleurs = auPool.filter(l => l.position !== blocGarde);
        if (rangementAvant.avecArtefacts) {
            return { exclues: null, sortent: [], entrent: ailleurs.map(l => nomme(l.production)) };
        }
        return {
            exclues: ailleurs.map(l => l.production.id),
            sortent: ailleurs.filter(l => l.position !== 'hors').map(l => nomme(l.production)),
            entrent: []
        };
    }

    /**
     * Pourquoi « Selon la pondération de chaque production » n'est pas offert (décision 2 du 29 nov. 2026), ou null
     * quand il l'est. À relire par Grégoire.
     */
    function raisonPartsEgales(rangement) {
        const productions = duBloc(rangement, 'obligatoires');
        if (window.repartitionSelonPonderationPossible(productions)) return null;
        if (productions.length === 0) {
            return 'Le bloc Obligatoires compte à parts égales tant qu\'aucune production n\'est rangée dans le bloc Obligatoires.';
        }
        if (productions.some(p => p.type === 'artefact-portfolio')) {
            return 'Le bloc Obligatoires compte à parts égales, parce qu\'un artefact n\'a pas de pondération propre.';
        }
        return 'Le bloc Obligatoires compte à parts égales, parce qu\'au moins une production du bloc Obligatoires n\'a pas de pondération.';
    }

    /** « 6 productions dans ce bloc. » */
    function _compteDuBloc(nombre) {
        if (nombre === 0) return 'Aucune production dans ce bloc.';
        return nombre === 1 ? '1 production dans ce bloc.' : `${nombre} productions dans ce bloc.`;
    }

    /**
     * Les lignes d'état des deux cartes (maquette : « 6 productions dans ce bloc. Chaque production retenue vaut 16,25 %
     * de la note. »). La part est le poids du bloc divisé par le nombre de productions qui comptent ; un bloc seul
     * pèse 100. Sous « selon la pondération », les parts diffèrent : la phrase le dit.
     * @returns {{selection: string, obligatoires: string}}
     */
    function lignesDEtat(etat, rangement) {
        const deuxBlocs = etat.selection.actif && etat.obligatoires.actif;
        const nbSelection = duBloc(rangement, 'selection').length;
        const obligatoires = duBloc(rangement, 'obligatoires');
        const poidsSelection = deuxBlocs ? etat.selection.poids : 100;
        const poidsObligatoires = deuxBlocs ? etat.obligatoires.poids : 100;
        const retenues = Math.min(etat.selection.nombre, nbSelection);
        let selection = _compteDuBloc(nbSelection);
        if (etat.selection.actif && retenues > 0) {
            selection += ` Chaque production retenue vaut ${pourcent(poidsSelection / retenues)} de la note.`;
        }
        let ligneObligatoires = _compteDuBloc(obligatoires.length);
        if (etat.obligatoires.actif && obligatoires.length > 0) {
            const selonPonderation = etat.obligatoires.repartition === 'ponderation' && window.repartitionSelonPonderationPossible(obligatoires);
            ligneObligatoires += selonPonderation
                ? ` Les productions du bloc Obligatoires se partagent ${pourcent(poidsObligatoires)} de la note selon la pondération de chacune.`
                : ` Chaque production vaut ${pourcent(poidsObligatoires / obligatoires.length)} de la note.`;
        }
        return { selection, obligatoires: ligneObligatoires };
    }

    /** La phrase sous le réglage de la non-remise (la première : maquette ; la seconde : à relire). */
    function phraseNonRemise(nonRemise) {
        return nonRemise === 'ignoree'
            ? 'Une production non remise est ignorée, même une fois les notes finales cochées.'
            : 'Une obligatoire non remise vaut 0 une fois les notes finales cochées.';
    }

    /**
     * « Total des deux blocs : 100 %. » (maquette) ; hors de 100, les mots qui existaient avant le lot. Vide quand un
     * seul bloc est utilisé : son poids ne sert pas.
     * @returns {{texte: string, etat: ('juste'|'manque'|'depasse'|'aucun')}}
     */
    function texteDuTotal(etat) {
        if (!(etat.selection.actif && etat.obligatoires.actif)) return { texte: '', etat: 'aucun' };
        const total = etat.selection.poids + etat.obligatoires.poids;
        if (total === 100) return { texte: `Total des deux blocs : ${pourcent(total)}.`, etat: 'juste' };
        if (total < 100) return { texte: `Total : ${pourcent(total)} (il manque ${pourcent(100 - total)})`, etat: 'manque' };
        return { texte: `Total : ${pourcent(total)} (dépasse de ${pourcent(total - 100)})`, etat: 'depasse' };
    }

    const DEBUT_PAR_REGLE = {
        meilleurs: { un: 'La meilleure', plusieurs: (n) => `Les ${n} meilleures` },
        recents: { un: 'La plus récente', plusieurs: (n) => `Les ${n} plus récentes` },
        'recents-meilleurs': { un: 'La plus récente parmi la meilleure moitié', plusieurs: (n) => `Les ${n} plus récentes parmi la meilleure moitié` }
    };

    /**
     * « Ta note, en clair » : une phrase par bloc utilisé, puis la terminale. Les trois phrases de la maquette, et
     * leurs variantes (les plus récentes, parmi les meilleures, selon la pondération, un seul bloc, une seule
     * production, pas de terminale), à relire par Grégoire.
     * @returns {string[]}
     */
    function phrasesEnClair(etat, rangement, avecTerminale) {
        const deuxBlocs = etat.selection.actif && etat.obligatoires.actif;
        const part = (poids) => (deuxBlocs ? `pour ${pourcent(poids)}` : 'pour toute la note');
        const phrases = [];
        if (etat.selection.actif) {
            const nb = duBloc(rangement, 'selection').length;
            const n = etat.selection.nombre;
            const debut = DEBUT_PAR_REGLE[etat.selection.regle || 'meilleurs'];
            if (nb === 1) {
                // Une seule production dans le bloc : rien n'est comparé, la règle ne se dit pas.
                phrases.push(`La production du bloc Sélection compte ${part(etat.selection.poids)}.`);
            } else {
                const sujet = n === 1 ? debut.un : debut.plusieurs(n);
                phrases.push(`${sujet} des ${nb} productions du bloc Sélection ${n === 1 ? 'compte' : 'comptent'} ${part(etat.selection.poids)}.`);
            }
        }
        if (etat.obligatoires.actif) {
            const productions = duBloc(rangement, 'obligatoires');
            const nb = productions.length;
            const selonPonderation = etat.obligatoires.repartition === 'ponderation' && window.repartitionSelonPonderationPossible(productions);
            const sujet = nb === 1 ? 'La production du bloc Obligatoires compte' : `Les ${nb} productions du bloc Obligatoires comptent`;
            const maniere = nb === 1 ? '' : (selonPonderation ? ', selon la pondération de chacune' : ', à parts égales');
            phrases.push(`${sujet} ${part(etat.obligatoires.poids)}${maniere}.`);
        }
        if (avecTerminale) phrases.push('L\'évaluation terminale compte à part, selon sa pondération.');
        return phrases;
    }

    /** « A1, A2 et A3 » */
    function _enumerer(titres) {
        if (titres.length <= 1) return titres.join('');
        return titres.slice(0, -1).join(', ') + ' et ' + titres[titres.length - 1];
    }

    /**
     * Ce que le geste « Utiliser ce bloc » annonce quand il active le second bloc (décision 4) : les productions
     * écrites, nommées pour qu'on puisse défaire à la main, et celles qui gardent la catégorie qu'elles portaient.
     * @returns {?{titre: string, detail: string}} null quand rien n'est écrit ni gardé
     */
    function annonceSecondBloc(plan, blocOrigine) {
        const phrases = [];
        const n = plan.aEcrire.length;
        if (n > 0) {
            phrases.push(`${n === 1 ? '1 production rangée' : n + ' productions rangées'} dans le bloc ${NOM_DU_BLOC[blocOrigine]} : `
                + `${_enumerer(plan.aEcrire.map(p => '«' + INSECABLE + p.titre + INSECABLE + '»'))}.`);
        }
        if (plan.gardees.length > 0) {
            const nomDe = (categorie) => (categorie === 'obligatoire' ? NOM_DU_BLOC.obligatoires : NOM_DU_BLOC.selection);
            phrases.push(`${plan.gardees.length === 1 ? '1 production garde le bloc qu\'elle portait déjà' : plan.gardees.length + ' productions gardent le bloc qu\'elles portaient déjà'} : `
                + `${_enumerer(plan.gardees.map(p => '«' + INSECABLE + p.titre + INSECABLE + '» (' + nomDe(p.categorie) + ')'))}.`);
        }
        if (phrases.length === 0) return null;
        return { titre: 'Les deux blocs sont utilisés', detail: phrases.join(' ') };
    }

    /** Ce que le geste annonce quand il ne garde qu'un bloc. @returns {?{titre: string, detail: string}} */
    function annonceUnSeulBloc(plan, blocGarde) {
        const liste = (productions) => _enumerer(productions.map(p => '«' + INSECABLE + p.titre + INSECABLE + '»'));
        if (plan.entrent.length > 0) {
            const n = plan.entrent.length;
            return {
                titre: `Seul le bloc ${NOM_DU_BLOC[blocGarde]} est utilisé`,
                detail: `Avec des artefacts, chaque artefact compte dans le bloc utilisé. ${n === 1 ? '1 production entre' : n + ' productions entrent'} dans le bloc ${NOM_DU_BLOC[blocGarde]} : ${liste(plan.entrent)}.`
            };
        }
        if (plan.sortent.length > 0) {
            const n = plan.sortent.length;
            return {
                titre: `Seul le bloc ${NOM_DU_BLOC[blocGarde]} est utilisé`,
                detail: `${n === 1 ? '1 production passe' : n + ' productions passent'} hors de la note : ${liste(plan.sortent)}.`
            };
        }
        return null;
    }

    window.FicheDeuxBlocs = {
        REGLES, CATEGORIE_DU_BLOC, NOM_DU_BLOC,
        etatDepuisConfiguration, ecrireDansConfiguration, rangerLesProductions,
        planActiverSecondBloc, planRevenirAUnBloc,
        raisonPartsEgales, lignesDEtat, phraseNonRemise, texteDuTotal, phrasesEnClair,
        annonceSecondBloc, annonceUnSeulBloc
    };
})();
