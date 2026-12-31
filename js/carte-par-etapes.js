/* ===============================
   MODULE CARTE-PAR-ETAPES : les règles et les écritures de « Planifier un cours »
   Date : 31 décembre 2026 (rapport : plans de travail/RAPPORT-2026-12-31-planifier-un-cours.md)

   Vocation
     Ce que la démarche (js/demarche-carte.js) lit et écrit dans les cartes d'alignement, sans écran : lire une carte semaine par
     semaine, dire ce qui reste ouvert, vérifier un fichier, placer une leçon, remplacer une carte par une autre et y revenir.

   LES MÊMES RÈGLES QUE LA CARTE (js/planification-carte.js, `evaluerObjectif`) : un objectif est servi par une activité de SA
     leçon qui le coche ; il est vérifié par une évaluation de n'importe quelle leçon, ou par une copie liée d'une activité qui le
     sert, reliée à une évaluation. Ici, la carte se lit au stockage, sans être ouverte.

   ÉCRITURES : par `planificationDonnees` (cartes, notes de séance) et `ajouterAlignementALaBibliotheque` seulement. La carte ouverte
     en mémoire est rechargée après chaque écriture : sans cela, son prochain enregistrement remettrait l'état d'avant.
   =============================== */
(function () {
    'use strict';

    const SEMAINE_MAX = 52;
    const RANG_MAX = 4;
    const ANCIENS_TYPES = ['prerequis', 'connaissance', 'strategie', 'condition'];   // `chargerCarte` les traduit
    const ACTIVITES = ['expose', 'activite', 'soutien', 'revision', 'ouverture', 'modelisation', 'pratique-guidee', 'pratique-autonome', 'cloture'];

    const pd = () => window.planificationDonnees;
    const liste = (v) => (Array.isArray(v) ? v : []);
    const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
    const texte = (v) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');
    const noeudsDe = (contenu) => liste(contenu && contenu.noeuds).filter((n) => n && typeof n === 'object');
    const copie = (v) => JSON.parse(JSON.stringify(v));

    /* ============================ Lire une carte (pur) ============================ */

    const semaineDe = (n) => { const s = parseInt(objet(n.metadata).semaine, 10); return s >= 1 ? s : null; };
    const rangDe = (n) => { const r = parseInt(objet(n.metadata).rangSeance, 10); return r >= 1 && r <= RANG_MAX ? r : null; };
    const coche = (n) => liste(objet(n.metadata).objectifsServis);

    /** La leçon qui contient un bloc, ou null. Un cycle de parents (carte importée) ne retient rien. */
    function leconDe(n, parId) {
        let courant = n;
        for (let i = 0; courant && courant.parent && i < 50; i++) {
            courant = parId.get(courant.parent);
            if (courant && courant.type === 'lecon') return courant;
        }
        return null;
    }

    /** Les activités qu'une copie liée relie à une évaluation : elles vérifient ce qu'elles servent. */
    function reliesAUneEvaluation(noeuds, liens, parId) {
        const souche = (n) => n.cloneSourceId || n.id;
        const souches = new Set();
        liste(liens).filter(Boolean).forEach((l) => [[l.source, l.cible], [l.cible, l.source]].forEach(([a, b]) => {
            const bloc = parId.get(a), autre = parId.get(b);
            if (bloc && autre && autre.type === 'evaluation') souches.add(souche(bloc));
        }));
        return (n) => souches.has(souche(n));
    }

    function lireLaLecon(n, x) {
        const contenu = x.noeuds.filter((e) => e.parent === n.id);
        const objectifs = liste(objet(n.metadata).objectifs).filter((o) => o && texte(o.texte)).map((o) => {
            const servants = contenu.filter((e) => ACTIVITES.includes(e.type) && coche(e).includes(o.id));
            return { id: o.id, texte: texte(o.texte), activite: servants.length > 0, evaluation: x.verifies.has(o.id) || servants.some(x.relie) };
        });
        return {
            id: n.id, titre: texte(n.titre), semaine: semaineDe(n), rang: rangDe(n), objectifs, evaluations: x.evaluations.filter((e) => leconDe(e, x.parId) === n).map(evaluationLue),
            vide: !objectifs.length && !contenu.length, libre: !objectifs.length && !contenu.length && !texte(n.description)
        };
    }

    const evaluationLue = (e) => ({ titre: texte(e.titre), visee: ['formative', 'certificative'].includes(objet(e.metadata).visee) ? e.metadata.visee : '' });
    const parPlace = (a, b) => (a.semaine || 999) - (b.semaine || 999) || (a.rang || 9) - (b.rang || 9) || a.ordre - b.ordre;

    /** La carte, telle que la relecture la montre : ses leçons dans l'ordre du trimestre, et les évaluations hors d'une leçon. */
    function lireLaCarte(contenu) {
        const noeuds = noeudsDe(contenu);
        const parId = new Map(noeuds.map((n) => [n.id, n]));
        const evaluations = noeuds.filter((n) => n.type === 'evaluation');
        const x = { noeuds, parId, evaluations, verifies: new Set(evaluations.flatMap(coche)), relie: reliesAUneEvaluation(noeuds, contenu && contenu.liens, parId) };
        const lecons = noeuds.filter((n) => n.type === 'lecon').map((n, ordre) => Object.assign(lireLaLecon(n, x), { ordre })).sort(parPlace);
        return { lecons, ailleurs: evaluations.filter((e) => !leconDe(e, parId)).map(evaluationLue) };
    }

    const placee = (l) => !!l.titre && l.semaine !== null;

    /** Ce qui reste ouvert : les objectifs sans activité, puis ceux sans évaluation. */
    function pointsOuverts(lue) {
        const tous = lue.lecons.flatMap((l) => l.objectifs.map((o) => ({ lecon: l, texte: o.texte, activite: o.activite, evaluation: o.evaluation })));
        return tous.filter((o) => !o.activite).map((o) => ({ quoi: 'activite', lecon: o.lecon, texte: o.texte }))
            .concat(tous.filter((o) => !o.evaluation).map((o) => ({ quoi: 'evaluation', lecon: o.lecon, texte: o.texte })));
    }

    /** L'empreinte de ce que la relecture montre : déplacer un bloc sur le canevas n'annule pas une relecture, changer un titre oui. */
    function empreinte(lue) {
        const t = JSON.stringify([lue.lecons.map((l) => [l.id, l.titre, l.semaine, l.objectifs, l.evaluations, l.vide]), lue.ailleurs]);
        let h = 5381;
        for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
        return `${t.length}-${h.toString(36)}`;
    }

    /* ============================ Un fichier (pur) ============================ */

    /**
     * Le contenu d'un fichier de carte, prêt à être ajouté, ou null. Deux formes : celle du skill (blocs à la racine) et celle de
     * « Exporter » (sous `donnees`). Un bloc d'un type inconnu, que la carte ignorerait sans le dire, est écarté et compté.
     */
    function carteDuFichier(data, types) {
        const racine = objet(data);
        const source = Array.isArray(objet(racine.donnees).noeuds) ? racine.donnees : racine;
        const connus = new Set(types.concat(ANCIENS_TYPES));
        const vus = new Set();
        const lus = noeudsDe(source);
        const gardes = lus.filter((n) => typeof n.id === 'string' && n.id && !vus.has(n.id) && connus.has(n.type) && vus.add(n.id));
        if (!gardes.length) return null;
        const noeuds = gardes.map((n) => Object.assign({}, n, {
            titre: typeof n.titre === 'string' ? n.titre : '', metadata: objet(n.metadata), parent: vus.has(n.parent) ? n.parent : null,
            enfants: gardes.filter((e) => e.parent === n.id).map((e) => e.id)
        }));
        const liens = liste(source.liens).filter((l) => l && typeof l.id === 'string' && vus.has(l.source) && vus.has(l.cible));
        return {
            nom: texte(objet(racine.metadata_cc).nom) || texte(racine.nom), ecartes: lus.length - gardes.length,
            donnees: copie({ compteur: Number(source.compteur) || 0, compteurLiens: Number(source.compteurLiens) || 0, noeuds, liens })
        };
    }

    /** Une production qui n'existe plus ne reste pas désignée par une carte qui arrive d'ailleurs. */
    function sansProductionsAbsentes(contenu, productions) {
        const vivantes = new Set(productions.map((p) => p.id));
        noeudsDe(contenu).forEach((n) => { if (n.metadata && n.metadata.productionId && !vivantes.has(n.metadata.productionId)) delete n.metadata.productionId; });
        return contenu;
    }

    /* ============================ Écrire des leçons (pur) ============================ */

    /** « 3 » : 3 ; vide : '' ; autre chose : null. */
    function lireSemaine(t) {
        const s = String(t == null ? '' : t).trim();
        if (!s) return '';
        return /^\d+$/.test(s) && Number(s) >= 1 && Number(s) <= SEMAINE_MAX ? Number(s) : null;
    }

    /** Une leçon ne paraît à l'accueil qu'avec sa séance : la première libre de la semaine. */
    function rangLibre(contenu, semaine, saufId) {
        const pris = noeudsDe(contenu).filter((n) => n.type === 'lecon' && n.id !== saufId && semaineDe(n) === semaine).map(rangDe);
        for (let r = 1; r < RANG_MAX; r++) if (!pris.includes(r)) return r;
        return RANG_MAX;
    }

    function placer(contenu, n, semaine) {
        n.metadata = objet(n.metadata);
        if (semaine === '') { delete n.metadata.semaine; delete n.metadata.rangSeance; return; }
        if (semaineDe(n) === semaine && rangDe(n)) return;
        n.metadata.rangSeance = rangLibre(contenu, semaine, n.id);
        n.metadata.semaine = semaine;
    }

    /** Une leçon de plus, à droite des autres. L'identifiant voulu sert s'il est libre. */
    function ajouterLecon(contenu, voulue) {
        const noeuds = contenu.noeuds;
        contenu.compteur = (Number(contenu.compteur) || 0) + 1;
        while (noeuds.some((n) => n.id === `planif-noeud_${contenu.compteur}`)) contenu.compteur += 1;
        const autres = noeuds.filter((n) => n.type === 'lecon' && Number.isFinite(n.x));
        const derniere = autres.reduce((a, n) => (!a || n.x > a.x ? n : a), null);
        const id = voulue.id && !noeuds.some((n) => n.id === voulue.id) ? voulue.id : `planif-noeud_${contenu.compteur}`;
        const n = { id, type: 'lecon', titre: voulue.titre, description: '', x: derniere ? derniere.x + 400 : 100, y: derniere ? derniere.y : 100, parent: null, enfants: [], metadata: {}, cloneSourceId: null };
        noeuds.push(n);
        placer(contenu, n, voulue.semaine);
        return id;
    }

    /* ============================ Ce qu'une carte n'a pas, par rapport à une autre (pur) ============================ */

    const productionsDe = (contenu) => new Set(noeudsDe(contenu).map((n) => objet(n.metadata).productionId).filter(Boolean));

    /**
     * Ce que l'ancienne carte porte et que la neuve n'a pas. Les notes de séance d'une leçon gardée (même identifiant) suivent.
     * @param {{contenu, seances, criteres: number}} ancienne @param {Object} neuve - son contenu
     */
    function ceQuiManque(ancienne, neuve) {
        const memosNeufs = new Set(liste(neuve && neuve.memos).map((m) => texte(m && m.texte)));
        const ids = new Set(noeudsDe(neuve).map((n) => n.id));
        const siennes = productionsDe(neuve);
        const remplies = Object.keys(objet(ancienne.seances)).filter((k) => _seanceRemplie(ancienne.seances[k]));
        return {
            memos: liste(ancienne.contenu && ancienne.contenu.memos).filter((m) => m && texte(m.texte) && !memosNeufs.has(texte(m.texte))).length,
            productions: [...productionsDe(ancienne.contenu)].filter((id) => !siennes.has(id)),
            seances: remplies.filter((k) => !ids.has(k.slice(k.indexOf('::') + 2))).length,
            criteres: ancienne.criteres || 0
        };
    }

    const _seanceRemplie = (v) => (typeof v === 'string' ? !!v.trim() : !!v && typeof v === 'object' && Object.values(v).some(_seanceRemplie));

    /* ============================ Le trimestre ============================ */

    /** Les cartes qu'un cours lit : les siennes, à défaut celles sans cours (la règle d'`idsCartesDuCours`). */
    function cartesDuCours(coursId) {
        const cartes = liste(objet(pd().getIndex()).cartes).filter((c) => c && c.id);
        const siennes = coursId ? cartes.filter((c) => c.coursId === coursId) : [];
        return siennes.length ? siennes : cartes.filter((c) => !c.coursId);
    }

    const estRemplie = (id) => { const c = pd().chargerCarte(id); return noeudsDe(c).length > 0 || liste(c && c.memos).length > 0; };
    const entree = (id) => liste(objet(pd().getIndex()).cartes).find((c) => c && c.id === id) || null;

    /** Les autres cartes du même cours qui contiennent quelque chose. */
    const autresCartes = (id, coursId) => cartesDuCours(coursId).filter((c) => c.id !== id && estRemplie(c.id));

    /** La carte du cours avant celle qu'on prépare : celle qui est ouverte, sinon la plus récente (comme l'accueil). */
    function carteActuelle(coursId, saufId) {
        const siennes = autresCartes(saufId, coursId);
        const ouverte = objet(pd().getIndex()).active;
        return siennes.find((c) => c.id === ouverte) || siennes.reduce((a, c) => (!a || (c.dateCreation || '') >= (a.dateCreation || '') ? c : a), null);
    }

    function criteresRelies(carteId) {
        const O = window.ObjectifsDesCriteres;
        if (!O) return 0;
        return liste(db.getSync(cle('grillesTemplates'), [])).flatMap((g) => liste(g && g.criteres)).filter((c) => O.liensDuCritere(c).some((l) => l.source === 'carte' && l.carteId === carteId)).length;
    }

    const manquesDe = (ancienneId, neuveId) => ceQuiManque({ contenu: pd().chargerCarte(ancienneId), seances: pd().seancesDeLaCarte(ancienneId), criteres: criteresRelies(ancienneId) }, pd().chargerCarte(neuveId));

    /** La carte ouverte en mémoire suit le stockage. */
    function rafraichir() {
        const carte = window.planificationCarte;
        const index = pd().getIndex();
        if (!carte || !carte.etat.initialise || !index) return;
        carte.mettreAJourListeCartes();
        carte.chargerCarte(index.active);
    }

    /** Un nom que nulle carte du trimestre ne porte : « X », puis « X (2) ». */
    function nomLibre(voulu, cartes) {
        const autres = cartes || liste(objet(pd().getIndex()).cartes);
        let nom = voulu;
        for (let i = 2; autres.some((c) => c && c.nom === nom); i++) nom = `${voulu} (${i})`;
        return nom;
    }

    /**
     * Fait arriver une carte (`apporter` rend son identifiant), puis pose son nom, distinct des autres, et le cours qu'on planifie. La
     * première carte d'un trimestre naît avec une carte vide « Sans titre », que personne n'a demandée : elle repart.
     */
    function installer(apporter, coursId) {
        const premiere = !liste(objet(pd().getIndex()).cartes).length;
        const id = apporter();
        if (!id || !pd().chargerCarte(id)) return null;
        const index = pd().getIndex();
        const sienne = index.cartes.find((c) => c.id === id);
        sienne.nom = nomLibre(sienne.nom, index.cartes.filter((c) => c !== sienne));
        pd().sauvegarderIndex(index);
        pd().definirCoursDeCarte(id, coursId);
        if (premiere) index.cartes.filter((c) => c.id !== id && !estRemplie(c.id)).forEach((c) => pd().retirerCarte(c.id, id));
        rafraichir();
        return id;
    }

    const productions = () => liste(db.getSync(cle('productions'), [])).filter((p) => p && p.id);

    /** Une carte de plus dans le trimestre, à partir d'un contenu. Rend son identifiant, ou null (trimestre clos). */
    const creer = (nom, donnees, coursId, idOriginal) => installer(() => pd().importerDepuisBibliotheque({ nom, donnees: sansProductionsAbsentes(copie(donnees), productions()), idOriginal }), coursId);

    const copierDuTrimestre = (trimestreId, carteId, coursId) => installer(() => pd().importerCarteDepuisTrimestre(trimestreId, carteId), coursId);

    /** Change le contenu d'une carte. Rend faux si le trimestre a refusé l'écriture. */
    function modifier(id, muter) {
        const lu = pd().chargerCarte(id);
        if (!lu) return false;
        const contenu = copie(lu);
        contenu.noeuds = noeudsDe(contenu);
        muter(contenu);
        pd().sauvegarderCarte(id, contenu);
        rafraichir();
        return empreinte(lireLaCarte(pd().chargerCarte(id))) === empreinte(lireLaCarte(contenu));
    }

    function ouvrir(id) {
        const index = pd().getIndex();
        if (!index || index.active === id || !entree(id)) return;
        index.active = id;
        pd().sauvegarderIndex(index, { discret: true });
        rafraichir();
    }

    /* ============================ Remplacer, revenir ============================ */

    const memeContenu = (a, b) => ['noeuds', 'liens', 'memos'].every((k) => JSON.stringify(liste(a && a[k])) === JSON.stringify(liste(b && b[k])));

    /** L'exemplaire de la bibliothèque qui garde cette carte, avec ses mémos : celui qu'elle nomme s'il est pareil, sinon un neuf. */
    async function garderDansLaBibliotheque(carte) {
        const contenu = pd().chargerCarte(carte.id);
        const items = window.obtenirTousLesAlignementsBibliothequeSync();
        const sien = items.find((i) => i && i.id === carte.idOriginal);
        if (sien && memeContenu(sien.donnees, contenu)) return sien.id;
        const lu = pd().exporterCartePourBibliotheque(carte.id, { avecMemos: true });
        if (!lu) return null;
        const maintenant = new Date().toISOString();
        const item = { id: window.genererIdUnique('ALI_'), nom: lu.nom, dateCreation: lu.dateCreation, dateModification: maintenant, dateAjoutBiblio: maintenant, auteur: '', dansBibliotheque: true, metadata_cc: null, donnees: lu.donnees };
        await window.ajouterAlignementALaBibliotheque(item);
        const range = window.obtenirTousLesAlignementsBibliothequeSync().find((i) => i && i.id === item.id);
        return range && memeContenu(range.donnees, contenu) ? item.id : null;
    }

    /**
     * Les anciennes cartes quittent le trimestre. Dans l'ordre : l'exemplaire en bibliothèque, vérifié ; ce qu'il faut pour revenir
     * (`noter`) ; les notes des leçons gardées vers la nouvelle carte ; puis le retrait. Un arrêt en route laisse l'ancienne en place.
     */
    async function remplacer(anciennes, neuveId, noter) {
        const retour = [];
        for (const c of anciennes) {
            const exemplaire = await garderDansLaBibliotheque(c);
            if (!exemplaire) return false;
            retour.push({ entree: Object.assign({}, c, { idOriginal: exemplaire }), seances: pd().seancesDeLaCarte(c.id) });
        }
        await noter(retour);
        for (const { entree: e } of retour) {
            pd().copierSeancesLeconsDuTrimestreActif(e.id, neuveId, pd().chargerCarte(neuveId));
            if (!pd().retirerCarte(e.id, neuveId)) return false;
        }
        rafraichir();
        return true;
    }

    const exemplaireDe = (r) => window.obtenirTousLesAlignementsBibliothequeSync().find((i) => i && i.id === r.entree.idOriginal) || null;

    /** Les cartes remplacées qu'on peut encore remettre : leur exemplaire est toujours en bibliothèque. */
    const revenables = (retour) => liste(retour).filter((r) => r && r.entree && r.entree.id && !entree(r.entree.id) && exemplaireDe(r));

    function revenir(retour) {
        const remises = revenables(retour).filter((r) => pd().reposerCarte(r.entree, exemplaireDe(r).donnees, r.seances));
        if (remises.length) rafraichir();
        return remises.length > 0;
    }

    window.CarteParEtapes = {
        lireLaCarte, placee, pointsOuverts, empreinte, carteDuFichier, sansProductionsAbsentes, lireSemaine, placer, ajouterLecon, ceQuiManque, SEMAINE_MAX,
        cartesDuCours, autresCartes, carteActuelle, manquesDe, entree, nomLibre, creer, copierDuTrimestre, modifier, ouvrir, remplacer, revenables, revenir, productions
    };
})();
