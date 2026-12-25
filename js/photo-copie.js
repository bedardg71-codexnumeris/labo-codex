/* ===============================
   MODULE: PHOTO-COPIE (« Photographier une production », 20 déc. 2026)

   Deux fenêtres, chacune avec un vrai bouton :
   - « Photographier une production » : depuis la ligne d'un·e élève dans la liste des évaluations,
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
        titrePhoto: 'Photographier une production',
        copieDe: (eleve, production) => 'Production ' + (/^[aeiouyàâäéèêëîïôöùûüh]/i.test(eleve) ? 'd\'' : 'de ') + eleve + ' pour « ' + production + ' »',
        consigne: 'Une photo par page. Tu pourras ensuite recadrer et redresser chaque page avant de confirmer l\'importation.',
        prendre: 'Prendre la photo',
        ajouterPage: 'Ajouter une page',
        terminer: 'Terminer',
        annuler: 'Annuler',
        compte: (n) => n + (n > 1 ? ' pages photographiées' : ' page photographiée'),
        pasUneImage: 'Ce fichier n\'est pas une image. Reprends la photo.',
        eleve: 'Étudiant·e',
        choisirEleve: '— Choisir —',
        production: 'Production',
        choisirUneProduction: '— Choisir —',
        choisirDAbord: 'Choisis d\'abord l\'étudiant·e et la production.',
        boutonPreparer: 'Photographier une production',
        titreEnvoi: 'Envoyer les productions reçues',
        preparation: (t, n) => 'Préparation des productions… ' + t + '/' + n,
        pretes: (n, production) => n + (n > 1 ? ' productions reçues pour « ' : ' production reçue pour « ') + production + (n > 1 ? ' » sont prêtes.' : ' » est prête.'),
        commentPartage: 'Envoie ce fichier vers ton autre appareil, puis dépose-le dans « Préparer » : Luciole y reconnaît chaque élève.',
        commentTelechargement: 'Ce navigateur ne peut pas partager un fichier. Télécharge-le, porte-le sur ton autre appareil, puis dépose-le dans « Préparer » : Luciole y reconnaît chaque élève.',
        anonymise: 'Le mode anonymisé est actif. Ce fichier porte quand même les vrais noms et les DA : sans eux, l\'autre appareil ne reconnaîtrait pas les élèves.',
        envoyer: 'Envoyer',
        telecharger: 'Télécharger',
        fermer: 'Fermer',
        aucune: (production) => 'Aucune production reçue pour « ' + production + ' ».',
        echecs: (n) => n + (n > 1 ? ' productions n\'ont pas pu être lues et ne sont pas dans le fichier.' : ' production n\'a pas pu être lue et n\'est pas dans le fichier.'),
        partageRate: 'Le partage n\'a pas abouti. Tu peux réessayer, ou télécharger le fichier.',
        telechargementLance: 'Téléchargement lancé. Le fichier se trouve dans tes Téléchargements.',
        preparationRatee: 'Les productions n\'ont pas pu être préparées. Rien n\'a été envoyé.',
        choisirProduction: 'Choisis une production : Luciole envoie ce que tes étudiant·es ont remis.'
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
            // Le menu « Production » du lot ne montre pas un choix fait fichier par fichier (#313), et la
            // confirmation de l'import le lit : sans ceci, des photos bien rattachées s'annonçaient « sans
            // production associée » (Grégoire, 20 déc. 2026). Quand toute la file est de cette production,
            // elle devient celle du lot. Une file mêlée garde son menu : chaque fichier garde la sienne.
            const file = window.travauxImport.obtenirFileDAttente ? window.travauxImport.obtenirFileDAttente() : [];
            const touteDeCetteProduction = file.length > 0 && file.every(f => f && f.productionId === productionId && !f.estReprise);
            if (touteDeCetteProduction && typeof window.travauxUI.associerProductionGlobale === 'function') {
                window.travauxUI.associerProductionGlobale(productionId);
                return;
            }
            if (typeof window.travauxUI.identifierAutoPipeline === 'function') window.travauxUI.identifierAutoPipeline();
            if (typeof window.travauxUI.rafraichirPipelineUI === 'function') window.travauxUI.rafraichirPipelineUI();
        }
    }

    /** Un menu de la fenêtre : son étiquette, une première option vide, puis les choix. */
    function creerMenu(etiquette, choixVide, choix, valeur) {
        const groupe = creer('div', 'groupe-form');
        const label = creer('label', '', etiquette);
        const select = creer('select', 'controle-form');
        select.id = 'photo-copie-' + etiquette.toLowerCase().replace(/[^a-z]/g, '');
        label.setAttribute('for', select.id);
        [{ valeur: '', texte: choixVide }].concat(choix).forEach(function (c) {
            const option = creer('option', '', c.texte);
            option.value = c.valeur;
            select.appendChild(option);
        });
        select.value = choix.some(c => c.valeur === valeur) ? valeur : '';
        groupe.appendChild(label);
        groupe.appendChild(select);
        return { groupe: groupe, select: select };
    }

    /**
     * Sans ligne (bouton de « Préparer », 20 déc. 2026, demande de Grégoire) : la fenêtre demande
     * l'élève et la production. La production choisie pour le lot dans l'Inspecteur est proposée.
     * @returns {{da: Function, productionId: Function, figer: Function}}
     */
    function poserLesChoix(section) {
        const eleves = ((typeof window.obtenirEtudiantsCoursActif === 'function' ? window.obtenirEtudiantsCoursActif() : null)
            || obtenirDonneesSelonMode('groupeEtudiants') || []).filter(e => e && e.da)
            .map(e => ({ valeur: String(e.da), texte: [e.nom, e.prenom].filter(Boolean).join(', ') || String(e.da) }))
            .sort((a, b) => a.texte.localeCompare(b.texte, 'fr'));
        const productions = (obtenirDonneesSelonMode('productions') || []).filter(p => p && p.id)
            .map(p => ({ valeur: String(p.id), texte: p.titre || p.nom || String(p.id) }));
        const duLot = document.getElementById('pipeline-select-production');
        const menuEleve = creerMenu(MOTS.eleve, MOTS.choisirEleve, eleves, '');
        const menuProduction = creerMenu(MOTS.production, MOTS.choisirUneProduction, productions, duLot ? duLot.value : '');
        section.appendChild(menuEleve.groupe);
        section.appendChild(menuProduction.groupe);
        return {
            da: () => menuEleve.select.value,
            productionId: () => menuProduction.select.value,
            // Dès la première photo, la copie est celle de cet élève : les menus ne bougent plus.
            figer: () => { menuEleve.select.disabled = true; menuProduction.select.disabled = true; },
            focus: () => menuEleve.select.focus()
        };
    }

    /**
     * La fenêtre de prise de vue. Avec `da` et `productionId` : « Photographier » du menu Actions,
     * pour une ligne de la liste des évaluations. Sans eux : le bouton de « Préparer », et la
     * fenêtre demande l'élève et la production.
     * @param {string} [da]
     * @param {string} [productionId]
     */
    function ouvrir(da, productionId) {
        if (!window.travauxImport) return;
        // #1140 : trimestre clos, refusé avant l'appareil photo (l'import le refuserait à la fin).
        if (window.refuserSiTrimestreClos && window.refuserSiTrimestreClos(cle('fichiersTravaux'), 'Photographier une production')) return;

        window.MesureUsage?.fenetreOuverte('photographier-une-production');
        const photos = [];
        const focusPrecedent = document.activeElement;
        const f = construireFenetre(MOTS.titrePhoto);
        const titreDe = (id) => {
            const production = (obtenirDonneesSelonMode('productions') || []).find(p => p && p.id === id);
            return production ? (production.titre || production.nom || '') : '';
        };
        let choix = null;
        if (da && productionId) f.section.appendChild(creer('p', '', MOTS.copieDe(identiteEleve(da).libelle, titreDe(productionId))));
        else choix = poserLesChoix(f.section);
        const cible = () => (choix ? { da: choix.da(), productionId: choix.productionId() } : { da: da, productionId: productionId });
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
            if (choix) choix.figer();
            etat.textContent = MOTS.compte(photos.length);
            btnPhoto.textContent = MOTS.ajouterPage;
            btnPhoto.className = 'btn btn-neutre';
            btnTerminer.style.display = '';
            btnTerminer.focus();
        });
        // Le clic du bouton est le toucher frais : `input.click()` part dans le même geste.
        btnPhoto.addEventListener('click', function () {
            const c = cible();
            if (!c.da || !c.productionId) { etat.textContent = MOTS.choisirDAbord; return; }
            input.click();
        });
        btnAnnuler.addEventListener('click', fermer);
        btnTerminer.addEventListener('click', function () {
            const c = cible();
            const fichiers = nommerLesPhotos(photos, {
                nom: identiteEleve(c.da).nomReel, da: c.da, titreProduction: titreDe(c.productionId), date: new Date()
            }, window.travauxImport.ecrireNomFichierLea);
            fermer();
            remettreALImport(fichiers, c.da, c.productionId);
        });

        document.addEventListener('keydown', surTouche, true);
        document.body.appendChild(f.overlay);
        if (choix) choix.focus(); else btnPhoto.focus();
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

        window.MesureUsage?.fenetreOuverte('envoyer-les-productions');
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
            : (envoi.echecs.length ? MOTS.echecs(envoi.echecs.length) : MOTS.aucune(titreProduction));
    }

    window.PhotoCopie = {
        ouvrir: ouvrir,
        envoyer: envoyer,
        nommerLesPhotos: nommerLesPhotos,
        MOTS: MOTS
    };
})();
