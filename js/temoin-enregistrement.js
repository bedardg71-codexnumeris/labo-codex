// ============================================================================
// temoin-enregistrement.js — le témoin commun « Enregistré » / « Non enregistré »
// ----------------------------------------------------------------------------
// Lot B de l'enregistrement (D0, point 2 — Grégoire, 26 sept. 2026) : « Un seul
// témoin, le même partout, dit « Enregistré » après chaque écriture. Si
// l'écriture échoue, il dit « Non enregistré », avec la raison. »
//
// Qui le fait parler : `sauvegarderDonneesSelonMode`, `modifierEtAnnoncer` et
// `ecrireEtAnnoncer` (`modes.js`). Un écrivain n'appelle pas `enregistre` lui-même :
// il passe par ces fonctions, qui disent le succès comme l'échec.
//
// Lot F (D4) : `enregistre` émet aussi l'événement `donnees-enregistrees` ({ cle }),
// écouté par le codex pour savoir que le fichier n'a plus les derniers changements.
// `window.signalerEcritureUsager(cle)` émet le même événement, sans rien afficher, pour
// les gestes qui écrivent hors du témoin commun.
//
// API : window.temoinEnregistrement.{ enregistre, nonEnregistre, fermer, fermerSi }
//   enregistre(cle)                   → « Enregistré », discret, s'efface seul ;
//                                       retire le « Non enregistré » affiché
//                                       SEULEMENT s'il porte la même clé.
//   nonEnregistre(raison, geste, cle) → « Non enregistré : ‹raison› », ou
//                                       « Non enregistré – ‹geste› : ‹raison› ».
//                                       RESTE affiché jusqu'à une écriture réussie
//                                       de LA MÊME clé, ou jusqu'à « Fermer ». Un
//                                       échec qu'on n'a pas vu est le mal que ce lot
//                                       répare : aucun délai ne l'efface, ni le
//                                       succès d'une autre clé (relecture de Cowork,
//                                       R1 : une grosse écriture qui échoue, une
//                                       petite qui réussit juste après — l'échec
//                                       partait avant d'avoir été lu).
//   fermer()                          → retire le « Non enregistré » (bouton Fermer).
//   fermerSi(cle)                     → le retire SEULEMENT s'il porte cette clé, sans
//                                       rien annoncer (lot G : le codex écrit, son
//                                       échec s'efface ; `enregistre` dirait « pas à jour »).
//   echecSur(cle)                     → vrai si le « Non enregistré » affiché porte cette
//                                       clé (#962 : `modes.js` attend alors le commit
//                                       IndexedDB avant de dire « Enregistré »).
//
// Lot G (#988) : `nonEnregistre` prend un 4ᵉ argument, le verdict, quand l'échec n'est
// pas celui d'une écriture dans l'application : « Codex non mis à jour : ‹raison› ».
//
// UN SEUL NŒUD : `#temoin-enregistrement`, posé au premier appel et retrouvé par
// son id ensuite. Deux régions vivantes dedans, parce qu'un même nœud ne peut
// pas être à la fois `status` (poli) et `alert` : changer `role` en cours de
// route n'est pas annoncé de façon fiable par VoiceOver.
//
// Le texte « Enregistré » ne change pas d'un succès à l'autre : la région polie
// ne le réannonce donc pas à chaque auto-enregistrement (toutes les 1,5 s pendant
// qu'on évalue). Seul le visuel réapparaît.
//
// Placement : en bas à gauche — le « Enregistré » passe en bas à droite ou au centre quand sa place couvrirait un
// bouton (4 déc. 2026, `choisirLaPlaceDuSucces`) — (sous 780 px, le « Non enregistré » prend place DANS la page,
// en tête du contenu — #1240 et lot 3, voir `placeDansLaPage`), loin du témoin du Codex (menu du haut, D4 / lot F)
// et des toasts (en haut à droite). #986 : AU-DESSUS du clavier à l'écran de l'iPad,
// qui le cachait (constat de Grégoire, 29 sept.) — voir `placerAuDessusDuClavier`. `pointer-events: none` hors du bouton Fermer :
// le témoin ne capte ni le Pencil ni un clic destiné à ce qu'il survole.
//
// Sécurité : texte par textContent, jamais innerHTML.
// ============================================================================

