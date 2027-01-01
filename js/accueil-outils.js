/* ===================================
   « TES RACCOURCIS », À COMPOSER SOI-MÊME (27 déc. 2026, visé pour la 1.307)
   plans de travail/CONSIGNE-2026-12-27-tes-outils-a-composer.md

   ↻ 31 déc. 2026 (Grégoire) : « Tes outils » devient « Tes raccourcis ». Un raccourci mène directement à un outil ;
   une démarche (accueil-demarches.js) accomplit une tâche, étape par étape. Le mot « carte » ne paraît plus à l'écran.

   La section « Tes raccourcis » de l'accueil de l'enseignement. Une carte est un RACCOURCI vers un
   écran déjà accessible par les onglets, rien de plus : ce module ne calcule aucune note et
   n'ouvre aucune fenêtre.

     - la banque : une carte par sous-onglet de Cadre, Conception, Évaluation, Suivi et Labo. Les
       écrans et leurs titres se LISENT dans `configurationsOnglets` (config.js), jamais recopiés :
       un onglet renommé renomme sa carte. Seuls la description et le dessin sont écrits ici
       (`FICHES`), par identifiant ;
     - en tête, deux cartes récentes au plus, placées toutes seules ; ensuite les cartes choisies,
       dans l'ordre et le nombre voulus ;
     - le réglage : la petite icône des palettes (« Personnaliser »), ou un appui long. « − » retire,
       « + » garde une récente, glisser déplace, la banque ajoute ; « Annuler », « Raccourcis
       de départ », « Terminé ». Au clavier : flèches, Suppr, Échap.

   CE QUI EST ÉCRIT (un seul écrivain, ce module) :
     - `outilsAccueil` (clé globale, dans le codex) : `{ version: 1, cartes: [identifiants] }`, et `sansRecents: true` quand la personne a caché les récents.
       Absente ou illisible : les huit cartes de départ. À la première ouverture (et
       au passage depuis l'ancienne vue simple), deux cartes s'y rangent (`poserLeDepartAllege`). Une carte dont l'écran n'existe plus est
       ignorée à l'affichage et reste rangée ;
     - `laboCodex.outilsRecents` (localStorage, sur l'appareil seulement) : les écrans ouverts, le
       plus récent d'abord. Dans le codex, chaque changement d'écran l'aurait marqué « Non
       enregistré ».

   Les services (centre d'aide, services adaptés) gardent leur accueil : ce module ne les dessine pas.
   =================================== */

