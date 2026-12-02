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
 * Ce lot n'offre à l'écran que le dossier et la séance : un épisode s'ouvre d'office à la date du jour.
 *
 * LES OBSERVATIONS sur un processus sont des inscriptions de « Par standards » (js/pratiques/inscriptions-cibles.js),
 * rangées ici : ce module donne aux modules de cibles un MAGASIN (`{ lire, modifier }`) et rien d'autre ne change chez
 * eux. Une observation porte TOUJOURS sa date ; elle se rattache à une séance quand il y en a une (`seanceId`), sans
 * obligation. On ajoute, on n'efface pas : une annulation est une entrée de plus.
 *
 * UNE ÉCHELLE PAR SERVICE (`echelleId`), rangée dans une LISTE (`echelles`) : le jour où un processus porte la sienne
 * (`cible.echelleId`), les dossiers déjà remplis ne sont pas réécrits. Chaque observation garde l'échelle de sa pose.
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
    const VERSION = 1;

    const LONGUEUR_DESCRIPTION = 2000;
    const LONGUEUR_ETIQUETTE = 120;
    const LONGUEUR_CRITERE = 200;
    const LONGUEUR_CODE = 4;
    const LONGUEUR_NOM_NIVEAU = 60;
    const NOM_ECHELLE = 'Échelle du service';

    /* ------------------------------------------------------------------ Les refus, en mots (PROPOSÉS, T83 à T98) */
    const MOTIFS = Object.freeze({
        STOCK_ILLISIBLE: 'Les dossiers enregistrés sur cet appareil sont illisibles : rien n\'a été écrit, pour ne rien écraser.',
        STOCK_PLUS_RECENT: 'Ces dossiers viennent d\'une version plus récente de l\'application : mets-la à jour avant d\'écrire.',
        SANS_SERVICE: 'Aucun service n\'est actif.',
        DOSSIER_INTROUVABLE: 'Ce dossier est introuvable.',
        DOSSIER_DEJA_OUVERT: 'Cet·te élève a déjà un dossier.',
        SANS_NOM: 'Écris le nom ou le prénom de l\'élève.',
        DATE: 'La date n\'est pas valide : choisis une date dans le calendrier.',
        SEANCE_VIDE: 'Décris la séance en quelques mots.',
        SEANCE_INTROUVABLE: 'Cette séance est introuvable.',
        SANS_PROCESSUS: 'Choisis un processus.',
        PROCESSUS_SANS_NOM: 'Donne un nom au processus.',
        PROCESSUS_DOUBLE: 'Un processus porte déjà ce nom.',
        ECHELLE_VIDE: 'L\'échelle a besoin d\'au moins deux niveaux.',
        NIVEAU_INCOMPLET: 'Chaque niveau a besoin d\'un code et d\'un nom.',
        CODE_DOUBLE: (code) => `Deux niveaux portent le code « ${code} » : chaque code doit être unique.`,
        CODE_INSCRIT: (code) => `Le niveau « ${code} » est déjà inscrit dans un dossier : tu peux changer son nom, pas le retirer ni changer son code.`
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

    /** Un épisode de service neuf, ouvert : un début, pas de fin. */
    function episodeNeuf(debut) {
        return { id: idNeuf('EPI_'), debut: String(debut), fin: null, interventions: [], seances: [] };
    }

    /**
     * Un dossier neuf, avec son premier épisode ouvert d'office à la date donnée. Son identité est la sienne : le DA, le
     * nom et le prénom sont des attributs, recopiés de la liste du service au moment de l'ouverture.
     * @param {{da?:string, nom?:string, prenom?:string}} eleve
     * @param {string} aujourdhui - AAAA-MM-JJ
     */
    function dossierNeuf(eleve, aujourdhui) {
        const e = eleve || {};
        return {
            id: idNeuf('DOS_'),
            da: texte(e.da, 20),
            nom: texte(e.nom, 100),
            prenom: texte(e.prenom, 100),
            dateOuverture: String(aujourdhui),
            episodes: [episodeNeuf(aujourdhui)]
        };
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

    function versObservation(e, seanceId) {
        const o = Object.assign({}, e, { dossierId: String(e.da == null ? '' : e.da) });
        delete o.da;
        if (o.type === 'inscription') o.seanceId = seanceId ? String(seanceId) : null;
        return o;
    }

    /* ------------------------------------------------------------------ Relire un dossier (fonction pure) */

    const plusRecentDAbord = (a, b) => String(b.date || '').localeCompare(String(a.date || ''))
        || String(b.horodatage || '').localeCompare(String(a.horodatage || ''));

    /**
     * Tout ce que le dossier dit, sans rien écrire :
     *   `processus` : pour chaque processus, le DERNIER niveau inscrit (`niveau`, ou null) et toutes ses traces datées, la
     *     plus récente d'abord (`traces` : { inscription, annulation, seance }) ;
     *   `journal` : la relecture par date, la plus récente d'abord : chaque séance avec ses observations, et chaque
     *     observation SANS séance à sa date.
     * @returns {{dossier, processus:Array, journal:Array, seances:number}|null}
     */
    function relireDossier(service, dossierId) {
        const dossier = service ? (service.dossiers || []).find(d => d && d.id === dossierId) : null;
        if (!dossier) return null;
        const IC = window.InscriptionsCibles;
        const NC = window.NoteCibles;
        const liste = (service.observations || []).filter(Boolean).map(versInscription);
        const seances = seancesDuDossier(dossier);
        const seanceParId = new Map(seances.map(x => [x.seance.id, x.seance]));
        const cibles = processusDe(service);
        const cibleParId = new Map(cibles.map(c => [c.id, c]));
        const annulations = IC.annulationsParInscription(liste);

        const processus = cibles.map(cible => {
            const echelle = echelleDuProcessus(service, cible);
            const r = NC.retenirParCible({ liste, da: dossier.id, ensembleId: service.ensemble.id, cibles: [cible], echelle,
                codeSansDonnee: '', regle: NC.REGLES_RETENU.RECENT });
            const ligne = r.lignes[0];
            return {
                cible, echelle,
                motif: r.ordre.ok ? null : r.ordre.motif,
                niveau: ligne.niveau, dernier: ligne.retenu,
                traces: ligne.historique.map(h => ({ inscription: h.inscription, annulation: h.annulation,
                    seance: seanceParId.get(h.inscription.seanceId) || null }))
            };
        });

        const duDossier = liste.filter(e => e.type === IC.INSCRIPTION && e.da === dossier.id)
            .map(e => ({ inscription: e, annulation: annulations.get(e.id) || null, cible: cibleParId.get(e.cibleId) || null }));
        const journal = seances.map(x => ({ type: 'seance', date: x.seance.date, horodatage: x.seance.horodatage, seance: x.seance, episode: x.episode,
            observations: duDossier.filter(o => o.inscription.seanceId === x.seance.id).sort((a, b) => plusRecentDAbord(a.inscription, b.inscription)) }))
            .concat(duDossier.filter(o => !seanceParId.has(o.inscription.seanceId))
                .map(o => ({ type: 'observation', date: o.inscription.date, horodatage: o.inscription.horodatage, observation: o })))
            .sort(plusRecentDAbord);
        return { dossier, processus, journal, seances: seances.length };
    }

    /** Le nom d'un niveau dans une échelle, par son code ; le code lui-même s'il n'y est plus. */
    function nomDuNiveau(echelle, code) {
        const n = ((echelle && echelle.niveaux) || []).find(x => x && codeNorme(x.code) === codeNorme(code));
        return n ? (n.nom || n.code) : String(code == null ? '' : code);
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
    function magasinObservations(coursId, seanceId) {
        return {
            lire: () => { const s = lireService(coursId); return s ? s.observations.filter(Boolean).map(versInscription) : []; },
            modifier: async (mutateur, defaut, options) => {
                let rendu;
                const r = await _ecrire(coursId, (options && options.geste) || 'Inscrire une observation', (service) => {
                    const avant = service.observations.filter(Boolean).map(versInscription);
                    const apres = mutateur(avant);
                    if (apres === undefined) return MOTIFS.SANS_SERVICE;   // le module a refusé : son motif à lui est déjà dit
                    const neuves = (Array.isArray(apres) ? apres : []).slice(avant.length);
                    service.observations = service.observations.concat(neuves.map(e => versObservation(e, seanceId)));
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
    async function ouvrirDossier(coursId, eleve) {
        let dossier = null;
        const r = await _ecrire(coursId, 'Ouvrir un dossier', (service) => {
            const e = eleve || {};
            if (texte(e.nom, 100) === '' && texte(e.prenom, 100) === '') return MOTIFS.SANS_NOM;
            const da = texte(e.da, 20);
            if (da !== '' && service.dossiers.some(d => d && String(d.da) === da)) return MOTIFS.DOSSIER_DEJA_OUVERT;
            dossier = dossierNeuf(e, dateDuJour());
            service.dossiers.push(dossier);
            return null;
        });
        return r.ok ? { ok: true, dossier } : r;
    }

    /** Inscrit une séance dans l'épisode ouvert du dossier (s'ils sont tous fermés, un épisode s'ouvre d'office aujourd'hui). */
    async function inscrireSeance(coursId, dossierId, saisie) {
        const refus = motifsRefusSeance(saisie);
        if (refus.length) return { ok: false, motif: refus[0] };
        let seance = null;
        const r = await _ecrire(coursId, 'Inscrire une séance', (service) => {
            const dossier = service.dossiers.find(d => d && d.id === dossierId);
            if (!dossier) return MOTIFS.DOSSIER_INTROUVABLE;
            dossier.episodes = Array.isArray(dossier.episodes) ? dossier.episodes : [];
            let episode = episodeOuvert(dossier);
            if (!episode) { episode = episodeNeuf(dateDuJour()); dossier.episodes.push(episode); }
            episode.seances = Array.isArray(episode.seances) ? episode.seances : [];
            seance = seanceNeuve(saisie);
            episode.seances.push(seance);
            return null;
        });
        return r.ok ? { ok: true, seance } : r;
    }

    /**
     * Inscrit une observation sur un processus : un niveau, ou une simple remarque, avec ses critères. Elle porte toujours
     * sa date ; `seanceId` la rattache à une séance du dossier (facultatif). Passe par `InscriptionsCibles.inscrire`.
     * @param {{dossierId, cibleId, niveau, noteBreve, reponses, date, seanceId}} saisie - `reponses` : { [critereId]: true|false }
     */
    async function inscrireObservation(coursId, saisie) {
        const q = saisie || {};
        const IC = window.InscriptionsCibles;
        const service = lireService(coursId);
        if (!service) return { ok: false, motif: MOTIFS.SANS_SERVICE };
        const dossier = service.dossiers.find(d => d && d.id === q.dossierId);
        if (!dossier) return { ok: false, motif: MOTIFS.DOSSIER_INTROUVABLE };
        const cible = processusDe(service).find(c => c.id === q.cibleId);
        if (!cible) return { ok: false, motif: MOTIFS.SANS_PROCESSUS };
        if (q.seanceId && !seancesDuDossier(dossier).some(x => x.seance.id === q.seanceId)) return { ok: false, motif: MOTIFS.SEANCE_INTROUVABLE };
        const echelle = echelleDuProcessus(service, cible);
        const entree = { da: dossier.id, ensembleId: service.ensemble.id, cibleId: cible.id, niveau: q.niveau, echelleId: echelle ? echelle.id : null,
            date: q.date, productionId: null, origine: IC.ORIGINES.OBSERVATION, noteBreve: q.noteBreve, criteres: IC.etatDesCriteres(cible, q.reponses || {}) };
        const refus = IC.motifsRefus(entree, echelle);
        if (refus.length) return { ok: false, motif: refus[0] };
        return IC.inscrire([entree], { geste: IC.lireNiveau(q.niveau) === null ? 'Inscrire une remarque' : 'Inscrire un niveau',
            magasin: magasinObservations(coursId, q.seanceId || null) });
    }

    /** Annule une observation : une entrée de plus, l'observation reste. */
    async function annulerObservation(coursId, observationId) {
        return window.InscriptionsCibles.annuler(observationId, '', { geste: 'Annuler une observation', magasin: magasinObservations(coursId, null) });
    }

    window.DossiersService = {
        CLE, CLE_DEMO, FORMAT, VERSION, MOTIFS, NOM_ECHELLE,
        LONGUEUR_DESCRIPTION, LONGUEUR_ETIQUETTE, LONGUEUR_CODE, LONGUEUR_NOM_NIVEAU,
        dateDuJour, dateValide,
        stockVide, etatDuStock, lireStock,
        niveauxDOffice, codesInscrits, motifsRefusNiveaux, echelleDeDepart,
        serviceNeuf, serviceDe, echelleDuProcessus, echelleDuService, processusDe, processusDepuisSaisie, motifsRefusProcessus,
        episodeNeuf, dossierNeuf, episodeOuvert, seancesDuDossier, motifsRefusSeance, seanceNeuve,
        versInscription, versObservation, relireDossier, nomDuNiveau, corrigerDA,
        cleStock, lire, lireService, magasinEnsembles, magasinObservations,
        enregistrerEchelle, enregistrerProcessus, ouvrirDossier, inscrireSeance, inscrireObservation, annulerObservation
    };
})();
