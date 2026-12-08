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
 * Le rangement se lit par le lecteur unique du registre (`blocDeLaProduction`) quand les deux blocs sont utilisés : le
 * rangement PROPRE à la pratique (`configuration.categories.rangement`), sinon la catégorie de la production, lecture
 * de repli d'une pratique jamais rouverte. Un seul bloc utilisé : `configuration.productionsExclues`.
 * Depuis le 29 nov. 2026 (soir), aucun geste de la fiche n'écrit plus la catégorie d'une production : le premier geste
 * de rangement donne à la pratique une copie ENTIÈRE de ce qu'elle lisait (`rangementDeDepart`), puis s'y applique.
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
            // Le bloc Sélection seul : son nombre est celui du portfolio. Sinon (les deux blocs, où le nombre vit dans
            // `categories.selection` ; le bloc Obligatoires seul), celui du portfolio reste tel qu'il était.
            nombreARetenir: (etat.selection.actif && !deuxBlocs) ? etat.selection.nombre : (avant.nombreARetenir || etat.selection.nombre),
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
        const rangementPropre = window.rangementPropreDeLaPratique(configuration);
        configuration.categories = { actif: deuxBlocs, selection, obligatoires };
        // Le rangement propre à la pratique n'a pas de champ dans les cartes : il reste (seuls les gestes de la liste l'écrivent).
        if (rangementPropre) configuration.categories.rangement = rangementPropre;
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
            const blocDe = (p) => window.blocDeLaProduction(config, p);
            const lignes = liste
                // Hors du pool, seul le bloc Obligatoires agit (la production vaut 0 une fois les notes finales cochées) :
                // elle se montre, signalée, pour qu'on puisse la sortir du bloc.
                .filter(p => auPool(p) || blocDe(p) === 'obligatoire')
                .map(p => {
                    const bloc = blocDe(p);
                    const position = bloc === 'obligatoire' ? 'obligatoires' : (bloc === 'selection' && auPool(p) ? 'selection' : 'hors');
                    return {
                        production: p, position,
                        offertes: { selection: auPool(p), obligatoires: auPool(p) || position === 'obligatoires', hors: true },
                        horsDuPortfolio: position === 'obligatoires' && !auPool(p)
                    };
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

    /** Les productions du trimestre, cours par cours (une production sans cours appartient à chacun, comme au filtre de modes.js). */
    function _productionsParCours(productions) {
        const liste = (productions || []).filter(Boolean);
        const cours = [...new Set(liste.map(p => p.coursId).filter(Boolean))];
        if (cours.length === 0) return [liste];
        return cours.map(c => liste.filter(p => !p.coursId || p.coursId === c));
    }

    /**
     * LE RANGEMENT ENTIER QUE LA PRATIQUE LISAIT, sous la forme qu'elle portera (`{ idDeProduction: 'selection' |
     * 'obligatoire' }`). C'est la copie que le premier geste de rangement lui donne, avant de s'y appliquer.
     *   - Elle porte déjà son rangement : une copie de celui-ci.
     *   - Les deux blocs, sans rangement propre : la catégorie de CHAQUE production du trimestre qui en porte une (tous
     *     les cours, pas seulement le cours actif : une copie partielle ferait sortir des productions de la note).
     *   - Un seul bloc : chaque production que ce bloc contenait, cours par cours, y reste.
     * Pure : ne lit que ses arguments, n'écrit rien.
     * @param {Object} configuration
     * @param {Array} productionsDuTrimestre - toutes les productions du trimestre, diagnostiques retirées
     * @returns {Object}
     */
    function rangementDeDepart(configuration, productionsDuTrimestre) {
        const config = configuration || {};
        const propre = window.rangementPropreDeLaPratique(config);
        const modele = lireModele(config);
        const rangement = {};
        if (modele.rangement === 'categorie') {
            if (propre) return Object.assign({}, propre);
            (productionsDuTrimestre || []).forEach(p => {
                const bloc = window.blocDeLaProduction(config, p);
                if (bloc) rangement[p.id] = bloc;
            });
            return rangement;
        }
        _productionsParCours(productionsDuTrimestre).forEach(productions => {
            const terminale = window.identifierProductionTerminale(productions);
            const range = rangerLesProductions(config, productions, terminale ? terminale.id : null);
            range.lignes.filter(l => l.position !== 'hors').forEach(l => { rangement[l.production.id] = CATEGORIE_DU_BLOC[l.position]; });
        });
        return rangement;
    }

    /**
     * Le rangement propre de la pratique après qu'UNE production a changé de position (les deux blocs utilisés).
     * @param {string} position - 'selection' | 'obligatoires' | 'hors'
     * @returns {Object} le rangement à écrire dans `configuration.categories.rangement`
     */
    function rangementApresGeste(configuration, productionsDuTrimestre, productionId, position) {
        const rangement = rangementDeDepart(configuration, productionsDuTrimestre);
        if (position === 'hors') delete rangement[productionId];
        else rangement[productionId] = CATEGORIE_DU_BLOC[position];
        return rangement;
    }

    /**
     * DÉCISION 4 DU 29 NOV. 2026, revue le soir — activer le second bloc. Le rangement se lisait dans le pool de la
     * pratique ; il se lira dans le rangement PROPRE à la pratique. Le geste y range dans le bloc d'origine chaque
     * production que ce bloc contenait. Rien n'est écrit sur les productions, et la catégorie qu'une production
     * porterait déjà n'est pas lue : la pratique garde ce que sa fiche montrait.
     * @param {Object} configuration - AVANT le geste (un seul bloc)
     * @param {Array} productionsDuTrimestre
     * @returns {{rangement: Object, rangees: Array<{id, titre}>, blocOrigine: string}}
     */
    function planActiverSecondBloc(configuration, productionsDuTrimestre) {
        const modele = lireModele(configuration);
        const rangement = rangementDeDepart(configuration, productionsDuTrimestre);
        const rangees = (productionsDuTrimestre || []).filter(p => p && rangement[p.id])
            .map(p => ({ id: p.id, titre: p.titre || 'Sans titre' }));
        return { rangement, rangees, blocOrigine: modele.selection ? 'selection' : 'obligatoires' };
    }

    /**
     * Le geste inverse : ne garder qu'un bloc. Le rangement se lira dans le pool de la pratique. Sans artefact, les
     * productions qui n'étaient pas dans le bloc gardé sont écartées (`productionsExclues`), pour que le bloc garde les
     * siennes. Avec des artefacts, les productions écartées n'agissent pas : tous les artefacts entrent dans le bloc gardé.
     * Rien n'est retiré : ni la catégorie des productions, ni le rangement propre de la pratique (il ne sert plus tant
     * qu'un seul bloc est utilisé).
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
     * quand il l'est. Textes acceptés par Grégoire le 29 nov. 2026.
     */
    function raisonPartsEgales(rangement) {
        const productions = duBloc(rangement, 'obligatoires');
        if (window.repartitionSelonPonderationPossible(productions)) return null;
        if (productions.length === 0) {
            return 'Les productions du bloc Obligatoires compteront à parts égales tant que tu n\'auras rangé aucune production dans ce bloc.';
        }
        if (productions.some(p => p.type === 'artefact-portfolio')) {
            return 'Les productions du bloc Obligatoires comptent à parts égales, parce que ce bloc contient des artefacts. Un artefact fait partie d\'un portfolio, et c\'est le portfolio qui porte la pondération.';
        }
        return 'Les productions du bloc Obligatoires comptent à parts égales, parce qu\'au moins une de ces productions n\'a pas de pondération.';
    }

    /** « 6 productions dans ce bloc. » */
    function _compteDuBloc(nombre) {
        if (nombre === 0) return 'Aucune production dans ce bloc.';
        return nombre === 1 ? '1 production dans ce bloc.' : `${nombre} productions dans ce bloc.`;
    }

    /**
     * LA PART DE CHAQUE BLOC DANS LA NOTE DU PORTFOLIO, en pourcentage, TELLE QUE LE CALCUL L'APPLIQUE
     * (`calculerNoteDeuxBlocs`, pratique-registre.js) : le seul endroit où la fiche la lit (4 déc. 2026).
     *   - un seul bloc utilisé : ce bloc pèse 100 ;
     *   - les deux blocs utilisés et l'un des deux sans production : l'autre pèse 100 (le calcul ne pondère que deux
     *     blocs qui ont chacun une copie) ; la part du bloc vide est celle qu'il AURA dès sa première production ;
     *   - les deux blocs remplis : chaque poids saisi, divisé par la somme des deux (65 et 35 : 65 et 35 ; 65 et 20 :
     *     76,47 et 23,53).
     * La fiche parle des productions, pas d'un·e étudiant·e : qui n'a encore aucune copie dans un bloc voit l'autre bloc
     * faire toute sa note (limite connue, gardée).
     * @returns {{selection: number, obligatoires: number, selectionVide: boolean, obligatoiresVide: boolean,
     *            aVenir: {selection: number, obligatoires: number}}}
     *   `selectionVide`, `obligatoiresVide` : seulement quand les deux blocs sont utilisés ; `aVenir` : les parts des deux
     *   blocs une fois remplis l'un et l'autre.
     */
    function partsDesBlocs(etat, rangement) {
        const deuxBlocs = etat.selection.actif && etat.obligatoires.actif;
        if (!deuxBlocs) return { selection: 100, obligatoires: 100, selectionVide: false, obligatoiresVide: false, aVenir: { selection: 100, obligatoires: 100 } };
        const somme = etat.selection.poids + etat.obligatoires.poids;
        // Une somme nulle n'a pas de part à dire (le calcul diviserait par zéro) : les poids saisis, tels quels.
        const aVenir = somme > 0
            ? { selection: etat.selection.poids * 100 / somme, obligatoires: etat.obligatoires.poids * 100 / somme }
            : { selection: etat.selection.poids, obligatoires: etat.obligatoires.poids };
        const selectionVide = duBloc(rangement, 'selection').length === 0;
        const obligatoiresVide = duBloc(rangement, 'obligatoires').length === 0;
        if (selectionVide === obligatoiresVide) return Object.assign({ selectionVide, obligatoiresVide, aVenir }, aVenir);
        return { selection: selectionVide ? aVenir.selection : 100, obligatoires: obligatoiresVide ? aVenir.obligatoires : 100, selectionVide, obligatoiresVide, aVenir };
    }

    /**
     * Les lignes d'état des deux cartes (maquette : « 6 productions dans ce bloc. Chaque production retenue vaut 16,25 %
     * de la note. »). La part est le poids du bloc divisé par le nombre de productions qui comptent ; un bloc seul
     * pèse 100. Sous « selon la pondération », les parts diffèrent : la phrase le dit.
     * Décision de Grégoire (29 nov. 2026) : quand le cours a une évaluation terminale, toute ligne qui donne un
     * pourcentage ajoute « , sans compter l'évaluation terminale ». Le pourcentage reste celui des poids saisis.
     * ↻ 2 déc. 2026 (retouches de la 1.262, cas 1, texte accepté par Grégoire) : le pourcentage affiché est celui que le
     * calcul applique. Un bloc Obligatoires vide n'a aucune copie : le calcul (`calculerNoteDeuxBlocs`) donne alors toute
     * la part du portfolio au bloc Sélection, qui pèse 100 tant que l'autre est vide.
     * ↻ 4 déc. 2026 (fermer la notation, point 4) : deux pourcentages restaient ceux des poids saisis. Le cas miroir (le
     * bloc Sélection vide : le bloc Obligatoires pèse 100), et deux blocs dont les poids ne totalisent pas 100 (le calcul
     * divise par leur somme : 65 et 20 font 76,47 et 23,53). Les parts se lisent maintenant à `partsDesBlocs`.
     * @param {boolean} avecTerminale
     * @returns {{selection: string, obligatoires: string}}
     */
    function lignesDEtat(etat, rangement, avecTerminale) {
        const nbSelection = duBloc(rangement, 'selection').length;
        const obligatoires = duBloc(rangement, 'obligatoires');
        const parts = partsDesBlocs(etat, rangement);
        const poidsSelection = parts.selection;
        const poidsObligatoires = parts.obligatoires;
        const retenues = Math.min(etat.selection.nombre, nbSelection);
        const sansLaTerminale = avecTerminale ? ', sans compter l\'évaluation terminale' : '';
        const deLaNote = 'de la note' + sansLaTerminale;
        let selection = _compteDuBloc(nbSelection);
        if (etat.selection.actif && retenues > 0) {
            selection += nbSelection === 1
                ? ` Cette production vaut ${pourcent(poidsSelection)} ${deLaNote}.`
                : ` Chaque production retenue vaut ${pourcent(poidsSelection / retenues)} ${deLaNote}.`;
        }
        let ligneObligatoires = _compteDuBloc(obligatoires.length);
        if (etat.obligatoires.actif && obligatoires.length > 0) {
            const selonPonderation = etat.obligatoires.repartition === 'ponderation' && window.repartitionSelonPonderationPossible(obligatoires);
            if (selonPonderation) {
                // Texte 6 et 6 bis (Grégoire, 29 nov. 2026) : l'ajout de la terminale va à la fin de la phrase.
                ligneObligatoires += ` Les productions du bloc Obligatoires se partagent ${pourcent(poidsObligatoires)} de la note selon la pondération de chacune${sansLaTerminale}.`;
            } else if (obligatoires.length === 1) {
                ligneObligatoires += ` Cette production vaut ${pourcent(poidsObligatoires)} ${deLaNote}.`;
            } else {
                ligneObligatoires += ` Chaque production vaut ${pourcent(poidsObligatoires / obligatoires.length)} ${deLaNote}.`;
            }
        }
        return { selection, obligatoires: ligneObligatoires };
    }

    /**
     * Une pratique à deux blocs qui ne range AUCUNE production du trimestre, alors que le trimestre en a : sa note ne
     * peut pas se calculer. Le cas d'une pratique importée ou partagée, dont le rangement nomme les productions d'un
     * autre trimestre (elles restent dans son rangement, rien n'est effacé). La fiche le dit ; le message part dès
     * qu'une production est rangée. Texte de Grégoire (29 nov. 2026).
     * @returns {?string}
     */
    function alerteAucuneProductionRangee(rangement) {
        if (!rangement.deuxBlocs || rangement.lignes.length === 0 || rangement.lignes.some(l => l.position !== 'hors')) return null;
        return 'Cette pratique ne range encore aucune production de ce trimestre. La note ne peut donc pas se calculer. '
            + 'Range tes productions dans « Où va chaque production ».';
    }

    /** La phrase sous le réglage de la non-remise (textes acceptés par Grégoire le 29 nov. 2026). */
    function phraseNonRemise(nonRemise) {
        return nonRemise === 'ignoree'
            ? 'Une production non remise est ignorée, même une fois les notes finales cochées.'
            : 'Une production non remise vaut 0 une fois les notes finales cochées.';
    }

    /**
     * DÉCISION DU 29 NOV. 2026 (soir) — une production du bloc Obligatoires qui ne fait pas partie du portfolio : le
     * calcul ne change pas, la fiche la signale sous sa ligne. La première phrase est posée par Cowork ; la seconde dit
     * le geste qui corrige (vérifié : rangée « Hors de la note », la production n'est plus comptée). Acceptés par Grégoire.
     */
    function alerteHorsDuPortfolio() {
        return 'Cette production est dans le bloc Obligatoires, mais elle ne fait pas partie du portfolio. Une fois les notes finales cochées, '
            + 'elle compte pour 0, même évaluée. Pour que cette production ne compte plus pour 0, range-la « Hors de la note ».';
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
     * La tournure qui dit la règle du bloc Sélection, pour N productions à retenir : les six tournures validées par
     * Grégoire le 29 nov. 2026, et aucune autre. Lue aussi par le profil et par le PDF (dernière retouche du 29 nov.).
     * Une règle inconnue se dit « Les N meilleures », comme le calcul la traite.
     * @param {string} regle - 'meilleurs' | 'recents' | 'recents-meilleurs'
     * @param {number} n
     * @returns {string} commence par une majuscule
     */
    function sujetDeLaRegle(regle, n) {
        const debut = DEBUT_PAR_REGLE[regle] || DEBUT_PAR_REGLE.meilleurs;
        return Number(n) === 1 ? debut.un : debut.plusieurs(n);
    }

    /**
     * « Ta note, en clair » : une phrase par bloc utilisé, puis la terminale. Les trois phrases de la maquette, et
     * leurs variantes (les plus récentes, parmi les meilleures, selon la pondération, un seul bloc, une seule
     * production, pas de terminale), à relire par Grégoire.
     * ↻ 2 déc. 2026 (retouches de la 1.262, cas 1, textes acceptés par Grégoire, 9 h 33 à 9 h 35) : les deux blocs utilisés
     * et le bloc Obligatoires vide, le bloc Sélection compte pour toute la note (le calcul ne pondère que deux blocs qui
     * ont chacun une copie), et le bloc Obligatoires ne dit plus « Les 0 productions… comptent pour 35 % ».
     * @returns {string[]}
     */
    function phrasesEnClair(etat, rangement, avecTerminale) {
        const deuxBlocs = etat.selection.actif && etat.obligatoires.actif;
        const parts = partsDesBlocs(etat, rangement);
        // La part d'un bloc rempli : « pour 65 % », ou toute la note quand l'autre bloc est vide (ou n'est pas utilisé).
        const part = (bloc) => {
            if (!deuxBlocs) return 'pour toute la note';
            const autreVide = bloc === 'selection' ? parts.obligatoiresVide : parts.selectionVide;
            if (autreVide) return `pour toute la note, tant que le bloc ${NOM_DU_BLOC[bloc === 'selection' ? 'obligatoires' : 'selection']} est vide`;
            return `pour ${pourcent(parts[bloc])}`;
        };
        const phrases = [];
        if (etat.selection.actif) {
            const nb = duBloc(rangement, 'selection').length;
            const n = etat.selection.nombre;
            if (nb === 0) {
                phrases.push(_phraseDuBlocVide('selection', deuxBlocs, parts));
            } else if (nb === 1) {
                // Une seule production dans le bloc : rien n'est comparé, la règle ne se dit pas.
                phrases.push(`La production du bloc Sélection compte ${part('selection')}.`);
            } else {
                const sujet = sujetDeLaRegle(etat.selection.regle, n);
                phrases.push(`${sujet} des ${nb} productions du bloc Sélection ${n === 1 ? 'compte' : 'comptent'} ${part('selection')}.`);
            }
        }
        if (etat.obligatoires.actif) {
            const productions = duBloc(rangement, 'obligatoires');
            const nb = productions.length;
            if (nb === 0) {
                phrases.push(_phraseDuBlocVide('obligatoires', deuxBlocs, parts));
            } else {
                const selonPonderation = etat.obligatoires.repartition === 'ponderation' && window.repartitionSelonPonderationPossible(productions);
                const sujet = nb === 1 ? 'La production du bloc Obligatoires compte' : `Les ${nb} productions du bloc Obligatoires comptent`;
                const maniere = nb === 1 ? '' : (selonPonderation ? ', selon la pondération de chacune' : ', à parts égales');
                // Validé par Grégoire le 6 déc. 2026, texte inchangé (mot du 4 déc. ; cas miroir, le bloc Sélection vide) : la manière passe avant « tant que… », pour
                // que la phrase ne finisse pas sur « …est vide, à parts égales ».
                const suite = parts.selectionVide
                    ? `pour toute la note${maniere}, tant que le bloc Sélection est vide`
                    : `${part('obligatoires')}${maniere}`;
                phrases.push(`${sujet} ${suite}.`);
            }
        }
        if (avecTerminale) phrases.push('L\'évaluation terminale compte à part, selon sa pondération.');
        return phrases;
    }

    /**
     * La phrase d'un bloc utilisé qui ne contient aucune production.
     *   - Les deux blocs utilisés, l'autre rempli, bloc Obligatoires vide : Validé par Grégoire le 6 déc. 2026 (3 h 10), posé tel quel. La phrase
     *     acceptée le 2 déc. (« Dès qu'il en contiendra une, il comptera pour… ») nomme maintenant le bloc, comme sa symétrique.
     *   - Validé par Grégoire le 6 déc. 2026, texte inchangé (mot du 4 déc.) : le bloc Sélection vide (cas miroir) ; chaque phrase y nomme le bloc dont elle parle.
     *   - Validé par Grégoire le 6 déc. 2026, texte inchangé (mot du 4 déc.) : un bloc vide sans part à venir à dire (utilisé seul, ou les deux blocs vides). Avant :
     *     « Les 6 meilleures des 0 productions du bloc Sélection comptent pour toute la note. »
     */
    function _phraseDuBlocVide(bloc, deuxBlocs, parts) {
        const nom = NOM_DU_BLOC[bloc];
        const vide = `Le bloc ${nom} ne contient encore aucune production.`;
        const autreVide = bloc === 'selection' ? parts.obligatoiresVide : parts.selectionVide;
        if (!deuxBlocs || autreVide) return vide;
        if (bloc === 'obligatoires') return `${vide} Dès que le bloc Obligatoires contiendra une production, le bloc Obligatoires comptera pour ${pourcent(parts.aVenir.obligatoires)}.`;
        return `${vide} Dès que le bloc Sélection contiendra une production, le bloc Sélection comptera pour ${pourcent(parts.aVenir.selection)}.`;
    }

    /** « A1, A2 et A3 » */
    function _enumerer(titres) {
        if (titres.length <= 1) return titres.join('');
        return titres.slice(0, -1).join(', ') + ' et ' + titres[titres.length - 1];
    }

    /**
     * Ce que le geste « Utiliser ce bloc » annonce quand il active le second bloc (décision 4) : les productions rangées
     * dans le bloc d'origine, nommées pour qu'on puisse défaire à la main. Le rangement est écrit dans la pratique.
     * ↻ 4 déc. 2026 (fermer la notation, point 3) : le rangement écrit couvre tout le trimestre (une pratique peut servir
     * plusieurs cours, et une production absente du rangement serait hors de la note), mais l'annonce ne nommait que les
     * productions du cours ouvert. `plan.ailleurs` : le nombre de productions rangées qui sont d'un autre cours ; l'annonce
     * le dit en une phrase, sans les nommer (elles ne sont pas à l'écran).
     * @param {Object} plan - `planActiverSecondBloc` ; `rangees` : celles du cours ouvert ; `ailleurs` (facultatif) : le
     *   nombre de productions des autres cours du trimestre rangées par le même geste
     * @returns {?{titre: string, detail: string}} null quand aucune production n'est rangée
     */
    function annonceSecondBloc(plan) {
        const n = plan.rangees.length;
        const ailleurs = Number(plan.ailleurs) || 0;
        if (n === 0 && ailleurs === 0) return null;
        const bloc = NOM_DU_BLOC[plan.blocOrigine];
        const phrases = [];
        if (n > 0) {
            phrases.push(`${n === 1 ? '1 production rangée' : n + ' productions rangées'} dans le bloc ${bloc} : `
                + `${_enumerer(plan.rangees.map(p => '«' + INSECABLE + p.titre + INSECABLE + '»'))}.`);
        }
        // Validé par Grégoire le 6 déc. 2026, texte inchangé (mot du 4 déc.) (lu par l'enseignant·e, dans l'annonce) : la phrase nomme la pratique et le bloc.
        if (ailleurs === 1) phrases.push(`La production d'un autre cours du trimestre est aussi rangée dans le bloc ${bloc} de cette pratique.`);
        else if (ailleurs > 1) phrases.push(`Les ${ailleurs} productions des autres cours du trimestre sont aussi rangées dans le bloc ${bloc} de cette pratique.`);
        return { titre: 'Les deux blocs sont utilisés', detail: phrases.join(' ') };
    }

    /** Ce que le geste annonce quand il ne garde qu'un bloc (textes 18 et 19, acceptés le 29 nov. 2026). @returns {?{titre: string, detail: string}} */
    function annonceUnSeulBloc(plan, blocGarde) {
        const liste = (productions) => _enumerer(productions.map(p => '«' + INSECABLE + p.titre + INSECABLE + '»'));
        if (plan.entrent.length > 0) {
            const n = plan.entrent.length;
            return {
                titre: `Seul le bloc ${NOM_DU_BLOC[blocGarde]} est utilisé`,
                detail: `Tous les artefacts du portfolio comptent dans ce bloc. ${n === 1 ? '1 artefact y entre' : n + ' artefacts y entrent'} : ${liste(plan.entrent)}.`
            };
        }
        if (plan.sortent.length > 0) {
            const n = plan.sortent.length;
            return {
                titre: `Seul le bloc ${NOM_DU_BLOC[blocGarde]} est utilisé`,
                // La liste permet ce retour : une production écartée y garde la position du bloc utilisé (`offertes`).
                detail: `${n === 1 ? '1 production ne compte plus' : n + ' productions ne comptent plus'} dans la note : ${liste(plan.sortent)}. `
                    + `Tu peux ${n === 1 ? 'la' : 'les'} remettre dans la note depuis la liste « Où va chaque production ».`
            };
        }
        return null;
    }

    window.FicheDeuxBlocs = {
        REGLES, CATEGORIE_DU_BLOC, NOM_DU_BLOC,
        etatDepuisConfiguration, ecrireDansConfiguration, rangerLesProductions,
        rangementDeDepart, rangementApresGeste, planActiverSecondBloc, planRevenirAUnBloc,
        raisonPartsEgales, partsDesBlocs, lignesDEtat, phraseNonRemise, alerteHorsDuPortfolio, alerteAucuneProductionRangee, texteDuTotal, phrasesEnClair, sujetDeLaRegle,
        annonceSecondBloc, annonceUnSeulBloc
    };
})();
