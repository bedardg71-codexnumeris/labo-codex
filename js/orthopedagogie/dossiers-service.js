/**
 * LES DOSSIERS D'UN SERVICE : orthopédagogie, lot 1 (2 déc. 2026)
 *
 * Mandat : plans de travail/RAPPORT-2026-12-02-ortho-lot-1.md. Schéma détaillé : docs/orthopedagogie/SCHEMA-dossiers-service.md.
 *
 * PROPRIÉTAIRE et SEUL ÉCRIVAIN de la clé GLOBALE `dossiersService` (inscrite à `CLES_GLOBALES`, js/trimestres.js, comme
 * `registreLongitudinal`) : le magasin d'un service vit HORS trimestre. Un dossier traverse les années ; aucun trimestre
 * ne le porte, `supprimerTrimestre` ne l'atteint pas, la Réserve ne l'emporte pas, le codex l'emporte. En démonstration,
 * tout va à `demo_dossiersService`, jamais à la clé réelle.
 *
 * LES QUATRE ÉTAGES, dans cet ordre (décision de Grégoire, 2 déc. 2026) :
 *   le DOSSIER (un par élève, ouvert en permanence ; son identité est la sienne, le DA n'en est qu'un attribut)
 *     > l'ÉPISODE DE SERVICE (un début, une fin, plusieurs possibles)
 *       > l'INTERVENTION (la réponse à un besoin pendant un épisode)
 *       > la SÉANCE (une date et sa description ; `interventionId` facultatif, vide dans ce lot)
 * Le lot 1 (2 déc. 2026) offrait le dossier et la séance. Le lot 2 (3 déc. 2026) offre l'épisode (fermer, rouvrir, en
 * ouvrir un nouveau) et l'intervention (un nom, le besoin auquel elle répond, un début, une fin facultative), à laquelle
 * une séance de son épisode peut se rattacher. ON NE SUPPRIME RIEN : un épisode se ferme, une intervention se termine,
 * et les deux se défont (rouvrir, reprendre). Le lot 2 remplit des champs que le lot 1 avait prévus (`episode.fin`,
 * `episode.interventions`, `seance.interventionId`), et son amendement du 2 déc. en ajoute UN : `episodeId` sur une
 * observation sans séance. Le schéma est donc à la VERSION 2 (voir `VERSION`, plus bas).
 *
 * LA BANQUE D'INTERVENTIONS n'est pas un stock : c'est la liste des noms d'interventions déjà employés dans le service,
 * lue dans les dossiers (`banqueInterventions`). Elle part vide et se remplit par l'usage.
 *
 * LES OBSERVATIONS sur un processus sont des inscriptions de « Par standards » (js/pratiques/inscriptions-cibles.js),
 * rangées ici : ce module donne aux modules de cibles un MAGASIN (`{ lire, modifier }`) et rien d'autre ne change chez
 * eux. Une observation porte TOUJOURS sa date ; elle se rattache à une séance quand il y en a une (`seanceId`), sans
 * obligation. On ajoute, on n'efface pas : une annulation est une entrée de plus.
 *
 * UNE ÉCHELLE PAR SERVICE (`echelleId`), rangée dans une LISTE (`echelles`) : le jour où un processus porte la sienne
 * (`cible.echelleId`), les dossiers déjà remplis ne sont pas réécrits. Chaque observation garde l'échelle de sa pose.
 *
 * LE CENTRE D'AIDE (lots A, C et D, 10 déc. 2026 ; plans de travail/PLAN-2026-12-10-centre-d-aide.md). Le TYPE d'un service
 * (`cours.typeService`, lu par `typeServiceDe`, modes.js) ne vit pas ici : ce module reçoit de la vue un `calage`
 * (`{ trimestreId, finDe }`) quand le service est un centre d'aide, et rien sinon. Avec un calage, L'ÉPISODE SE CALE SUR LE
 * TRIMESTRE : au plus un épisode par trimestre et par dossier (`episode.trimestreId`), ouvert, rouvert ou fermé sans
 * geste par `calerSurTrimestre` au moment d'une écriture. Sans calage (les services adaptés), rien ne change.
 * Trois ajouts au stock, tous FACULTATIFS, sans changer la version (comme le lot 4) : `service.coursEleves` (la courte
 * liste des cours des élèves, que le service définit), `episode.trimestreId` et `episode.coursEleveId` (le cours de
 * l'élève ce trimestre-là), `intervention.besoinsIds` (les processus du service auxquels elle répond ; les deux types).
 *
 * CORRIGER UN DOSSIER (1.290, lot A, 23 déc. 2026 ; décision de Grégoire, 22 déc. 2026, 21 h 53). Une séance se CORRIGE sur
 * place (`corrigerSeance` : l'ancien texte n'est pas gardé ; `modifieeLe` dit quand) et ses observations et ses relevés,
 * qui portent sa date, la suivent. Une séance se RETIRE (`retrait: { horodatage }`) : elle reste au dossier, barrée, et se
 * REPREND. Retirée, elle ne compte plus, ni ses observations, ni ses relevés (rien n'en est réécrit). TOUT CE QUI COMPTE
 * DES SÉANCES PASSE PAR UN SEUL LECTEUR : `seancesActives` (et `seancesActivesDeLEpisode`). Le besoin d'une intervention
 * se corrige (`corrigerBesoinIntervention`) ; un processus jamais employé se retire (`retirerProcessus`). Le mode
 * anonymisé filtre les textes libres À L'AFFICHAGE (`masqueDesNoms`), jamais dans le stock. Champs neufs FACULTATIFS,
 * version inchangée (2), comme le lot 4 et le centre d'aide.
 *
 * DÉTRUIRE UN DOSSIER (23 déc. 2026 ; décision de Grégoire, 23 déc. 2026, 21 h 13, après la revue de la Loi 25 :
 * plans de travail/REVUE-2026-12-23-inventaire-donnees-et-loi-25.md, § 2). « On ne supprime rien » protège un dossier EN
 * COURS ; un dossier dont tous les épisodes sont fermés se DÉTRUIT, à la main (`detruireDossier`) : le dossier, ses
 * observations (annulations comprises) et ses relevés partent pour de bon. Il en reste UNE TRACE SANS NOM NI DA dans
 * `service.dossiersDetruits` (`{ id, horodatage }`, champ FACULTATIF, version inchangée) : sans elle, la réunion avec un
 * codex plus ancien ramènerait le dossier. À la réunion, une destruction d'un côté L'EMPORTE, comme une annulation.
 * Aucune durée automatique : rien ne se détruit sans ce geste.
 *
 * AUCUNE NOTE : ce module ne calcule ni ne lit aucune note. Il lit le DERNIER niveau inscrit
 * (`NoteCibles.retenirParCible`, règle « recent »).
 *
 * Mots de l'écran : PROPOSÉS (plans de travail/TEXTES-2026-12-02-ortho-lot-1.md).
 */
