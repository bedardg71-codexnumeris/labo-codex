/* ===============================
   MODULE DEMARCHE-RECEVOIR : « Recevoir les productions », une démarche (étape par étape) de l'accueil
   Date : 30 décembre 2026 (lots de la 1.317 ; cadrage `demarche-grille/CADRAGE-2026-12-30-demarches-et-parcours.md`)

   Quatre étapes : déposer les fichiers, vérifier et classer, évaluer, rendre les rétroactions (1.320, tri des parcours :
   l'étape reprise du parcours « Recevoir les productions, rendre tes rétroactions », qui quitte la liste). L'avancement se
   LIT dans la file d'importation, les fichiers rangés et les évaluations du groupe actif ; l'export, qui ne laisse aucune
   trace ailleurs, se note dans le repère (`rendues`). La file, l'importation (doublons, reprises, assemblage des pages) et
   l'évaluation restent celles de l'application (`travauxImport`, `travauxUI`, `evaluerProduction`) : cette démarche n'écrit
   ni fichier ni évaluation elle-même.

   DONNÉE : `<trimestre>_receptionEnChantier`, { version: 1, productionId, sansFichier, rendues }. Seul écrivain : ce module.
   `sansFichier` : rien à importer (un exposé, un geste, un stage), on évalue directement. `rendues` (1.320, champ additif :
   absent, il vaut non) : l'export des rétroactions de cette production a été téléchargé depuis cette démarche.

   Sécurité : toute valeur interpolée passe par `esc` (`echapperHtml`) ; aucun gestionnaire en ligne.
   =============================== */
