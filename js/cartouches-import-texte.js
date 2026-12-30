/* ===============================
   MODULE : IMPORTER UNE CARTOUCHE DEPUIS UN FICHIER TEXTE (22 déc. 2026)

   Depuis la bibliothèque des cartouches, un fichier .md ou .txt crée une cartouche sans qu'il faille en
   ouvrir une vide d'abord (demande de Grégoire, 21 déc. 2026). Le fichier porte le nom, les critères et
   les commentaires, jamais la grille ni l'échelle : la fenêtre les demande, puis dit ce qu'elle a reconnu.
   Rien n'est écrit avant « Créer la cartouche ».

   La lecture du fichier est celle de l'import dans une cartouche ouverte (`lireCommentairesTexte`,
   cartouches.js). La cartouche est rangée dans le trimestre actif, sous sa grille.

   Contenu de fichier : posé par `textContent` et `value` seulement, jamais par innerHTML.
   =============================== */
(function () {
    'use strict';

    const ID_FENETRE = 'modalImportCartoucheTexte';
    const TAILLE_MAX = 1024 * 1024;   // 1 Mo : une cartouche en texte pèse quelques kilooctets

    /** Un fichier texte de cartouche, d'après son extension. */
    function estFichierTexte(fichier) {
        return !!fichier && /\.(md|txt|text)$/i.test(fichier.name || '');
    }

    /** Le nom proposé : le premier titre « # … » du fichier, sinon le nom du fichier sans extension. */
    function nomPropose(texte, nomFichier) {
        const titre = String(texte).match(/^#[ \t]+(.+)$/m);
        return (titre ? titre[1] : String(nomFichier || '').replace(/\.[^.]+$/, '')).trim();
    }

    const pluriel = (n, un, plusieurs) => n + ' ' + (n > 1 ? plusieurs : un);
    const enumerer = (noms) => noms.map(n => '« ' + n + ' »').join(', ');

    /** Les cases de la matrice que le fichier laisse vides : critères entiers, niveaux entiers, puis le reste. */
    function ecartsDeCouverture(lu, criteres, niveaux) {
        const vide = (c, n) => !((c.id + '_' + n.code) in lu.commentaires);
        const criteresVides = criteres.filter(c => niveaux.every(n => vide(c, n)));
        const niveauxVides = niveaux.filter(n => criteres.every(c => vide(c, n)));
        const autres = criteres.filter(c => !criteresVides.includes(c)).flatMap(c =>
            niveaux.filter(n => !niveauxVides.includes(n) && vide(c, n)).map(n => c.nom + ' (' + n.code + ')'));
        const ecarts = [];
        if (criteresVides.length) ecarts.push('Critères de la grille sans aucun commentaire : ' + enumerer(criteresVides.map(c => c.nom)) + '.');
        if (niveauxVides.length) ecarts.push('Niveaux de l\'échelle sans aucun commentaire : ' + enumerer(niveauxVides.map(n => n.code)) + '.');
        if (autres.length) ecarts.push('Commentaires absents du fichier : ' + enumerer(autres) + '.');
        return ecarts;
    }

    /**
     * Confronte le fichier à la grille et à l'échelle choisies. Fonction pure.
     * @returns {{lu: Object, resume: string, ecarts: string[]}}
     */
    function analyser(texte, grille, echelle) {
        const criteres = (grille.criteres || []).filter(Boolean);
        const niveaux = (echelle.niveaux || []).filter(Boolean);
        const lu = window.lireCommentairesTexte(texte, criteres, niveaux);
        if (lu.nbLus === 0) {
            return { lu, resume: 'Aucun commentaire lu dans ce fichier.', ecarts: ['Chaque commentaire doit commencer par « **Nom du critère (code du niveau)** : ».'] };
        }
        const ecarts = [];
        if (lu.criteresIntrouvables.length) ecarts.push('Critères du fichier absents de la grille : ' + enumerer(lu.criteresIntrouvables) + '.');
        if (lu.niveauxInconnus.length) ecarts.push('Niveaux du fichier absents de l\'échelle : ' + enumerer(lu.niveauxInconnus) + '.');
        lu.rapprochements.forEach(r => ecarts.push('« ' + r.lu + ' » sera rangé sous le critère « ' + r.critere + ' ».'));
        if (lu.repetes.length) ecarts.push('Écrits plus d\'une fois (le dernier est gardé) : ' + enumerer(lu.repetes) + '.');
        return {
            lu,
            resume: pluriel(lu.nbReconnus, 'commentaire reconnu', 'commentaires reconnus') + ' sur ' + lu.nbLus + '.',
            ecarts: lu.nbReconnus ? ecarts.concat(ecartsDeCouverture(lu, criteres, niveaux)) : ecarts
        };
    }

    // ------------------------------------------------------------------ La fenêtre

    function el(balise, classe, texte) {
        const noeud = document.createElement(balise);
        if (classe) noeud.className = classe;
        if (texte) noeud.textContent = texte;
        return noeud;
    }

    function champ(parent, id, libelle, controle) {
        const groupe = el('div', 'groupe-form');
        const etiquette = el('label', '', libelle);
        etiquette.htmlFor = id;
        controle.id = id;
        controle.className = 'controle-form import-texte-champ';
        groupe.append(etiquette, controle);
        parent.appendChild(groupe);
        return controle;
    }

    /** Un menu de modèles ; quand il n'y en a qu'un, il est déjà choisi. */
    function menu(invite, modeles, detail) {
        const select = el('select');
        select.appendChild(new Option(invite, ''));
        modeles.forEach(m => select.appendChild(new Option(m.nom + ' (' + detail(m) + ')', m.id)));
        if (modeles.length === 1) select.value = modeles[0].id;
        return select;
    }

    function montrerBilan(zone, bilan) {
        zone.replaceChildren();
        zone.classList.toggle('import-texte-bilan--ecart', !!bilan && bilan.ecarts.length > 0);
        if (!bilan) {
            zone.appendChild(el('p', '', 'Choisis la grille et l\'échelle : Luciole vérifiera que les critères et les niveaux concordent.'));
            return;
        }
        zone.appendChild(el('p', '', bilan.resume));
        if (!bilan.ecarts.length) return;
        const liste = el('ul');
        bilan.ecarts.forEach(e => liste.appendChild(el('li', '', e)));
        zone.appendChild(liste);
    }

    /** Ouvre la fenêtre. Rend `{ nom, grille, echelle, lu }`, ou `null` si on annule. */
    function demander(texte, nomFichier, grilles, echelles) {
        window.MesureUsage?.fenetreOuverte('importer-une-cartouche');
        return new Promise(resolve => {
            const overlay = el('div', 'modal-overlay modal-overlay--partage actif');
            overlay.id = ID_FENETRE;
            const carte = el('div', 'modal-contenu modal-compact');
            carte.setAttribute('role', 'dialog');
            carte.setAttribute('aria-modal', 'true');
            carte.setAttribute('aria-labelledby', 'titreImportCartoucheTexte');
            const titre = el('h2', 'modal-titre', 'Créer une cartouche à partir d\'un fichier');
            titre.id = 'titreImportCartoucheTexte';
            carte.append(titre, el('p', '', 'Fichier : ' + nomFichier));

            const nom = champ(carte, 'importTexteNom', 'Nom de la cartouche', el('input'));
            nom.type = 'text';
            nom.value = nomPropose(texte, nomFichier);
            const selGrille = champ(carte, 'importTexteGrille', 'Grille de critères',
                menu('-- Grille --', grilles, g => (g.criteres || []).length + ' crit.'));
            const selEchelle = champ(carte, 'importTexteEchelle', 'Échelle de performance',
                menu('-- Échelle --', echelles, e => (e.niveaux || []).length + ' niv.'));

            const zone = el('div', 'import-texte-bilan');
            zone.setAttribute('role', 'status');
            carte.appendChild(zone);

            const actions = el('div', 'modal-actions');
            const annuler = el('button', 'btn btn-annuler', 'Annuler');
            const creer = el('button', 'btn btn-confirmer');
            annuler.type = creer.type = 'button';
            actions.append(annuler, creer);
            carte.appendChild(actions);
            overlay.appendChild(carte);

            const choix = () => ({
                grille: grilles.find(g => g.id === selGrille.value),
                echelle: echelles.find(e => e.id === selEchelle.value)
            });
            let bilan = null;
            const boutons = () => {
                creer.textContent = bilan && bilan.ecarts.length ? 'Créer quand même' : 'Créer la cartouche';
                creer.disabled = !bilan || bilan.lu.nbReconnus === 0 || !nom.value.trim();
            };
            const actualiser = () => {
                const { grille, echelle } = choix();
                bilan = grille && echelle ? analyser(texte, grille, echelle) : null;
                montrerBilan(zone, bilan);
                boutons();
            };
            const conclure = (resultat) => {
                document.removeEventListener('keydown', surClavier);
                overlay.remove();
                resolve(resultat);
            };
            const surClavier = (e) => { if (e.key === 'Escape') conclure(null); };

            selGrille.addEventListener('change', actualiser);
            selEchelle.addEventListener('change', actualiser);
            nom.addEventListener('input', boutons);
            annuler.addEventListener('click', () => conclure(null));
            creer.addEventListener('click', () => conclure({ nom: nom.value.trim(), ...choix(), lu: bilan.lu }));
            document.addEventListener('keydown', surClavier);

            document.body.appendChild(overlay);
            actualiser();
            selGrille.focus();
        });
    }

    // ------------------------------------------------------------------ L'écriture

    /** La cartouche neuve, telle que l'éditeur l'aurait créée. */
    function forger(choix, nom) {
        const maintenant = new Date().toISOString();
        return {
            id: genererIdUnique('CART_'),
            nom,
            description: '',
            grilleId: choix.grille.id,
            echelleId: choix.echelle.id,
            contexte: '',
            contexteSpecifique: '',
            criteres: (choix.grille.criteres || []).filter(Boolean).map(c => ({ id: c.id, nom: c.nom })),
            niveaux: (choix.echelle.niveaux || []).filter(Boolean).map(n => ({ code: n.code, nom: n.nom })),
            commentaires: choix.lu.commentaires,
            verrouille: false,
            dansBibliotheque: true,
            metadata_cc: { date_creation: maintenant.split('T')[0], auteur_original: obtenirIdentiteCCUtilisateur(), contributeurs: [] },
            dateModification: maintenant
        };
    }

    /** Écrit la cartouche sous sa grille ; la question du doublon est celle de l'éditeur. Rend la cartouche, ou `null`. */
    async function enregistrer(choix) {
        const cleListe = cle('cartouches_' + choix.grille.id);
        const existantes = await db.get(cleListe) || [];
        const doublon = await verifierEtGererDoublon('cartouche', choix.nom, existantes, null, {
            porteursHomonymes: (homonymes) => compterPorteursHomonymesCartouche(homonymes)
        });
        if (doublon === null) return null;
        const ecraser = !!doublon && doublon.action === 'ecraser';
        const cartouche = forger(choix, doublon && doublon.action === 'renommer' ? doublon.nouveauNom : choix.nom);

        const ecrite = await modifierEtAnnoncer(cleListe, (lues) => {
            const liste = (lues || []).filter(c => !ecraser || c.nom !== cartouche.nom);
            liste.push(cartouche); // security-ok: collection relue en stockage, plus une cartouche forgée ici ; le texte du fichier n'est jamais posé en HTML sans échappement
            return liste;
        }, [], { geste: 'Créer la cartouche' });
        return ecrite === undefined ? null : cartouche;
    }

    // ------------------------------------------------------------------ L'entrée

    async function lireTexte(fichier) {
        if (fichier.size > TAILLE_MAX) throw new Error('Ce fichier est trop volumineux pour une cartouche en texte (1 Mo au plus).');
        const texte = await fichier.text();
        if (texte.includes('\u0000')) throw new Error('Ce fichier n\'est pas un fichier texte.');
        if (!texte.trim()) throw new Error('Le fichier est vide.');
        return texte;
    }

    /** Lit le fichier, demande la grille et l'échelle, crée la cartouche. Rend la cartouche, ou `null`. */
    async function importerFichier(fichier) {
        try {
            const texte = await lireTexte(fichier);
            const utilisables = (liste, partie) => (liste || []).filter(m => estDansSelection(m) && (m[partie] || []).length > 0);
            const grilles = utilisables(await db.get(cle('grillesTemplates')), 'criteres');
            const echelles = utilisables(await db.get(cle('echellesTemplates')), 'niveaux');
            if (!grilles.length || !echelles.length) {
                alert('Il faut au moins une grille et une échelle dans ce trimestre pour créer une cartouche. Ajoute-les, puis importe le fichier de nouveau.');
                return null;
            }
            const choix = await demander(texte, fichier.name, grilles, echelles);
            if (!choix) return null;
            const cartouche = await enregistrer(choix);
            if (!cartouche) return null;

            notifications.succes('Cartouche « ' + cartouche.nom + ' » créée',
                pluriel(choix.lu.nbReconnus, 'commentaire importé', 'commentaires importés') + '. Tu la trouveras dans « Dans ce trimestre ».');
            await afficherBanqueCartouches();
            if (document.getElementById('modalBibliothequeCartouches')) await afficherBibliothequeCartouches();
            return cartouche;
        } catch (erreur) {
            console.error('Import d\'une cartouche en texte :', erreur);
            alert('La cartouche n\'a pas été créée. ' + erreur.message);
            return null;
        }
    }

    window.cartoucheImportTexte = { estFichierTexte, nomPropose, analyser, importerFichier, forger, lireTexte };
})();