(function () {
    'use strict';

    const CLE = 'outilsAccueil';
    const CLE_RECENTS = 'laboCodex.outilsRecents';
    const DELAI_RECENT = 5000;   // un écran ne compte qu'après cinq secondes affiché : ouvrir un onglet affiche d'office son premier sous-onglet
    const MAX_RECENTS = 12;
    const NB_RECENTES = 2;
    const GESTE = 'Tes raccourcis';

    /* Les onglets de la banque, dans l'ordre de la navigation. Le nom se lit sur le bouton de l'onglet (index.html) ;
       celui-ci ne sert que si le bouton manque (un banc sans page). */
    const ONGLETS = [['calendrier', 'Cadre'], ['conception', 'Conception'], ['animation', 'Animation'], ['evaluations', 'Évaluation'], ['suivi', 'Suivi'], ['labo', 'Labo']];

    /* Les huit outils d'avant ce lot, dans leur ordre : personne ne perd une carte à la mise à jour. */
    const DEPART = ['conception-carte', 'calendrier-trimestre', 'conception-pratiques-notation', 'evaluations-importer',
        'evaluations-annoter', 'suivi-groupe', 'suivi-profil', 'evaluations-tableau'];

    /* Les deux outils qui accompagnent la première démarche, à la première ouverture (validés par Grégoire, 29 déc. 2026). */
    const DEPART_ALLEGE = ['evaluations-annoter', 'suivi-saisie'];

    /* Par identifiant de sous-onglet : [dessin de icons/luciole/, description]. Le titre n'est pas ici. */
    const FICHES = {
        'calendrier-trimestre': ['groupe', 'Dates, horaire et listes d’étudiant·es'],
        'calendrier-vue': ['presences', 'Les semaines, les séances et les congés'],
        'conception-materiel': ['bibliotheque', 'Ce que tu apportes dans Luciole'],
        'conception-carte': ['planifier', 'Objectifs, leçons et évaluations'],
        'conception-productions': ['document', 'Les travaux que tu demandes'],
        'conception-grille-criteres': ['panneaux', 'Tes critères d’évaluation'],
        'conception-echelle-performance': ['echelle', 'Tes niveaux de performance'],
        'conception-retroactions': ['texte', 'Tes commentaires par critère et par niveau'],
        'conception-pratiques-notation': ['pratique', 'La façon dont la note se construit'],
        'conception-skills-ia': ['assistance', 'Les consignes à donner à une IA'],
        'animation-tableau-blanc': ['stylo', 'Montrer et annoter un document'],
        'animation-questions': ['aide', 'Une question tirée de ta banque'],
        'animation-tirage': ['pivoter', 'Un nom au hasard'],
        'animation-equipes': ['groupe', 'Des équipes de 2, 3 ou 4'],
        'evaluations-importer': ['importer', 'Importer les travaux reçus'],
        'evaluations-liste': ['selection', 'Toutes tes évaluations'],
        'evaluations-tableau': ['resultats', 'Les résultats de tout le groupe'],
        'evaluations-annoter': ['annoter', 'Annoter une copie et l’évaluer'],
        'evaluations-exporter': ['exporter', 'Remettre les rétroactions'],
        'evaluations-rythme': ['chronometre', 'Ton temps d’évaluation'],
        'suivi-groupe': ['observer', 'Assiduité, complétion, performance'],
        'suivi-liste': ['groupe', 'La liste, avec les indices'],
        'suivi-saisie': ['presences', 'Saisir les présences du cours'],
        'suivi-profil': ['profil', 'Le portrait d’un·e étudiant·e'],
        'suivi-interventions': ['interventions', 'Soutien et rencontres de suivi'],
        'suivi-rencontres': ['rencontres', 'Les rencontres des services'],
        'suivi-depistage': ['processus', 'Les réglages du dépistage'],
        'suivi-longitudinal': ['suivant', 'D’un trimestre à l’autre'],
        'labo-comparateur': ['cible', 'Comparer des façons de noter'],
        'labo-etudes': ['guide', 'Tes données, vues autrement'],
        'labo-bilan': ['succes', 'Le bilan réflexif de fin de trimestre']
    };

    const MOTS = {
        titre: 'Tes raccourcis', personnaliser: 'Personnaliser', termine: 'Terminé', annuler: 'Annuler', depart: 'Raccourcis de départ',
        recent: 'Récent', retirer: 'Retirer', garder: 'Garder',
        // 31 déc. 2026 (Grégoire, 20 h 08) : les récents se cachent, si on le souhaite. PROPOSÉS, à valider.
        recents: 'Montrer mes raccourcis récents', recentsAide: 'Les deux derniers outils ouverts paraissent avant tes raccourcis, marqués « Récent ».',
        recentsMontres: 'Raccourcis récents montrés', recentsCaches: 'Raccourcis récents cachés',
        banque: 'Personnaliser ton accueil',
        raccourcis: 'Raccourcis (ouvrir directement un outil)',
        banqueAide: 'Touche un raccourci pour l’ajouter à la fin des tiens, ou garde le doigt dessus un instant et glisse-le à sa place.',
        dejaLa: 'Déjà là',
        vide: 'Aucun raccourci choisi. Touche l’icône de réglage pour en ajouter.',
        videReglage: 'Aucun raccourci choisi. Ajoutes-en un depuis la liste, plus bas.',
        ajoutee: (t) => `${t} : raccourci ajouté`, retiree: (t) => `${t} : raccourci retiré`,
        position: (t, i, n) => `${t} : position ${i} sur ${n}`
    };

    /* ============================ Fonctions pures (éprouvées par Vitest) ============================ */

    /**
     * La banque : pour chaque onglet, ses cartes, lues dans la configuration des onglets.
     * @param {Object} configurations - `configurationsOnglets`, jamais muté
     * @param {{comparateurVisible?: boolean, noms?: Object}} [options]
     * @returns {Array<{onglet: string, nom: string, cartes: Array}>}
     */
    function banque(configurations, options) {
        const o = options || {};
        const noms = o.noms || {};
        return ONGLETS.map(([onglet, nomParDefaut]) => {
            const items = (configurations && Array.isArray(configurations[onglet])) ? configurations[onglet] : [];
            const cartes = items
                .filter((item) => item && item.id && !(onglet === 'labo' && item.id === 'comparateur' && o.comparateurVisible === false))
                .map((item) => carteDeLaBanque(onglet, item));
            return { onglet, nom: noms[onglet] || nomParDefaut, cartes };
        }).filter((g) => g.cartes.length > 0);
    }

    /** Une carte : un sous-onglet sans fiche paraît quand même (titre seul, dessin `document`), marqué incomplet. */
    function carteDeLaBanque(onglet, item) {
        const id = `${onglet}-${item.id}`;
        const fiche = FICHES[id];
        return { id, onglet, titre: String(item.label || item.id), icone: fiche ? fiche[0] : 'document', desc: fiche ? fiche[1] : '', complete: !!fiche };
    }

    /** Les cartes de la banque par identifiant. */
    function index(groupes) {
        const parId = new Map();
        groupes.forEach((g) => g.cartes.forEach((c) => parId.set(c.id, c)));
        return parId;
    }

    /* « Animation » est devenue un onglet le 27 déc. 2026 : la page Labo › Animation n'existe plus, ses quatre outils ont
       chacun leur écran. Une carte rangée sous l'ancien nom (1.307) ou un écran récent sont LUS comme le tableau blanc,
       premier outil de l'onglet. « Cheminement » a quitté Labo pour Suivi le 1er janv. 2027. Rien n'est réécrit à la seule lecture : le nouveau nom se range au prochain geste. */
    const ANCIENS = { 'labo-animation': 'animation-tableau-blanc', 'labo-longitudinal': 'suivi-longitudinal' };

    /** Une liste rangée, relue : les anciens noms traduits, puis les doublons et les valeurs vides retirés. */
    const sansDoublons = (liste) => liste.map((id) => (typeof id === 'string' && ANCIENS[id]) || id)
        .filter((id, i, traduite) => typeof id === 'string' && id !== '' && traduite.indexOf(id) === i);

    /** Ce qui est rangé, relu : la liste des identifiants, ou null si la clé est absente ou illisible. */
    function nettoyer(valeur) {
        if (!valeur || typeof valeur !== 'object' || !Array.isArray(valeur.cartes)) return null;
        return sansDoublons(valeur.cartes);
    }

    /** Les récents sont-ils cachés ? Un choix de la personne (`sansRecents: true`), rangé avec ses raccourcis ; sinon ils paraissent. */
    const sansLesRecents = (valeur) => !!valeur && typeof valeur === 'object' && valeur.sansRecents === true;

    /** Les cartes choisies à montrer : celles qui sont rangées (sinon les huit de départ) et dont l'écran existe. */
    function choisies(valeur, parId) {
        return (nettoyer(valeur) || DEPART).filter((id) => parId.has(id));
    }

    /** Les récentes à montrer : deux au plus, la plus récente d'abord, jamais une carte déjà choisie. */
    function recentesAffichees(recents, choix, parId) {
        return sansDoublons(Array.isArray(recents) ? recents : [])
            .filter((id) => parId.has(id) && !choix.includes(id)).slice(0, NB_RECENTES);
    }

    /** `id` placé à la position `position` (bornée) ; ajouté s'il n'y était pas. */
    function deplacer(liste, id, position) {
        const reste = liste.filter((x) => x !== id);
        const i = Math.max(0, Math.min(reste.length, position));
        return [...reste.slice(0, i), id, ...reste.slice(i)];
    }

    const retirer = (liste, id) => liste.filter((x) => x !== id);
    const ajouter = (liste, id) => (liste.includes(id) ? liste : [...liste, id]);

    /** Ce qui se range : les cartes montrées, puis celles qui étaient rangées et dont l'écran n'existe plus (gardées). */
    function ranger(visibles, valeur, parId) {
        const inconnues = (nettoyer(valeur) || []).filter((id) => !parId.has(id) && !visibles.includes(id));
        const cartes = [...visibles, ...inconnues];
        return sansLesRecents(valeur) ? { version: 1, cartes, sansRecents: true } : { version: 1, cartes };
    }

    /** Un écran de plus dans les récents : en tête, sans doublon, douze au plus. */
    function noterRecent(recents, id) {
        return [id, ...sansDoublons(Array.isArray(recents) ? recents : []).filter((x) => x !== id)].slice(0, MAX_RECENTS);
    }

    /**
     * L'identifiant du sous-onglet d'un écran nommé par l'observateur (`ecranAffiche`, js/rapport-bug.js) :
     * « vue étendue › conception › conception-carte ». La vue simple et les services ne rendent rien.
     */
    function idDeLEcran(ecran) {
        const morceaux = String(ecran || '').split(' › ');
        return (morceaux[0] === 'vue étendue' && morceaux.length === 3 && morceaux[2]) ? morceaux[2] : null;
    }

    /** L'accueil de la vue étendue est-il l'écran nommé ? */
    const estLAccueil = (ecran) => String(ecran || '') === 'vue étendue › accueil';

    /* ============================ Lecture et rangement ============================ */

    const esc = (t) => (typeof echapperHtml === 'function' ? echapperHtml(String(t)) : String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`));

    function nomsDesOnglets() {
        const noms = {};
        if (typeof document === 'undefined') return noms;
        ONGLETS.forEach(([onglet]) => {
            const b = document.querySelector(`.navigation-principale button[data-onglet="${onglet}"] .nav-label`);
            if (b && b.textContent.trim()) noms[onglet] = b.textContent.trim();
        });
        return noms;
    }

    function banqueCourante() {
        const configurations = typeof configurationsOnglets !== 'undefined' ? configurationsOnglets : {};
        const comparateurVisible = typeof COMPARATEUR_VISIBLE === 'undefined' || !!COMPARATEUR_VISIBLE;
        return banque(configurations, { comparateurVisible, noms: nomsDesOnglets() });
    }

    /** Ce qui est rangé. Dans la démonstration, les deux outils de la première ouverture, jamais retouchés, laissent la place
     *  aux huit cartes de départ : la démo montre tout. Un choix fait par la personne y reste le sien. */
    function lireRange() {
        let range = null;
        try { range = db.getSync(CLE, null); } catch (e) { return null; }
        return enDemo() && String(nettoyer(range)) === String(DEPART_ALLEGE) ? null : range;
    }

    function lireRecents() {
        try { return sansDoublons(JSON.parse(window.localStorage.getItem(CLE_RECENTS)) || []); } catch (e) { return []; }
    }

    function ecrireRecents(liste) {
        try { window.localStorage.setItem(CLE_RECENTS, JSON.stringify(liste)); } catch (e) { /* mode privé, quota : les récentes manquent, rien d'autre */ }
    }

    const enDemo = () => { try { return db.getSync('demo-actif', null) === 'true'; } catch (e) { return false; } };

    /* ============================ État de l'écran ============================ */

    let groupes = [];          // la banque, relue à chaque dessin
    let parId = new Map();
    let choix = [];            // les cartes choisies montrées, dans l'ordre
    let recentsCaches = false; // le choix de cacher les récents (`sansRecents`)
    let reglage = false;
    let passe = [];            // « Annuler » : de quoi défaire chaque geste, le dernier au bout
    let glisse = null;         // le glissement en cours
    let attente = null;        // un appui qui n'est pas encore un glissement
    let silence = 0;           // jusqu'à quand un clic ne compte pas (il suit un glissement ou un appui long)
    let minuterieRecent = null;
    let minuterieAvis = null;
    let aRedessiner = null;

    const racine = () => (typeof document === 'undefined' ? null : document.getElementById('auj-to'));
    const grille = () => { const r = racine(); return r ? r.querySelector('.auj-to-grille') : null; };
    const calme = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const maintenant = () => (window.performance ? window.performance.now() : Date.now());

    function relire() {
        groupes = banqueCourante();
        parId = index(groupes);
        choix = choisies(lireRange(), parId);
        recentsCaches = sansLesRecents(lireRange());
    }

    /** Écrit le choix s'il diffère de ce qui est rangé. Une écriture refusée se dit par le témoin ; l'écran revient à ce qui est rangé. */
    function enregistrer() {
        const range = lireRange();
        const aEcrire = ranger(choix, range, parId);
        if (recentsCaches) aEcrire.sansRecents = true; else delete aEcrire.sansRecents;
        if (JSON.stringify(nettoyer(range) || DEPART) === JSON.stringify(aEcrire.cartes) && sansLesRecents(range) === recentsCaches) return true;
        let ok = false;
        try { ok = window.sauvegarderDonneesSelonMode(CLE, aEcrire, { geste: GESTE }) !== false; }
        catch (e) { console.warn('[Tes raccourcis] écriture impossible', e); }
        if (!ok) { passe = []; choix = choisies(lireRange(), parId); recentsCaches = sansLesRecents(lireRange()); }
        return ok;
    }

    /** Les deux outils de la première ouverture, rangés comme un vrai choix ; un choix déjà rangé n'est pas touché. */
    function poserLeDepartAllege() {
        if (enDemo() || nettoyer(lireRange())) return;
        window.sauvegarderDonneesSelonMode(CLE, { version: 1, cartes: DEPART_ALLEGE }, { discret: true });
    }

    /** Un codex sans choix d'outils vient d'être ouvert : les deux outils posés d'office sur cet appareil s'en vont. */
    async function apresOuvertureDUnCodex(fichier) {
        if (enDemo() || CLE in fichier || sansLesRecents(lireRange()) || String(nettoyer(lireRange())) !== String(DEPART_ALLEGE)) return;
        await db.remove(CLE);
    }

    /* ============================ Dessin ============================ */

    const icone = (nom, classe) => `<span class="accueil-icone-mask ico-acc-${nom}${classe ? ' ' + classe : ''}" aria-hidden="true"></span>`;

    function dedansHTML(c, recente) {
        return `${icone(c.icone)}${recente ? `<span class="auj-to-recent">${MOTS.recent}</span>` : ''}
            <span class="auj-to-nom">${esc(c.titre)}</span><span class="auj-to-desc">${esc(c.desc)}</span>`;
    }

    function caseHTML(c, recente, ordre) {
        const geste = recente ? 'garder' : 'retirer';
        return `<li class="auj-to-case${recente ? ' auj-to-case--recente' : ''}" data-id="${esc(c.id)}" data-cle="${recente ? 'r' : 'c'}:${esc(c.id)}" style="order:${ordre}">
            <div class="auj-to-tremble">
                <button type="button" class="auj-to-carte" data-to="ouvrir">${dedansHTML(c, recente)}</button>
                <button type="button" class="auj-to-pastille${recente ? ' auj-to-pastille--plus' : ''}" data-to="${geste}" aria-label="${esc(MOTS[geste] + ' ' + c.titre)}"><i></i></button>
            </div></li>`;
    }

    /** Les cases à montrer, dans l'ordre : [clé, carte, récente]. */
    function casesAffichees() {
        const recentes = recentsCaches ? [] : recentesAffichees(lireRecents(), choix, parId);
        return [...recentes.map((id) => ['r:' + id, parId.get(id), true]), ...choix.map((id) => ['c:' + id, parId.get(id), false])];
    }

    function puceHTML(c) {
        const la = choix.includes(c.id);
        return `<button type="button" class="auj-to-puce" data-id="${esc(c.id)}" aria-disabled="${la}">${icone(c.icone, 'auj-to-puce-dessin')}<span class="auj-to-puce-nom">${esc(c.titre)}</span><span class="auj-to-puce-etat">${la ? MOTS.dejaLa : '+'}</span></button>`;
    }

    function banqueHTML() {
        const sections = groupes.map((g) => `<h5 class="auj-to-banque-onglet">${esc(g.nom)}</h5><div class="auj-to-puces">${g.cartes.map(puceHTML).join('')}</div>`).join('');
        return `<section class="auj-to-banque" aria-labelledby="auj-to-banque-titre"${reglage ? '' : ' hidden'}>
            <h3 class="auj-to-banque-titre" id="auj-to-banque-titre">${MOTS.banque}</h3>
            ${window.AccueilDemarches ? window.AccueilDemarches.banqueHTML() : ''}
            <h4 class="auj-to-banque-genre">${MOTS.raccourcis}</h4>
            <p class="auj-attenue auj-to-banque-aide">${MOTS.banqueAide}</p>${sections}</section>`;
    }

    function boutonReglageHTML() {
        return reglage
            ? `<button type="button" class="btn btn-principal auj-to-bouton" data-to="reglage">${MOTS.termine}</button>`
            : `<button type="button" class="auj-to-engrenage" data-to="reglage" title="${MOTS.personnaliser}" aria-label="${MOTS.personnaliser}">${icone('reglages')}</button>`;
    }

    /** La section entière. Appelée par l'accueil à chaque dessin ; hors réglage, elle relit ce qui est rangé. */
    function generer() {
        if (!reglage && !glisse) relire();
        poserEcouteurs();
        const cases = casesAffichees();
        const cache = reglage ? '' : ' hidden';
        return `<section class="auj-to${reglage ? ' auj-to--reglage' : ''}" id="auj-to" aria-labelledby="auj-to-titre">
            <div class="auj-to-tete">
                <h2 class="auj-section-titre" id="auj-to-titre">${MOTS.titre}</h2>
                <div class="auj-to-boutons">
                    <button type="button" class="btn btn-neutre auj-to-bouton" data-to="annuler"${cache}${passe.length ? '' : ' disabled'}>${MOTS.annuler}</button>
                    <button type="button" class="btn btn-neutre auj-to-bouton" data-to="depart"${cache}>${MOTS.depart}</button>
                    <span class="auj-to-reglage">${boutonReglageHTML()}</span>
                </div>
            </div>
            <button type="button" class="auj-to-option"${cache} role="switch" aria-checked="${!recentsCaches}" data-to="recents"><span class="assistance-interrupteur" aria-hidden="true"></span><span class="auj-to-option-mots"><span class="auj-to-option-nom">${MOTS.recents}</span><span class="auj-attenue">${MOTS.recentsAide}</span></span></button>
            <ul class="auj-to-grille">${cases.map(([, c, r], i) => caseHTML(c, r, i)).join('')}</ul>
            <p class="auj-to-vide"${choix.length ? ' hidden' : ''}>${reglage ? MOTS.videReglage : MOTS.vide}</p>
            ${banqueHTML()}
            <p class="auj-to-avis" role="status"></p>
        </section>`;
    }

    /* Les cartes changent de place par « order » : rien ne bouge dans la page pendant un glissement, sinon l'iPad perd le
       doigt. Le DOM est réordonné au lâcher. */
    function rendre() {
        const g = grille();
        if (!g) return;
        const noeuds = new Map([...g.children].map((n) => [n.getAttribute('data-cle'), n]));
        const avant = new Map([...noeuds].map(([k, n]) => [k, n.getBoundingClientRect()]));
        const cases = casesAffichees();
        const cles = new Set(cases.map((c) => c[0]));
        noeuds.forEach((n, k) => { if (!cles.has(k)) { n.remove(); noeuds.delete(k); } });
        cases.forEach(([k, c, r], i) => {
            let n = noeuds.get(k);
            if (!n) { n = creerCase(c, r, i); noeuds.set(k, n); g.append(n); }
            n.style.order = i;
            n.classList.toggle('auj-to-case--trou', !!glisse && !r && glisse.id === c.id);
        });
        if (!glisse) reordonner(g, cases.map(([k]) => noeuds.get(k)));
        animer(noeuds, avant);
        rendreLeReste();
    }

    function creerCase(c, recente, ordre) {
        const hote = document.createElement('ul');
        hote.innerHTML = caseHTML(c, recente, ordre);
        return hote.firstElementChild;
    }

    /** Remet le DOM dans l'ordre affiché, sans perdre le focus (un nœud déplacé le perd). */
    function reordonner(g, dansLOrdre) {
        if (![...g.children].some((n, i) => n !== dansLOrdre[i])) return;
        const focus = document.activeElement;
        dansLOrdre.forEach((n) => g.append(n));
        if (focus && focus !== document.body && document.activeElement !== focus && g.contains(focus)) focus.focus({ preventScroll: true });
    }

    function animer(noeuds, avant) {
        if (calme()) return;
        noeuds.forEach((n, k) => {
            const a = avant.get(k);
            if (!a || typeof n.animate !== 'function') return;
            const b = n.getBoundingClientRect();
            const x = a.left - b.left, y = a.top - b.top;
            if (Math.abs(x) + Math.abs(y) > 4) n.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.3,1)' });
        });
    }

    /** Le texte du vide, « Annuler », l'état des cartes de la banque. */
    function rendreLeReste() {
        const r = racine();
        if (!r) return;
        const vide = r.querySelector('.auj-to-vide');
        vide.hidden = choix.length > 0;
        vide.textContent = reglage ? MOTS.videReglage : MOTS.vide;
        r.querySelector('[data-to="annuler"]').disabled = passe.length === 0;
        r.querySelector('[data-to="recents"]').setAttribute('aria-checked', String(!recentsCaches));
        r.querySelectorAll('.auj-to-puce').forEach((p) => {
            const la = choix.includes(p.getAttribute('data-id'));
            if (p.getAttribute('aria-disabled') === String(la)) return;
            p.setAttribute('aria-disabled', String(la));
            p.querySelector('.auj-to-puce-etat').textContent = la ? MOTS.dejaLa : '+';
        });
    }

    /** Entre en réglage ou en sort, SANS remplacer les cartes : un appui long tient encore la sienne. */
    function mode(v) {
        if (reglage === v) return;
        reglage = v;
        if (v) passe = []; else enregistrer();
        const r = racine();
        if (!r) return;
        r.classList.toggle('auj-to--reglage', v);
        const demarches = document.getElementById('aud');
        if (demarches) demarches.classList.toggle('aud--reglage', v);
        r.querySelector('.auj-to-banque').hidden = !v;
        r.querySelector('[data-to="annuler"]').hidden = !v;
        r.querySelector('[data-to="depart"]').hidden = !v;
        // L'interrupteur paraît AU-DESSUS des cartes : la page suit, pour que la carte tenue reste sous le doigt.
        const haut = grille().getBoundingClientRect().top;
        r.querySelector('[data-to="recents"]').hidden = !v;
        const ecart = grille().getBoundingClientRect().top - haut;
        if (ecart) window.scrollBy(0, ecart);
        const hote = r.querySelector('.auj-to-reglage');
        const avaitLeFocus = hote.contains(document.activeElement);
        hote.innerHTML = boutonReglageHTML();
        if (avaitLeFocus) hote.firstElementChild.focus({ preventScroll: true });
        rendre();
    }

    function avis(texte) {
        const r = racine();
        const a = r ? r.querySelector('.auj-to-avis') : null;
        if (!a) return;
        a.textContent = texte;
        a.classList.add('auj-to-avis--visible');
        clearTimeout(minuterieAvis);
        minuterieAvis = setTimeout(() => a.classList.remove('auj-to-avis--visible'), 2200);
    }

    /* ============================ Gestes ============================ */

    const titreDe = (id) => (parId.has(id) ? parId.get(id).titre : id);

    /** Applique une liste neuve : la précédente va à « Annuler », on range, on redessine. */
    function appliquer(nouvelle, annonce) {
        if (nouvelle.join('|') === choix.join('|')) return;
        const avant = choix;
        passe.push(() => { choix = avant.filter((id) => parId.has(id)); enregistrer(); rendre(); });
        choix = nouvelle;
        enregistrer();
        rendre();
        if (annonce) avis(annonce);
    }

    function ouvrir(id) {
        const c = parId.get(id);
        if (c && typeof window.naviguerAccueilCarte === 'function') window.naviguerAccueilCarte(`${c.onglet}|${c.id}`);
    }

    function retirerCarte(id) {
        const g = grille();
        const suivante = choix[choix.indexOf(id) + 1] || choix[choix.indexOf(id) - 1];
        const avaitLeFocus = !!g && g.contains(document.activeElement);
        appliquer(retirer(choix, id), MOTS.retiree(titreDe(id)));
        if (avaitLeFocus) focusSur(suivante);
    }

    function focusSur(id) {
        const r = racine();
        if (!r) return;
        const cible = (id && r.querySelector(`.auj-to-case[data-cle="c:${id}"] .auj-to-carte`)) || r.querySelector('[data-to="reglage"]');
        if (cible) cible.focus({ preventScroll: true });
    }

    function ajouterCarte(id) {
        if (!parId.has(id) || choix.includes(id)) return;
        appliquer(ajouter(choix, id), MOTS.ajoutee(titreDe(id)));
    }

    /** Montre ou cache les récents : rangé aussitôt, défait par « Annuler » ; l'interrupteur garde le focus. */
    function basculerLesRecents() {
        const avant = recentsCaches;
        passe.push(() => { recentsCaches = avant; enregistrer(); rendre(); });
        recentsCaches = !avant;
        enregistrer();
        rendre();
        avis(recentsCaches ? MOTS.recentsCaches : MOTS.recentsMontres);
    }

    function annuler() {
        if (!passe.length) return;
        passe.pop()();
        rendreLeReste();
    }

    const GESTES_DE_BOUTON = {
        reglage: () => mode(!reglage),
        annuler,
        recents: basculerLesRecents,
        depart: () => appliquer(DEPART.filter((id) => parId.has(id))),
        retirer: (id) => retirerCarte(id),
        garder: (id) => ajouterCarte(id),
        ouvrir: (id) => { if (!reglage) ouvrir(id); }
    };

    function auClic(e) {
        const r = racine();
        if (!r || !r.contains(e.target)) return;
        if (maintenant() < silence) { e.preventDefault(); return; }
        const puce = e.target.closest('.auj-to-puce');
        if (puce) { if (reglage) ajouterCarte(puce.getAttribute('data-id')); return; }
        const bouton = e.target.closest('[data-to]');
        if (!bouton) return;
        const laCase = bouton.closest('.auj-to-case');
        GESTES_DE_BOUTON[bouton.getAttribute('data-to')](laCase ? laCase.getAttribute('data-id') : null);
    }

    const PAS_DES_FLECHES = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };

    /** Au clavier, en réglage : les flèches déplacent la carte qui a le focus, Suppr la retire ; Échap sort du réglage. */
    function auClavier(e) {
        if (!reglage || glisse) return;
        if (e.key === 'Escape') { mode(false); return; }
        const carte = e.target.closest ? e.target.closest('.auj-to-case:not(.auj-to-case--recente) .auj-to-carte') : null;
        if (!carte || !racine() || !racine().contains(carte)) return;
        const id = carte.closest('.auj-to-case').getAttribute('data-id');
        const pas = PAS_DES_FLECHES[e.key];
        if (pas) { e.preventDefault(); deplacerAuClavier(id, pas); }
        else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); retirerCarte(id); }
    }

    function deplacerAuClavier(id, pas) {
        const i = choix.indexOf(id) + pas;
        if (i < 0 || i >= choix.length) return;
        appliquer(deplacer(choix, id, i), MOTS.position(titreDe(id), i + 1, choix.length));
        focusSur(id);
    }

    /* ---- Glisser : la souris part après 5 px ; le doigt, après un court appui, pour que la page défile encore. ---- */

    /** Ce qu'un appui prend : une carte de la grille, ou une carte de la banque (en réglage, pas déjà choisie) ; sinon rien. */
    function sourceDeLAppui(cible) {
        const r = racine();
        const puce = cible.closest('.auj-to-puce');
        const carte = cible.closest('.auj-to-grille .auj-to-carte');
        const source = puce || carte;
        if (!r || !source || !r.contains(source)) return null;
        if (puce) return (reglage && puce.getAttribute('aria-disabled') !== 'true') ? { source, banque: true, recente: false, id: puce.getAttribute('data-id') } : null;
        const laCase = carte.closest('.auj-to-case');
        const recente = laCase.classList.contains('auj-to-case--recente');
        return (reglage && recente) ? null : { source, banque: false, recente, id: laCase.getAttribute('data-id') };
    }

    function auPointeurBas(e) {
        if (e.button || !e.isPrimary || glisse || !e.target.closest) return;
        const prise = sourceDeLAppui(e.target);
        if (!prise) return;
        const doigt = e.pointerType !== 'mouse';
        attente = Object.assign(prise, { x: e.clientX, y: e.clientY, doigt });
        if (doigt || !reglage) attente.minuterie = setTimeout(partir, reglage ? 170 : 480);
    }

    function lacherLAttente() {
        if (!attente) return;
        clearTimeout(attente.minuterie);
        attente = null;
    }

    /** L'appui devient un glissement. Hors réglage, il y fait d'abord entrer ; une récente ne se glisse pas. */
    function partir() {
        const a = attente;
        lacherLAttente();
        if (!a || !racine()) return;
        if (!reglage) mode(true);
        if (a.recente) { silence = maintenant() + 600; return; }
        const modele = grille().querySelector('.auj-to-case');
        const r = a.banque
            ? { width: modele ? modele.offsetWidth : 240, height: modele ? modele.offsetHeight : 136 }
            : a.source.getBoundingClientRect();
        const fantome = document.createElement('div');
        fantome.className = 'auj-to-fantome';
        fantome.style.width = r.width + 'px';
        fantome.style.height = r.height + 'px';
        // security-ok: dedansHTML échappe le titre et la description ; le dessin vient de FICHES (constante)
        fantome.innerHTML = `<div class="auj-to-carte">${dedansHTML(parId.get(a.id), false)}</div>`;
        document.body.append(fantome);
        glisse = { id: a.id, fantome, banque: a.banque, avant: choix, dx: a.banque ? r.width / 2 : a.x - r.left, dy: a.banque ? r.height / 2 : a.y - r.top, x: a.x, y: a.y };
        rendre();
        suivre();
        window.requestAnimationFrame(defilerAuBord);
    }

    /** Le doigt est-il sur la grille (avec une marge) ? Une grille vide garde une zone où déposer. */
    function surLaGrille(g, b) {
        const m = 40;
        const bas = Math.max(b.bottom, b.top + 136) + m + (choix.length ? 0 : 80);
        return g.x > b.left - m && g.x < b.right + m && g.y > b.top - m && g.y < bas;
    }

    /** La carte choisie la plus proche du doigt. */
    function positionLaPlusProche(g, b) {
        const px = g.x - b.left, py = g.y - b.top;
        let mieux = -1, distance = Infinity;
        choix.forEach((id, j) => {
            const n = grille().querySelector(`.auj-to-case[data-cle="c:${id}"]`);
            if (!n) return;
            const d = Math.hypot(px - n.offsetLeft - n.offsetWidth / 2, (py - n.offsetTop - n.offsetHeight / 2) * 1.3);
            if (d < distance) { distance = d; mieux = j; }
        });
        return mieux;
    }

    function suivre() {
        const g = glisse;
        if (!g || !grille()) return;
        g.fantome.style.transform = `translate(${g.x - g.dx}px,${g.y - g.dy}px) scale(1.04)`;
        const b = grille().getBoundingClientRect();
        if (!surLaGrille(g, b)) {
            if (g.banque && choix.includes(g.id)) { choix = retirer(choix, g.id); rendre(); }
            return;
        }
        if (!choix.includes(g.id)) { choix = ajouter(choix, g.id); rendre(); }
        const mieux = positionLaPlusProche(g, b);
        if (mieux >= 0 && mieux !== choix.indexOf(g.id)) { choix = deplacer(choix, g.id, mieux); rendre(); }
    }

    function defilerAuBord() {
        if (!glisse) return;
        const h = window.innerHeight, zone = 80, y = glisse.y;
        const vitesse = y < zone ? -(zone - y) / 6 : (y > h - zone ? (y - h + zone) / 6 : 0);
        if (vitesse) {
            const avant = window.scrollY;
            window.scrollBy(0, vitesse);
            if (window.scrollY !== avant) suivre();
        }
        window.requestAnimationFrame(defilerAuBord);
    }

    /** Le doigt se lève (`ok`) ou le geste est repris par le navigateur (`pointercancel` : l'ordre d'avant revient). */
    function poser(ok) {
        lacherLAttente();
        if (!glisse) return;
        const g = glisse;
        glisse = null;
        g.fantome.remove();
        silence = maintenant() + 350;
        const nouvelle = choix;
        choix = g.avant;
        if (ok) appliquer(nouvelle, (g.banque && nouvelle.includes(g.id)) ? MOTS.ajoutee(titreDe(g.id)) : '');
        rendre();
    }

    /** Fin d'un appui ou d'un glissement ; un redessin de l'accueil remis à plus tard se fait alors. */
    function relacher(ok) {
        poser(ok);
        if (!aRedessiner) return;
        const redessiner = aRedessiner;
        aRedessiner = null;
        redessiner();
    }

    function auPointeurBouge(e) {
        if (attente) {
            const d = Math.hypot(e.clientX - attente.x, e.clientY - attente.y);
            if (!attente.doigt && reglage && d > 5) partir();
            else if (d > 10) lacherLAttente();
        }
        if (glisse && e.isPrimary) { glisse.x = e.clientX; glisse.y = e.clientY; suivre(); }
    }

    /* Écouteurs posés UNE fois, sur le document : l'accueil se redessine par innerHTML, ses nœuds ne durent pas.
       `touchmove` n'est pas passif (il retient la page pendant un glissement) : il est posé sur le conteneur de l'accueil
       seulement, avant tout toucher, parce que Safari l'ignore s'il arrive en cours de geste. */
    let ecouteursPoses = false;
    function poserEcouteurs() {
        if (ecouteursPoses || typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
        ecouteursPoses = true;
        document.addEventListener('click', auClic);
        document.addEventListener('keydown', auClavier);
        document.addEventListener('pointerdown', auPointeurBas);
        document.addEventListener('pointermove', auPointeurBouge);
        document.addEventListener('pointerup', () => relacher(true));
        document.addEventListener('pointercancel', () => relacher(false));
        const dansUneCarte = (e) => !!(e.target.closest && e.target.closest('.auj-to-carte, .auj-to-puce'));
        document.addEventListener('contextmenu', (e) => { if (dansUneCarte(e)) e.preventDefault(); });
        document.addEventListener('dragstart', (e) => { if (dansUneCarte(e)) e.preventDefault(); });
        const conteneur = document.getElementById('accueil-contenu');
        if (conteneur) conteneur.addEventListener('touchmove', (e) => { if (glisse) e.preventDefault(); }, { passive: false });
    }

    /* ============================ Ce que les autres modules appellent ============================ */

    /**
     * Un écran vient de s'afficher (appelée par `noterEcran`, js/rapport-bug.js). Quitter l'accueil sort du réglage.
     * Un sous-onglet de la vue étendue devient récent s'il reste affiché cinq secondes ; jamais dans la démo.
     */
    function ecranOuvert(ecran) {
        clearTimeout(minuterieRecent);
        minuterieRecent = null;
        if (reglage && !glisse && !estLAccueil(ecran)) mode(false);
        const id = idDeLEcran(ecran);
        if (!id || enDemo() || !index(banqueCourante()).has(id)) return;
        minuterieRecent = setTimeout(() => { minuterieRecent = null; ecrireRecents(noterRecent(lireRecents(), id)); }, DELAI_RECENT);
    }

    /**
     * L'accueil veut se redessiner : pendant un appui ou un glissement, il attend le lâcher (le redessin remplacerait la
     * carte tenue).
     * @returns {boolean} vrai si le redessin est remis à plus tard
     */
    function remettreLeRedessin(redessiner) {
        if (!glisse && !attente) return false;
        aRedessiner = redessiner;
        return true;
    }

    /* ---------- Pour « Débuter avec Luciole » (js/demarche-debuter.js) : la même banque et le même rangement, hors de l'accueil ---------- */

    /** La banque, onglet par onglet, avec ce qui est choisi. */
    function banqueChoisie() {
        relire();
        return groupes.map((g) => ({ nom: g.nom, cartes: g.cartes.map((c) => ({ id: c.id, titre: c.titre, icone: c.icone, la: choix.includes(c.id) })) }));
    }

    /** Un raccourci de plus ou de moins, rangé comme sur l'accueil. */
    function basculerHorsAccueil(id) {
        relire();
        if (!parId.has(id)) return;
        choix = choix.includes(id) ? retirer(choix, id) : ajouter(choix, id);
        enregistrer();
    }

    window.AccueilOutils = {
        generer, ecranOuvert, remettreLeRedessin, banqueChoisie, basculerHorsAccueil,
        // Pour « Tes démarches », dans la même personnalisation : son état, « Annuler », l'avis du bas.
        enReglage: () => reglage, avis,
        noterPourAnnuler: (defaire) => { passe.push(defaire); },
        CLE, CLE_RECENTS, DELAI_RECENT, DEPART, DEPART_ALLEGE, poserLeDepartAllege, apresOuvertureDUnCodex, FICHES, MOTS, ANCIENS,
        pur: { banque, index, nettoyer, sansLesRecents, choisies, recentesAffichees, deplacer, retirer, ajouter, ranger, noterRecent, idDeLEcran, estLAccueil }
    };
})();