(function () {
    'use strict';

    const CLE = 'receptionEnChantier';
    const SECTION = 'demarche-recevoir';

    const pl = (n, un, plusieurs) => `${n} ${n > 1 ? plusieurs : un}`;
    const MOTS = Object.freeze({
        titre: 'Recevoir les productions',
        phrase: 'Range chaque production reçue sous le nom de son étudiant·e, évalue-la, puis rends ta rétroaction.',   // ↻ 1.320 : validé par Grégoire, 31 déc. 2026, 20 h 49 (la fin)
        enChantier: (nom) => `En cours : ${nom}`,
        prete: (nom) => `${nom} : tout est évalué`,
        autre: 'Recevoir une autre production',
        chaine: 'Étapes de la réception',
        etapes: [
            { id: 'deposer', titre: 'Les fichiers', texte: 'Choisis la production, puis dépose ce que tes étudiant·es t’ont remis.', lien: 'Commencer', lienFait: 'Ajouter des fichiers' },
            { id: 'classer', titre: 'Vérifier et classer', texte: 'Vérifie à qui est chaque production avant de l’importer.', lien: 'Vérifier', lienFait: 'Voir le classement' },
            { id: 'evaluer', titre: 'Évaluer', texte: 'Évalue les productions une à la fois et vois où tu en es.', lien: 'Évaluer', lienFait: 'Voir les évaluations' },
            // 1.320 : validés par Grégoire, 31 déc. 2026, 20 h 49
            { id: 'rendre', titre: 'Rendre tes rétroactions', texte: 'Exporte tes rétroactions en PDF, puis remets-les à tes étudiant·es.', lien: 'Rendre', lienFait: 'Voir l’export' }
        ],
        // L'étape « Rendre tes rétroactions ». `rendreAide` et `remettre` : les phrases du parcours, validées par Grégoire le
        // 19 nov. 2026 (étapes 8 et 9). Le reste : validé par Grégoire, 31 déc. 2026, 20 h 49.
        rendre: 'Rends tes rétroactions',
        rendreAide: 'Seules les évaluations verrouillées partent. Chacun·e reçoit un PDF : sa production annotée et sa synthèse, ou sa synthèse seule s’il n’y a pas de fichier.',
        pretes: (n) => `${pl(n, 'rétroaction prête', 'rétroactions prêtes')} à rendre`,
        aucunePrete: 'Aucune évaluation n’est encore verrouillée.',
        exporter: 'Exporter les rétroactions',
        exporterAide: 'L’écran de l’export s’ouvre, la production déjà choisie. Touche « Exporter pour Léa ».',
        rendues: (nom) => `${nom} : tes rétroactions sont exportées.`,
        remettre: 'Dernier geste, hors de l’application : remettre les PDF. Chaque PDF porte dans son nom le nom et le DA de l’étudiant·e.',
        exportees: 'exportées',
        sansTrimestre: 'Les productions se rangent sous le nom de tes étudiant·es. Commence par ta liste.',
        quelle: 'Quelle production reçois-tu ?', production: 'Production', choisir: 'Choisir une production',
        sansProduction: 'Tu n’as pas encore de production à recevoir.', preparer: 'Préparer une production',
        deposer: 'Dépose tes fichiers ici, ou touche pour les choisir',
        formats: 'PDF, photos ou fichier ZIP. Ne renomme pas les fichiers qui viennent de Léa : leur nom dit à qui ils sont.',
        photographier: 'Photographier une production',
        rien: 'Rien à importer', rienAide: 'Un exposé, un geste, un stage : évalue directement, sans fichier.',
        rienChoisi: 'Tu évalues cette production sans fichier.', avecFichiers: 'J’ai des fichiers à importer',
        manqueProduction: 'Il manque la production.', manqueFichiers: 'Aucun fichier déposé pour l’instant.',
        verifier: 'À qui est chaque production ?',
        verifierAide: 'Rien n’est encore importé. Choisis le nom quand il manque ou qu’il est faux.',
        aQui: (nom) => `Étudiant·e pour ${nom}`, choisirNom: 'Choisir un nom', horsGroupe: (da) => `DA ${da}, absent de ce groupe`,
        fichiers: (n) => pl(n, 'fichier', 'fichiers'), autreProduction: (nom) => `Pour ${nom}`, sansNomDeProduction: 'une autre production',
        retirer: 'Retirer', retirerDe: (nom) => `Retirer ${nom}`,
        sansNom: (n) => `${pl(n, 'production', 'productions')} sans étudiant·e`,
        importer: (n) => `Importer ${pl(n, 'production', 'productions')}`,
        perdus: 'La page a été rechargée : ces fichiers ne sont plus là. Retire-les, puis dépose-les de nouveau.', toutRetirer: 'Retirer ces fichiers',
        detail: 'Voir l’écran détaillé', detailAide: 'Réunir des pages, tourner une photo ou régler une reprise se fait dans l’écran détaillé.',
        classees: 'Classées', recues: (n, total) => `${pl(n, 'production reçue', 'productions reçues')} sur ${total}`,
        attendues: 'Pas encore reçues', reclasser: 'Mauvais nom ? Choisis le bon.', plusieurs: (n) => `${n} fichiers`,
        ajouter: 'Ajouter des fichiers',
        evaluer: 'Évalue une production', reprendre: 'Continuer', voir: 'Voir', evaluerNom: (geste, nom) => `${geste} : ${nom}`,
        statuts: { evaluee: 'Évaluée', encours: 'À verrouiller', recue: 'Reçue', attendue: 'Pas encore reçue', aFaire: 'À évaluer' },
        verrou: 'Le cadenas termine une évaluation : elle compte alors dans la note.',
        verrouStandards: 'Le cadenas termine une évaluation. Par standards, la note vient des niveaux que tu inscris pour tes cibles, au tableau de notation.',
        pointStandards: 'Il reste à inscrire, pour chaque cible, le niveau que cette production démontre.', tableau: 'Inscrire les niveaux',
        sansGrille: 'Cette production n’a pas encore de grille de critères.', construire: 'Construire une grille',
        evaluees: (n, total) => `${n} sur ${total}`,
        point: 'Chaque étudiant·e évalué·e a maintenant son point dans la bande « Performance (P) » de ton groupe.', suivi: 'Voir ton groupe',
        toutEvalue: (nom) => `${nom} : tout ce que tu as reçu est évalué.`,
        sansFichier: 'sans fichier', aVerifier: (n) => pl(n, 'à vérifier', 'à vérifier'),
        laissee: (nom) => `Les productions reçues pour ${nom} restent dans Évaluation › Liste.`
    });

    const { nomDeLaProduction, productionsDuCours, etapeSuivante, clicFini } = window.DemarcheCadre;
    const esc = (t) => echapperHtml(t == null ? '' : String(t));
    const guillemets = (nom) => `«\u00a0${nom}\u00a0»`;
    const I = () => window.travauxImport;

    /* ============================ Fonctions pures (éprouvées par Vitest) ============================ */

    function nettoyer(valeur) {
        const v = valeur && typeof valeur === 'object' && !Array.isArray(valeur) ? valeur : {};
        const lu = { version: 1, productionId: typeof v.productionId === 'string' ? v.productionId : '', sansFichier: v.sansFichier === true };
        if (v.rendues === true && lu.productionId) lu.rendues = true;   // 1.320, additif : écrit seulement quand c'est vrai
        return lu;
    }

    /** Les copies de la file : un élément par production reçue, ses fichiers ensemble. `index` : le rang du premier fichier. */
    function copiesDeLaFile(file) {
        const copies = new Map();
        (file || []).forEach((f, index) => {
            const cleCopie = f.groupeDocumentId || `_seul_${index}`;
            if (!copies.has(cleCopie)) copies.set(cleCopie, { index, da: String(f.etudiantDA || ''), connu: !!f.etudiantAssocie, productionId: f.productionId || '', fichiers: [] });
            copies.get(cleCopie).fichiers.push(f);
        });
        return [...copies.values()];
    }

    /**
     * Où en est chaque étudiant·e pour une production, dans l'ordre de la liste : ses fichiers, son évaluation, son statut.
     * Une évaluation remplacée ne compte pas ; seule une évaluation verrouillée est terminée.
     */
    function bilan({ etudiants, fichiers, evaluations, productionId, sansFichier }) {
        return (etudiants || []).map((e) => {
            const da = String(e.da);
            const siens = (fichiers || []).filter((f) => f && f.productionId === productionId && String(f.etudiantDA) === da);
            const siennes = (evaluations || []).filter((v) => v && v.productionId === productionId && String(v.etudiantDA) === da && !v.remplaceeParId);
            const evaluation = siennes.find((v) => v.verrouillee === true) || siennes[0] || null;
            const statut = evaluation ? (evaluation.verrouillee === true ? 'evaluee' : 'encours') : siens.length ? 'recue' : sansFichier ? 'aFaire' : 'attendue';
            return { da, etudiant: e, fichiers: siens, statut };
        });
    }

    /** Tout ce qui est à évaluer l'est ; ce qui n'est pas reçu n'y compte pas, et rien ne veut pas dire tout. */
    function toutEvalue(lignes) {
        const attendus = lignes.filter((l) => l.statut !== 'attendue');
        return attendus.length > 0 && attendus.every((l) => l.statut === 'evaluee');
    }

    /* ============================ Lecture ============================ */

    const aUnTrimestre = () => cle(CLE) !== CLE;
    const lire = () => { try { return nettoyer(aUnTrimestre() ? db.getSync(cle(CLE), null) : null); } catch (e) { return nettoyer(null); } };
    const ecrire = (change) => window.sauvegarderDonneesSelonMode(CLE, nettoyer(Object.assign(lire(), change)), { discret: true });

    const lesProductions = () => productionsDuCours();
    const exclu = (e) => typeof window.estEtudiantExclu === 'function' && window.estEtudiantExclu(e);
    const lesEtudiants = () => (obtenirDonneesSelonMode('groupeEtudiants') || []).filter((e) => e && e.da && !exclu(e));

    /** Le nom à l'écran : anonymisé quand le mode le demande. */
    const nomDe = (e) => anonymiserNom(e.da) || `${e.prenom || ''} ${e.nom || ''}`.trim();

    function chantier() {
        const repere = lire();
        const production = lesProductions().find((p) => p.id === repere.productionId) || null;
        const id = production ? production.id : '';
        const groupe = (db.getSync('groupeCoursActif', null) || {}).id;
        const evaluations = (obtenirDonneesSelonMode('evaluationsSauvegardees') || []).filter((v) => v && (!v.groupeCoursId || !groupe || v.groupeCoursId === groupe));
        const lignes = production ? bilan({ etudiants: lesEtudiants(), fichiers: window.travauxStockage.obtenirFichiersAffiches(), evaluations, productionId: id, sansFichier: repere.sansFichier }) : [];
        return { production, sansFichier: repere.sansFichier, rendues: !!production && repere.rendues === true, lignes, recues: lignes.filter((l) => l.fichiers.length), copies: production ? copiesDeLaFile(I().obtenirFileDAttente()) : [] };
    }

    /** Ce que l'étape « Rendre tes rétroactions » dit d'elle à l'accueil. */
    const etatDeRendre = (x, evaluees) => (x.rendues ? MOTS.exportees : evaluees ? MOTS.pretes(evaluees) : '');

    function lesEtapes() {
        const x = chantier();
        const evaluees = x.lignes.filter((l) => l.statut === 'evaluee').length;
        const aEvaluer = x.lignes.filter((l) => l.statut !== 'attendue').length;
        const faites = [!!x.production && (x.sansFichier || x.copies.length > 0 || x.recues.length > 0),
            !!x.production && (x.sansFichier || (x.recues.length > 0 && !x.copies.length)), toutEvalue(x.lignes), x.rendues];
        const infos = [x.production ? (x.sansFichier ? MOTS.sansFichier : x.copies.length ? MOTS.fichiers(x.copies.reduce((n, c) => n + c.fichiers.length, 0)) : '') : '',
            x.sansFichier ? '' : x.copies.length ? MOTS.aVerifier(x.copies.length) : x.recues.length ? MOTS.recues(x.recues.length, x.lignes.length) : '',
            aEvaluer ? MOTS.evaluees(evaluees, aEvaluer) : '', etatDeRendre(x, evaluees)];
        return MOTS.etapes.map((m, i) => ({ id: m.id, titre: m.titre, texte: m.texte, lien: faites[i] ? m.lienFait : m.lien, faite: faites[i], etat: infos[i], ton: '' }));
    }

    const nomEnChantier = () => { const { production } = chantier(); return production ? nomDeLaProduction(production) : ''; };

    /* ============================ Les écrans (js/demarche-cadre.js) ============================ */

    const cadre = window.DemarcheCadre.creer({
        module: 'DemarcheRecevoir', section: SECTION, mots: MOTS, cles: /(productions|fichiersTravaux|evaluationsSauvegardees|groupeEtudiants)$/, suite: false,
        aUnTrimestre, manqueLaListe: () => !aUnTrimestre() || !(db.getSync(cle('groupeEtudiants'), []) || []).length, objet: nomEnChantier, etapes: lesEtapes,
        rendus: { deposer: () => etapeDeposerHTML(), classer: () => etapeClasserHTML(), evaluer: () => etapeEvaluerHTML(), rendre: () => etapeRendreHTML() }
    });
    const { hote, bouton, rendre, focus, aller, ouvrirComplet } = cadre;

    const titreHTML = (mot) => `<h2 class="vs-titre">${esc(mot)}</h2>`;
    const suiteHTML = (rang) => bouton('aller', etapeSuivante(MOTS.etapes[rang]), { param: MOTS.etapes[rang].id, plein: true });
    const manqueHTML = (phrase) => `<p class="vs-intro">${esc(phrase)}</p><p class="vs-gestes">${bouton('aller', MOTS.etapes[0].lien, { param: 'deposer', plein: true })}</p>`;

    /* ---------- Étape 1 : les fichiers ---------- */

    function etapeDeposerHTML() {
        const x = chantier();
        const productions = lesProductions();
        if (!productions.length) return `${titreHTML(MOTS.quelle)}<p class="vs-intro">${esc(MOTS.sansProduction)}</p><p class="vs-gestes">${bouton('preparer', MOTS.preparer, { plein: true })}</p>`;
        const options = productions.map((p) => `<option value="${esc(p.id)}"${x.production && p.id === x.production.id ? ' selected' : ''}>${esc(nomDeLaProduction(p))}</option>`).join('');
        const choix = `<div class="vs-bloc"><div class="groupe-form"><label for="dr-production">${esc(MOTS.production)}</label><select id="dr-production" class="controle-form vs-select" data-on-change="DemarcheRecevoir.choisir"><option value=""${x.production ? '' : ' selected'} disabled>${esc(MOTS.choisir)}</option>${options}</select></div></div>`;
        return titreHTML(MOTS.quelle) + choix + (!x.production ? '' : x.sansFichier ? sansFichierHTML() : depotHTML(x));
    }

    const sansFichierHTML = () => `<p class="vs-succes" role="status">${esc(MOTS.rienChoisi)}</p><p class="vs-gestes">${suiteHTML(2)}${bouton('avecFichiers', MOTS.avecFichiers)}</p>`;

    function depotHTML(x) {
        const fini = x.copies.length > 0 || x.recues.length > 0;
        return `<div class="vs-bloc"><div class="travaux-drop-zone dr-zone" id="dr-zone" role="button" tabindex="0"><strong>${esc(MOTS.deposer)}</strong><br><span class="vs-note">${esc(MOTS.formats)}</span></div>
            <p class="vs-gestes">${bouton('photographier', MOTS.photographier)}</p></div>
            <p class="vs-gestes">${fini ? suiteHTML(1) : ''}</p>
            ${fini ? '' : `<div class="vs-bloc"><p class="vs-note">${esc(MOTS.rienAide)}</p>${bouton('rienAImporter', MOTS.rien)}</div>`}`;
    }

    /** La zone de dépôt de « Préparer » (glisser, toucher, ZIP compris) ; au clavier, Entrée ou Espace l'ouvre. */
    function brancherLaZone() {
        window.travauxStockage.chargerThumbnailsConteneur(hote());
        const zone = document.getElementById('dr-zone');
        if (!zone || zone.dataset.branchee) return;
        zone.dataset.branchee = '1';
        I().initialiserDropZone(zone, (prepares) => { if (prepares.length) versLeDepot('classer'); });
        zone.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); zone.click(); } });
    }

    /* ---------- Étape 2 : vérifier et classer ---------- */

    const optionsDesNoms = (choisi) => lesEtudiants().map((e) => [nomDe(e), String(e.da)]).sort((a, b) => a[0].localeCompare(b[0], 'fr'))
        .map(([nom, da]) => `<option value="${esc(da)}"${da === choisi ? ' selected' : ''}>${esc(nom)}</option>`).join('');

    const nomDuFichier = (f) => anonymiserNomFichier(f.nomFichier || '', f.etudiantDA || '');

    /** La vignette de la file, déjà prête ; celle d'un fichier rangé se charge après le rendu (`chargerThumbnailsConteneur`). */
    const vignetteHTML = (f) => (f.thumbnailDataUrl ? `<img class="dr-vignette" src="${esc(f.thumbnailDataUrl)}" alt="">` : `<span class="dr-vignette" data-thumbnail-id="${esc(f.id)}" aria-hidden="true"></span>`);

    function copieHTML(c, production) {
        const f = c.fichiers[0];
        const nom = nomDuFichier(f);
        const autre = c.productionId === production.id ? '' : (lesProductions().find((p) => p.id === c.productionId) || null);
        const details = [c.fichiers.length > 1 ? MOTS.fichiers(c.fichiers.length) : '', autre === '' ? '' : MOTS.autreProduction(autre ? nomDeLaProduction(autre) : MOTS.sansNomDeProduction)].filter(Boolean).join(' · ');
        const vide = c.da && !c.connu ? MOTS.horsGroupe(c.da) : MOTS.choisirNom;
        return `<li class="dr-copie${c.connu ? '' : ' dr-sans-nom'}">${vignetteHTML(f)}
            <div class="dr-qui"><select id="dr-copie${c.index}" class="controle-form vs-select" aria-label="${esc(MOTS.aQui(nom))}" data-param="${c.index}" data-on-change="DemarcheRecevoir.attribuer"><option value=""${c.connu ? '' : ' selected'}>${esc(vide)}</option>${optionsDesNoms(c.connu ? c.da : '')}</select>
            <span class="vs-note dr-fichier">${esc([nom, details].filter(Boolean).join(' · '))}</span></div>
            ${bouton('retirer', MOTS.retirer, { param: c.index, aria: MOTS.retirerDe(nom), petit: true })}</li>`;
    }

    function verifierHTML(x) {
        const perdus = x.copies.some((c) => c.fichiers.some((f) => !f.fichier));
        const sansNom = x.copies.filter((c) => !c.connu).length;
        const etat = perdus ? `<p class="vs-erreur" role="alert">${esc(MOTS.perdus)}</p>` : sansNom ? `<p class="vs-note" role="status">${esc(MOTS.sansNom(sansNom))}</p>` : '';
        const geste = perdus ? bouton('retirerPerdus', MOTS.toutRetirer, { plein: true }) : bouton('importer', MOTS.importer(x.copies.length), { plein: true });
        return `${titreHTML(MOTS.verifier)}<p class="vs-intro">${esc(MOTS.verifierAide)}</p>${etat}<ul class="vs-bloc dr-liste">${x.copies.map((c) => copieHTML(c, x.production)).join('')}</ul>
            <p class="vs-gestes">${geste}${bouton('voirLeDetail', MOTS.detail)}</p><p class="vs-note">${esc(MOTS.detailAide)}</p>`;
    }

    /** Une ligne par fichier rangé : le menu porte son nom actuel ; en choisir un autre le déplace. */
    function classementHTML(x) {
        const lignes = x.recues.flatMap((l) => l.fichiers.map((f) => `<li class="dr-copie">${vignetteHTML(f)}
            <div class="dr-qui"><select class="controle-form vs-select" aria-label="${esc(MOTS.aQui(nomDuFichier(f)))}" data-param="${esc(f.id)}" data-on-change="DemarcheRecevoir.reclasser">${optionsDesNoms(l.da)}</select><span class="vs-note dr-fichier">${esc(nomDuFichier(f))}</span></div></li>`)).join('');
        const absents = x.lignes.filter((l) => l.statut === 'attendue').map((l) => nomDe(l.etudiant));
        return `${titreHTML(MOTS.classees)}<p class="vs-intro">${esc(MOTS.recues(x.recues.length, x.lignes.length))}. ${esc(MOTS.reclasser)}</p><ul class="vs-bloc dr-liste">${lignes}</ul>
            ${absents.length ? `<div class="vs-bloc"><h3 class="vs-sous-titre">${esc(MOTS.attendues)}</h3><p class="dr-absents">${esc(absents.join(', '))}</p></div>` : ''}
            <p class="vs-gestes">${suiteHTML(2)}${bouton('aller', MOTS.ajouter, { param: 'deposer' })}</p>`;
    }

    function etapeClasserHTML() {
        const x = chantier();
        if (!x.production) return titreHTML(MOTS.etapes[1].titre) + manqueHTML(MOTS.manqueProduction);
        if (x.sansFichier) return titreHTML(MOTS.etapes[1].titre) + sansFichierHTML();
        if (x.copies.length) return verifierHTML(x);
        return x.recues.length ? classementHTML(x) : titreHTML(MOTS.etapes[1].titre) + manqueHTML(MOTS.manqueFichiers);
    }

    /* ---------- Étape 3 : évaluer ---------- */

    function ligneHTML(l) {
        const nom = nomDe(l.etudiant);
        const geste = { evaluee: MOTS.voir, encours: MOTS.reprendre, recue: MOTS.etapes[2].lien, aFaire: MOTS.etapes[2].lien }[l.statut];
        return `<li class="dr-ligne"><span class="dr-nom">${esc(nom)}</span><span class="vs-note">${esc(MOTS.statuts[l.statut])}</span>${geste ? bouton('evaluer', geste, { param: l.da, aria: MOTS.evaluerNom(geste, nom), petit: true }) : ''}</li>`;
    }

    function etapeEvaluerHTML() {
        const x = chantier();
        const titre = titreHTML(MOTS.etapes[2].titre);
        if (!x.production) return titre + manqueHTML(MOTS.manqueProduction);
        if (!x.sansFichier && !x.lignes.some((l) => l.statut !== 'attendue')) return titre + manqueHTML(MOTS.manqueFichiers);
        const grille = x.production.grilleId ? '' : `<div class="vs-bloc"><p class="vs-note">${esc(MOTS.sansGrille)}</p>${bouton('construire', MOTS.construire)}</div>`;
        const evaluees = x.lignes.filter((l) => l.statut === 'evaluee').length;
        const parStandards = typeof window.obtenirTypePratiqueActive === 'function' && window.obtenirTypePratiqueActive() === 'cibles';
        const point = !evaluees ? '' : `<div class="vs-bloc"><p>${esc(parStandards ? MOTS.pointStandards : MOTS.point)}</p>${parStandards ? bouton('voirLeTableau', MOTS.tableau) : bouton('voirLeSuivi', MOTS.suivi)}</div>`;
        // 1.320 : tout évalué, la suite est l'étape « Rendre tes rétroactions » (avant : le retour à l'accueil) ; dès une évaluation verrouillée, elle s'offre déjà.
        const fin = toutEvalue(x.lignes) ? `<p class="vs-succes" role="status">${esc(MOTS.toutEvalue(nomDeLaProduction(x.production)))}</p><p class="vs-gestes">${suiteHTML(3)}</p>`
            : evaluees ? `<p class="vs-gestes">${bouton('aller', etapeSuivante(MOTS.etapes[3]), { param: 'rendre' })}</p>` : '';
        // Ce qui attend une évaluation d'abord ; ce qui n'est pas reçu à la fin.
        const rang = { recue: 0, aFaire: 0, encours: 0, evaluee: 1, attendue: 2 };
        const lignes = x.lignes.slice().sort((a, b) => rang[a.statut] - rang[b.statut]);
        return `${titreHTML(MOTS.evaluer)}<p class="vs-intro">${esc(parStandards ? MOTS.verrouStandards : MOTS.verrou)}</p>${grille}<ul class="vs-bloc dr-liste">${lignes.map(ligneHTML).join('')}</ul>${point}${fin}`;
    }

    /* ---------- Étape 4 : rendre les rétroactions (1.320) ---------- */

    function etapeRendreHTML() {
        const x = chantier();
        const titre = titreHTML(MOTS.rendre);
        if (!x.production) return titreHTML(MOTS.etapes[3].titre) + manqueHTML(MOTS.manqueProduction);
        const pretes = x.lignes.filter((l) => l.statut === 'evaluee').length;
        if (!pretes) return `${titre}<p class="vs-intro">${esc(MOTS.aucunePrete)}</p><p class="vs-gestes">${bouton('aller', MOTS.etapes[2].lien, { param: 'evaluer', plein: true })}</p>`;
        const fin = x.rendues ? `<p class="vs-succes" role="status">${esc(MOTS.rendues(nomDeLaProduction(x.production)))}</p><p class="vs-intro">${esc(MOTS.remettre)}</p>` : '';
        return `${titre}<p class="vs-intro">${esc(MOTS.rendreAide)}</p>
            <div class="vs-bloc"><p class="vs-valeur">${esc(MOTS.pretes(pretes))}</p><p class="vs-note">${esc(MOTS.exporterAide)}</p></div>${fin}
            <p class="vs-gestes">${bouton('exporter', MOTS.exporter, { plein: !x.rendues })}${x.rendues ? bouton('accueil', window.DemarcheCadre.MOTS.accueil, { plein: true }) : ''}</p>`;
    }

    /* ============================ Gestes ============================ */

    /** L'écran redessiné ; la zone de dépôt, neuve, se rebranche. */
    function redessiner(selecteur) {
        rendre();
        brancherLaZone();
        if (selecteur) focus(selecteur);
    }

    /** La production du lot : la même porte que l'Inspecteur de « Préparer », pour que les deux écrans disent la même chose. */
    const poserLeLot = (id) => window.travauxUI.associerProductionGlobale(id);

    function choisir(el) {
        ecrire({ productionId: el.value, sansFichier: false, rendues: false });   // une autre production : rien n'est encore rendu
        poserLeLot(el.value);
        redessiner('#dr-production');
    }

    function versLeDepot(etape) {
        const { production, sansFichier } = chantier();
        if (production && !sansFichier && !I().obtenirFileDAttente().length) poserLeLot(production.id);
        aller(etape);
        brancherLaZone();
    }

    function rienAImporter() { ecrire({ sansFichier: true }); aller('evaluer'); }
    function avecFichiers() { ecrire({ sansFichier: false }); versLeDepot('deposer'); }

    const attribuer = (index, el) => { window.travauxUI.associerEtudiantPipeline(Number(index), el.value); redessiner(`#dr-copie${index}`); };

    function retirerLesRangs(rangs) {
        rangs.sort((a, b) => b - a).forEach((i) => I().retirerFichier(i));
        redessiner('.vs-titre');
    }
    const retirer = (index) => retirerLesRangs(I().indicesDeLaCopie(Number(index)));
    const retirerPerdus = () => retirerLesRangs(I().obtenirFileDAttente().map((f, i) => (f.fichier ? -1 : i)).filter((i) => i >= 0));

    async function reclasser(fichierId, el) {
        const da = el.value;
        await window.travauxUI.reassignerCopie(fichierId, { etudiantDA: da });
        await clicFini();
        redessiner();
    }

    function evaluer(da) {
        const { production } = chantier();
        ouvrirComplet('evaluations', 'annoter', 'evaluer', () => window.evaluerProduction(da, production.id));
    }

    /** L'écran de l'export, la production de la démarche déjà choisie dans son menu (il se dessine à l'arrivée). */
    async function exporter() {
        const { production } = chantier();
        if (!production) return;
        ouvrirComplet('evaluations', 'exporter', 'rendre');
        for (let essai = 0; essai < 30; essai++) {
            const menu = document.getElementById('travaux-archivage-lea-production');
            if (menu && [...menu.options].some((o) => o.value === production.id)) {
                menu.value = production.id;
                window.travauxUI.mettreAJourCompteurLea();
                return;
            }
            await new Promise((suite) => setTimeout(suite, 100));
        }
    }

    // L'export téléchargé pour la production de la démarche : l'étape est faite. (Même signal que l'ancien parcours : la
    // barre pleine ne suffit pas, elle l'est aussi quand tout échoue.)
    window.addEventListener('travaux-export-lea-telecharge', (ev) => {
        const menu = document.getElementById('travaux-archivage-lea-production');
        const repere = lire();
        if (!ev || !ev.detail || !(ev.detail.fichiers > 0) || !repere.productionId || repere.rendues || !menu || menu.value !== repere.productionId) return;
        ecrire({ rendues: true });
    });

    const visible = () => { const s = document.getElementById('section-' + SECTION); return !!s && s.classList.contains('active'); };

    /** La file a bougé (dépôt, vignette prête, importation) : l'étape la suit, sans fermer un menu ouvert. */
    let _minuterie = null;
    function suivreLaFile() {
        clearTimeout(_minuterie);
        _minuterie = setTimeout(async () => {
            await clicFini();
            if (!visible() || !hote()) return;
            const actif = document.activeElement;
            if (actif && actif.tagName === 'SELECT' && hote().contains(actif)) { cadre.suivreLaChaine(); return; }
            redessiner();
        }, 250);
    }
    window.addEventListener('travaux-file-changee', suivreLaFile);
    window.addEventListener('travaux-import-fini', async () => { await clicFini(); if (visible()) redessiner('.vs-titre'); });

    /** Libère la démarche : ce qui est reçu reste rangé. */
    function recommencer() {
        const nom = nomEnChantier();
        if (aUnTrimestre()) ecrire(nettoyer(null));
        if (nom) notifications.info(MOTS.laissee(guillemets(nom)));
    }

    window.DemarcheRecevoir = {
        CLE, MOTS, aller: versLeDepot, etapes: lesEtapes, recommencer, nomEnChantier, accueil: cadre.accueil, versLaListe: cadre.versLaListe,
        choisir, rienAImporter, avecFichiers, attribuer, retirer, retirerPerdus, reclasser, evaluer, exporter,
        importer: () => window.travauxUI.appliquerEtImporter(), photographier: () => window.travauxUI.photographierUneCopie(),
        voirLeDetail: () => ouvrirComplet('evaluations', 'importer', 'classer'), voirLeTableau: () => ouvrirComplet('evaluations', 'tableau', 'evaluer'), voirLeSuivi: () => ouvrirComplet('suivi', 'groupe', 'evaluer'),
        preparer: () => window.DemarcheProduction.aller('production'), construire: () => window.DemarcheGrille.aller('criteres'),
        pur: { nettoyer, copiesDeLaFile, bilan, toutEvalue }
    };
})();