(function () {
    'use strict';

    const CLE = 'dossiersService';
    const CLE_DEMO = 'demo_dossiersService';
    const FORMAT = 'dossiers-service';
    /*
     * VERSION 2 (2 déc. 2026, trouvé à l'essai de Grégoire) : une observation SANS séance porte `episodeId`, l'épisode en
     * cours au moment où elle est inscrite. Elle n'en change plus. En version 1, son épisode se déduisait de sa date :
     * fermer un épisode et en ouvrir un autre le même jour la faisait paraître dans le nouveau.
     * LA VERSION 1 SE LIT TELLE QUELLE : rien n'est réécrit à l'ouverture, aucune observation ancienne ne reçoit le
     * champ. Une observation sans `episodeId` garde la lecture par date (`episodeDeLaDate`). Le numéro de version du stock
     * passe à 2 au premier geste qui écrit, pas avant.
     */
    const VERSION = 2;

    const LONGUEUR_DESCRIPTION = 2000;
    const LONGUEUR_ETIQUETTE = 120;
    const LONGUEUR_CRITERE = 200;
    const LONGUEUR_CODE = 4;
    const LONGUEUR_NOM_NIVEAU = 60;
    const LONGUEUR_NOM_INTERVENTION = 120;
    const LONGUEUR_BESOIN = 600;
    const LONGUEUR_COURS_ELEVE = 40;
    const NOM_ECHELLE = 'Échelle du service';
    // Lot 4 (10 déc. 2026) : les codes d'une copie.
    const LONGUEUR_CODE_COPIE = 4;      // décision de Grégoire, 24 nov. 2026 : au-delà, un code couvre trop de la copie
    const LONGUEUR_NOM_CODE = 60;
    const LONGUEUR_FAMILLE = 60;
    const LONGUEUR_REMARQUE_RELEVE = 600;
    const SEUIL_DEPART = 30;            // 1 erreur aux 30 mots, comme à l'épreuve uniforme (24 nov. 2026) ; réglable
    const SEUIL_MAX = 1000;
    const MOTS_MAX = 100000;
    const COMPTE_MAX = 9999;
    // Deux types de codes (20 déc. 2026) : une erreur de langue entre dans le rapport erreurs-mots, un processus observé
    // est compté à part. Le champ `type` d'un code est ABSENT pour une erreur (les grilles d'avant n'en portent pas).
    const TYPE_ERREUR = 'erreur';
    const TYPE_PROCESSUS = 'processus';
    const TYPES_DE_CODE = Object.freeze([TYPE_ERREUR, TYPE_PROCESSUS]);
    // Rencontre ponctuelle (14 déc. 2026)
    const LONGUEUR_NOM_RENCONTRE = 120;

    /* ------------------------------------------------------------------ Les refus, en mots (PROPOSÉS, T83 à T98) */
    const MOTIFS = Object.freeze({
        STOCK_ILLISIBLE: 'Les dossiers enregistrés sur cet appareil sont illisibles : rien n\'a été écrit, pour ne rien écraser.',
        STOCK_PLUS_RECENT: 'Ces dossiers viennent d\'une version plus récente de l\'application : mets-la à jour avant d\'écrire.',
        SANS_SERVICE: 'Aucun service n\'est actif.',
        DOSSIER_INTROUVABLE: 'Ce dossier est introuvable.',
        DOSSIER_DEJA_OUVERT: 'Cet·te élève a déjà un dossier.',
        DOSSIER_EN_COURS: 'Ce dossier a un épisode en cours : il se détruit seulement quand tous ses épisodes sont fermés.',   // X1 (PROPOSÉ, 23 déc. 2026)
        SANS_NOM: 'Écris le nom ou le prénom de l\'élève.',
        DATE: 'La date n\'est pas valide : choisis une date dans le calendrier.',
        SEANCE_VIDE: 'Décris la séance en quelques mots.',
        SEANCE_INTROUVABLE: 'Cette séance est introuvable.',
        // Lot 2 (3 déc. 2026), PROPOSÉS : T160 à T171
        EPISODE_INTROUVABLE: 'Cet épisode de service est introuvable.',
        EPISODE_DEJA_FERME: 'Cet épisode de service est déjà fermé.',
        EPISODE_PAS_FERME: 'Cet épisode de service n\'est pas fermé.',
        EPISODE_DEJA_EN_COURS: 'Un épisode de service est déjà en cours : ferme-le d\'abord.',
        FIN_AVANT_DEBUT: 'La date de fin ne peut pas précéder la date de début.',
        FIN_AVANT_SEANCE: (date) => `Une séance de cet épisode est datée du ${date} : choisis une date de fin égale ou plus tardive.`,
        INTERVENTION_SANS_NOM: 'Donne un nom à l\'intervention.',
        INTERVENTION_SANS_BESOIN: 'Écris le besoin auquel cette intervention répond.',
        INTERVENTION_INTROUVABLE: 'Cette intervention est introuvable.',
        INTERVENTION_AUTRE_EPISODE: 'Cette intervention appartient à un autre épisode de service que la séance.',
        INTERVENTION_DEJA_TERMINEE: 'Cette intervention est déjà terminée.',
        INTERVENTION_PAS_TERMINEE: 'Cette intervention n\'est pas terminée.',
        // Lot 3, navigation et menu (7 déc. 2026), PROPOSÉS : T176 et T177 (TEXTES-2026-12-07-ortho-navigation-et-menu.md)
        INTERVENTION_NOM_INCONNU: 'Aucune intervention de ce service ne porte ce nom.',
        INTERVENTION_NOM_PRIS: 'Une autre intervention du service porte déjà ce nom : garde-les distinctes, choisis un autre nom.',
        // Centre d'aide (10 déc. 2026), PROPOSÉS : C40 à C44 (plans de travail/TEXTES-2026-12-10-centre-d-aide.md)
        BESOIN_INTROUVABLE: 'Un des éléments cochés n\'existe plus dans ce service. Recharge la page.',
        COURS_ELEVE_SANS_NOM: 'Donne un nom au cours.',
        COURS_ELEVE_DOUBLE: 'Un cours porte déjà ce nom.',
        COURS_ELEVE_INTROUVABLE: 'Ce cours est introuvable.',
        SANS_TRIMESTRE: 'Aucun trimestre n\'est actif.',
        SANS_PROCESSUS: 'Choisis un processus.',
        PROCESSUS_SANS_NOM: 'Donne un nom au processus.',
        PROCESSUS_DOUBLE: 'Un processus porte déjà ce nom.',
        ECHELLE_VIDE: 'L\'échelle a besoin d\'au moins deux niveaux.',
        NIVEAU_INCOMPLET: 'Chaque niveau a besoin d\'un code et d\'un nom.',
        CODE_DOUBLE: (code) => `Deux niveaux portent le code « ${code} » : chaque code doit être unique.`,
        CODE_INSCRIT: (code) => `Le niveau « ${code} » est déjà inscrit dans un dossier : tu peux changer son nom, pas le retirer ni changer son code.`,
        // Lot 4 (10 déc. 2026), les codes d'une copie, PROPOSÉS : T201 à T213 (TEXTES-2026-12-10-ortho-lot-4-codes-sur-copie.md)
        CODE_COPIE_INCOMPLET: 'Chaque code a besoin de ses lettres et d\'un nom.',                                          // T201
        CODE_COPIE_LONG: (code) => `Le code « ${code} » est trop long : 4 caractères au plus.`,                               // T202
        CODE_COPIE_ESPACE: (code) => `Le code « ${code} » contient une espace : écris-le d'un seul tenant.`,                   // T203
        CODE_COPIE_DOUBLE: (code) => `Deux codes s'écrivent « ${code} » : chaque code doit être unique.`,                       // T204
        CODE_COPIE_COMPTE: (code) => `Le code « ${code} » est déjà compté dans une production : tu peux changer son nom, son type ou sa famille, pas le retirer ni changer ses lettres.`,   // T205, retouché le 20 déc. 2026 (« son type »)
        SEUIL: 'Le seuil s\'écrit en mots : un nombre entier, de 1 à 1000.',                                                  // T206
        SANS_CODES: 'Ta grille de codes est vide : monte-la d\'abord, à l\'écran « Codes ».',                                  // T207
        MOTS_COPIE: 'Écris le nombre de mots de la production : un nombre entier, 1 ou plus.',                                     // T208
        COMPTE_CODE: (code) => `Le compte du code « ${code} » doit être un nombre entier, 0 ou plus.`,                         // T209
        CODE_COPIE_INCONNU: 'Un des codes comptés n\'est plus dans ta grille : ferme le relevé et rouvre-le.',                  // T210
        RELEVE_INTROUVABLE: 'Ce relevé est introuvable.',                                                                      // T211
        RELEVE_DEJA_ANNULE: 'Ce relevé est déjà annulé.',                                                                      // T212
        // Deux types de codes (20 déc. 2026). VALIDÉ (Grégoire, 20 déc. 2026, 10 h 25 à 10 h 28) : T254 (plans de travail/TEXTES-2026-12-20-ortho-deux-types-de-codes.md)
        CODE_COPIE_TYPE: (code) => `Le code « ${code} » a un type inconnu : choisis « Erreur de langue » ou « Processus observé ».`,   // T254
        // Rencontre ponctuelle (14 déc. 2026), PROPOSÉS : R20 à R22 (plans de travail/TEXTES-2026-12-14-centre-d-aide-complet.md)
        RENCONTRE_INTROUVABLE: 'Cette rencontre est introuvable.',                                                             // R20
        RENCONTRE_DEJA_ANNULEE: 'Cette rencontre est déjà annulée.',                                                           // R21
        COURS_ELEVE_INCONNU: 'Ce cours n\'est plus dans la liste du service. Recharge la page.',                                // R22
        // Corriger un dossier (1.290, lot A, 23 déc. 2026), PROPOSÉS : A1 à A8 (plans de travail/TEXTES-2026-12-23-dossiers-d-aide-lot-a.md)
        SEANCE_RETIREE: 'Cette séance est retirée : reprends-la d\'abord.',                                                    // A1
        SEANCE_DEJA_RETIREE: 'Cette séance est déjà retirée.',                                                                 // A2
        SEANCE_PAS_RETIREE: 'Cette séance n\'est pas retirée.',                                                                // A3
        SEANCE_AVANT_EPISODE: (date) => `Cette séance appartient à un épisode de service commencé le ${date} : choisis cette date ou une date plus tardive.`,   // A4
        SEANCE_APRES_EPISODE: (date) => `Cette séance appartient à un épisode de service fermé le ${date} : choisis cette date ou une date plus ancienne.`,     // A5
        EPISODE_EN_LECTURE: 'Cet épisode de service est fermé : rouvre-le pour y corriger quelque chose.',                      // A6
        PROCESSUS_INTROUVABLE: 'Ce processus est introuvable.',                                                                // A7
        PROCESSUS_EMPLOYE: (u) => `Ce processus sert déjà (${[u.observations === 1 ? '1 observation' : `${u.observations} observations`,
            u.interventions === 1 ? '1 intervention' : `${u.interventions} interventions`].join(', ')}) : il ne peut pas être retiré.`   // A8
    });

    /* ------------------------------------------------------------------ Petits outils */

    const clone = (x) => JSON.parse(JSON.stringify(x));
    function texte(v, max) { return String(v == null ? '' : v).trim().slice(0, max); }
    function codeNorme(v) { return String(v == null ? '' : v).trim().toUpperCase(); }
    function arrondi(n) { return Math.round(n * 100) / 100; }

    function idNeuf(prefixe) {
        return (typeof window.genererIdUnique === 'function') ? window.genererIdUnique(prefixe)
            : prefixe + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
    }

    function dateDuJour(maintenant) {
        const d = maintenant || new Date();
        const deux = (n) => String(n).padStart(2, '0');
        return d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate());
    }

    function dateValide(v) {
        const t = String(v == null ? '' : v);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) return false;
        const d = new Date(t + 'T12:00:00');
        return !Number.isNaN(d.getTime()) && dateDuJour(d) === t;
    }

    /* ------------------------------------------------------------------ Le stock (fonctions pures) */

    function stockVide() {
        return { format: FORMAT, version: VERSION, services: {} };
    }

    /** L'état de ce qui est rangé : 'absent', 'lisible', 'illisible', ou 'plus-recent' (une version que ce code ne connaît pas). */
    function etatDuStock(brut) {
        if (brut === null || brut === undefined) return 'absent';
        if (typeof brut !== 'object' || Array.isArray(brut) || brut.format !== FORMAT
            || !brut.services || typeof brut.services !== 'object' || Array.isArray(brut.services)) return 'illisible';
        if (typeof brut.version !== 'number' || brut.version > VERSION) return 'plus-recent';
        return 'lisible';
    }

    /** Le stock à lire : une COPIE de ce qui est rangé s'il est lisible, sinon un stock vide. Ne répare rien. */
    function lireStock(brut) {
        return etatDuStock(brut) === 'lisible' ? clone(brut) : stockVide();
    }

    /* ------------------------------------------------------------------ L'échelle (fonctions pures) */

    /**
     * Les niveaux d'une échelle à partir de ce que l'intervenant·e pose : un CODE et un NOM, du plus bas au plus haut. Le
     * reste est rempli d'office : les bornes (des parts égales de 0 à 100, dans l'ordre des lignes : c'est elles qui disent
     * l'ordre à `ordonnerNiveauxParPlage`), la valeur ponctuelle, une couleur neutre. Rien de cela n'est une note, et rien
     * ne s'en affiche. Un niveau qui existait (même code) garde sa description et sa couleur.
     * @param {Array<{code, nom}>} saisis
     * @param {Array<Object>} [anciens]
     */
    function niveauxDOffice(saisis, anciens) {
        const liste = (Array.isArray(saisis) ? saisis : [])
            .map(n => ({ code: texte(n && n.code, LONGUEUR_CODE), nom: texte(n && n.nom, LONGUEUR_NOM_NIVEAU) }))
            .filter(n => n.code !== '' || n.nom !== '');
        const avant = new Map((Array.isArray(anciens) ? anciens : []).filter(Boolean).map(n => [codeNorme(n.code), n]));
        const n = liste.length;
        return liste.map((niveau, i) => {
            const ancien = avant.get(codeNorme(niveau.code)) || {};
            return {
                code: niveau.code,
                nom: niveau.nom,
                description: String(ancien.description == null ? '' : ancien.description),
                min: arrondi(100 * i / n),
                max: i === n - 1 ? 100 : arrondi(100 * (i + 1) / n - 0.01),
                valeurCalcul: n > 1 ? arrondi(100 * i / (n - 1)) : 100,
                couleur: ancien.couleur || 'var(--gris-moyen)'
            };
        });
    }

    /** Les codes de niveau déjà inscrits (non annulés ou non : une trace reste une trace) dans les observations d'un service. */
    function codesInscrits(service) {
        const codes = new Set();
        ((service && service.observations) || []).forEach(o => {
            if (o && o.type === 'inscription' && o.niveau !== null && o.niveau !== undefined && String(o.niveau) !== '') codes.add(codeNorme(o.niveau));
        });
        return codes;
    }

    /**
     * Les refus d'une échelle posée : moins de deux niveaux ; un niveau sans code ou sans nom ; deux fois le même code ;
     * un code déjà inscrit qui disparaît (ses traces ne se liraient plus).
     * @param {Array<{code, nom}>} saisis
     * @param {Set<string>} [inscrits] - `codesInscrits(service)`
     * @returns {string[]}
     */
    function motifsRefusNiveaux(saisis, inscrits) {
        const niveaux = niveauxDOffice(saisis, []);
        if (niveaux.length < 2) return [MOTIFS.ECHELLE_VIDE];
        if (niveaux.some(n => n.code === '' || n.nom === '')) return [MOTIFS.NIVEAU_INCOMPLET];
        const vus = new Set();
        for (const n of niveaux) {
            const c = codeNorme(n.code);
            if (vus.has(c)) return [MOTIFS.CODE_DOUBLE(n.code)];
            vus.add(c);
        }
        const perdu = Array.from(inscrits || []).find(c => !vus.has(c));
        return perdu ? [MOTIFS.CODE_INSCRIT(perdu)] : [];
    }

    /** L'échelle PROPOSÉE au départ : les codes et les noms de l'échelle de départ de « Par standards », modifiable. */
    function echelleDeDepart(id, maintenant) {
        const EC = window.EnsemblesCibles;
        const depart = (EC && typeof EC.echelleDeDepart === 'function') ? EC.echelleDeDepart(id) : { niveaux: [] };
        const iso = (maintenant || new Date()).toISOString();
        return { id: String(id), nom: NOM_ECHELLE, niveaux: niveauxDOffice(depart.niveaux, depart.niveaux), dateCreation: iso, dateModification: iso };
    }

    /* ------------------------------------------------------------------ Le service (fonctions pures) */

    /** Un service neuf : son échelle proposée, aucun processus, aucun dossier, aucune observation. */
    function serviceNeuf(coursId, maintenant) {
        const iso = (maintenant || new Date()).toISOString();
        const echelle = echelleDeDepart(idNeuf('ECHS_'), maintenant);
        return {
            coursId: String(coursId),
            echelleId: echelle.id,
            echelles: [echelle],
            ensemble: { id: idNeuf('ENSS_'), coursId: String(coursId), cibles: [], dateCreation: iso, dateModification: iso },
            dossiers: [],
            observations: [],
            dateCreation: iso,
            dateModification: iso
        };
    }

    /** Le service d'un cours dans un stock lu, ou null. Les listes absentes se lisent vides. */
    function serviceDe(stock, coursId) {
        const s = stock && stock.services && coursId ? stock.services[String(coursId)] : null;
        if (!s || typeof s !== 'object') return null;
        s.echelles = Array.isArray(s.echelles) ? s.echelles : [];
        s.ensemble = (s.ensemble && typeof s.ensemble === 'object') ? s.ensemble : { id: '', coursId: String(coursId), cibles: [] };
        s.ensemble.cibles = Array.isArray(s.ensemble.cibles) ? s.ensemble.cibles : [];
        s.dossiers = Array.isArray(s.dossiers) ? s.dossiers : [];
        s.observations = Array.isArray(s.observations) ? s.observations : [];
        return s;
    }

    /**
     * L'échelle qui sert à un processus : la sienne s'il en nomme une (`cible.echelleId`, aucun écran ne le pose dans ce
     * lot), sinon celle du service. C'est le seul endroit qui le décide.
     */
    function echelleDuProcessus(service, cible) {
        const echelles = (service && service.echelles) || [];
        const id = (cible && cible.echelleId) || (service && service.echelleId);
        return echelles.find(e => e && e.id === id) || null;
    }

    function echelleDuService(service) { return echelleDuProcessus(service, null); }

    /** Les processus d'un service, dans leur forme rangée (celle d'une cible de « Par standards »). */
    function processusDe(service) {
        const EC = window.EnsemblesCibles;
        const cibles = (service && service.ensemble && service.ensemble.cibles) || [];
        return EC ? EC.normaliserCibles(cibles) : cibles.filter(c => c && c.id && c.etiquette);
    }

    /**
     * Un processus à partir de la saisie : un nom, et des critères FACULTATIFS, un par ligne. Poids 1 d'office et jamais
     * « terminale » (aucune note ici ; même geste que la vue simple). Un critère dont le texte n'a pas changé garde son
     * identité permanente.
     * @param {{id?:string, etiquette:string, criteres:string}} saisie
     * @param {Object|null} ancien - le processus déjà rangé, à la modification
     */
    function processusDepuisSaisie(saisie, ancien) {
        const q = saisie || {};
        const avant = (ancien && Array.isArray(ancien.criteres)) ? ancien.criteres : [];
        const pris = new Set();
        const criteres = String(q.criteres == null ? '' : q.criteres).split(/\r?\n/).map(l => texte(l, LONGUEUR_CRITERE)).filter(Boolean).map(ligne => {
            const meme = avant.find(k => k && k.id && !pris.has(k.id) && String(k.texte).trim() === ligne);
            if (meme) pris.add(meme.id);
            return { id: meme ? String(meme.id) : idNeuf('CRIT_'), texte: ligne, essentiel: false };
        });
        const cible = {
            id: (ancien && ancien.id) ? String(ancien.id) : idNeuf('PROC_'),
            etiquette: texte(q.etiquette, LONGUEUR_ETIQUETTE),
            enonce: (ancien && ancien.enonce) ? String(ancien.enonce) : '',
            criteres: criteres,
            poids: 1,
            terminale: false
        };
        if (ancien && ancien.echelleId) cible.echelleId = String(ancien.echelleId);
        return cible;
    }

    function motifsRefusProcessus(saisie, cibles, idModifie) {
        const nom = texte(saisie && saisie.etiquette, LONGUEUR_ETIQUETTE);
        if (nom === '') return [MOTIFS.PROCESSUS_SANS_NOM];
        const double = (Array.isArray(cibles) ? cibles : []).some(c => c && c.id !== idModifie && String(c.etiquette).trim().toLocaleLowerCase('fr') === nom.toLocaleLowerCase('fr'));
        return double ? [MOTIFS.PROCESSUS_DOUBLE] : [];
    }

    /* ------------------------------------------------------------------ Le dossier, l'épisode, la séance (fonctions pures) */

    /**
     * Un épisode de service neuf, ouvert : un début, pas de fin. `trimestreId` (centre d'aide seulement) : le trimestre
     * sur lequel il se cale ; absent, le champ n'existe pas.
     */
    function episodeNeuf(debut, trimestreId) {
        const episode = { id: idNeuf('EPI_'), debut: String(debut), fin: null, interventions: [], seances: [] };
        if (trimestreId) episode.trimestreId = String(trimestreId);
        return episode;
    }

    /**
     * Un dossier neuf, avec son premier épisode ouvert d'office à la date donnée. Son identité est la sienne : le DA, le
     * nom et le prénom sont des attributs, recopiés de la liste du service au moment de l'ouverture.
     * @param {{da?:string, nom?:string, prenom?:string}} eleve
     * @param {string} aujourdhui - AAAA-MM-JJ
     * @param {string} [trimestreId] - centre d'aide seulement : le trimestre du premier épisode
     */
    function dossierNeuf(eleve, aujourdhui, trimestreId) {
        const e = eleve || {};
        return {
            id: idNeuf('DOS_'),
            da: texte(e.da, 20),
            nom: texte(e.nom, 100),
            prenom: texte(e.prenom, 100),
            dateOuverture: String(aujourdhui),
            episodes: [episodeNeuf(aujourdhui, trimestreId)]
        };
    }

    /**
     * Un DA FABRIQUÉ par l'application pour un·e élève inscrit·e sans DA (Suivi › Orthopédagogie, `_daProvisoire` de
     * js/rencontres.js) : sept chiffres, reconnaissable à son « 9 » de tête. La fiche de l'élève ne garde aucune marque :
     * la forme est le seul signe. La vue le dit « DA provisoire » au lieu de le montrer comme un vrai.
     */
    function daProvisoire(da) {
        return /^9\d{6}$/.test(String(da == null ? '' : da).trim());
    }

    /** L'épisode OUVERT d'un dossier (sans fin), le plus récent ; null si tous sont fermés. */
    function episodeOuvert(dossier) {
        const episodes = (dossier && Array.isArray(dossier.episodes)) ? dossier.episodes : [];
        const ouverts = episodes.filter(e => e && !e.fin);
        return ouverts.length ? ouverts[ouverts.length - 1] : null;
    }

    /** Toutes les séances d'un dossier, chacune avec son épisode : [{ seance, episode }]. */
    function seancesDuDossier(dossier) {
        const rendu = [];
        ((dossier && dossier.episodes) || []).forEach(episode => {
            ((episode && episode.seances) || []).forEach(seance => { if (seance && seance.id) rendu.push({ seance, episode }); });
        });
        return rendu;
    }

    /** Une séance RETIRÉE (1.290, lot A) : elle reste au dossier, barrée, et ne compte plus. */
    function seanceRetiree(seance) {
        return !!(seance && seance.retrait);
    }

    /**
     * LE SEUL LECTEUR DES SÉANCES QUI COMPTENT (1.290, lot A) : les séances d'un épisode, sans les retirées. Tout compte,
     * toute dernière date, tout agenda, tout bilan passe par lui ou par `seancesActives`.
     */
    function seancesActivesDeLEpisode(episode) {
        return ((episode && episode.seances) || []).filter(x => x && x.id && !seanceRetiree(x));
    }

    /** Les séances d'un dossier qui comptent, chacune avec son épisode : [{ seance, episode }]. Sans les retirées. */
    function seancesActives(dossier) {
        return seancesDuDossier(dossier).filter(x => !seanceRetiree(x.seance));
    }

    /** Les identités des séances retirées d'un service, tous dossiers confondus. */
    function seancesRetireesDe(service) {
        const ids = new Set();
        ((service && service.dossiers) || []).forEach(d => seancesDuDossier(d).forEach(x => { if (seanceRetiree(x.seance)) ids.add(x.seance.id); }));
        return ids;
    }

    /** L'épisode qui contient une séance, ou null. */
    function episodeDeLaSeance(dossier, seanceId) {
        const x = seancesDuDossier(dossier).find(y => y.seance.id === seanceId);
        return x ? x.episode : null;
    }

    /** Toutes les interventions d'un dossier, chacune avec son épisode : [{ intervention, episode }]. */
    function interventionsDuDossier(dossier) {
        const rendu = [];
        ((dossier && dossier.episodes) || []).forEach(episode => {
            ((episode && episode.interventions) || []).forEach(intervention => { if (intervention && intervention.id) rendu.push({ intervention, episode }); });
        });
        return rendu;
    }

    /** La date de la dernière séance QUI COMPTE d'un épisode (AAAA-MM-JJ), ou '' s'il n'en a pas. Une séance retirée ne retient pas une fermeture. */
    function derniereSeanceDe(episode) {
        return seancesActivesDeLEpisode(episode).map(x => String(x.date || '')).sort().pop() || '';
    }

    /* ------------------------------------------------------------------ Centre d'aide : l'épisode calé sur le trimestre (lot C, fonctions pures) */

    /** Le calage reçu de la vue, s'il en est un : `{ trimestreId, finDe }` avec un trimestre nommé. Sinon null. */
    function calageValide(calage) {
        return (calage && calage.trimestreId) ? calage : null;
    }

    /** L'épisode d'un dossier calé sur un trimestre (le plus récent s'il y en avait deux), ou null. */
    function episodeDuTrimestre(dossier, trimestreId) {
        const tid = String(trimestreId || '');
        const episodes = (dossier && Array.isArray(dossier.episodes)) ? dossier.episodes : [];
        const siens = tid === '' ? [] : episodes.filter(e => e && e.id && String(e.trimestreId || '') === tid);
        return siens.length ? siens[siens.length - 1] : null;
    }

    /**
     * L'épisode COURANT d'un dossier. Sans trimestre (les services adaptés) : l'épisode ouvert. Avec un trimestre (le
     * centre d'aide) : l'épisode ouvert s'il est de ce trimestre ou s'il n'en nomme aucun (ouvert avant que le service
     * devienne un centre d'aide) ; sinon l'épisode de ce trimestre, même fermé (on est revenu à un trimestre déjà
     * visité : la prochaine écriture le rouvre) ; sinon aucun. Lecture seule.
     */
    function episodeCourant(dossier, trimestreId) {
        const ouvert = episodeOuvert(dossier);
        if (!trimestreId) return ouvert;
        const tid = String(trimestreId);
        if (ouvert && (!ouvert.trimestreId || String(ouvert.trimestreId) === tid)) return ouvert;
        return episodeDuTrimestre(dossier, tid);
    }

    /**
     * La date où se ferme l'épisode d'un trimestre qu'on quitte : la fin de ce trimestre si elle est connue et passée,
     * sinon aujourd'hui ; jamais avant son début ni avant sa dernière séance (elle sortirait de son épisode).
     */
    function finCalee(episode, finDe, aujourdhui) {
        const plancher = [String(episode.debut || ''), derniereSeanceDe(episode)].sort().pop();
        const duTrimestre = typeof finDe === 'function' ? String(finDe(episode.trimestreId) || '') : '';
        const candidat = (dateValide(duTrimestre) && duTrimestre <= String(aujourdhui)) ? duTrimestre : String(aujourdhui);
        return candidat >= plancher ? candidat : plancher;
    }

    /**
     * CALE LE DOSSIER SUR LE TRIMESTRE du calage, EN PLACE, au moment d'une écriture (centre d'aide). Au bout : l'épisode
     * de ce trimestre est ouvert, et c'est le seul.
     *   - l'épisode ouvert est de ce trimestre : rien ;
     *   - il ne nomme aucun trimestre : il prend celui-ci (SUPPOSITION du lot : un épisode ouvert avant que le service
     *     devienne un centre d'aide est celui du trimestre où l'on écrit) ;
     *   - il est d'un autre trimestre : il se ferme (`finCalee`), ses interventions sans fin restent sans fin ;
     *   - ce trimestre a déjà son épisode, fermé : il se rouvre ; sinon un épisode neuf s'ouvre aujourd'hui.
     * @returns {{episode:Object, ouvert:boolean, rouvert:boolean}} l'épisode courant ; `ouvert` : il vient d'être créé
     */
    function calerSurTrimestre(dossier, calage, aujourdhui) {
        const tid = String(calage.trimestreId);
        const jour = String(aujourdhui || dateDuJour());
        dossier.episodes = Array.isArray(dossier.episodes) ? dossier.episodes : [];
        const ouvert = episodeOuvert(dossier);
        if (ouvert && !ouvert.trimestreId) ouvert.trimestreId = tid;
        if (ouvert && String(ouvert.trimestreId) === tid) return { episode: ouvert, ouvert: false, rouvert: false };
        if (ouvert) ouvert.fin = finCalee(ouvert, calage.finDe, jour);
        const deja = episodeDuTrimestre(dossier, tid);
        if (deja) { deja.fin = null; return { episode: deja, ouvert: false, rouvert: true }; }
        const neuf = episodeNeuf(jour, tid);
        dossier.episodes.push(neuf);
        return { episode: neuf, ouvert: true, rouvert: false };
    }

    /**
     * QUI DÉFILE À « OBSERVER » (17 déc. 2026, lot 4 de la 1.280 ; décisions de Grégoire du 17 déc., questions A et C).
     * Tous les dossiers du service, dans leur ordre. Sans calage (les services adaptés), un dossier SANS épisode en cours
     * est SAUTÉ : pour l'observer, on rouvre d'abord son suivi. Avec un calage (le centre d'aide), l'épisode suit le
     * trimestre et l'écriture l'ouvre : personne n'est sauté. Lecture seule.
     * @returns {{defilent:Array<Object>, sautes:number}}
     */
    function dossiersAObserver(service, calage) {
        const dossiers = ((service && service.dossiers) || []).filter(d => d && d.id);
        if (calageValide(calage)) return { defilent: dossiers, sautes: 0 };
        const defilent = dossiers.filter(d => !!episodeOuvert(d));
        return { defilent, sautes: dossiers.length - defilent.length };
    }

    /* ------------------------------------------------------------------ Centre d'aide : les cours des élèves (lot C, fonctions pures) */

    /** La courte liste des cours des élèves que le service définit : [{ id, nom }]. Absente : vide. */
    function coursElevesDe(service) {
        return ((service && Array.isArray(service.coursEleves)) ? service.coursEleves : []).filter(c => c && c.id);
    }

    /** Le nom d'un cours de la liste par son identité, ou ''. */
    function nomDuCoursEleve(service, id) {
        const c = id ? coursElevesDe(service).find(x => x.id === id) : null;
        return c ? String(c.nom || '') : '';
    }

    /** Les refus d'un cours saisi : sans nom ; un nom déjà porté par un AUTRE cours de la liste (sans égard à la casse) ; une identité inconnue. */
    function motifsRefusCoursEleve(service, saisie) {
        const q = saisie || {};
        const nom = texte(q.nom, LONGUEUR_COURS_ELEVE);
        if (nom === '') return [MOTIFS.COURS_ELEVE_SANS_NOM];
        const liste = coursElevesDe(service);
        const id = q.id ? String(q.id) : null;
        if (id && !liste.some(c => c.id === id)) return [MOTIFS.COURS_ELEVE_INTROUVABLE];
        const cle = nom.toLocaleLowerCase('fr');
        if (liste.some(c => c.id !== id && String(c.nom || '').trim().toLocaleLowerCase('fr') === cle)) return [MOTIFS.COURS_ELEVE_DOUBLE];
        return [];
    }

    /**
     * Les refus d'une fermeture d'épisode : une date invalide ; une fin avant le début ; une fin avant une séance de
     * l'épisode (elle se retrouverait hors de son épisode).
     */
    function motifsRefusFermeture(episode, fin, dateEnMots) {
        if (!dateValide(fin)) return [MOTIFS.DATE];
        if (String(fin) < String(episode.debut || '')) return [MOTIFS.FIN_AVANT_DEBUT];
        const derniere = derniereSeanceDe(episode);
        if (derniere && String(fin) < derniere) return [MOTIFS.FIN_AVANT_SEANCE(typeof dateEnMots === 'function' ? dateEnMots(derniere) : derniere)];
        return [];
    }

    /** Les identités de processus qu'une saisie d'intervention rattache (`besoinsIds`) : des textes non vides, une fois chacun. */
    function besoinsSaisis(saisie) {
        const brut = (saisie && Array.isArray(saisie.besoinsIds)) ? saisie.besoinsIds : [];
        return Array.from(new Set(brut.map(x => String(x == null ? '' : x).trim()).filter(Boolean)));
    }

    /**
     * Les refus d'une intervention saisie : sans nom ; sans besoin (ni processus rattaché, ni texte : lot D du centre
     * d'aide, 10 déc. 2026, l'un des deux suffit) ; un début invalide ; une fin invalide ou avant le début.
     */
    function motifsRefusIntervention(saisie) {
        const q = saisie || {};
        if (texte(q.nom, LONGUEUR_NOM_INTERVENTION) === '') return [MOTIFS.INTERVENTION_SANS_NOM];
        if (texte(q.besoin, LONGUEUR_BESOIN) === '' && !besoinsSaisis(q).length) return [MOTIFS.INTERVENTION_SANS_BESOIN];
        if (!dateValide(q.debut)) return [MOTIFS.DATE];
        const fin = String(q.fin == null ? '' : q.fin).trim();
        if (fin !== '' && !dateValide(fin)) return [MOTIFS.DATE];
        if (fin !== '' && fin < String(q.debut)) return [MOTIFS.FIN_AVANT_DEBUT];
        return [];
    }

    /**
     * Une intervention neuve : la réponse à un besoin pendant un épisode. Quatre champs saisis, son identité, son moment.
     * `besoinsIds` (lot D du centre d'aide) : les processus du service auxquels elle répond ; le champ n'existe que s'il
     * y en a au moins un. Le texte du besoin reste, pour nuancer (il peut alors être vide).
     */
    function interventionNeuve(saisie, maintenant) {
        const q = saisie || {};
        const fin = String(q.fin == null ? '' : q.fin).trim();
        const intervention = {
            id: idNeuf('INT_'),
            nom: texte(q.nom, LONGUEUR_NOM_INTERVENTION),
            besoin: texte(q.besoin, LONGUEUR_BESOIN),
            debut: String(q.debut),
            fin: fin === '' ? null : fin,
            horodatage: (maintenant || new Date()).toISOString()
        };
        const lies = besoinsSaisis(q);
        if (lies.length) intervention.besoinsIds = lies;
        return intervention;
    }

    /** Les processus du service auxquels une intervention répond (`besoinsIds`), dans l'ordre du service. Aucun : vide. */
    function besoinsDeLIntervention(service, intervention) {
        const lies = new Set((intervention && Array.isArray(intervention.besoinsIds)) ? intervention.besoinsIds.map(String) : []);
        return lies.size ? processusDe(service).filter(c => lies.has(c.id)) : [];
    }

    /**
     * LA BANQUE D'INTERVENTIONS du service : les noms d'interventions déjà employés, tous dossiers et tous épisodes
     * confondus, une fois chacun (sans égard à la casse, la première écriture est gardée), par ordre alphabétique.
     * Lue, jamais rangée : elle part vide et se remplit par l'usage. Aucun besoin n'y entre.
     */
    function banqueInterventions(service) {
        const vus = new Map();
        ((service && service.dossiers) || []).forEach(d => interventionsDuDossier(d).forEach(x => {
            const nom = String(x.intervention.nom || '').trim();
            const cle = nom.toLocaleLowerCase('fr');
            if (nom !== '' && !vus.has(cle)) vus.set(cle, nom);
        }));
        return Array.from(vus.values()).sort((a, b) => a.localeCompare(b, 'fr'));
    }

    /**
     * LA BANQUE, AVEC SON USAGE (lot 3, 7 déc. 2026) : pour chaque nom de `banqueInterventions`, le nombre
     * d'interventions qui le portent et le nombre de dossiers où il paraît. Pure.
     * @returns {Array<{nom:string, interventions:number, dossiers:number}>}
     */
    function usagesBanque(service) {
        const usages = new Map();
        ((service && service.dossiers) || []).forEach(d => interventionsDuDossier(d).forEach(x => {
            const cle = String(x.intervention.nom || '').trim().toLocaleLowerCase('fr');
            if (cle === '') return;
            const u = usages.get(cle) || { interventions: 0, dossiers: new Set() };
            u.interventions += 1;
            u.dossiers.add(d.id);
            usages.set(cle, u);
        }));
        return banqueInterventions(service).map(nom => {
            const u = usages.get(nom.toLocaleLowerCase('fr'));
            return { nom, interventions: u.interventions, dossiers: u.dossiers.size };
        });
    }

    /**
     * Les refus d'une correction de nom dans la banque. Pure. Une correction qui ne change que la casse ou les espaces
     * est permise ; un nom déjà porté par une AUTRE entrée de la banque est refusé : deux interventions distinctes
     * confondues sous un même nom ne se sépareraient plus (ce serait une perte, pas une correction).
     */
    function motifsRefusNomIntervention(service, ancien, nouveau) {
        const avant = String(ancien == null ? '' : ancien).trim().toLocaleLowerCase('fr');
        const apres = texte(nouveau, LONGUEUR_NOM_INTERVENTION);
        if (apres === '') return [MOTIFS.INTERVENTION_SANS_NOM];
        const banque = banqueInterventions(service).map(n => n.toLocaleLowerCase('fr'));
        if (avant === '' || banque.indexOf(avant) === -1) return [MOTIFS.INTERVENTION_NOM_INCONNU];
        const cle = apres.toLocaleLowerCase('fr');
        if (cle !== avant && banque.indexOf(cle) !== -1) return [MOTIFS.INTERVENTION_NOM_PRIS];
        return [];
    }

    function motifsRefusSeance(saisie) {
        const q = saisie || {};
        const motifs = [];
        if (!dateValide(q.date)) motifs.push(MOTIFS.DATE);
        if (texte(q.description, LONGUEUR_DESCRIPTION) === '') motifs.push(MOTIFS.SEANCE_VIDE);
        return motifs;
    }

    function seanceNeuve(saisie, maintenant) {
        const q = saisie || {};
        return {
            id: idNeuf('SEA_'),
            date: String(q.date),
            description: texte(q.description, LONGUEUR_DESCRIPTION),
            interventionId: q.interventionId ? String(q.interventionId) : null,
            horodatage: (maintenant || new Date()).toISOString()
        };
    }

    /* ------------------------------------------------------------------ Corriger un dossier (1.290, lot A, fonctions pures) */

    /**
     * Les refus d'une séance CORRIGÉE : ceux de l'inscription (`motifsRefusSeance`), et, SI LA DATE CHANGE, une date hors
     * de son épisode (avant son début, après sa fin). Une séance ne change pas d'épisode (supposition SA1). Une date
     * inchangée n'est jamais refusée : une séance d'avant, inscrite hors des bornes, garde la sienne.
     */
    function motifsRefusCorrectionSeance(episode, seance, saisie, dateEnMots) {
        const refus = motifsRefusSeance(saisie);
        if (refus.length) return refus;
        const date = String(saisie.date);
        if (date === String(seance.date || '')) return [];
        const mots = (d) => (typeof dateEnMots === 'function' ? dateEnMots(d) : d);
        if (date < String(episode.debut || '')) return [MOTIFS.SEANCE_AVANT_EPISODE(mots(episode.debut))];
        if (episode.fin && date > String(episode.fin)) return [MOTIFS.SEANCE_APRES_EPISODE(mots(episode.fin))];
        return [];
    }

    /** Les refus d'un besoin corrigé sur une intervention : ni processus rattaché, ni texte (la règle de l'ajout). */
    function motifsRefusBesoin(saisie) {
        const q = saisie || {};
        return (texte(q.besoin, LONGUEUR_BESOIN) === '' && !besoinsSaisis(q).length) ? [MOTIFS.INTERVENTION_SANS_BESOIN] : [];
    }

    /**
     * L'EMPLOI D'UN PROCESSUS dans un service : ses observations (annulées ou non, d'une séance retirée ou non : une
     * trace reste une trace), les interventions qui y répondent (`besoinsIds`) et les rencontres ponctuelles qui le nomment.
     * @returns {{observations:number, interventions:number, total:number}} `interventions` compte aussi les rencontres ponctuelles
     */
    function usageDuProcessus(service, processusId) {
        const id = String(processusId);
        const observations = ((service && service.observations) || []).filter(o => o && o.type === 'inscription' && String(o.cibleId) === id).length;
        let interventions = 0;
        ((service && service.dossiers) || []).forEach(d => interventionsDuDossier(d).forEach(x => {
            if (Array.isArray(x.intervention.besoinsIds) && x.intervention.besoinsIds.map(String).includes(id)) interventions += 1;
        }));
        rencontresPonctuellesDe(service).forEach(r => { if (Array.isArray(r.besoinsIds) && r.besoinsIds.map(String).includes(id)) interventions += 1; });
        return { observations, interventions, total: observations + interventions };
    }

    /**
     * LE MASQUE DES NOMS, pour le mode anonymisé (1.290, lot A ; BACKLOG #1343, pts 6 et 10). Rend une fonction qui filtre
     * un texte libre À L'AFFICHAGE : le prénom, le nom et « prénom nom » de CHAQUE DOSSIER du service (quel que soit le
     * trimestre : un dossier traverse les années, la liste du trimestre actif ne suffit pas) deviennent son pseudonyme
     * (`pseudonyme(rang)`, « Dossier N ») ; le nom d'une rencontre ponctuelle nommée devient `nomMasque`. Mots entiers
     * (frontières de lettres Unicode, `remplacer` = `_remplacerPrenomEntier` de js/modes.js), sans égard à la casse, les
     * plus longs d'abord. Un nom d'une seule lettre n'est pas cherché. LIMITE, dite à l'écran : un surnom ou le nom d'un
     * proche reste lisible. Sans `remplacer`, le texte entier est masqué : on ne montre pas ce qu'on ne sait pas filtrer.
     * PURE : rien n'est lu ni écrit ; ce qu'elle rend ne doit JAMAIS être rangé.
     * @param {Object} service
     * @param {{pseudonyme:function(number):string, nomMasque:string, remplacer:function}} o
     * @returns {function(string):string}
     */
    function masqueDesNoms(service, o) {
        const q = o || {};
        const termes = [];
        const ajouter = (terme, par) => { const t = String(terme == null ? '' : terme).trim(); if (Array.from(t).length >= 2) termes.push({ t, par }); };
        ((service && service.dossiers) || []).filter(d => d && d.id).forEach((d, i) => {
            const par = q.pseudonyme(i + 1);
            const prenom = String(d.prenom || '').trim(), nom = String(d.nom || '').trim();
            if (prenom && nom) { ajouter(prenom + ' ' + nom, par); ajouter(nom + ' ' + prenom, par); ajouter(nom + ', ' + prenom, par); }
            ajouter(prenom, par); ajouter(nom, par);
        });
        rencontresPonctuellesDe(service).forEach(r => ajouter(r.nom, q.nomMasque));
        termes.sort((a, b) => b.t.length - a.t.length);
        return (brut) => {
            const depart = String(brut == null ? '' : brut);
            if (depart === '' || !termes.length) return depart;
            if (typeof q.remplacer !== 'function') return '…';
            return termes.reduce((t, x) => q.remplacer(t, x.t, x.par, '', 'giu'), depart);
        };
    }

    /* ------------------------------------------------------------------ Observation <-> inscription (fonctions pures) */

    /*
     * Une observation rangée porte `dossierId` (l'identité du dossier), jamais un DA. Les modules de cibles lisent `da` :
     * ce magasin leur présente l'identité du dossier à cette place, et la reprend à l'écriture. Corriger le DA d'un·e
     * élève ne touche donc aucune observation.
     */
    function versInscription(o) {
        const e = Object.assign({}, o, { da: String(o.dossierId == null ? '' : o.dossierId) });
        delete e.dossierId;
        return e;
    }

    /**
     * `episodeId` (version 2) : pour une observation SANS séance seulement, l'épisode auquel elle appartient, fixé à
     * l'inscription. Avec une séance, c'est la séance qui dit l'épisode (elle y est rangée) : le champ reste absent.
     */
    function versObservation(e, seanceId, episodeId) {
        const o = Object.assign({}, e, { dossierId: String(e.da == null ? '' : e.da) });
        delete o.da;
        if (o.type === 'inscription') {
            o.seanceId = seanceId ? String(seanceId) : null;
            if (!o.seanceId) o.episodeId = episodeId ? String(episodeId) : null;
        }
        return o;
    }

    /**
     * L'épisode qu'une observation SANS séance reçoit à l'inscription : l'épisode EN COURS du dossier (décision de
     * Grégoire, 2 déc. 2026), quelle que soit la date de l'observation. Si aucun n'est en cours (le dossier est entre
     * deux épisodes) : celui de sa date parmi les épisodes qui existent à ce moment-là, fixé lui aussi. Elle n'en
     * change plus : ouvrir un épisode ensuite ne la déplace pas.
     */
    function episodeALInscription(dossier, date) {
        const episodes = (dossier && Array.isArray(dossier.episodes)) ? dossier.episodes : [];
        const episode = episodeOuvert(dossier) || episodeDeLaDate(episodes, date);
        return episode ? episode.id : null;
    }

    /* ------------------------------------------------------------------ Relire un dossier (fonction pure) */

    const plusRecentDAbord = (a, b) => String(b.date || '').localeCompare(String(a.date || ''))
        || String(b.horodatage || '').localeCompare(String(a.horodatage || ''));

    /**
     * L'épisode où tombe une date, pour une observation qui ne dit pas le sien (version 1, ou épisode introuvable) :
     *   1. un épisode qui CONTIENT la date (du début à la fin, ou sans fin) ; si deux la contiennent (un épisode fermé et
     *      le suivant ouvert le même jour), le PLUS ANCIEN (décision de Grégoire, 2 déc. 2026) ;
     *   2. sinon le plus récent qui a commencé à cette date ou avant (une date entre deux épisodes : le précédent) ;
     *   3. sinon le plus ancien (une date d'avant tout épisode).
     */
    function episodeDeLaDate(episodes, date) {
        const d = String(date || '');
        const tries = (Array.isArray(episodes) ? episodes : []).filter(e => e && e.id)
            .map((e, rang) => ({ e, rang })).sort((a, b) => String(a.e.debut || '').localeCompare(String(b.e.debut || '')) || a.rang - b.rang);
        if (!tries.length) return null;
        const contient = tries.find(x => String(x.e.debut || '') <= d && (!x.e.fin || d <= String(x.e.fin)));
        if (contient) return contient.e;
        const avant = tries.filter(x => String(x.e.debut || '') <= d);
        return (avant.length ? avant[avant.length - 1] : tries[0]).e;
    }

    /**
     * L'épisode d'une observation SANS séance : celui qu'elle nomme (`episodeId`, posé à l'inscription, version 2) ;
     * si elle n'en nomme pas, ou s'il est introuvable, celui de sa date.
     */
    function episodeDeLObservation(episodes, inscription) {
        const nomme = inscription && inscription.episodeId
            ? (Array.isArray(episodes) ? episodes : []).find(e => e && e.id === inscription.episodeId) : null;
        return nomme || episodeDeLaDate(episodes, inscription && inscription.date);
    }

    /**
     * Tout ce que le dossier dit, sans rien écrire :
     *   `processus` : pour chaque processus, le DERNIER niveau inscrit (`niveau`, ou null) et toutes ses traces datées, la
     *     plus récente d'abord (`traces` : { inscription, annulation, seance }) ;
     *   `episodes` : la relecture PAR ÉPISODE, le plus récent d'abord. Chaque épisode : `enCours`, ses `interventions`
     *     (chacune avec ses séances, et chaque séance avec ses observations), ses `seancesSansIntervention`, et ses
     *     `observationsSansSeance`. Une observation SANS séance n'appartient à aucune intervention : elle se lit dans
     *     l'épisode qu'elle nomme (`episodeId`, version 2), à sa date ; sans ce champ, dans celui de sa date.
     * `trimestreId` (centre d'aide seulement) : l'épisode `enCours` est alors l'épisode COURANT de ce trimestre
     * (`episodeCourant`), et les autres se lisent comme des épisodes passés, même celui qu'aucune écriture n'a encore fermé.
     * SÉANCE RETIRÉE (1.290, lot A) : elle se lit encore dans son épisode, marquée `retiree`, avec ses observations ; mais
     * ni elle ni elles ne COMPTENT : le dernier niveau (`niveau`, `dernier`) se retient sans elles, `seances` ne la compte
     * pas, et chaque trace d'une séance retirée porte `retiree: true` (la vue la barre).
     * @returns {{dossier, processus:Array, episodes:Array, seances:number}|null}
     */
    function relireDossier(service, dossierId, trimestreId) {
        const dossier = service ? (service.dossiers || []).find(d => d && d.id === dossierId) : null;
        if (!dossier) return null;
        const IC = window.InscriptionsCibles;
        const NC = window.NoteCibles;
        const liste = (service.observations || []).filter(Boolean).map(versInscription);
        const seances = seancesDuDossier(dossier);
        const seanceParId = new Map(seances.map(x => [x.seance.id, x.seance]));
        const retirees = new Set(seances.filter(x => seanceRetiree(x.seance)).map(x => x.seance.id));
        const estRetiree = (e) => !!(e && e.seanceId && retirees.has(e.seanceId));
        // Ce qui COMPTE : sans les observations d'une séance retirée. Sans séance retirée, c'est la liste même.
        const listeActive = retirees.size ? liste.filter(e => !estRetiree(e)) : liste;
        const cibles = processusDe(service);
        const cibleParId = new Map(cibles.map(c => [c.id, c]));
        const annulations = IC.annulationsParInscription(liste);

        const processus = cibles.map(cible => {
            const echelle = echelleDuProcessus(service, cible);
            const retenir = (l) => NC.retenirParCible({ liste: l, da: dossier.id, ensembleId: service.ensemble.id, cibles: [cible], echelle,
                codeSansDonnee: '', regle: NC.REGLES_RETENU.RECENT });
            const r = retenir(listeActive);
            const ligne = r.lignes[0];
            // Les traces se lisent TOUTES (une séance retirée garde les siennes, barrées) ; seul le retenu les ignore.
            const historique = retirees.size ? retenir(liste).lignes[0].historique : ligne.historique;
            return {
                cible, echelle,
                motif: r.ordre.ok ? null : r.ordre.motif,
                niveau: ligne.niveau, dernier: ligne.retenu,
                traces: historique.map(h => Object.assign({ inscription: h.inscription, annulation: h.annulation,
                    seance: seanceParId.get(h.inscription.seanceId) || null }, estRetiree(h.inscription) ? { retiree: true } : {}))
            };
        });

        const duDossier = liste.filter(e => e.type === IC.INSCRIPTION && e.da === dossier.id)
            .map(e => ({ inscription: e, annulation: annulations.get(e.id) || null, cible: cibleParId.get(e.cibleId) || null }));
        const parDate = (a, b) => plusRecentDAbord(a.inscription, b.inscription);
        const sansSeance = duDossier.filter(o => !seanceParId.has(o.inscription.seanceId));
        const tous = (dossier.episodes || []).filter(e => e && e.id);
        const courant = trimestreId ? episodeCourant(dossier, trimestreId) : null;
        const lireSeance = (seance) => Object.assign({ seance, observations: duDossier.filter(o => o.inscription.seanceId === seance.id).sort(parDate) },
            seanceRetiree(seance) ? { retiree: true } : {});
        const episodes = tous.map((episode, rang) => {
            const lues = ((episode.seances) || []).filter(x => x && x.id).slice().sort(plusRecentDAbord).map(lireSeance);
            const interventions = ((episode.interventions) || []).filter(x => x && x.id);
            const connues = new Set(interventions.map(x => x.id));
            return {
                episode, rang, enCours: trimestreId ? episode === courant : !episode.fin,
                interventions: interventions.slice().sort((a, b) => plusRecentDAbord({ date: a.debut, horodatage: a.horodatage }, { date: b.debut, horodatage: b.horodatage }))
                    .map(intervention => ({ intervention, seances: lues.filter(x => x.seance.interventionId === intervention.id) })),
                seancesSansIntervention: lues.filter(x => !connues.has(x.seance.interventionId)),
                observationsSansSeance: sansSeance.filter(o => episodeDeLObservation(tous, o.inscription) === episode).sort(parDate)
            };
        }).sort((a, b) => String(b.episode.debut || '').localeCompare(String(a.episode.debut || '')) || b.rang - a.rang);
        return { dossier, processus, episodes, seances: seances.length - retirees.size };
    }

    /** Le nom d'un niveau dans une échelle, par son code ; le code lui-même s'il n'y est plus. */
    function nomDuNiveau(echelle, code) {
        const n = ((echelle && echelle.niveaux) || []).find(x => x && codeNorme(x.code) === codeNorme(code));
        return n ? (n.nom || n.code) : String(code == null ? '' : code);
    }

    /* ------------------------------------------------------------------ Lot 4 : les codes d'une copie (fonctions pures) */

    /*
     * LES CODES D'UNE COPIE ET LE DIAGNOSTIC ERREURS-MOTS, SANS NOTE (lot 4, 10 déc. 2026 ; BACKLOG #1342, point 4).
     * Plan : plans de travail/PLAN-2026-12-10-ortho-lot-4-codes-sur-une-copie.md. Schéma : § 2 ter.
     *
     * Le service porte SA grille de codes (`service.codes`) et son seuil en mots par erreur (`service.seuilMotsParErreur`,
     * 30 d'office). Un RELEVÉ (`service.releves`) est le compte de chaque code sur une copie, avec le nombre de mots de la
     * copie : le diagnostic en est la lecture (le rapport erreurs-mots au total, par code, par famille). Aucune note, aucun
     * niveau, aucun pourcentage. La pose des codes SUR L'IMAGE de la copie est la moitié suivante (4b) : elle versera ses
     * comptes dans cette même forme.
     *
     * CHAMPS NEUFS, VERSION INCHANGÉE (2) : absents, ils se lisent vides (et 30 pour le seuil) ; aucun n'est écrit tant
     * qu'un geste du lot 4 ne l'écrit pas. Le code de la 1.270 relit et réécrit le stock entier : il les garde tels quels.
     */

    /** La grille de codes d'un service, dans l'ordre où l'intervenant·e les a posés ; absente : vide. */
    function codesDuService(service) {
        return (service && Array.isArray(service.codes)) ? service.codes.filter(c => c && c.id) : [];
    }

    /** Le type d'un code de la grille : `processus` s'il le dit, `erreur` sinon (absent, vide, illisible). */
    function typeDuCode(code) {
        return (code && code.type === TYPE_PROCESSUS) ? TYPE_PROCESSUS : TYPE_ERREUR;
    }

    /** Le seuil du service, en mots par erreur ; absent ou illisible : 30. */
    function seuilDuService(service) {
        const s = service ? Number(service.seuilMotsParErreur) : NaN;
        return (Number.isInteger(s) && s >= 1 && s <= SEUIL_MAX) ? s : SEUIL_DEPART;
    }

    /** Un entier lu d'une saisie (nombre ou texte de chiffres) ; '' ou absent : `vide` ; illisible : null. */
    function entierSaisi(v, vide) {
        if (v === null || v === undefined || String(v).trim() === '') return vide;
        if (typeof v === 'number') return Number.isInteger(v) ? v : null;
        return /^\d+$/.test(String(v).trim()) ? Number(String(v).trim()) : null;
    }

    /** Le seuil saisi, ou null s'il est refusé (un entier de 1 à 1000). */
    function seuilSaisi(v) {
        const n = entierSaisi(v, null);
        return (n !== null && n >= 1 && n <= SEUIL_MAX) ? n : null;
    }

    /** Les relevés d'un service ; absents : vide. */
    function relevesDuService(service) {
        return (service && Array.isArray(service.releves)) ? service.releves.filter(r => r && r.id) : [];
    }

    /** Les identités de codes déjà COMPTÉS (au moins 1) dans un relevé du service, annulé ou non : une trace reste une trace. */
    function codesComptes(service) {
        const ids = new Set();
        relevesDuService(service).forEach(r => (Array.isArray(r.comptes) ? r.comptes : []).forEach(c => {
            if (c && c.codeId && Number(c.nombre) > 0) ids.add(String(c.codeId));
        }));
        return ids;
    }

    /** Les lignes saisies, nettoyées ; une ligne entièrement vide est ignorée. Le code n'est PAS tronqué : trop long, il est refusé. */
    function _lignesDeCodes(saisis) {
        return (Array.isArray(saisis) ? saisis : []).map(l => ({
            id: (l && l.id) ? String(l.id) : null,
            code: String(l && l.code != null ? l.code : '').trim(),
            nom: texte(l && l.nom, LONGUEUR_NOM_CODE),
            famille: texte(l && l.famille, LONGUEUR_FAMILLE),
            // Le type tel que saisi (non corrigé : inconnu, il est refusé) ; absent ou vide : une erreur de langue.
            type: (l && l.type != null && String(l.type).trim() !== '') ? String(l.type).trim() : TYPE_ERREUR
        })).filter(l => l.code !== '' || l.nom !== '' || l.famille !== '');
    }

    /**
     * Les codes à ranger, à partir des lignes saisies : chacun garde son identité (par `id`, sinon par ses lettres, sans
     * égard à la casse), ou en reçoit une neuve. Le champ `type` n'est écrit que pour un processus : une erreur de
     * langue garde la forme d'avant (absent = erreur), et une grille où rien n'a changé se range telle quelle.
     */
    function codesDepuisSaisie(saisis, anciens) {
        const avant = Array.isArray(anciens) ? anciens.filter(c => c && c.id) : [];
        const pris = new Set();
        return _lignesDeCodes(saisis).map(l => {
            const parId = l.id ? avant.find(c => c.id === l.id && !pris.has(c.id)) : null;
            const parCode = parId || avant.find(c => !pris.has(c.id) && codeNorme(c.code) === codeNorme(l.code));
            const id = parCode ? parCode.id : idNeuf('COD_');
            pris.add(id);
            const range = { id, code: l.code, nom: l.nom, famille: l.famille };
            if (l.type === TYPE_PROCESSUS) range.type = TYPE_PROCESSUS;
            return range;
        });
    }

    /**
     * Les refus d'une grille de codes posée : une ligne sans lettres ou sans nom ; un code de plus de 4 caractères ; une
     * espace dans un code ; deux fois le même code (sans égard à la casse) ; un code déjà compté dans une copie qui disparaît
     * ou change de lettres (ses comptes ne se reliraient plus) ; un type qui n'est ni `erreur` ni `processus`. Une grille
     * vide est permise. Un code déjà compté PEUT changer de type (S3, 20 déc. 2026) : ses copies se relisent alors autrement.
     * @param {Array<{id?, code, nom, famille?, type?}>} saisis
     * @param {Object} [service] - pour les codes déjà comptés
     */
    function motifsRefusCodes(saisis, service) {
        const lignes = _lignesDeCodes(saisis);
        if (lignes.some(l => l.code === '' || l.nom === '')) return [MOTIFS.CODE_COPIE_INCOMPLET];
        const long = lignes.find(l => Array.from(l.code).length > LONGUEUR_CODE_COPIE);
        if (long) return [MOTIFS.CODE_COPIE_LONG(long.code)];
        const espace = lignes.find(l => /\s/.test(l.code));
        if (espace) return [MOTIFS.CODE_COPIE_ESPACE(espace.code)];
        const vus = new Set();
        for (const l of lignes) {
            const c = codeNorme(l.code);
            if (vus.has(c)) return [MOTIFS.CODE_COPIE_DOUBLE(l.code)];
            vus.add(c);
        }
        const typeInconnu = lignes.find(l => !TYPES_DE_CODE.includes(l.type));
        if (typeInconnu) return [MOTIFS.CODE_COPIE_TYPE(typeInconnu.code)];
        if (service) {
            const anciens = codesDuService(service);
            const ranges = codesDepuisSaisie(saisis, anciens);
            const comptes = codesComptes(service);
            for (const ancien of anciens) {
                if (!comptes.has(ancien.id)) continue;
                const apres = ranges.find(c => c.id === ancien.id);
                if (!apres || codeNorme(apres.code) !== codeNorme(ancien.code)) return [MOTIFS.CODE_COPIE_COMPTE(ancien.code)];
            }
        }
        return [];
    }

    /**
     * Les refus d'un relevé saisi, dans l'ordre où l'écran les dit. `comptes` : { [codeId]: nombre } ; un code absent vaut 0.
     * @returns {string[]}
     */
    function motifsRefusReleve(service, saisie) {
        const q = saisie || {};
        const dossier = ((service && service.dossiers) || []).find(d => d && d.id === q.dossierId);
        if (!dossier) return [MOTIFS.DOSSIER_INTROUVABLE];
        const codes = codesDuService(service);
        if (!codes.length) return [MOTIFS.SANS_CODES];
        return _refusDeLaCopie(dossier, q).concat(_refusDesComptes(codes, q.comptes)).slice(0, 1);
    }

    /** La séance, la date et le nombre de mots d'un relevé saisi : le premier refus, ou rien. */
    function _refusDeLaCopie(dossier, q) {
        if (q.seanceId && !seancesActives(dossier).some(x => x.seance.id === q.seanceId)) return [MOTIFS.SEANCE_INTROUVABLE];
        if (!q.seanceId && !dateValide(q.date)) return [MOTIFS.DATE];
        const mots = entierSaisi(q.mots, null);
        return (mots === null || mots < 1 || mots > MOTS_MAX) ? [MOTIFS.MOTS_COPIE] : [];
    }

    /** Les comptes d'un relevé saisi : un code inconnu, ou un compte qui n'est pas un entier de 0 à 9999. */
    function _refusDesComptes(codes, saisis) {
        const comptes = (saisis && typeof saisis === 'object') ? saisis : {};
        const connus = new Set(codes.map(c => c.id));
        if (Object.keys(comptes).some(id => !connus.has(id))) return [MOTIFS.CODE_COPIE_INCONNU];
        const mauvais = codes.find(c => { const n = entierSaisi(comptes[c.id], 0); return n === null || n < 0 || n > COMPTE_MAX; });
        return mauvais ? [MOTIFS.COMPTE_CODE(mauvais.code)] : [];
    }

    /**
     * Un relevé neuf (la saisie déjà acceptée par `motifsRefusReleve`). Chaque code de la grille y paraît, 0 compris, avec
     * ses lettres, son nom et sa famille DE CE MOMENT : renommer un code plus tard ne réécrit pas un relevé. Son TYPE n'y
     * est pas rangé : il se lit dans la grille du moment, à l'affichage (voir `diagnostic`).
     */
    function releveNeuf(service, saisie, maintenant) {
        const q = saisie || {};
        const dossier = service.dossiers.find(d => d && d.id === q.dossierId);
        const seance = q.seanceId ? seancesDuDossier(dossier).find(x => x.seance.id === q.seanceId).seance : null;
        const date = seance ? String(seance.date) : String(q.date);
        const comptes = (q.comptes && typeof q.comptes === 'object') ? q.comptes : {};
        return {
            id: idNeuf('REL_'),
            dossierId: String(dossier.id),
            seanceId: seance ? String(seance.id) : null,
            episodeId: seance ? null : episodeALInscription(dossier, date),
            date,
            mots: entierSaisi(q.mots, null),
            comptes: codesDuService(service).map(c => ({ codeId: c.id, code: c.code, nom: c.nom, famille: c.famille || '', nombre: entierSaisi(comptes[c.id], 0) })),
            remarque: texte(q.remarque, LONGUEUR_REMARQUE_RELEVE),
            horodatage: (maintenant || new Date()).toISOString(),
            annulation: null
        };
    }

    /**
     * LE DIAGNOSTIC d'un relevé : le rapport erreurs-mots, en mots par erreur (« 1 erreur aux N mots »), au total, par
     * code, par famille nommée. `motsParErreur` est null quand il n'y a aucune erreur. Le seuil est rendu à côté, jamais
     * comparé : aucune note, aucun niveau, aucun pourcentage. Pure.
     *
     * DEUX TYPES DE CODES (20 déc. 2026, décision de Grégoire). `erreurs`, `motsParErreur`, `parCode` et `parFamille` ne
     * comptent que les ERREURS DE LANGUE. Les PROCESSUS OBSERVÉS sont rendus à part (`processus`), comptés, sans rapport
     * aux mots. Le type d'un code se lit dans `codes`, la grille DU MOMENT, par `codeId` : il n'est pas figé dans le
     * relevé (retyper un code relit ses anciennes copies, sans rien réécrire). Un code absent de la grille, ou une grille
     * non fournie : une erreur.
     * @param {Object} releve
     * @param {number} seuil
     * @param {Array<{id, type?}>} [codes] - la grille du service (`codesDuService(service)`)
     */
    function diagnostic(releve, seuil, codes) {
        const mots = Number(releve && releve.mots) || 0;
        const rapport = (n) => (n > 0 && mots > 0 ? mots / n : null);
        const comptes = (releve && Array.isArray(releve.comptes)) ? releve.comptes.filter(Boolean) : [];
        const idsProcessus = new Set((Array.isArray(codes) ? codes : []).filter(c => c && typeDuCode(c) === TYPE_PROCESSUS).map(c => String(c.id)));
        const estProcessus = (c) => idsProcessus.has(String(c.codeId));
        const parCode = comptes.filter(c => !estProcessus(c)).map(c => {
            const nombre = Number(c.nombre) || 0;
            return { codeId: c.codeId, code: c.code, nom: c.nom, famille: c.famille || '', nombre, motsParErreur: rapport(nombre) };
        });
        const processus = comptes.filter(estProcessus).map(c => ({ codeId: c.codeId, code: c.code, nom: c.nom, nombre: Number(c.nombre) || 0 }));
        const familles = new Map();
        parCode.forEach(c => {
            const nom = String(c.famille || '').trim();
            if (nom === '') return;
            const cle = nom.toLocaleLowerCase('fr');
            const f = familles.get(cle) || { famille: nom, nombre: 0 };
            f.nombre += c.nombre;
            familles.set(cle, f);
        });
        const erreurs = parCode.reduce((s, c) => s + c.nombre, 0);
        return {
            mots, erreurs, motsParErreur: rapport(erreurs), seuil: Number(seuil) || SEUIL_DEPART, parCode,
            parFamille: Array.from(familles.values()).map(f => ({ famille: f.famille, nombre: f.nombre, motsParErreur: rapport(f.nombre) })),
            processus
        };
    }

    /**
     * Les relevés d'un dossier, du plus récent au plus ancien, chacun avec son diagnostic au seuil du service, lu avec les
     * types de la grille du moment. `retire` (1.290, lot A) : le relevé d'une séance retirée, qui ne compte plus. Pure.
     */
    function relevesDuDossier(service, dossierId) {
        const seuil = seuilDuService(service);
        const codes = codesDuService(service);
        const retirees = seancesRetireesDe(service);
        // Même date et même moment d'écriture (une horloge figée, deux gestes dans la même milliseconde) : le dernier rangé d'abord.
        return relevesDuService(service).map((releve, rang) => ({ releve, rang })).filter(x => x.releve.dossierId === dossierId)
            .sort((a, b) => plusRecentDAbord(a.releve, b.releve) || b.rang - a.rang)
            .map(({ releve }) => ({ releve, annule: !!releve.annulation, retire: !!(releve.seanceId && retirees.has(releve.seanceId)), diagnostic: diagnostic(releve, seuil, codes) }));
    }

    /* ------------------------------------------------------------------ La correction d'un DA (fonction pure) */

    /**
     * Le DA d'un·e élève change : l'ATTRIBUT `da` de ses dossiers suit, dans tous les services. Rien d'autre n'est
     * touché : ni l'identité du dossier, ni une séance, ni une observation. Modifie `stock` en place (appelée par
     * `CorrectionDA.FAMILLES` sur la valeur lue dans la file). Rend le nombre de dossiers touchés.
     */
    function corrigerDA(stock, ancien, nouveau) {
        if (etatDuStock(stock) !== 'lisible') return 0;
        let touches = 0;
        Object.keys(stock.services).forEach(coursId => {
            const s = stock.services[coursId];
            ((s && Array.isArray(s.dossiers)) ? s.dossiers : []).forEach(d => {
                if (d && String(d.da).trim() !== '' && String(d.da).trim() === String(ancien).trim()) { d.da = String(nouveau); touches++; }
            });
        });
        return touches;
    }

    /* ------------------------------------------------------------------ Centre d'aide : la rencontre ponctuelle (14 déc. 2026, fonctions pures) */

    /*
     * LA RENCONTRE PONCTUELLE, SANS DOSSIER (décisions de Grégoire, 11 déc. 2026, 9 h 47 et 12 h 13). Un·e étudiant·e passe
     * au centre d'aide sans être sur la liste du service : la rencontre s'inscrit quand même, hors de tout dossier. Elle
     * porte sa date, le trimestre où elle est inscrite, le cours de l'étudiant·e, les besoins auxquels elle a répondu,
     * l'intervention (un nom, comme la banque) et un NOM FACULTATIF. Sans nom, c'est une rencontre « sans nom » : comptée
     * quand même au bilan, sur sa propre ligne. L'horodatage dit le moment de l'entrée.
     *
     * CHAMP NEUF, VERSION INCHANGÉE (2) : `service.rencontresPonctuelles`, absent = vide ; rien n'est écrit avant le premier
     * geste. Comme un relevé : on ajoute, on n'efface pas ; une erreur s'annule (`annulation`), la rencontre reste.
     */

    /** Les rencontres ponctuelles d'un service (annulées comprises), dans l'ordre d'inscription ; absentes : vide. */
    function rencontresPonctuellesDe(service) {
        return (service && Array.isArray(service.rencontresPonctuelles)) ? service.rencontresPonctuelles.filter(r => r && r.id) : [];
    }

    /** Les rencontres ponctuelles NON ANNULÉES d'un trimestre, la plus récente d'abord. */
    function rencontresDuTrimestre(service, trimestreId) {
        const tid = String(trimestreId || '');
        if (tid === '') return [];
        return rencontresPonctuellesDe(service).filter(r => !r.annulation && String(r.trimestreId || '') === tid)
            .slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.horodatage || '').localeCompare(String(a.horodatage || '')));
    }

    /** Les refus d'une rencontre saisie : une date invalide ; un cours ou un besoin qui n'est pas (ou plus) du service. Le reste est facultatif. */
    function motifsRefusRencontre(service, saisie) {
        const q = saisie || {};
        if (!dateValide(q.date)) return [MOTIFS.DATE];
        const cours = String(q.coursEleveId == null ? '' : q.coursEleveId).trim();
        if (cours !== '' && !coursElevesDe(service).some(c => c.id === cours)) return [MOTIFS.COURS_ELEVE_INCONNU];
        const connus = new Set(processusDe(service).map(c => c.id));
        if (besoinsSaisis(q).some(id => !connus.has(id))) return [MOTIFS.BESOIN_INTROUVABLE];
        return [];
    }

    /** Une rencontre ponctuelle neuve. `besoinsIds` n'existe que s'il y en a au moins un (la règle de l'intervention). */
    function rencontreNeuve(saisie, trimestreId, maintenant) {
        const q = saisie || {};
        const cours = String(q.coursEleveId == null ? '' : q.coursEleveId).trim();
        const rencontre = {
            id: idNeuf('RPO_'),
            date: String(q.date),
            trimestreId: String(trimestreId),
            nom: texte(q.nom, LONGUEUR_NOM_RENCONTRE),
            coursEleveId: cours === '' ? null : cours,
            intervention: texte(q.intervention, LONGUEUR_NOM_INTERVENTION),
            horodatage: (maintenant || new Date()).toISOString(),
            annulation: null
        };
        const lies = besoinsSaisis(q);
        if (lies.length) rencontre.besoinsIds = lies;
        return rencontre;
    }

    /* ================================================================== LE STOCKAGE */

    function cleStock() {
        return (typeof window.estEnModeDemo === 'function' && window.estEnModeDemo()) ? CLE_DEMO : CLE;
    }

    function brut() {
        return (typeof db !== 'undefined') ? db.getSync(cleStock(), null) : null;   // eslint-disable-line no-undef
    }

    /** Le stock lu (une copie) ; illisible ou absent : vide. Lecture seule. */
    function lire() { return lireStock(brut()); }

    /**
     * Le service d'un cours, lu. S'il n'a encore rien écrit : un service PROPOSÉ (`propose: true`, son échelle de départ,
     * rien d'autre), qui n'est rangé nulle part tant qu'aucun geste n'écrit.
     */
    function lireService(coursId) {
        if (!coursId) return null;
        const range = serviceDe(lire(), coursId);
        return range || Object.assign(serviceNeuf(coursId), { propose: true });
    }

    /**
     * Écrit dans le service d'un cours, dans la file de la clé. `geste(service, stock)` modifie le service en place et
     * rend un motif de refus, ou rien. Un stock illisible ou d'une version plus récente refuse : on n'écrase jamais ce
     * qu'on ne sait pas lire.
     * @returns {Promise<{ok:boolean, motif?:string}>}
     */
    async function _ecrire(coursId, nomDuGeste, geste, options) {
        if (!coursId) return { ok: false, motif: MOTIFS.SANS_SERVICE };
        let refus = null;
        const ecrite = await modifierEtAnnoncer(cleStock(), (lu) => {   // eslint-disable-line no-undef
            const etat = etatDuStock(lu);
            if (etat === 'illisible') { refus = MOTIFS.STOCK_ILLISIBLE; return undefined; }
            if (etat === 'plus-recent') { refus = MOTIFS.STOCK_PLUS_RECENT; return undefined; }
            const stock = lireStock(lu);
            stock.version = VERSION;   // un stock de la version 1 prend le numéro courant au premier geste qui écrit ; rien d'autre n'y est réécrit
            const maintenant = new Date();
            if (!stock.services[String(coursId)]) stock.services[String(coursId)] = serviceNeuf(coursId, maintenant);
            const service = serviceDe(stock, coursId);
            refus = geste(service, stock) || null;
            if (refus) return undefined;
            service.dateModification = maintenant.toISOString();
            return stock;
        }, null, { geste: nomDuGeste, discret: !!(options && options.discret) }).catch(() => undefined);
        if (refus) return { ok: false, motif: refus };
        return { ok: ecrite !== undefined };
    }

    /* ------------------------------------------------------------------ Détruire un dossier (23 déc. 2026) */

    /** Les traces des dossiers détruits d'un service : `[{ id, horodatage }]`. Jamais un nom, jamais un DA. */
    function dossiersDetruitsDe(service) {
        return _liste(service && service.dossiersDetruits).filter(t => t && t.id);
    }

    /**
     * Les refus d'une destruction : un dossier introuvable ; un dossier qui a un épisode EN COURS. Sans calage (les
     * services adaptés) : un épisode sans fin. Avec un calage (le centre d'aide, où aucun geste ne ferme un épisode) :
     * l'épisode courant du trimestre du calage. Pure.
     */
    function motifsRefusDestruction(service, dossierId, calage) {
        const dossier = service ? _liste(service.dossiers).find(d => d && d.id === dossierId) : null;
        if (!dossier) return [MOTIFS.DOSSIER_INTROUVABLE];
        const cale = calageValide(calage);
        const enCours = cale ? episodeCourant(dossier, cale.trimestreId) : episodeOuvert(dossier);
        return enCours ? [MOTIFS.DOSSIER_EN_COURS] : [];
    }

    /**
     * Retire d'un service, EN PLACE, tout ce qui appartient aux dossiers nommés : les dossiers, leurs observations (et
     * les annulations de celles-ci), leurs relevés. Les rencontres ponctuelles n'appartiennent à aucun dossier : elles
     * restent. Rend ce qui est parti, en nombres.
     */
    function _oterLesDossiers(service, ids) {
        const parti = { dossiers: 0, seances: 0, observations: 0, releves: 0 };
        if (!ids || !ids.size) return parti;
        const partent = _liste(service.dossiers).filter(d => d && ids.has(d.id));
        if (partent.length) {
            parti.dossiers = partent.length;
            partent.forEach(d => { parti.seances += seancesDuDossier(d).length; });
            service.dossiers = service.dossiers.filter(d => !(d && ids.has(d.id)));
        }
        const observations = _liste(service.observations);
        const leurs = new Set(observations.filter(o => o && ids.has(String(o.dossierId))).map(o => o.id));
        if (leurs.size) {
            parti.observations = observations.filter(o => o && leurs.has(o.id) && o.type !== 'annulation').length;
            service.observations = observations.filter(o => !(o && (leurs.has(o.id) || (o.inscriptionId && leurs.has(o.inscriptionId)))));
        }
        if (Array.isArray(service.releves)) {
            const avant = service.releves.length;
            service.releves = service.releves.filter(r => !(r && ids.has(String(r.dossierId))));
            parti.releves = avant - service.releves.length;
        }
        return parti;
    }

    /** Ce qu'une destruction emporterait, en nombres, sans rien changer : `{dossiers, seances, observations, releves}`. Pure. */
    function ceQueLaDestructionEmporte(service, dossierId) {
        return _oterLesDossiers(JSON.parse(JSON.stringify(service || {})), new Set([String(dossierId)]));
    }

    /** Détruit un dossier dans un service, EN PLACE, et y laisse sa trace. La saisie est déjà acceptée par `motifsRefusDestruction`. */
    function _detruireDansLeService(service, dossierId, maintenant) {
        const parti = _oterLesDossiers(service, new Set([String(dossierId)]));
        service.dossiersDetruits = dossiersDetruitsDe(service).filter(t => t.id !== String(dossierId))
            .concat([{ id: String(dossierId), horodatage: (maintenant || new Date()).toISOString() }]);
        return parti;
    }

    /**
     * Réunion de deux stocks : les traces des deux côtés se réunissent (la plus ancienne date gagne), et tout dossier
     * qu'une trace nomme part DES DEUX côtés avant que les dossiers se réunissent. Une destruction l'emporte toujours.
     * @returns {number} le nombre de dossiers qui existaient encore d'un côté et que la réunion a détruits
     */
    function _reunirLesDestructions(sI, sA) {
        const traces = new Map();
        dossiersDetruitsDe(sI).concat(dossiersDetruitsDe(sA)).forEach(t => {
            const deja = traces.get(String(t.id));
            if (!deja || String(t.horodatage || '') < String(deja.horodatage || '')) traces.set(String(t.id), { id: String(t.id), horodatage: t.horodatage || null });
        });
        if (!traces.size) return 0;
        const ids = new Set(traces.keys());
        const emportes = _oterLesDossiers(sI, ids).dossiers;
        _oterLesDossiers(sA, ids);
        sI.dossiersDetruits = Array.from(traces.values()).sort((a, b) => String(a.id).localeCompare(String(b.id)));
        return emportes;
    }

    /* ------------------------------------------------------------------ Réunir deux stocks (1.290, lot B, 23 déc. 2026 ; fonctions pures) */

    /*
     * La fusion de deux codex traitait cette clé D'UN BLOC : « ici » ou « l'autre », et le dossier ajouté sur l'autre
     * appareil se perdait. `fusionner` la réunit étage par étage, par `id`. Trois principes :
     *  - RIEN de ce qui n'existe que d'un côté ne se perd : services, dossiers, épisodes, interventions, séances,
     *    observations, relevés, rencontres, processus, échelles, codes, cours des élèves ;
     *  - une annulation ou un retrait d'un côté L'EMPORTE (rien ne revient à la vie par une fusion) ;
     *  - un même élément écrit différemment des deux côtés n'est JAMAIS tranché en silence : il devient une différence
     *    de son DOSSIER (ou des réglages de son service), que `codex.js` montre dans la fenêtre de fusion. Sans choix : ici.
     * Aucune de ces fonctions ne lit ni n'écrit le stockage : `codex.js` les appelle sur la valeur LUE dans la file.
     */

    /** Un JSON aux clés triées, sans les propriétés `undefined` : deux objets égaux s'écrivent pareil. */
    function _stable(v) {
        if (v === null || v === undefined || typeof v !== 'object') return JSON.stringify(v === undefined ? null : v);
        if (Array.isArray(v)) return '[' + v.map(_stable).join(',') + ']';
        return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + _stable(v[k])).join(',') + '}';
    }
    const _pareil = (a, b) => _stable(a) === _stable(b);
    const _liste = (v) => (Array.isArray(v) ? v : []);
    const _plie = (t) => String(t == null ? '' : t).trim().toLocaleLowerCase('fr');

    /** Remplace le contenu d'un objet par celui d'un autre, sur place (les listes qui le rangent gardent leur ordre). */
    function _remplacer(d, e) {
        Object.keys(d).forEach(k => { delete d[k]; });
        Object.assign(d, e);
    }

    /**
     * L'union de deux listes par `id`, écrite dans `ici`. Ce qui n'est que là-bas s'ajoute ; pour un même `id`,
     * `meme(dIci, dLabas)` décide (absent : celui d'ici reste).
     */
    function _unir(ici, autre, meme) {
        const parId = new Map(ici.filter(e => e && e.id).map(e => [e.id, e]));
        autre.forEach(e => {
            if (!e || !e.id) return;
            const d = parId.get(e.id);
            if (!d) { ici.push(e); parId.set(e.id, e); return; }
            if (meme) meme(d, e);
        });
    }

    /** Inscrit une différence au conflit `id` (créé au besoin) ; rend true si le choix prend la version de l'autre codex. */
    function _differe(F, id, base, quoi, date) {
        if (!F.conflits.has(id)) F.conflits.set(id, Object.assign({ id, differences: [] }, base));
        const c = F.conflits.get(id);
        if (!c.differences.some(x => x.quoi === quoi && x.date === (date || ''))) c.differences.push({ quoi, date: date || '' });
        return F.choix[id] === 'externe';
    }

    /** Un même élément des deux côtés : pareil, rien ; sinon une différence, et la version de l'autre si elle est choisie. */
    function _memeElement(F, conflit, quoi, date) {
        return (d, e) => {
            if (_pareil(d, e)) return;
            if (_differe(F, conflit.id, conflit.base, quoi, date ? date(d) : '')) _remplacer(d, e);
        };
    }

    /**
     * Piège 1 : un élément créé SÉPARÉMENT sur les deux appareils porte deux `id` pour le même nom (un processus, un code,
     * un cours d'élève : leur nom est unique dans le service). Rend la table `id de là-bas → id d'ici`, et retire de
     * `autre` ceux qui se joignent ainsi (ils ne s'ajoutent pas en double).
     */
    function _joindreParNom(ici, autre, nomDe) {
        const idsIci = new Set(ici.map(e => e && e.id));
        const parNom = new Map(ici.filter(e => e && e.id && _plie(nomDe(e))).map(e => [_plie(nomDe(e)), e.id]));
        const table = new Map();
        const reste = autre.filter(e => {
            if (!e || !e.id || idsIci.has(e.id) || !parNom.has(_plie(nomDe(e)))) return true;
            table.set(e.id, parNom.get(_plie(nomDe(e))));
            return false;
        });
        return { table, reste };
    }

    const _suivre = (table, id) => (table.has(id) ? table.get(id) : id);
    const _suivreListe = (table, ids) => Array.from(new Set(ids.map(id => _suivre(table, id))));

    /** Les épisodes d'un service (là-bas), avec leur dossier. */
    function _chaqueEpisode(service, f) {
        _liste(service.dossiers).forEach(d => _liste(d && d.episodes).forEach(e => { if (e) f(e, d); }));
    }

    /** Rebranche tout ce que le service de là-bas nomme par un `id` joint (processus, code, cours d'élève, ensemble). */
    function _rebrancherLeService(sA, tables) {
        _chaqueEpisode(sA, (e) => {
            if (e.coursEleveId) e.coursEleveId = _suivre(tables.cours, e.coursEleveId);
            _liste(e.interventions).forEach(i => { if (i && Array.isArray(i.besoinsIds)) i.besoinsIds = _suivreListe(tables.cibles, i.besoinsIds); });
        });
        _liste(sA.rencontresPonctuelles).forEach(r => {
            if (!r) return;
            if (r.coursEleveId) r.coursEleveId = _suivre(tables.cours, r.coursEleveId);
            if (Array.isArray(r.besoinsIds)) r.besoinsIds = _suivreListe(tables.cibles, r.besoinsIds);
        });
        _liste(sA.observations).forEach(o => {
            if (!o) return;
            if (o.cibleId) o.cibleId = _suivre(tables.cibles, o.cibleId);
            if (o.ensembleId && tables.ensemble && o.ensembleId === tables.ensemble.de) o.ensembleId = tables.ensemble.vers;
        });
        _liste(sA.releves).forEach(r => _liste(r && r.comptes).forEach(c => { if (c && c.codeId) c.codeId = _suivre(tables.codes, c.codeId); }));
    }

    /** Les réglages d'un service : échelles, processus, codes, cours des élèves, seuil. Rend les tables de jonction. */
    function _reunirLesReglages(F, sI, sA) {
        const conflit = { id: 'S|' + sI.coursId, base: { type: 'service', coursId: sI.coursId } };
        ['echelles', 'codes', 'coursEleves'].forEach(k => { if (Array.isArray(sA[k]) && !Array.isArray(sI[k])) sI[k] = []; });
        const cibles = _joindreParNom(sI.ensemble.cibles, _liste(sA.ensemble && sA.ensemble.cibles), c => c.etiquette);
        const codes = _joindreParNom(_liste(sI.codes), _liste(sA.codes), c => c.code);
        const cours = _joindreParNom(_liste(sI.coursEleves), _liste(sA.coursEleves), c => c.nom);
        _unir(sI.echelles, _liste(sA.echelles), _memeElement(F, conflit, 'echelle'));
        _unir(sI.ensemble.cibles, cibles.reste, _memeElement(F, conflit, 'processus'));
        if (codes.reste.length) _unir(sI.codes, codes.reste, _memeElement(F, conflit, 'codes'));
        if (cours.reste.length) _unir(sI.coursEleves, cours.reste, _memeElement(F, conflit, 'coursEleves'));
        _reunirLeSeuil(F, conflit, sI, sA);
        const idA = sA.ensemble && sA.ensemble.id;
        const memeEnsemble = !idA || idA === sI.ensemble.id;
        // Le même service, dont l'échelle a été refaite d'un côté : une différence. Deux services nés séparément : celle d'ici.
        if (memeEnsemble && sA.echelleId && sA.echelleId !== sI.echelleId && _differe(F, conflit.id, conflit.base, 'echelle')) sI.echelleId = sA.echelleId;
        return { cibles: cibles.table, codes: codes.table, cours: cours.table, ensemble: memeEnsemble ? null : { de: idA, vers: sI.ensemble.id } };
    }

    function _reunirLeSeuil(F, conflit, sI, sA) {
        if (sA.seuilMotsParErreur === undefined || sA.seuilMotsParErreur === sI.seuilMotsParErreur) return;
        if (sI.seuilMotsParErreur === undefined || _differe(F, conflit.id, conflit.base, 'seuil')) sI.seuilMotsParErreur = sA.seuilMotsParErreur;
    }

    /** Une séance des deux côtés : un retrait d'un côté l'emporte ; le reste, s'il diffère, est une différence du dossier. */
    function _memeSeance(F, conflit) {
        return (d, e) => {
            const retrait = d.retrait || e.retrait;
            const sans = (s) => Object.assign({}, s, { retrait: undefined });
            if (!_pareil(sans(d), sans(e)) && _differe(F, conflit.id, conflit.base, 'seance', d.date)) _remplacer(d, e);
            if (retrait) d.retrait = retrait; else delete d.retrait;
        };
    }

    /** Un épisode des deux côtés (même `id`) : ses champs, puis ses interventions et ses séances par `id`. */
    function _memeEpisode(F, conflit) {
        return (d, e) => {
            const champs = (x) => ({ debut: x.debut, fin: x.fin || null, trimestreId: x.trimestreId, coursEleveId: x.coursEleveId });
            if (!_pareil(champs(d), champs(e)) && _differe(F, conflit.id, conflit.base, 'episode', d.debut)) {
                Object.assign(d, { debut: e.debut, fin: e.fin || null });
                ['trimestreId', 'coursEleveId'].forEach(k => { if (e[k] === undefined) delete d[k]; else d[k] = e[k]; });
            }
            _verserLEpisode(F, conflit, d, e);
        };
    }

    function _verserLEpisode(F, conflit, d, e) {
        d.interventions = _liste(d.interventions);
        d.seances = _liste(d.seances);
        _unir(d.interventions, _liste(e.interventions), _memeElement(F, conflit, 'intervention', (i) => i.debut));
        _unir(d.seances, _liste(e.seances), _memeSeance(F, conflit));
    }

    /**
     * Piège 3, centre d'aide : un seul épisode par trimestre et par dossier. Deux épisodes du même `trimestreId` (deux
     * `id`) se réunissent sous celui d'ici : le début le plus ancien, en cours si l'un des deux l'est, sinon la fin la
     * plus tardive ; le cours de l'élève d'ici, sinon celui de là-bas. Seul le centre d'aide écrit `trimestreId`.
     */
    function _reunirDeuxEpisodes(F, conflit, d, e) {
        if (e.debut && (!d.debut || e.debut < d.debut)) d.debut = e.debut;
        d.fin = (!d.fin || !e.fin) ? null : (e.fin > d.fin ? e.fin : d.fin);
        if (!d.coursEleveId && e.coursEleveId) d.coursEleveId = e.coursEleveId;
        _verserLEpisode(F, conflit, d, e);
    }

    /** Les épisodes du dossier de là-bas entrent dans celui d'ici. Rend la table des épisodes réunis par trimestre. */
    function _reunirLesEpisodes(F, conflit, d, a) {
        const table = new Map();
        d.episodes = _liste(d.episodes);
        const parId = new Map(d.episodes.filter(e => e && e.id).map(e => [e.id, e]));
        const meme = _memeEpisode(F, conflit);
        _liste(a.episodes).forEach(e => {
            if (!e || !e.id) return;
            if (parId.has(e.id)) { meme(parId.get(e.id), e); return; }
            const duTrimestre = e.trimestreId ? d.episodes.find(x => x && x.trimestreId === e.trimestreId) : null;
            if (duTrimestre) { table.set(e.id, duTrimestre.id); _reunirDeuxEpisodes(F, conflit, duTrimestre, e); return; }
            d.episodes.push(e);
            parId.set(e.id, e);
        });
        if (d.episodes.filter(e => e && !e.fin).length > 1) F.aDire.deuxEpisodesOuverts.add(conflit.id);
        return table;
    }

    /**
     * Piège 2 : le dossier d'ici où entre un dossier de là-bas. Le même `id` ; sinon le même DA, s'il n'est pas
     * provisoire (SB1, validé le 22 déc. 2026). Un DA provisoire est fabriqué par l'appareil : il ne désigne personne.
     */
    function _dossierDIci(sI, a) {
        const meme = sI.dossiers.find(d => d && d.id === a.id);
        if (meme) return meme;
        const da = String(a.da == null ? '' : a.da).trim();
        if (!da || daProvisoire(da)) return null;
        return sI.dossiers.find(d => d && String(d.da == null ? '' : d.da).trim() === da) || null;
    }

    /** Les dossiers de là-bas entrent dans le service d'ici. Rend les tables `dossier` et `épisode` (de là-bas → d'ici). */
    function _reunirLesDossiers(F, sI, sA) {
        const tables = { dossiers: new Map(), episodes: new Map() };
        const nomDe = (d) => _plie([d.prenom, d.nom].filter(Boolean).join(' '));
        _liste(sA.dossiers).forEach(a => {
            if (!a || !a.id) return;
            const d = _dossierDIci(sI, a);
            if (!d) {
                // Le même nom sous deux dossiers que rien ne permet de réunir : les deux restent, et la fenêtre le dit.
                if (nomDe(a) && sI.dossiers.some(x => x && nomDe(x) === nomDe(a))) F.aDire.deuxDossiers += 1;
                sI.dossiers.push(a);
                return;
            }
            const conflit = { id: 'D|' + sI.coursId + '|' + d.id, base: { type: 'dossier', coursId: sI.coursId, dossierId: d.id, prenom: d.prenom || '', nom: d.nom || '' } };
            if (d.id !== a.id) { tables.dossiers.set(a.id, d.id); F.aDire.dossiersReunis += 1; }
            else _reunirLIdentite(F, conflit, d, a);
            _reunirLesEpisodes(F, conflit, d, a).forEach((vers, de) => tables.episodes.set(de, vers));
        });
        return tables;
    }

    function _reunirLIdentite(F, conflit, d, a) {
        const identite = (x) => ({ da: x.da, nom: x.nom, prenom: x.prenom, dateOuverture: x.dateOuverture });
        if (!_pareil(identite(d), identite(a)) && _differe(F, conflit.id, conflit.base, 'identite')) Object.assign(d, identite(a));
    }

    /** Une annulation d'un côté l'emporte (relevé, rencontre ponctuelle) ; le reste est celui d'ici. */
    function _annulationLEmporte(d, e) {
        if (!d.annulation && e.annulation) d.annulation = e.annulation;
    }

    /** Ce qui est rangé hors des dossiers : observations, relevés, rencontres ; rebranché sur les dossiers et épisodes d'ici. */
    function _reunirLeReste(sI, sA, tables) {
        const rebrancher = (x) => {
            if (!x) return;
            if (x.dossierId) x.dossierId = _suivre(tables.dossiers, x.dossierId);
            if (x.episodeId) x.episodeId = _suivre(tables.episodes, x.episodeId);
        };
        _liste(sA.observations).forEach(rebrancher);
        _liste(sA.releves).forEach(rebrancher);
        _unir(sI.observations, _liste(sA.observations));
        ['releves', 'rencontresPonctuelles'].forEach(k => {
            if (!Array.isArray(sA[k]) || !sA[k].length) return;
            sI[k] = _liste(sI[k]);
            _unir(sI[k], sA[k], _annulationLEmporte);
        });
    }

    /**
     * Les observations et les relevés d'une séance portent SA date (lot A : ils la suivent quand elle se corrige). Après
     * la réunion, ceux d'une séance connue des deux côtés reprennent la date retenue pour elle.
     */
    function _suivreLesDates(sI, communes) {
        const dates = new Map();
        _chaqueEpisode(sI, (e) => _liste(e.seances).forEach(s => { if (s && communes.has(s.id)) dates.set(s.id, s.date); }));
        const suivre = (x) => { if (x && x.seanceId && dates.has(x.seanceId) && x.date !== dates.get(x.seanceId)) x.date = dates.get(x.seanceId); };
        sI.observations.forEach(suivre);
        _liste(sI.releves).forEach(suivre);
    }

    function _idsDesSeances(service) {
        const ids = new Set();
        _chaqueEpisode(service, (e) => _liste(e.seances).forEach(s => { if (s && s.id) ids.add(s.id); }));
        return ids;
    }

    /** Le service de là-bas entre dans celui d'ici (les deux sont des copies : rien de ce qui est rangé n'est touché). */
    function _reunirUnService(F, coursId, sI, sA) {
        sI.coursId = sI.coursId || coursId;
        const idsIci = _idsDesSeances(sI);
        const communes = new Set(Array.from(_idsDesSeances(sA)).filter(id => idsIci.has(id)));
        F.aDire.dossiersDetruits += _reunirLesDestructions(sI, sA);   // avant tout le reste : un dossier détruit ne se réunit pas
        _rebrancherLeService(sA, _reunirLesReglages(F, sI, sA));
        _reunirLeReste(sI, sA, _reunirLesDossiers(F, sI, sA));
        _suivreLesDates(sI, communes);
    }

    /** Ce qu'un stock contient, en identités : de quoi compter ce que la réunion apporte. */
    function _inventaire(stock) {
        const inv = { services: new Set(), dossiers: new Set(), seances: new Set(), observations: new Set(), releves: new Set(), rencontres: new Set() };
        Object.keys((stock && stock.services) || {}).forEach(coursId => {
            const s = serviceDe(stock, coursId);
            if (!s) return;
            inv.services.add(coursId);
            s.dossiers.forEach(d => { if (d && d.id) inv.dossiers.add(d.id); });
            _idsDesSeances(s).forEach(id => inv.seances.add(id));
            s.observations.forEach(o => { if (o && o.id && o.type !== 'annulation') inv.observations.add(o.id); });
            _liste(s.releves).forEach(r => { if (r && r.id) inv.releves.add(r.id); });
            _liste(s.rencontresPonctuelles).forEach(r => { if (r && r.id) inv.rencontres.add(r.id); });
        });
        return inv;
    }

    /** Un stock lu, ses listes absentes posées vides (une COPIE : `serviceDe` complète sur place). */
    function _normal(stock) {
        const copie = clone(stock);
        Object.keys(copie.services).forEach(coursId => serviceDe(copie, coursId));
        return copie;
    }

    function _apport(avant, apres) {
        const a = _inventaire(avant ? clone(avant) : null);
        const b = _inventaire(apres ? clone(apres) : null);
        const apport = {};
        Object.keys(b).forEach(k => { apport[k] = Array.from(b[k]).filter(id => !a[k].has(id)).length; });
        return apport;
    }

    /** Sans mélange : ce qui est ici reste tel quel, et `motif` dit pourquoi (un stock illisible ou d'une version plus récente). */
    function _sansMelange(ici, etat, motif) {
        return { etat, motif: motif || null, valeur: ici, change: false, apport: _apport(null, null), conflits: [], aDire: { dossiersReunis: 0, deuxDossiers: 0, deuxEpisodesOuverts: 0, dossiersDetruits: 0 } };
    }

    const MOTIFS_SANS_MELANGE = { illisible: 'ILLISIBLE', 'plus-recent': 'PLUS_RECENT' };

    /**
     * Réunit le stock d'un autre codex avec celui d'ici (fonction pure : ni `ici` ni `autre` ne sont modifiés).
     * @param {*} ici - la valeur de la clé ici (lue dans la file au moment d'écrire)
     * @param {*} autre - la valeur de la clé dans l'autre codex
     * @param {Object<string, 'local'|'externe'>} [choix] - par identité de conflit ; sans choix, ici
     * @returns {{etat: 'identique'|'vient'|'garde'|'fusion', motif: (string|null), valeur: *, change: boolean,
     *   apport: {services, dossiers, seances, observations, releves, rencontres},
     *   conflits: Array<{id, type: 'dossier'|'service', coursId, dossierId?, prenom?, nom?, differences: Array<{quoi, date}>}>,
     *   aDire: {dossiersReunis: number, deuxDossiers: number, deuxEpisodesOuverts: number, dossiersDetruits: number}}}
     *   `aDire.dossiersDetruits` (23 déc. 2026) : les dossiers encore présents d'un côté qu'une destruction de l'autre a emportés.
     *   `vient` : rien ici, le stock de l'autre vient entier. `garde` : un des deux stocks ne se lit pas (`motif` :
     *   ICI_ILLISIBLE, ICI_PLUS_RECENT, AUTRE_ILLISIBLE, AUTRE_PLUS_RECENT), rien n'est mélangé. `change` : `valeur`
     *   diffère de `ici` (à écrire). Rejouée sur son propre résultat, la même fusion n'apporte plus rien.
     */
    function fusionner(ici, autre, choix) {
        const eI = etatDuStock(ici);
        const eA = etatDuStock(autre);
        if (eA === 'absent') return _sansMelange(ici, 'identique');
        if (eI === 'absent') return Object.assign(_sansMelange(autre, 'vient'), { change: true, apport: _apport(null, eA === 'lisible' ? autre : null) });
        if (eI !== 'lisible') return _sansMelange(ici, 'garde', 'ICI_' + MOTIFS_SANS_MELANGE[eI]);
        if (eA !== 'lisible') return _sansMelange(ici, 'garde', 'AUTRE_' + MOTIFS_SANS_MELANGE[eA]);

        const F = { choix: choix || {}, conflits: new Map(), aDire: { dossiersReunis: 0, deuxDossiers: 0, deuxEpisodesOuverts: new Set(), dossiersDetruits: 0 } };
        const valeur = _normal(ici);
        const venu = clone(autre);
        Object.keys(venu.services).forEach(coursId => {
            const sA = serviceDe(venu, coursId);
            if (!sA) return;
            const sI = serviceDe(valeur, coursId);
            if (!sI) { valeur.services[coursId] = sA; return; }   // un service seulement là-bas vient en entier
            _reunirUnService(F, coursId, sI, sA);
        });
        if (venu.version > valeur.version) valeur.version = venu.version;
        const change = !_pareil(_normal(ici), valeur);
        const conflits = Array.from(F.conflits.values());
        return {
            etat: (change || conflits.length) ? 'fusion' : 'identique', motif: null, valeur: change ? valeur : ici, change,
            apport: _apport(ici, valeur), conflits,
            aDire: { dossiersReunis: F.aDire.dossiersReunis, deuxDossiers: F.aDire.deuxDossiers, deuxEpisodesOuverts: F.aDire.deuxEpisodesOuverts.size, dossiersDetruits: F.aDire.dossiersDetruits }
        };
    }

    /* ------------------------------------------------------------------ Un service sans fiche (1.290, lot B ; fonctions pures) */

    /** Ce qu'un service porte : ses dossiers et ses rencontres ponctuelles (annulées comprises : rien ne s'efface). Ne touche pas au stock. */
    function compterDuService(stock, coursId) {
        const s = stock && stock.services ? stock.services[String(coursId)] : null;
        return { dossiers: _liste(s && s.dossiers).length, rencontres: _liste(s && s.rencontresPonctuelles).length };
    }
    /**
     * Les services rangés dont la fiche de cours n'existe plus (un service supprimé avant que la suppression soit
     * refusée) : leurs dossiers n'ont plus d'écran. `centreAide` : le type se DEVINE à ce que seul un centre d'aide
     * écrit (un épisode calé sur un trimestre, une rencontre ponctuelle, un cours d'élève) ; il ne vit pas dans ce stock.
     * @param {Object} stock - lu
     * @param {Array<string>} idsDesCours - les identités des fiches de cours qui existent
     * @returns {Array<{coursId, dossiers, rencontres, centreAide}>} ceux qui portent au moins un dossier ou une rencontre
     */
    function servicesSansFiche(stock, idsDesCours) {
        const connus = new Set(_liste(idsDesCours).map(String));
        return Object.keys((stock && stock.services) || {}).filter(id => !connus.has(id)).map(coursId => {
            const s = stock.services[coursId] || {};
            let cale = false;
            _chaqueEpisode(s, (e) => { if (e.trimestreId) cale = true; });
            const centreAide = cale || _liste(s.rencontresPonctuelles).length > 0 || _liste(s.coursEleves).length > 0;
            return Object.assign({ coursId, centreAide }, compterDuService(stock, coursId));
        }).filter(x => x.dossiers > 0 || x.rencontres > 0);
    }

    /* ------------------------------------------------------------------ Les magasins donnés aux modules de cibles */

    /** Le magasin des processus (un ensemble de cibles, un seul par service), pour `EnsemblesCibles`. */
    function magasinEnsembles(coursId) {
        return {
            lire: () => { const s = lireService(coursId); return s ? [s.ensemble] : []; },
            modifier: async (mutateur, defaut, options) => {
                let rendu;
                const r = await _ecrire(coursId, (options && options.geste) || 'Enregistrer les processus', (service) => {
                    const liste = mutateur([service.ensemble]);
                    if (!Array.isArray(liste)) return MOTIFS.SANS_SERVICE;
                    const ecrit = liste.find(e => e && e.id === service.ensemble.id);
                    if (!ecrit) return MOTIFS.SANS_SERVICE;
                    // `normaliserCibles` ne garde pas `echelleId` : il est reposé ici, pour le jour où un processus aura son échelle.
                    const echelles = new Map(service.ensemble.cibles.filter(c => c && c.id && c.echelleId).map(c => [c.id, c.echelleId]));
                    service.ensemble = Object.assign({}, ecrit, { coursId: String(coursId),
                        cibles: (ecrit.cibles || []).map(c => (echelles.has(c.id) ? Object.assign({}, c, { echelleId: echelles.get(c.id) }) : c)) });
                    rendu = liste;
                    return null;
                }, options);
                return r.ok ? rendu : undefined;
            }
        };
    }

    /**
     * Le magasin des observations, pour `InscriptionsCibles`. Ce que le module ajoute AU BOUT de la liste est rangé comme
     * observation, rattaché à `seanceId` s'il est donné. Rien de ce qui précède n'est réécrit.
     */
    function magasinObservations(coursId, seanceId, calage) {
        return {
            lire: () => { const s = lireService(coursId); return s ? s.observations.filter(Boolean).map(versInscription) : []; },
            modifier: async (mutateur, defaut, options) => {
                let rendu;
                const r = await _ecrire(coursId, (options && options.geste) || 'Inscrire une observation', (service) => {
                    const avant = service.observations.filter(Boolean).map(versInscription);
                    const apres = mutateur(avant);
                    if (apres === undefined) return MOTIFS.SANS_SERVICE;   // le module a refusé : son motif à lui est déjà dit
                    const neuves = (Array.isArray(apres) ? apres : []).slice(avant.length);
                    // Centre d'aide : une observation sans séance se range dans l'épisode du trimestre, calé au besoin.
                    const cale = calageValide(calage);
                    const episodeDe = (e) => {
                        if (seanceId || e.type !== 'inscription') return null;
                        const dossier = service.dossiers.find(d => d && d.id === e.da);
                        if (cale && dossier) return calerSurTrimestre(dossier, cale).episode.id;
                        return episodeALInscription(dossier, e.date);
                    };
                    service.observations = service.observations.concat(neuves.map(e => versObservation(e, seanceId, episodeDe(e))));
                    rendu = apres;
                    return null;
                }, options);
                return r.ok ? rendu : undefined;
            }
        };
    }

    /* ------------------------------------------------------------------ Les gestes */

    /** Pose les niveaux de l'échelle du service : un code et un nom par niveau, du plus bas au plus haut. */
    async function enregistrerEchelle(coursId, saisis) {
        return _ecrire(coursId, 'Enregistrer l\'échelle', (service) => {
            const refus = motifsRefusNiveaux(saisis, codesInscrits(service));
            if (refus.length) return refus[0];
            const echelle = service.echelles.find(e => e && e.id === service.echelleId);
            const maintenant = new Date().toISOString();
            if (!echelle) {
                const neuve = { id: idNeuf('ECHS_'), nom: NOM_ECHELLE, niveaux: niveauxDOffice(saisis, []), dateCreation: maintenant, dateModification: maintenant };
                service.echelles.push(neuve);
                service.echelleId = neuve.id;
                return null;
            }
            echelle.niveaux = niveauxDOffice(saisis, echelle.niveaux);
            echelle.dateModification = maintenant;
            return null;
        });
    }

    /** Ajoute un processus, ou modifie celui qui porte `saisie.id`. Passe par `EnsemblesCibles.enregistrer`, avec le magasin du service. */
    async function enregistrerProcessus(coursId, saisie) {
        const service = lireService(coursId);
        if (!service) return { ok: false, motif: MOTIFS.SANS_SERVICE };
        const cibles = processusDe(service);
        const idModifie = saisie && saisie.id ? String(saisie.id) : null;
        const refus = motifsRefusProcessus(saisie, cibles, idModifie);
        if (refus.length) return { ok: false, motif: refus[0] };
        // Un service encore proposé n'a pas d'ensemble rangé : un premier geste discret le range, puis l'ensemble se relit.
        if (service.propose) {
            const r = await _ecrire(coursId, 'Ajouter un processus', () => null, { discret: true });
            if (!r.ok) return r;
        }
        const range = lireService(coursId);
        const rangees = processusDe(range);
        const ancien = idModifie ? (rangees.find(c => c.id === idModifie) || null) : null;
        const processus = processusDepuisSaisie(saisie, ancien);
        const suite = ancien ? rangees.map(c => (c.id === ancien.id ? processus : c)) : rangees.concat([processus]);
        const ok = await window.EnsemblesCibles.enregistrer({ id: range.ensemble.id, coursId: String(coursId), cibles: suite },
            { geste: ancien ? 'Modifier un processus' : 'Ajouter un processus', magasin: magasinEnsembles(coursId) });
        return ok ? { ok: true, processus } : { ok: false };
    }

    /**
     * Ouvre le dossier d'un·e élève : son premier épisode s'ouvre d'office aujourd'hui. Un·e élève qui a déjà un dossier
     * (même DA) n'en reçoit pas un second.
     */
    async function ouvrirDossier(coursId, eleve, calage) {
        let dossier = null;
        const cale = calageValide(calage);
        const r = await _ecrire(coursId, 'Ouvrir un dossier', (service) => {
            const e = eleve || {};
            if (texte(e.nom, 100) === '' && texte(e.prenom, 100) === '') return MOTIFS.SANS_NOM;
            const da = texte(e.da, 20);
            if (da !== '' && service.dossiers.some(d => d && String(d.da) === da)) return MOTIFS.DOSSIER_DEJA_OUVERT;
            dossier = dossierNeuf(e, dateDuJour(), cale ? cale.trimestreId : null);
            service.dossiers.push(dossier);
            return null;
        });
        return r.ok ? { ok: true, dossier } : r;
    }

    /** Le dossier d'un service par son identité, ses épisodes en liste ; ou null. */
    function _dossierDe(service, dossierId) {
        const dossier = service.dossiers.find(d => d && d.id === dossierId);
        if (dossier) dossier.episodes = Array.isArray(dossier.episodes) ? dossier.episodes : [];
        return dossier || null;
    }

    /**
     * Inscrit une séance dans l'épisode en cours du dossier ; s'il n'y en a aucun, un épisode s'ouvre d'office aujourd'hui
     * (`ouvertDOffice` le dit à l'appelant, qui le dit à l'écran). `saisie.interventionId` (facultatif) la rattache à une
     * intervention DE CET ÉPISODE.
     */
    async function inscrireSeance(coursId, dossierId, saisie, calage) {
        const refus = motifsRefusSeance(saisie);
        if (refus.length) return { ok: false, motif: refus[0] };
        let seance = null, ouvertDOffice = false;
        const cale = calageValide(calage);
        const r = await _ecrire(coursId, 'Inscrire une séance', (service) => {
            const dossier = _dossierDe(service, dossierId);
            if (!dossier) return MOTIFS.DOSSIER_INTROUVABLE;
            const voulue = saisie && saisie.interventionId ? String(saisie.interventionId) : null;
            // Centre d'aide : l'épisode est celui du trimestre. L'intervention voulue se vérifie AVANT de caler (un refus
            // n'écrit rien) : elle doit appartenir à l'épisode courant de ce trimestre.
            const vise = cale ? episodeCourant(dossier, cale.trimestreId) : episodeOuvert(dossier);
            if (voulue && !(vise && (vise.interventions || []).some(x => x && x.id === voulue))) return MOTIFS.INTERVENTION_AUTRE_EPISODE;
            let episode = cale ? calerSurTrimestre(dossier, cale).episode : vise;
            if (!episode) { episode = episodeNeuf(dateDuJour()); dossier.episodes.push(episode); ouvertDOffice = true; }
            episode.seances = Array.isArray(episode.seances) ? episode.seances : [];
            seance = seanceNeuve(saisie);
            episode.seances.push(seance);
            return null;
        });
        return r.ok ? { ok: true, seance, ouvertDOffice } : r;
    }

    /* ------------------------------------------------------------------ Lot 2 : l'épisode, l'intervention (3 déc. 2026) */

    /** Ferme un épisode : pose sa date de fin. Rien ne s'efface ; `rouvrirEpisode` le défait. */
    async function fermerEpisode(coursId, dossierId, episodeId, fin, dateEnMots) {
        return _ecrire(coursId, 'Fermer l\'épisode', (service) => {
            const dossier = _dossierDe(service, dossierId);
            if (!dossier) return MOTIFS.DOSSIER_INTROUVABLE;
            const episode = dossier.episodes.find(e => e && e.id === episodeId);
            if (!episode) return MOTIFS.EPISODE_INTROUVABLE;
            if (episode.fin) return MOTIFS.EPISODE_DEJA_FERME;
            const refus = motifsRefusFermeture(episode, fin, dateEnMots);
            if (refus.length) return refus[0];
            episode.fin = String(fin);
            return null;
        });
    }

    /** Rouvre un épisode fermé (une fermeture faite par erreur se défait). Refusé si un autre épisode est en cours. */
    async function rouvrirEpisode(coursId, dossierId, episodeId) {
        return _ecrire(coursId, 'Rouvrir l\'épisode', (service) => {
            const dossier = _dossierDe(service, dossierId);
            if (!dossier) return MOTIFS.DOSSIER_INTROUVABLE;
            const episode = dossier.episodes.find(e => e && e.id === episodeId);
            if (!episode) return MOTIFS.EPISODE_INTROUVABLE;
            if (!episode.fin) return MOTIFS.EPISODE_PAS_FERME;
            if (episodeOuvert(dossier)) return MOTIFS.EPISODE_DEJA_EN_COURS;
            episode.fin = null;
            return null;
        });
    }

    /** Ouvre un nouvel épisode à la date donnée. Refusé si un épisode est en cours. */
    async function ouvrirEpisode(coursId, dossierId, debut) {
        let episode = null;
        const r = await _ecrire(coursId, 'Ouvrir un épisode', (service) => {
            const dossier = _dossierDe(service, dossierId);
            if (!dossier) return MOTIFS.DOSSIER_INTROUVABLE;
            if (!dateValide(debut)) return MOTIFS.DATE;
            if (episodeOuvert(dossier)) return MOTIFS.EPISODE_DEJA_EN_COURS;
            episode = episodeNeuf(debut);
            dossier.episodes.push(episode);
            return null;
        });
        return r.ok ? { ok: true, episode } : r;
    }

    /** Ajoute une intervention à l'épisode EN COURS du dossier : un nom, le besoin, un début, une fin facultative. */
    async function ajouterIntervention(coursId, dossierId, saisie, calage) {
        const refus = motifsRefusIntervention(saisie);
        if (refus.length) return { ok: false, motif: refus[0] };
        let intervention = null;
        const cale = calageValide(calage);
        const r = await _ecrire(coursId, 'Ajouter une intervention', (service) => {
            const dossier = _dossierDe(service, dossierId);
            if (!dossier) return MOTIFS.DOSSIER_INTROUVABLE;
            // Lot D : chaque besoin rattaché est un processus de CE service.
            const connus = new Set(processusDe(service).map(c => c.id));
            if (besoinsSaisis(saisie).some(id => !connus.has(id))) return MOTIFS.BESOIN_INTROUVABLE;
            const episode = cale ? calerSurTrimestre(dossier, cale).episode : episodeOuvert(dossier);
            if (!episode) return MOTIFS.EPISODE_INTROUVABLE;
            episode.interventions = Array.isArray(episode.interventions) ? episode.interventions : [];
            intervention = interventionNeuve(saisie);
            episode.interventions.push(intervention);
            return null;
        });
        return r.ok ? { ok: true, intervention } : r;
    }

    /**
     * CORRIGE UN NOM DE LA BANQUE (lot 3, 7 déc. 2026). La banque n'est pas un stock (voir `banqueInterventions`) : le
     * nom vit dans chaque intervention. Le corriger, c'est donc réécrire le champ `nom` de CHAQUE intervention du
     * service qui le porte (sans égard à la casse), dans tous les dossiers et tous les épisodes, fermés compris. Rien
     * d'autre ne change : ni l'id de l'intervention (les séances s'y rattachent par lui), ni le besoin, ni les dates.
     * Rien ne s'efface : on revient en arrière en corrigeant de nouveau, puisqu'aucune fusion n'est permise.
     * @returns {Promise<{ok:boolean, motif?:string, corrigees?:number}>}
     */
    async function corrigerNomIntervention(coursId, ancien, nouveau) {
        let corrigees = 0;
        const r = await _ecrire(coursId, 'Corriger le nom d\'une intervention', (service) => {
            const refus = motifsRefusNomIntervention(service, ancien, nouveau);
            if (refus.length) return refus[0];
            const avant = String(ancien).trim().toLocaleLowerCase('fr');
            const apres = texte(nouveau, LONGUEUR_NOM_INTERVENTION);
            (service.dossiers || []).forEach(d => interventionsDuDossier(d).forEach(x => {
                if (String(x.intervention.nom || '').trim().toLocaleLowerCase('fr') !== avant) return;
                x.intervention.nom = apres;
                corrigees += 1;
            }));
            return null;
        });
        return r.ok ? { ok: true, corrigees } : r;
    }

    /** Termine une intervention (pose sa fin), ou la reprend (`fin` nul : la fin est retirée). Rien ne s'efface. */
    async function _poserFinIntervention(coursId, dossierId, interventionId, fin, geste) {
        return _ecrire(coursId, geste, (service) => {
            const dossier = _dossierDe(service, dossierId);
            if (!dossier) return MOTIFS.DOSSIER_INTROUVABLE;
            const x = interventionsDuDossier(dossier).find(y => y.intervention.id === interventionId);
            if (!x) return MOTIFS.INTERVENTION_INTROUVABLE;
            if (fin === null) {
                if (!x.intervention.fin) return MOTIFS.INTERVENTION_PAS_TERMINEE;
                x.intervention.fin = null;
                return null;
            }
            if (x.intervention.fin) return MOTIFS.INTERVENTION_DEJA_TERMINEE;
            if (!dateValide(fin)) return MOTIFS.DATE;
            if (String(fin) < String(x.intervention.debut || '')) return MOTIFS.FIN_AVANT_DEBUT;
            x.intervention.fin = String(fin);
            return null;
        });
    }
    function terminerIntervention(coursId, dossierId, interventionId, fin) { return _poserFinIntervention(coursId, dossierId, interventionId, fin, 'Terminer l\'intervention'); }
    function reprendreIntervention(coursId, dossierId, interventionId) { return _poserFinIntervention(coursId, dossierId, interventionId, null, 'Reprendre l\'intervention'); }

    /**
     * Rattache une séance DÉJÀ INSCRITE à une intervention de son épisode, ou la détache (`interventionId` nul). Seul le
     * champ `interventionId` de cette séance change, au geste ; aucune autre séance n'est touchée.
     */
    async function rattacherSeance(coursId, dossierId, seanceId, interventionId) {
        return _ecrire(coursId, 'Rattacher la séance', (service) => {
            const dossier = _dossierDe(service, dossierId);
            if (!dossier) return MOTIFS.DOSSIER_INTROUVABLE;
            const x = seancesDuDossier(dossier).find(y => y.seance.id === seanceId);
            if (!x) return MOTIFS.SEANCE_INTROUVABLE;
            if (seanceRetiree(x.seance)) return MOTIFS.SEANCE_RETIREE;
            const voulue = interventionId ? String(interventionId) : null;
            if (voulue && !(x.episode.interventions || []).some(i => i && i.id === voulue)) return MOTIFS.INTERVENTION_AUTRE_EPISODE;
            x.seance.interventionId = voulue;
            return null;
        });
    }

    /* ------------------------------------------------------------------ Corriger un dossier (1.290, lot A, 23 déc. 2026) */

    /**
     * La séance à corriger, à retirer ou à reprendre, et son épisode, s'ils se prêtent au geste : l'épisode doit être EN
     * COURS (un épisode fermé reste en lecture : on le rouvre pour corriger). Au centre d'aide (`cale`), c'est l'épisode
     * courant du trimestre, que le geste cale comme toute écriture. Rend `{ motif }` ou `{ seance, episode }`.
     */
    function _seanceACorriger(service, dossierId, seanceId, cale) {
        const dossier = _dossierDe(service, dossierId);
        if (!dossier) return { motif: MOTIFS.DOSSIER_INTROUVABLE };
        const x = seancesDuDossier(dossier).find(y => y.seance.id === seanceId);
        if (!x) return { motif: MOTIFS.SEANCE_INTROUVABLE };
        if (cale) {
            if (x.episode !== episodeCourant(dossier, cale.trimestreId)) return { motif: MOTIFS.EPISODE_EN_LECTURE };
            calerSurTrimestre(dossier, cale);
        } else if (x.episode.fin) return { motif: MOTIFS.EPISODE_EN_LECTURE };
        return { seance: x.seance, episode: x.episode };
    }

    /**
     * CORRIGE UNE SÉANCE SUR PLACE (décision de Grégoire, 22 déc. 2026, 21 h 53 : l'ancien texte n'est pas gardé). Sa date,
     * sa description et son intervention changent ; son `id` et son `horodatage` restent ; `modifieeLe` dit quand. LES
     * OBSERVATIONS ET LES RELEVÉS RATTACHÉS PORTENT LA DATE DE LA SÉANCE : ils la suivent, dans la même écriture (le
     * « dernier niveau » d'un processus peut donc changer). Une séance retirée ne se corrige pas : on la reprend d'abord.
     * @param {{date, description, interventionId?}} saisie
     * @returns {Promise<{ok:boolean, motif?:string, seance?:Object, suivies?:number}>} `suivies` : les observations et relevés dont la date a suivi
     */
    async function corrigerSeance(coursId, dossierId, seanceId, saisie, calage, dateEnMots) {
        const avant = motifsRefusSeance(saisie);
        if (avant.length) return { ok: false, motif: avant[0] };
        let seance = null, suivies = 0;
        const cale = calageValide(calage);
        const r = await _ecrire(coursId, 'Corriger une séance', (service) => {
            const x = _seanceACorriger(service, dossierId, String(seanceId), cale);
            if (x.motif) return x.motif;
            if (seanceRetiree(x.seance)) return MOTIFS.SEANCE_RETIREE;
            const refus = motifsRefusCorrectionSeance(x.episode, x.seance, saisie, dateEnMots);
            if (refus.length) return refus[0];
            const voulue = saisie.interventionId ? String(saisie.interventionId) : null;
            if (voulue && !(x.episode.interventions || []).some(i => i && i.id === voulue)) return MOTIFS.INTERVENTION_AUTRE_EPISODE;
            const date = String(saisie.date);
            if (date !== String(x.seance.date)) {
                service.observations.forEach(o => { if (o && o.type === 'inscription' && o.seanceId === x.seance.id) { o.date = date; suivies += 1; } });
                relevesDuService(service).forEach(v => { if (v.seanceId === x.seance.id) { v.date = date; suivies += 1; } });
            }
            x.seance.date = date;
            x.seance.description = texte(saisie.description, LONGUEUR_DESCRIPTION);
            x.seance.interventionId = voulue;
            x.seance.modifieeLe = new Date().toISOString();
            seance = x.seance;
            return null;
        });
        return r.ok ? { ok: true, seance, suivies } : r;
    }

    /**
     * RETIRE une séance (`retrait: { horodatage }`), ou la REPREND (`reprendre` : le champ est enlevé). Elle reste au
     * dossier ; retirée, elle ne compte plus, et ses observations et ses relevés non plus (SA2, validée le 22 déc. 2026),
     * sans être réécrits : ils reviennent avec elle.
     */
    async function _poserRetraitSeance(coursId, dossierId, seanceId, reprendre, calage) {
        const cale = calageValide(calage);
        return _ecrire(coursId, reprendre ? 'Reprendre une séance' : 'Retirer une séance', (service) => {
            const x = _seanceACorriger(service, dossierId, String(seanceId), cale);
            if (x.motif) return x.motif;
            if (reprendre) {
                if (!seanceRetiree(x.seance)) return MOTIFS.SEANCE_PAS_RETIREE;
                delete x.seance.retrait;
                return null;
            }
            if (seanceRetiree(x.seance)) return MOTIFS.SEANCE_DEJA_RETIREE;
            x.seance.retrait = { horodatage: new Date().toISOString() };
            return null;
        });
    }
    function retirerSeance(coursId, dossierId, seanceId, calage) { return _poserRetraitSeance(coursId, dossierId, seanceId, false, calage); }
    function reprendreSeance(coursId, dossierId, seanceId, calage) { return _poserRetraitSeance(coursId, dossierId, seanceId, true, calage); }

    /**
     * CORRIGE LE BESOIN D'UNE INTERVENTION (BACKLOG #1343, pt 7) : le texte (`besoin`) et les processus rattachés
     * (`besoinsIds`), avec les refus de l'ajout. Le nom se corrige dans la banque (`corrigerNomIntervention`) ; les dates
     * et les séances ne changent pas. `besoinsIds` n'existe que s'il y en a au moins un (la règle de l'ajout).
     * @param {{besoin?:string, besoinsIds?:string[]}} saisie
     */
    async function corrigerBesoinIntervention(coursId, dossierId, interventionId, saisie) {
        const avant = motifsRefusBesoin(saisie);
        if (avant.length) return { ok: false, motif: avant[0] };
        let intervention = null;
        const r = await _ecrire(coursId, 'Corriger le besoin d\'une intervention', (service) => {
            const dossier = _dossierDe(service, dossierId);
            if (!dossier) return MOTIFS.DOSSIER_INTROUVABLE;
            const x = interventionsDuDossier(dossier).find(y => y.intervention.id === interventionId);
            if (!x) return MOTIFS.INTERVENTION_INTROUVABLE;
            const connus = new Set(processusDe(service).map(c => c.id));
            const lies = besoinsSaisis(saisie);
            if (lies.some(id => !connus.has(id))) return MOTIFS.BESOIN_INTROUVABLE;
            x.intervention.besoin = texte(saisie.besoin, LONGUEUR_BESOIN);
            if (lies.length) x.intervention.besoinsIds = lies; else delete x.intervention.besoinsIds;
            intervention = x.intervention;
            return null;
        });
        return r.ok ? { ok: true, intervention } : r;
    }

    /**
     * RETIRE UN PROCESSUS JAMAIS EMPLOYÉ (BACKLOG #1343, pt 3). Employé (une observation, une intervention ou une rencontre
     * qui le nomme), il est REFUSÉ, avec le compte (`usage`) : le retirer cacherait ses observations, que `relireDossier`
     * lit à partir des processus (supposition SA3). C'est le seul geste de ce magasin qui efface, et il n'efface que du vide.
     * @returns {Promise<{ok:boolean, motif?:string, usage?:{observations:number, interventions:number, total:number}}>}
     */
    async function retirerProcessus(coursId, processusId) {
        let usage = null;
        const r = await _ecrire(coursId, 'Retirer un processus', (service) => {
            const id = String(processusId);
            if (!service.ensemble.cibles.some(c => c && c.id === id)) return MOTIFS.PROCESSUS_INTROUVABLE;
            const u = usageDuProcessus(service, id);
            if (u.total > 0) { usage = u; return MOTIFS.PROCESSUS_EMPLOYE(u); }
            service.ensemble.cibles = service.ensemble.cibles.filter(c => !(c && c.id === id));
            service.ensemble.dateModification = new Date().toISOString();
            return null;
        });
        return (!r.ok && usage) ? Object.assign({}, r, { usage }) : r;
    }

    /* ------------------------------------------------------------------ Centre d'aide, lot C : les cours des élèves (10 déc. 2026) */

    /**
     * Ajoute un cours à la liste du service, ou renomme celui qui porte `saisie.id`. Rien ne se retire : un cours déjà
     * choisi dans un dossier garde son identité, son nom seul change.
     * @returns {Promise<{ok:boolean, motif?:string, cours?:{id:string, nom:string}}>}
     */
    async function enregistrerCoursEleve(coursId, saisie) {
        let cours = null;
        const r = await _ecrire(coursId, saisie && saisie.id ? 'Renommer un cours' : 'Ajouter un cours', (service) => {
            const refus = motifsRefusCoursEleve(service, saisie);
            if (refus.length) return refus[0];
            const nom = texte(saisie.nom, LONGUEUR_COURS_ELEVE);
            service.coursEleves = coursElevesDe(service);
            if (saisie.id) { cours = service.coursEleves.find(c => c.id === String(saisie.id)); cours.nom = nom; return null; }
            cours = { id: idNeuf('CRSE_'), nom };
            service.coursEleves.push(cours);
            return null;
        });
        return r.ok ? { ok: true, cours } : r;
    }

    /**
     * Pose le cours de l'élève sur l'épisode du trimestre (calé au besoin), ou le retire (`coursEleveId` nul). Un cours
     * par épisode (décision de Grégoire, 10 déc. 2026). Demande un calage : le geste n'existe qu'au centre d'aide.
     */
    async function poserCoursEleve(coursId, dossierId, coursEleveId, calage) {
        const cale = calageValide(calage);
        if (!cale) return { ok: false, motif: MOTIFS.SANS_TRIMESTRE };
        return _ecrire(coursId, 'Choisir le cours de l\'élève', (service) => {
            const dossier = _dossierDe(service, dossierId);
            if (!dossier) return MOTIFS.DOSSIER_INTROUVABLE;
            const voulu = coursEleveId ? String(coursEleveId) : null;
            if (voulu && !coursElevesDe(service).some(c => c.id === voulu)) return MOTIFS.COURS_ELEVE_INTROUVABLE;
            const episode = calerSurTrimestre(dossier, cale).episode;
            if (voulu) episode.coursEleveId = voulu; else delete episode.coursEleveId;
            return null;
        });
    }

    /**
     * Inscrit une observation sur un processus : un niveau, ou une simple remarque, avec ses critères. Elle porte toujours
     * sa date ; `seanceId` la rattache à une séance du dossier (facultatif). Passe par `InscriptionsCibles.inscrire`.
     * @param {{dossierId, cibleId, niveau, noteBreve, reponses, date, seanceId}} saisie - `reponses` : { [critereId]: true|false }
     */
    async function inscrireObservation(coursId, saisie, calage) {
        const q = saisie || {};
        const IC = window.InscriptionsCibles;
        const service = lireService(coursId);
        if (!service) return { ok: false, motif: MOTIFS.SANS_SERVICE };
        const dossier = service.dossiers.find(d => d && d.id === q.dossierId);
        if (!dossier) return { ok: false, motif: MOTIFS.DOSSIER_INTROUVABLE };
        const cible = processusDe(service).find(c => c.id === q.cibleId);
        if (!cible) return { ok: false, motif: MOTIFS.SANS_PROCESSUS };
        if (q.seanceId && !seancesActives(dossier).some(x => x.seance.id === q.seanceId)) return { ok: false, motif: MOTIFS.SEANCE_INTROUVABLE };
        const echelle = echelleDuProcessus(service, cible);
        const entree = { da: dossier.id, ensembleId: service.ensemble.id, cibleId: cible.id, niveau: q.niveau, echelleId: echelle ? echelle.id : null,
            date: q.date, productionId: null, origine: IC.ORIGINES.OBSERVATION, noteBreve: q.noteBreve, criteres: IC.etatDesCriteres(cible, q.reponses || {}) };
        const refus = IC.motifsRefus(entree, echelle);
        if (refus.length) return { ok: false, motif: refus[0] };
        return IC.inscrire([entree], { geste: IC.lireNiveau(q.niveau) === null ? 'Inscrire une remarque' : 'Inscrire un niveau',
            magasin: magasinObservations(coursId, q.seanceId || null, calage) });
    }

    /* ------------------------------------------------------------------ Lot 4 : la grille de codes, le relevé (10 déc. 2026) */

    /**
     * Pose la grille de codes du service et son seuil (en mots par erreur). `seuil` absent : celui du service reste.
     * Un code garde son identité (par `id`, sinon par ses lettres) ; un code déjà compté ne se retire pas et ne change pas
     * de lettres.
     */
    async function enregistrerCodes(coursId, saisis, seuil) {
        const garde = seuil === undefined;
        const s = garde ? null : seuilSaisi(seuil);
        if (!garde && s === null) return { ok: false, motif: MOTIFS.SEUIL };
        if (motifsRefusCodes(saisis).length) return { ok: false, motif: motifsRefusCodes(saisis)[0] };
        return _ecrire(coursId, 'Enregistrer les codes', (service) => {
            const refus = motifsRefusCodes(saisis, service);
            if (refus.length) return refus[0];
            service.codes = codesDepuisSaisie(saisis, codesDuService(service));
            service.seuilMotsParErreur = garde ? seuilDuService(service) : s;
            return null;
        });
    }

    /**
     * Relève les codes d'une copie dans le dossier d'un·e élève : la date (ou la séance, qui donne la sienne), le nombre
     * de mots, le compte de chaque code, une remarque facultative. Rattaché au dossier par son identité, jamais par un DA ;
     * sans séance, à l'épisode en cours (la règle d'une observation sans séance, § 2 bis).
     * @param {{dossierId, date?, seanceId?, mots, comptes:{[codeId]:number}, remarque?}} saisie
     */
    async function releverCopie(coursId, saisie) {
        const lu = lireService(coursId);
        if (!lu) return { ok: false, motif: MOTIFS.SANS_SERVICE };
        const avant = motifsRefusReleve(lu, saisie);
        if (avant.length) return { ok: false, motif: avant[0] };
        let releve = null;
        const r = await _ecrire(coursId, 'Relever les codes d\'une production', (service) => {
            const refus = motifsRefusReleve(service, saisie);
            if (refus.length) return refus[0];
            releve = releveNeuf(service, saisie);
            service.releves = relevesDuService(service).concat([releve]);
            return null;
        });
        return r.ok ? { ok: true, releve } : r;
    }

    /** Annule un relevé : il reste, marqué (`annulation`) ; rien ne s'efface. */
    async function annulerReleve(coursId, releveId) {
        return _ecrire(coursId, 'Annuler un relevé', (service) => {
            const releve = relevesDuService(service).find(x => x.id === releveId);
            if (!releve) return MOTIFS.RELEVE_INTROUVABLE;
            if (releve.annulation) return MOTIFS.RELEVE_DEJA_ANNULE;
            releve.annulation = { horodatage: new Date().toISOString() };
            return null;
        });
    }

    /**
     * Inscrit une rencontre ponctuelle, SANS DOSSIER (centre d'aide, 14 déc. 2026). Le trimestre vient du calage : sans
     * trimestre actif, rien ne s'écrit. Aucun dossier n'est ouvert ni touché.
     * @param {{date, nom?, coursEleveId?, besoinsIds?, intervention?}} saisie
     */
    async function inscrireRencontrePonctuelle(coursId, saisie, calage) {
        const cale = calageValide(calage);
        if (!cale) return { ok: false, motif: MOTIFS.SANS_TRIMESTRE };
        if (!dateValide(saisie && saisie.date)) return { ok: false, motif: MOTIFS.DATE };
        let rencontre = null;
        const r = await _ecrire(coursId, 'Inscrire une rencontre ponctuelle', (service) => {
            const refus = motifsRefusRencontre(service, saisie);
            if (refus.length) return refus[0];
            rencontre = rencontreNeuve(saisie, cale.trimestreId);
            service.rencontresPonctuelles = rencontresPonctuellesDe(service).concat([rencontre]);
            return null;
        });
        return r.ok ? { ok: true, rencontre } : r;
    }

    /** Annule une rencontre ponctuelle : elle reste, marquée (`annulation`) ; le bilan ne la compte plus. */
    async function annulerRencontrePonctuelle(coursId, rencontreId) {
        return _ecrire(coursId, 'Annuler une rencontre ponctuelle', (service) => {
            const rencontre = rencontresPonctuellesDe(service).find(x => x.id === rencontreId);
            if (!rencontre) return MOTIFS.RENCONTRE_INTROUVABLE;
            if (rencontre.annulation) return MOTIFS.RENCONTRE_DEJA_ANNULEE;
            rencontre.annulation = { horodatage: new Date().toISOString() };
            return null;
        });
    }

    /** Annule une observation : une entrée de plus, l'observation reste. */
    async function annulerObservation(coursId, observationId) {
        return window.InscriptionsCibles.annuler(observationId, '', { geste: 'Annuler une observation', magasin: magasinObservations(coursId, null) });
    }

    /**
     * DÉTRUIT un dossier (23 déc. 2026) : le dossier, ses observations et ses relevés partent pour de bon ; il en reste
     * une trace sans nom ni DA (`dossiersDetruits`). Refusé tant qu'un épisode est en cours. SANS RETOUR : la vue demande
     * une confirmation forte avant d'appeler.
     * @returns {Promise<{ok:boolean, motif?:string, parti?:{dossiers, seances, observations, releves}}>}
     */
    async function detruireDossier(coursId, dossierId, calage) {
        let parti = null;
        const r = await _ecrire(coursId, 'Détruire un dossier', (service) => {
            const refus = motifsRefusDestruction(service, String(dossierId), calage);
            if (refus.length) return refus[0];
            parti = _detruireDansLeService(service, String(dossierId));
            return null;
        });
        return r.ok ? { ok: true, parti } : r;
    }

    window.DossiersService = {
        CLE, CLE_DEMO, FORMAT, VERSION, MOTIFS, NOM_ECHELLE,
        LONGUEUR_DESCRIPTION, LONGUEUR_ETIQUETTE, LONGUEUR_CODE, LONGUEUR_NOM_NIVEAU, LONGUEUR_NOM_INTERVENTION, LONGUEUR_BESOIN, LONGUEUR_COURS_ELEVE,
        dateDuJour, dateValide,
        stockVide, etatDuStock, lireStock,
        niveauxDOffice, codesInscrits, motifsRefusNiveaux, echelleDeDepart,
        serviceNeuf, serviceDe, echelleDuProcessus, echelleDuService, processusDe, processusDepuisSaisie, motifsRefusProcessus,
        episodeNeuf, dossierNeuf, episodeOuvert, seancesDuDossier, motifsRefusSeance, seanceNeuve,
        episodeDeLaSeance, interventionsDuDossier, derniereSeanceDe, motifsRefusFermeture, motifsRefusIntervention, interventionNeuve,
        banqueInterventions, usagesBanque, motifsRefusNomIntervention, corrigerNomIntervention, episodeDeLaDate, episodeDeLObservation, episodeALInscription, daProvisoire,
        versInscription, versObservation, relireDossier, nomDuNiveau, corrigerDA,
        cleStock, lire, lireService, magasinEnsembles, magasinObservations,
        enregistrerEchelle, enregistrerProcessus, ouvrirDossier, inscrireSeance, inscrireObservation, annulerObservation,
        fermerEpisode, rouvrirEpisode, ouvrirEpisode, ajouterIntervention, terminerIntervention, reprendreIntervention, rattacherSeance,
        // Centre d'aide (lots C et D, 10 déc. 2026)
        episodeDuTrimestre, episodeCourant, finCalee, calerSurTrimestre, dossiersAObserver, coursElevesDe, nomDuCoursEleve, motifsRefusCoursEleve,
        besoinsSaisis, besoinsDeLIntervention, enregistrerCoursEleve, poserCoursEleve,
        // Lot 4 (10 déc. 2026) : les codes d'une copie, le diagnostic erreurs-mots
        LONGUEUR_CODE_COPIE, LONGUEUR_NOM_CODE, LONGUEUR_FAMILLE, LONGUEUR_REMARQUE_RELEVE, SEUIL_DEPART, SEUIL_MAX, MOTS_MAX, COMPTE_MAX,
        codesDuService, typeDuCode, TYPE_ERREUR, TYPE_PROCESSUS, seuilDuService, seuilSaisi, relevesDuService, codesComptes, codesDepuisSaisie, motifsRefusCodes,
        motifsRefusReleve, releveNeuf, diagnostic, relevesDuDossier,
        enregistrerCodes, releverCopie, annulerReleve,
        // Centre d'aide : la rencontre ponctuelle, sans dossier (14 déc. 2026)
        LONGUEUR_NOM_RENCONTRE, rencontresPonctuellesDe, rencontresDuTrimestre, motifsRefusRencontre, rencontreNeuve,
        inscrireRencontrePonctuelle, annulerRencontrePonctuelle,
        // Corriger un dossier (1.290, lot A, 23 déc. 2026)
        seanceRetiree, seancesActives, seancesActivesDeLEpisode, seancesRetireesDe, motifsRefusCorrectionSeance, motifsRefusBesoin, usageDuProcessus, masqueDesNoms,
        corrigerSeance, retirerSeance, reprendreSeance, corrigerBesoinIntervention, retirerProcessus,
        // Réunir deux stocks, un service sans fiche (1.290, lot B, 23 déc. 2026)
        fusionner, compterDuService, servicesSansFiche,
        // Détruire un dossier (23 déc. 2026)
        dossiersDetruitsDe, motifsRefusDestruction, ceQueLaDestructionEmporte, detruireDossier
    };
})();
