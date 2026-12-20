/* ===============================
   MODULE: PHOTO-COPIE (« Photographier une copie », 20 déc. 2026)

   Deux fenêtres, chacune avec un vrai bouton :
   - « Photographier une copie » : depuis la ligne d'un·e élève dans la liste des évaluations,
     prendre une photo par page, puis remettre les photos au module d'importation, élève et
     production préremplis. Rien n'est enregistré ici : la préparation et la confirmation
     restent celles de l'import.
   - « Envoyer les copies » : depuis « Exporter des travaux », ouvrir la feuille de partage du
     système avec le ZIP des copies d'une production ; téléchargement là où le navigateur ne
     partage pas de fichier. Aucun moyen de transfert n'est nommé.

   POURQUOI UNE FENÊTRE : le menu « Actions » est un <select>. WebKit n'ouvre ni l'appareil
   photo ni la feuille de partage hors d'un toucher frais (js/codex.js, lot J0 bis, #988), et
   l'événement `change` d'un <select> n'en est pas un sûr. Le bouton de la fenêtre en donne un,
   et il sert de toute façon au geste « Ajouter une page » (Safari rend une photo par
   ouverture de l'appareil).

   DEPENDANCES (lues à l'appel) : travaux-import.js, travaux-archivage.js, travaux-ui.js,
   fichier-sortant.js, modes.js (obtenirDonneesSelonMode, estModeAnonymisation), db.js, trimestres.js.

   Sécurité : construction par createElement + textContent, aucun handler inline.
   =============================== */