(function() {
    'use strict';

    const ID = 'temoin-enregistrement';
    const DUREE_ENREGISTRE_MS = 2000;
    let minuterieEnregistre = null;
    let cleEchec = null;   // la clé du « Non enregistré » affiché

    function _noeud() {
        let temoin = document.getElementById(ID);
        if (temoin) return temoin;
        temoin = document.createElement('div');
        temoin.id = ID;
        temoin.className = 'temoin-enregistrement';

        const succes = document.createElement('div');
        succes.className = 'temoin-enregistrement-succes';
        succes.setAttribute('role', 'status');
        succes.setAttribute('aria-live', 'polite');
        succes.setAttribute('aria-atomic', 'true');
        temoin.appendChild(succes);

        const echec = document.createElement('div');
        echec.className = 'temoin-enregistrement-echec';
        echec.setAttribute('role', 'alert');
        echec.setAttribute('aria-atomic', 'true');
        const texte = document.createElement('span');
        texte.className = 'temoin-enregistrement-echec-texte';
        echec.appendChild(texte);
        const fermer = document.createElement('button');
        fermer.type = 'button';
        fermer.className = 'temoin-enregistrement-fermer';
        fermer.setAttribute('aria-label', 'Fermer');
        fermer.textContent = '×';
        fermer.addEventListener('click', fermerEchec);
        echec.appendChild(fermer);
        temoin.appendChild(echec);

        document.body.appendChild(temoin);
        planifierPlacement();
        surveillerLesPlaces(temoin);
        return temoin;
    }

    /**
     * #1240 (7 nov. 2026, décision de Cowork) — « il ne doit jamais couvrir un bouton ». Mesuré au
     * banc WebKit : sous 768 px, le témoin flottant (270 × 208 px) couvre un bouton ou un champ sur
     * presque toutes les pages, en haut ou en défilant (plans de travail/INVENTAIRE-2026-11-07-pages-
     * sans-doublons.md, § C). Sous le seuil de l'en-tête (≤ 779 px, la variante C), le « Non
     * enregistré » quitte sa position flottante et prend place DANS LA PAGE :
     *   - devant `[data-place-temoin]` quand la page affichée en déclare une (les présences : juste
     *     au-dessus de « ← Précédent / Suivant → ») ;
     *   - sinon, règle commune du lot 3 (décision de Cowork) : en tête du contenu, là où était le
     *     titre de la page — DEVANT la sous-section affichée (ou le contenu de l'accueil), jamais
     *     dedans : un écran qui redessine son contenu ne l'efface pas.
     *
     * Ce qui reste flottant :
     *   - une modale ouverte ou Annoter en plein écran : la place serait dessous, cachée ;
     *   - le « Enregistré », discret et passager : dans la page, il ferait sauter le contenu
     *     à chaque enregistrement automatique (règle `.temoin-dans-le-flux` de styles.css).
     * Un témoin posé dans une page qu'on quitte se replace (ResizeObserver : sa page cachée,
     * sa taille tombe à zéro) ; il revient dans la page quand elle réapparaît.
     */
    const SEUIL_DANS_LE_FLUX = '(max-width: 779px)';
    const visible = (el) => !!el && el.getClientRects().length > 0;

    /** L'élément devant lequel le témoin se pose, ou null (il flotte). */
    function placeDansLaPage() {
        if (!window.matchMedia || !window.matchMedia(SEUIL_DANS_LE_FLUX).matches) return null;
        if (document.querySelector('.modal-overlay.actif')) return null;
        if (document.body.classList.contains('travaux-plein-ecran-actif')) return null;
        for (const place of document.querySelectorAll('[data-place-temoin]')) {
            if (visible(place.parentElement)) return place;
        }
        for (const page of document.querySelectorAll('.section .sous-section.active, #accueil-contenu')) {
            if (visible(page)) return page;
        }
        return null;
    }

    function placerLeTemoin() {
        const temoin = document.getElementById(ID);
        if (!temoin) return;
        const echecVisible = temoin.querySelector('.temoin-enregistrement-echec').classList.contains('visible');
        const place = echecVisible ? placeDansLaPage() : null;
        if (place) {
            if (temoin.nextSibling !== place) place.parentNode.insertBefore(temoin, place);
            temoin.classList.add('temoin-dans-le-flux');
        } else {
            temoin.classList.remove('temoin-dans-le-flux');
            if (temoin.parentNode !== document.body) document.body.appendChild(temoin);
        }
    }

    function surveillerLesPlaces(temoin) {
        if (typeof window.ResizeObserver !== 'function') return;
        // À l'image suivante : déplacer le témoin pendant sa propre notification change sa taille, et le navigateur lève
        // « ResizeObserver loop completed with undelivered notifications » (une erreur de page, inscrite au rapport de bug).
        let prevu = 0;
        const observateur = new ResizeObserver(() => { if (!prevu) prevu = window.requestAnimationFrame(() => { prevu = 0; placerLeTemoin(); }); });
        observateur.observe(temoin);
        document.querySelectorAll('[data-place-temoin]').forEach((place) => observateur.observe(place.parentElement));
        if (window.matchMedia) {
            const requete = window.matchMedia(SEUIL_DANS_LE_FLUX);
            if (requete.addEventListener) requete.addEventListener('change', placerLeTemoin);
        }
    }

    /** Dans la page, un échec hors de l'écran n'est pas vu : on l'amène, au plus près. */
    function amenerALaVue(temoin) {
        if (!temoin.classList.contains('temoin-dans-le-flux')) return;
        const r = temoin.getBoundingClientRect();
        if (r.top < 0 || r.bottom > window.innerHeight) temoin.scrollIntoView({ block: 'nearest' });
    }

    /**
     * #986 (5 oct. 2026) — sur l'iPad, le clavier à l'écran recouvre le bas de la page sans
     * la redimensionner : un élément `position: fixed; bottom` reste derrière lui. Seule la
     * zone VISIBLE (`visualViewport`) rétrécit. Le témoin remonte de la hauteur cachée.
     * Sur le Mac, cette hauteur est nulle : rien ne bouge. Un zoom au pincement (échelle
     * ≠ 1) n'est pas un clavier : rien ne bouge non plus.
     */
    function hauteurSousLeClavier() {
        const vv = window.visualViewport;
        if (!vv || Math.abs(vv.scale - 1) > 0.01) return 0;
        return Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
    }

    function placerAuDessusDuClavier() {
        const temoin = document.getElementById(ID);
        if (!temoin) return;
        temoin.style.setProperty('--temoin-hauteur-clavier', hauteurSousLeClavier() + 'px');
    }

    /**
     * Quand le témoin PARLE, la place se calcule à la prochaine image, pas tout de suite :
     * lire `innerHeight` force la mise en page, au moment même où l'écran qui vient
     * d'écrire (l'assistant d'une pratique, par exemple) est encore affiché. Mesuré au
     * verdict de 1.186.1 : sous file://, cette mise en page forcée faisait demander les
     * icônes masquées de l'assistant, refusées (CORS), juste avant sa fermeture.
     * Les événements du clavier, eux, placent tout de suite.
     */
    let imagePrevue = 0;
    function planifierPlacement() {
        if (imagePrevue || typeof window.requestAnimationFrame !== 'function') return;
        imagePrevue = window.requestAnimationFrame(() => { imagePrevue = 0; placerAuDessusDuClavier(); });
    }

    if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', placerAuDessusDuClavier);
        window.visualViewport.addEventListener('scroll', placerAuDessusDuClavier);
    }

    /**
     * FERMER LA NOTATION, POINT 6 (4 déc. 2026) — « ENREGISTRÉ » NE COUVRE PAS UN BOUTON. La règle est celle de #1240
     * (« il ne doit jamais couvrir un bouton »), tenue jusqu'ici pour le seul « Non enregistré ». Le « Enregistré »,
     * passager, flotte en bas à gauche : en vue simple, c'est exactement où se tient « Ouvrir le tableau » dès que
     * l'écran « Ta pratique de notation » dépasse la fenêtre (mesuré sous Chromium à 1180 × 700 : bouton de y = 609 à
     * 655, témoin de y = 652 à 684, mêmes x). Aucune place fixe n'est libre partout (en bas à droite, les boutons
     * « Régler » : essayé, refusé par le banc). Le témoin choisit donc sa place quand il parle : en bas à gauche, sa
     * place de toujours, sinon en bas à droite, sinon au centre — la première qui ne couvre ni bouton, ni lien, ni champ.
     * Si les trois en couvrent un, il reste à gauche, comme avant. Il ne capte toujours aucun pointeur.
     * Le « Non enregistré » ne bouge pas : sa place à gauche et dans la page est mesurée (27 sept., #1240).
     */
    const PLACES_DU_SUCCES = ['', 'temoin-a-droite', 'temoin-au-centre'];
    const CE_QUI_SE_TOUCHE = 'button, a[href], input, select, textarea, label, [role="button"], [data-action]';
    let suiviDePlace = 0;

    function _poserLaPlace(temoin, place) {
        PLACES_DU_SUCCES.forEach((classe) => { if (classe) temoin.classList.toggle(classe, classe === place); });
    }

    /** Le « Enregistré », à sa place actuelle, est-il posé sur quelque chose qui se touche ? Cinq points : ses coins et son centre. */
    function _succesCouvreUnBouton(temoin) {
        const succes = temoin.querySelector('.temoin-enregistrement-succes.visible');
        if (!succes || typeof document.elementFromPoint !== 'function') return false;
        const r = succes.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return false;
        const points = [[r.left + 2, r.top + 2], [r.right - 2, r.top + 2], [r.left + 2, r.bottom - 2], [r.right - 2, r.bottom - 2],
            [(r.left + r.right) / 2, (r.top + r.bottom) / 2]];
        // Le témoin ne capte aucun pointeur : `elementFromPoint` rend ce qu'il survole.
        return points.some(([x, y]) => { const dessous = document.elementFromPoint(x, y); return !!(dessous && dessous.closest && dessous.closest(CE_QUI_SE_TOUCHE)); });
    }

    /** Garde la place tenue tant qu'elle ne couvre rien (le témoin ne saute pas sans raison) ; sinon, la première place libre. */
    function choisirLaPlaceDuSucces() {
        const temoin = document.getElementById(ID);
        if (!temoin || !temoin.querySelector('.temoin-enregistrement-succes.visible')) return false;
        if (!_succesCouvreUnBouton(temoin)) return true;
        for (const place of PLACES_DU_SUCCES) {
            _poserLaPlace(temoin, place);
            if (!_succesCouvreUnBouton(temoin)) return true;
        }
        _poserLaPlace(temoin, '');
        return true;
    }

    /**
     * La place se choisit dès que le témoin parle, puis à chaque image tant qu'il est visible (deux secondes) : l'écran
     * qui vient d'écrire se redessine souvent après coup (en vue simple, le message « Reprise enregistrée. » pousse les
     * boutons vers le bas), et la page peut défiler sous lui.
     */
    function suivreLaPlaceDuSucces() {
        suiviDePlace += 1;
        const ceSuivi = suiviDePlace;
        const image = () => {
            if (ceSuivi !== suiviDePlace || !choisirLaPlaceDuSucces()) return;
            if (typeof requestAnimationFrame === 'function') requestAnimationFrame(image);
        };
        image();
    }

    /**
     * Lot F (D4) : une écriture réussie de l'usager rend le codex « pas à jour ». Le
     * témoin l'annonce par un événement ; `codex.js` l'écoute (un seul point d'accroche,
     * et ce module ne connaît pas le codex). Appelé par `enregistre`, et directement par
     * les gestes qui écrivent HORS du témoin commun (`signalerEcritureUsager`).
     */
    function annoncerEcriture(cle) {
        window.dispatchEvent(new CustomEvent('donnees-enregistrees', { detail: { cle: cle } }));
    }

    function enregistre(cle) {
        annoncerEcriture(cle);
        if (!document.body) return;
        const temoin = _noeud();
        planifierPlacement();
        if (cleEchec !== null && cle === cleEchec) fermerEchec();
        const succes = temoin.querySelector('.temoin-enregistrement-succes');
        if (succes.textContent !== 'Enregistré') succes.textContent = 'Enregistré';
        succes.classList.add('visible');
        suivreLaPlaceDuSucces();   // point 6 du 4 déc. 2026 : pas sur un bouton
        clearTimeout(minuterieEnregistre);
        minuterieEnregistre = setTimeout(() => succes.classList.remove('visible'), DUREE_ENREGISTRE_MS);
    }

    function nonEnregistre(raison, geste, cle, verdict) {
        if (!document.body) return;
        const temoin = _noeud();
        planifierPlacement();
        cleEchec = cle === undefined ? '' : cle;
        clearTimeout(minuterieEnregistre);
        temoin.querySelector('.temoin-enregistrement-succes').classList.remove('visible');
        suiviDePlace += 1;
        _poserLaPlace(temoin, '');   // le « Non enregistré » garde sa place mesurée, à gauche
        const echec = temoin.querySelector('.temoin-enregistrement-echec');
        const debut = verdict ? String(verdict) : 'Non enregistré';
        echec.querySelector('.temoin-enregistrement-echec-texte').textContent = geste
            ? debut + ' – ' + String(geste) + ' : ' + String(raison)
            : debut + ' : ' + String(raison);
        echec.classList.add('visible');
        placerLeTemoin();
        amenerALaVue(temoin);
    }

    function fermerEchec() {
        cleEchec = null;
        const temoin = document.getElementById(ID);
        if (!temoin) return;
        const echec = temoin.querySelector('.temoin-enregistrement-echec');
        echec.classList.remove('visible');
        echec.querySelector('.temoin-enregistrement-echec-texte').textContent = '';
        placerLeTemoin();
    }

    function fermerSi(cle) {
        if (cleEchec !== null && cle === cleEchec) fermerEchec();
    }

    function echecSur(cle) {
        return cleEchec !== null && cle === cleEchec;
    }

    window.temoinEnregistrement = { enregistre, nonEnregistre, fermer: fermerEchec, fermerSi, echecSur };

    /**
     * Lot F (relecture de Cowork, 29 sept.) : un geste de l'usager qui écrit en `db` DIRECT,
     * hors de `sauvegarderDonneesSelonMode` / `modifierEtAnnoncer` / `ecrireEtAnnoncer`,
     * le dit ici, après son écriture réussie. Le codex apprend qu'une donnée a changé ;
     * l'écran ne change pas (aucun « Enregistré » affiché : ce serait étendre D0, une
     * décision de Grégoire). Les écritures de la machine (démarrage, migration, recalcul)
     * ne l'appellent pas.
     */
    window.signalerEcritureUsager = function (cle) { annoncerEcriture(cle); };

    /**
     * Lot E1 (D3) — une raison écrite comme une phrase (« Le nom du critère est
     * obligatoire ») devient la fin de « Non enregistré : ‹raison› » : minuscule
     * initiale, point final.
     */
    window.raisonPourTemoin = function (raison) {
        const texte = String(raison || '').trim();
        if (!texte) return texte;
        const debut = texte.charAt(0).toLowerCase() + texte.slice(1);
        return /[.!?]$/.test(debut) ? debut : debut + '.';
    };
})();