(function () {
    'use strict';

    /* ---------- Textes (P1 à P17 du rapport, à valider par Grégoire) ---------- */
    const MOTS = {
        titrePhoto: 'Photographier une copie',
        copieDe: (eleve, production) => 'Copie de ' + eleve + ', ' + production,
        consigne: 'Une photo par page. Tu pourras ensuite recadrer et redresser chaque page avant de confirmer l\'importation.',
        prendre: 'Prendre la photo',
        ajouterPage: 'Ajouter une page',
        terminer: 'Terminer',
        annuler: 'Annuler',
        compte: (n) => n + (n > 1 ? ' pages photographiées' : ' page photographiée'),
        pasUneImage: 'Ce fichier n\'est pas une image. Reprends la photo.',
        titreEnvoi: 'Envoyer les copies',
        preparation: (t, n) => 'Préparation des copies… ' + t + '/' + n,
        pretes: (n, production) => n + (n > 1 ? ' copies de « ' : ' copie de « ') + production + (n > 1 ? ' » sont prêtes.' : ' » est prête.'),
        commentPartage: 'Envoie ce fichier vers ton autre appareil, puis dépose-le dans « Préparer » : Luciole y reconnaît chaque élève.',
        commentTelechargement: 'Ce navigateur ne peut pas partager un fichier. Télécharge-le, porte-le sur ton autre appareil, puis dépose-le dans « Préparer » : Luciole y reconnaît chaque élève.',
        anonymise: 'Le mode anonymisé est actif. Ce fichier porte quand même les vrais noms et les DA : sans eux, l\'autre appareil ne reconnaîtrait pas les élèves.',
        envoyer: 'Envoyer',
        telecharger: 'Télécharger',
        fermer: 'Fermer',
        aucune: 'Aucune copie à envoyer pour cette production.',
        echecs: (n) => n + (n > 1 ? ' copies n\'ont pas pu être lues et ne sont pas dans le fichier.' : ' copie n\'a pas pu être lue et n\'est pas dans le fichier.'),
        partageRate: 'Le partage n\'a pas abouti. Tu peux réessayer, ou télécharger le fichier.',
        telechargementLance: 'Téléchargement lancé. Le fichier se trouve dans tes Téléchargements.',
        preparationRatee: 'Les copies n\'ont pas pu être préparées. Rien n\'a été envoyé.',
        choisirProduction: 'Choisis une production pour envoyer ses copies.'
    };

    function creer(tag, classe, texte) {
        const el = document.createElement(tag);
        if (classe) el.className = classe;
        if (texte != null) el.textContent = texte;
        return el;
    }

    function rendreFocus(element) {
        if (element && typeof element.focus === 'function') {
            try { element.focus(); } catch (e) { /* élément détaché */ }
        }
    }

    /** Le squelette des modales du design system (cf. ui-dialogues.js). */
    function construireFenetre(titre) {
        const overlay = creer('div', 'modal-overlay actif');
        overlay.id = 'overlay-photo-copie';
        overlay.setAttribute('role', 'presentation');
        const modal = creer('div', 'modal-contenu modal-compact');
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.setAttribute('aria-labelledby', 'photo-copie-titre');
        const h = creer('h3', 'modal-titre', titre);
        h.id = 'photo-copie-titre';
        const section = creer('div', 'modal-section');
        const actions = creer('div', 'modal-actions');
        modal.appendChild(h);
        modal.appendChild(section);
        modal.appendChild(actions);
        overlay.appendChild(modal);
        return { overlay, section, actions };
    }

    /** L'élève tel que l'écran le nomme (anonymisé si le mode l'est) et son vrai nom de famille, pour le fichier. */
    function identiteEleve(da) {
        const aLEcran = (obtenirDonneesSelonMode('groupeEtudiants') || []).find(e => e && e.da === da);
        const reel = estAnonymise()
            ? ((db.getSync(cle('groupeEtudiants'), []) || []).find(e => e && e.da === da))
            : aLEcran;
        const libelle = aLEcran ? [aLEcran.prenom, aLEcran.nom].filter(Boolean).join(' ') : '';
        return { libelle: libelle || da, nomReel: reel ? (reel.nom || '') : '' };
    }

    /**
     * Les photos d'une prise, nommées au format de Léa : une page par photo, dans l'ordre,
     * toutes à l'heure de la prise. Fonction pure (tests/unit/photographier-une-copie.test.js).
     * @param {Array<File|Blob>} photos
     * @param {{nom: string, da: string, titreProduction: string, date: Date}} cible
     * @param {Function} ecrireNom - `travauxImport.ecrireNomFichierLea`
     * @returns {File[]}
     */
    function nommerLesPhotos(photos, cible, ecrireNom) {
        return photos.map(function (photo, i) {
            const type = photo.type || 'image/jpeg';
            const nom = ecrireNom({
                nom: cible.nom, da: cible.da, titreProduction: cible.titreProduction,
                page: i + 1, date: cible.date, typeMIME: type
            });
            return new File([photo], nom, { type: type, lastModified: cible.date.getTime() });
        });
    }

    /** Les photos partent à l'import : la file, puis la page « Préparer » (le chemin d'un dépôt fait à la main). */
    function remettreALImport(fichiers, da, productionId) {
        window.travauxImport.ajouterPhotosDeCopie(fichiers, { da: da, productionId: productionId });
        if (typeof afficherSection === 'function') afficherSection('evaluations');
        if (typeof afficherSousSection === 'function') afficherSousSection('evaluations-importer');
        if (window.travauxUI) {
            if (typeof window.travauxUI.identifierAutoPipeline === 'function') window.travauxUI.identifierAutoPipeline();
            if (typeof window.travauxUI.rafraichirPipelineUI === 'function') window.travauxUI.rafraichirPipelineUI();
        }
    }

    /**
     * « Photographier » du menu Actions : ouvre la fenêtre de prise de vue pour une ligne.
     * @param {string} da
     * @param {string} productionId
     */
    function ouvrir(da, productionId) {
        if (!window.travauxImport || !da || !productionId) return;
        // #1140 : trimestre clos, refusé avant l'appareil photo (l'import le refuserait à la fin).
        if (window.refuserSiTrimestreClos && window.refuserSiTrimestreClos(cle('fichiersTravaux'), 'Photographier une copie')) return;

        const production = (obtenirDonneesSelonMode('productions') || []).find(p => p && p.id === productionId);
        const titreProduction = production ? (production.titre || production.nom || '') : '';
        const eleve = identiteEleve(da);
        const photos = [];
        const focusPrecedent = document.activeElement;

        const f = construireFenetre(MOTS.titrePhoto);
        f.section.appendChild(creer('p', '', MOTS.copieDe(eleve.libelle, titreProduction)));
        f.section.appendChild(creer('p', 'texte-muted', MOTS.consigne));
        const etat = creer('p', '');
        etat.setAttribute('aria-live', 'polite');
        f.section.appendChild(etat);

        // Dans le DOM pour que Safari déclenche `change` ; `capture` ouvre l'appareil photo
        // arrière sur une tablette ou un téléphone, et un ordinateur montre son sélecteur de fichier.
        const input = creer('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.setAttribute('capture', 'environment');
        input.style.position = 'absolute';
        input.style.opacity = '0';
        input.style.pointerEvents = 'none';
        f.section.appendChild(input);

        const btnAnnuler = creer('button', 'btn btn-neutre', MOTS.annuler);
        const btnPhoto = creer('button', 'btn btn-principal', MOTS.prendre);
        const btnTerminer = creer('button', 'btn btn-principal', MOTS.terminer);
        btnTerminer.style.display = 'none';
        f.actions.appendChild(btnAnnuler);
        f.actions.appendChild(btnPhoto);
        f.actions.appendChild(btnTerminer);

        function fermer() {
            document.removeEventListener('keydown', surTouche, true);
            f.overlay.remove();
            rendreFocus(focusPrecedent);
        }
        // Échap ne ferme que tant qu'aucune photo n'est prise : après, seul « Annuler » les jette.
        function surTouche(e) {
            if (e.key === 'Escape' && photos.length === 0) { e.preventDefault(); fermer(); }
        }

        input.addEventListener('change', function () {
            const photo = input.files && input.files[0];
            input.value = '';
            if (!photo) return;
            if (photo.type && photo.type.indexOf('image/') !== 0) { etat.textContent = MOTS.pasUneImage; return; }
            photos.push(photo);
            etat.textContent = MOTS.compte(photos.length);
            btnPhoto.textContent = MOTS.ajouterPage;
            btnPhoto.className = 'btn btn-neutre';
            btnTerminer.style.display = '';
            btnTerminer.focus();
        });
        // Le clic du bouton est le toucher frais : `input.click()` part dans le même geste.
        btnPhoto.addEventListener('click', function () { input.click(); });
        btnAnnuler.addEventListener('click', fermer);
        btnTerminer.addEventListener('click', function () {
            const fichiers = nommerLesPhotos(photos, {
                nom: eleve.nomReel, da: da, titreProduction: titreProduction, date: new Date()
            }, window.travauxImport.ecrireNomFichierLea);
            fermer();
            remettreALImport(fichiers, da, productionId);
        });

        document.addEventListener('keydown', surTouche, true);
        document.body.appendChild(f.overlay);
        btnPhoto.focus();
    }

    /** Le navigateur partage-t-il ce fichier par la feuille du système ? */
    function peutPartager(fichier) {
        if (!navigator.share || !navigator.canShare) return false;
        try { return navigator.canShare({ files: [fichier] }) === true; } catch (e) { return false; }
    }

    function estAnonymise() {
        return typeof window.estModeAnonymisation === 'function' && window.estModeAnonymisation() === true;
    }

    /**
     * Le ZIP est prêt : ce que la fenêtre dit, et le vrai bouton (le toucher frais que la feuille
     * de partage exige après une préparation longue). Le téléchargement est le seul bouton là où
     * le navigateur ne partage pas de fichier ; ailleurs, il n'apparaît qu'après un partage qui
     * n'aboutit pas.
     */
    function offrirLEnvoi(f, etat, envoi, titreProduction, fermer) {
        const fichier = new File([envoi.blob], envoi.nom, { type: 'application/zip' });
        const partage = peutPartager(fichier);
        etat.textContent = MOTS.pretes(envoi.nbCopies, titreProduction);
        f.section.appendChild(creer('p', 'texte-muted', partage ? MOTS.commentPartage : MOTS.commentTelechargement));
        if (envoi.echecs.length) f.section.appendChild(creer('p', '', MOTS.echecs(envoi.echecs.length)));
        if (estAnonymise()) f.section.appendChild(creer('p', '', MOTS.anonymise));
        const suite = creer('p', '');
        suite.setAttribute('aria-live', 'polite');
        f.section.appendChild(suite);

        const btnTelecharger = creer('button', partage ? 'btn btn-neutre' : 'btn btn-principal', MOTS.telecharger);
        btnTelecharger.addEventListener('click', function () {
            window.FichierSortant.telecharger(envoi.blob, envoi.nom);
            suite.textContent = MOTS.telechargementLance;
        });
        f.actions.appendChild(btnTelecharger);
        if (!partage) { btnTelecharger.focus(); return; }

        btnTelecharger.style.display = 'none';
        const btnEnvoyer = creer('button', 'btn btn-principal', MOTS.envoyer);
        f.actions.appendChild(btnEnvoyer);
        btnEnvoyer.addEventListener('click', function () {
            // `files` SEUL (1er déc. 2026, js/codex.js) : un titre devient un second fichier sur iPadOS.
            // Rien d'asynchrone entre le toucher et l'appel.
            navigator.share({ files: [fichier] }).then(fermer, function (e) {
                console.warn('[Photo-Copie] Partage : ' + (e && e.name));
                suite.textContent = MOTS.partageRate;
                btnTelecharger.style.display = '';
            });
        });
        btnEnvoyer.focus();
    }

    /**
     * « Envoyer » de la carte « Exporter des travaux » : prépare le ZIP des copies dans une
     * fenêtre, puis y offre l'envoi.
     * @param {{productionId: string, da: (string|null)}} options
     */
    async function envoyer(options) {
        if (!options || !options.productionId) {
            const ligne = document.getElementById('travaux-texte-progression');
            if (ligne) ligne.textContent = MOTS.choisirProduction;
            return;
        }
        const production = (obtenirDonneesSelonMode('productions') || []).find(p => p && p.id === options.productionId);
        const titreProduction = production ? (production.titre || production.nom || '') : '';
        const focusPrecedent = document.activeElement;

        const f = construireFenetre(MOTS.titreEnvoi);
        const etat = creer('p', '', MOTS.preparation(0, 0));
        etat.setAttribute('aria-live', 'polite');
        f.section.appendChild(etat);
        const btnFermer = creer('button', 'btn btn-neutre', MOTS.annuler);
        f.actions.appendChild(btnFermer);
        let ferme = false;
        function fermer() {
            ferme = true;
            f.overlay.remove();
            rendreFocus(focusPrecedent);
        }
        btnFermer.addEventListener('click', fermer);
        document.body.appendChild(f.overlay);
        btnFermer.focus();

        let envoi;
        try {
            envoi = await window.travauxArchivage.preparerEnvoiCopies(options, function (t, n) {
                etat.textContent = MOTS.preparation(t, n);
            });
        } catch (e) {
            console.error('[Photo-Copie] Préparation de l\'envoi :', e);
            envoi = { blob: null, echecs: [], rate: true };
        }
        if (ferme) return;
        btnFermer.textContent = MOTS.fermer;
        if (envoi.blob) { offrirLEnvoi(f, etat, envoi, titreProduction, fermer); return; }
        etat.textContent = envoi.rate ? MOTS.preparationRatee
            : (envoi.echecs.length ? MOTS.echecs(envoi.echecs.length) : MOTS.aucune);
    }

    window.PhotoCopie = {
        ouvrir: ouvrir,
        envoyer: envoyer,
        nommerLesPhotos: nommerLesPhotos,
        MOTS: MOTS
    };
})();
