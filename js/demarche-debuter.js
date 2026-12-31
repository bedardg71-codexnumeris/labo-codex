/* ===============================
   MODULE DEMARCHE-DEBUTER : « Débuter avec Luciole », la démarche (étape par étape) d'un espace encore vide
   Date : 31 décembre 2026 (idée de Grégoire, 14 h 26 ; forme acceptée à 14 h 27, départ d'un espace vide à 14 h 31)

   Quatre étapes, un geste chacune, jamais bloquantes ; leur résultat est un accueil composé par la personne :
     1. voir Luciole en action (la démo, seul·e ou par le parcours « Découvrir ») ;
     2. ajouter une première démarche à l'accueil ;
     3. choisir ses raccourcis ;
     4. savoir où trouver de l'aide.
   Tout ce qui se fait ici se fait aussi par l'interface : le menu, « Personnaliser ton accueil ».

   DONNÉES : rien à elle. Les gestes faits (démo ouverte, raccourcis gardés, Aide ouverte) sont rangés avec le choix des démarches
   (`demarchesAccueil.debut`, seul écrivain : js/accueil-demarches.js) ; les démarches et les raccourcis choisis sont ceux de
   l'accueil, écrits par leurs modules (js/accueil-demarches.js, js/accueil-outils.js).

   Sécurité : toute valeur interpolée passe par `esc` (`echapperHtml`) ; aucun gestionnaire en ligne.
   =============================== */
(function () {
    'use strict';

    const SECTION = 'demarche-debuter';
    const ID = 'debuter-avec-luciole';
    const pl = (n, un, plusieurs) => `${n} ${n > 1 ? plusieurs : un}`;

    // PROPOSÉS le 31 déc. 2026, à valider par Grégoire.
    const MOTS = Object.freeze({
        titre: 'Débuter avec Luciole',
        phrase: 'Quatre étapes pour découvrir l’application et préparer ton accueil.',
        chaine: 'Étapes pour débuter',
        sansTrimestre: '',
        prete: 'Ton accueil est prêt', fin: 'Retirer cette démarche',
        etapes: [
            { id: 'demo', titre: 'Voir Luciole en action', texte: 'Explore une classe fictive, sans risque pour tes données.', lien: 'Voir la démo', lienFait: 'Revoir la démo' },
            { id: 'commencer', titre: 'Choisir par quoi commencer', texte: 'Ajoute à ton accueil une première démarche.', lien: 'Choisir une démarche', lienFait: 'Revoir mon choix' },
            { id: 'raccourcis', titre: 'Choisir tes raccourcis', texte: 'Garde à portée de main les outils que tu utilises souvent.', lien: 'Choisir mes raccourcis', lienFait: 'Revoir mes raccourcis' },
            { id: 'aide', titre: 'Savoir où trouver de l’aide', texte: 'Repère les endroits où chercher une réponse.', lien: 'Voir où chercher', lienFait: 'Revoir où chercher' }
        ],
        demoVue: 'démo explorée', nbDemarches: (n) => pl(n, 'démarche ajoutée', 'démarches ajoutées'), nbRaccourcis: (n) => pl(n, 'raccourci', 'raccourcis'),
        passer: 'Passer à l’étape suivante',

        auxiliaire: 'Un brillant auxiliaire',
        // VALIDÉ par Grégoire, 31 déc. 2026, 14 h 46 : son texte, retouché avec lui.
        auxiliaireTextes: [
            'Luciole te permet de simuler une pratique de notation avant de l’adopter, de suivre l’apprentissage de tes étudiant·es et de dépister leurs forces et leurs défis. Tu peux préparer ton trimestre selon ton devis et les objectifs de chaque cours, puis annoter les travaux, les évaluer et les retourner.',
            'Luciole t’aide à essayer toutes sortes de choses, sans tout changer d’un coup. Il n’y a aucune IA dans l’application : le jugement est 100 % biologique, c’est le tien !'
        ],
        seul: 'Explorer la démo à ton rythme',
        seulTexte: 'Une classe fictive en plein trimestre. Touche à tout : tes propres données restent à part. Pour en sortir, touche « Quitter la démo » dans la bande verte, au bas de l’écran.',
        seulBouton: 'Ouvrir la démo',
        guide: 'Te faire guider',
        guideTexte: 'Le parcours « Découvrir » visite la même démo en huit étapes. Il part de la classe et remonte vers l’évaluation, la conception et le cadre.',
        guideBouton: 'Suivre le parcours',

        commencer: 'Par quoi veux-tu commencer ?',
        commencerTexte: 'Une démarche accomplit une tâche, étape par étape. Choisis celle qui répond à ton besoin d’aujourd’hui ; tu pourras en ajouter ou en retirer n’importe quand.',
        // Une ligne par démarche, plus courte que sa phrase de l'accueil. « Construire une note » nomme la pratique de notation : plusieurs
        // nouveaux utilisateurs cherchent d'abord cet outil (Grégoire, 31 déc. 2026, 14 h 36). Sans ligne ici, la phrase de l'accueil.
        lignes: Object.freeze({
            'construire-une-note': 'Choisis ta pratique de notation et vois la note qu’elle donne.',
            'mettre-ta-classe-en-place': 'Ta liste, ton horaire, tes premières présences.',
            'construire-une-grille': 'Les critères d’une production.',
            'construire-une-cartouche': 'Tes commentaires, par critère et par niveau.',
            'preparer-une-production': 'Un travail et ses consignes.',
            'recevoir-les-productions': 'Les travaux remis, prêts à évaluer.'
        }),
        ajouter: 'Ajouter', retirer: 'Retirer', ajoutee: 'Sur ton accueil',
        ajouterLa: (t) => `Ajouter ${t}`, retirerLa: (t) => `Retirer ${t}`,
        parcours: 'Et les parcours assistés ?',
        parcoursTexte: 'Un parcours assisté développe une approche, par la modélisation et la pratique guidée. Ils t’attendent dans le menu, quand tu voudras aller plus loin.',
        parcoursBouton: 'Voir les parcours assistés',

        raccourcis: 'Quels outils veux-tu sous la main ?',
        raccourcisTexte: 'Un raccourci ouvre directement un outil. Tous les outils restent dans les onglets, en haut : retirer un raccourci n’en enlève aucun.',
        garder: 'Garder ces raccourcis',
        raccourcisNote: 'Tu pourras les changer sur l’accueil, par l’icône de réglage.',

        aide: 'Où trouver de l’aide ?',
        aideTexte: 'Tout se trouve dans le menu, en haut à droite.',
        laide: 'L’Aide', laideTexte: 'Le mode d’emploi : cherche un mot ou parcours les questions.', laideBouton: 'Ouvrir l’Aide',
        bulles: 'Aide dans les pages', bullesTexte: 'Des bulles expliquent l’écran où tu es. Un interrupteur, dans le menu, les montre ou les cache.',
        ecrire: 'Écrire au développeur', ecrireTexte: 'Luciole est en bêta publique : une question, un problème ou une idée fait avancer l’application.', ecrireBouton: 'Envoyer un commentaire',
        fini: 'Tu sais maintenant où chercher.', accueil: 'Revenir à l’accueil'
    });

    const esc = (t) => echapperHtml(t == null ? '' : String(t));
    const AD = () => window.AccueilDemarches;
    const AO = () => window.AccueilOutils;

    /* ============================ Fonctions pures (éprouvées par Vitest) ============================ */

    /**
     * Les quatre étapes, d'après ce qui est rangé : chacune est faite par son geste, dans n'importe quel ordre.
     * @param {string[]} gestes - les gestes faits (`demo`, `raccourcis`, `aide`)
     * @param {number} demarches - les autres démarches sur l'accueil
     * @param {number} raccourcis - les raccourcis choisis
     */
    function etapesSelon(gestes, demarches, raccourcis) {
        const faites = [gestes.includes('demo'), demarches > 0, gestes.includes('raccourcis'), gestes.includes('aide')];
        const infos = [faites[0] ? MOTS.demoVue : '', demarches ? MOTS.nbDemarches(demarches) : '', faites[2] ? MOTS.nbRaccourcis(raccourcis) : '', ''];
        return MOTS.etapes.map((m, i) => ({ id: m.id, titre: m.titre, texte: m.texte, lien: faites[i] ? m.lienFait : m.lien, faite: faites[i], etat: infos[i], ton: '' }));
    }

    /* ============================ Lecture ============================ */

    const autresDemarches = () => AD().DEMARCHES.filter((d) => d.id !== ID);
    const surLAccueil = () => AD().pur.rangees(AD().lire());
    const groupesDeRaccourcis = () => AO().banqueChoisie();
    const nbRaccourcis = () => groupesDeRaccourcis().reduce((n, g) => n + g.cartes.filter((c) => c.la).length, 0);

    function lesEtapes() {
        const la = surLAccueil();
        return etapesSelon(AD().debut(), autresDemarches().filter((d) => la.includes(d.id)).length, nbRaccourcis());
    }

    /* ============================ Les écrans (js/demarche-cadre.js) ============================ */

    const cadre = window.DemarcheCadre.creer({
        module: 'DemarcheDebuter', section: SECTION, mots: MOTS, cles: /(demarchesAccueil|outilsAccueil)$/, suite: true,
        aUnTrimestre: () => true, objet: () => '', etapes: lesEtapes,
        rendus: { demo: () => demoHTML(), commencer: () => commencerHTML(), raccourcis: () => raccourcisHTML(), aide: () => aideHTML() }
    });
    const { bouton, rendre, focus } = cadre;

    const titreHTML = (mot) => `<h2 class="vs-titre">${esc(mot)}</h2>`;
    const blocHTML = (titre, texte, gestes) => `<div class="vs-bloc"><h3 class="vs-sous-titre">${esc(titre)}</h3><p class="vs-note">${esc(texte)}</p>${gestes ? `<p class="vs-gestes">${gestes}</p>` : ''}</div>`;

    /** « Passer à l'étape suivante », tant que l'étape n'est pas faite : faite, le bouton plein du cadre y mène. */
    function passerHTML(etape) {
        const etapes = lesEtapes();
        const rang = etapes.findIndex((e) => e.id === etape);
        return etapes[rang].faite ? '' : `<p class="vs-gestes">${bouton('aller', MOTS.passer, { param: etapes[rang + 1].id })}</p>`;
    }

    function demoHTML() {
        return `${titreHTML(MOTS.auxiliaire)}${MOTS.auxiliaireTextes.map((t) => `<p class="vs-intro">${esc(t)}</p>`).join('')}
            <div class="dd-deux">${blocHTML(MOTS.seul, MOTS.seulTexte, bouton('ouvrirLaDemo', MOTS.seulBouton, { plein: true }))}
            ${blocHTML(MOTS.guide, MOTS.guideTexte, bouton('suivreLeParcours', MOTS.guideBouton))}</div>${passerHTML('demo')}`;
    }

    function commencerHTML() {
        const la = surLAccueil();
        const aucune = !la.some((id) => id !== ID);
        const lignes = autresDemarches().map((d, i) => {
            const presente = la.includes(d.id);
            return `<li class="dd-ligne"><div class="dd-quoi"><span class="dd-nom">${esc(d.titre)}</span><span class="vs-note">${esc(MOTS.lignes[d.id] || d.phrase())}</span>${presente ? `<span class="dd-etat">${esc(MOTS.ajoutee)}</span>` : ''}</div>
                ${bouton('basculerDemarche', presente ? MOTS.retirer : MOTS.ajouter, { param: d.id, plein: aucune && i === 0, aria: (presente ? MOTS.retirerLa : MOTS.ajouterLa)(d.titre) })}</li>`;
        }).join('');
        return `${titreHTML(MOTS.commencer)}<p class="vs-intro">${esc(MOTS.commencerTexte)}</p><div class="vs-bloc"><ul class="dd-liste">${lignes}</ul></div>
            ${blocHTML(MOTS.parcours, MOTS.parcoursTexte, bouton('voirLesParcours', MOTS.parcoursBouton))}${passerHTML('commencer')}`;
    }

    function raccourcisHTML() {
        const sections = groupesDeRaccourcis().map((g) => `<h3 class="dd-onglet">${esc(g.nom)}</h3><div class="dd-puces">${g.cartes.map((c) => `<button type="button" class="dd-puce" data-action="DemarcheDebuter.basculerRaccourci" data-param="${esc(c.id)}" aria-pressed="${c.la}">
                <span class="accueil-icone-mask ico-acc-${esc(c.icone)}" aria-hidden="true"></span><span class="dd-puce-nom">${esc(c.titre)}</span><span class="dd-puce-etat">${c.la ? MOTS.retirer : MOTS.ajouter}</span></button>`).join('')}</div>`).join('');
        return `${titreHTML(MOTS.raccourcis)}<p class="vs-intro">${esc(MOTS.raccourcisTexte)}</p><div class="vs-bloc dd-banque">${sections}</div>
            <p class="vs-gestes">${bouton('garderLesRaccourcis', MOTS.garder, { plein: true })}</p><p class="vs-note">${esc(MOTS.raccourcisNote)}</p>`;
    }

    function aideHTML() {
        const faite = AD().debut().includes('aide');
        return `${titreHTML(MOTS.aide)}<p class="vs-intro">${esc(MOTS.aideTexte)}</p>
            <div class="dd-trois">${blocHTML(MOTS.laide, MOTS.laideTexte, bouton('ouvrirLAide', MOTS.laideBouton, { plein: !faite }))}
            ${blocHTML(MOTS.bulles, MOTS.bullesTexte, '')}${blocHTML(MOTS.ecrire, MOTS.ecrireTexte, bouton('ecrire', MOTS.ecrireBouton))}</div>
            ${faite ? `<p class="vs-succes" role="status">${esc(MOTS.fini)}</p>` : `<p class="vs-gestes">${bouton('accueil', MOTS.accueil)}</p>`}`;
    }

    /* ============================ Gestes ============================ */

    /** Le geste est rangé avant d'entrer, dans l'espace de la personne ; la démo s'ouvre sur le suivi de son groupe, et « Quitter la démo » ramène à l'accueil. */
    async function ouvrirLaDemo() {
        AD().noterDebut('demo');
        cadre.accueil();
        await window.explorerDonneesDemo();
    }

    /** « Découvrir » ouvre la démo lui-même ; refusé (écran trop petit), le panneau des parcours dit pourquoi. */
    function suivreLeParcours() {
        AD().noterDebut('demo');
        cadre.accueil();
        window.Assistance.lancerParcours('decouvrir');
    }

    function basculerDemarche(id) {
        if (!autresDemarches().some((d) => d.id === id)) return;
        AD().basculerHorsAccueil(id);
        rendre();
        focus(`[data-action="DemarcheDebuter.basculerDemarche"][data-param="${id}"]`);
    }

    function basculerRaccourci(id) {
        AO().basculerHorsAccueil(id);
        rendre();
        focus(`.dd-puce[data-param="${id}"]`);
    }

    function garderLesRaccourcis() {
        AD().noterDebut('raccourcis');
        cadre.aller('aide');
    }

    function ouvrirLAide() {
        AD().noterDebut('aide');
        afficherSection('aide');
        window.scrollTo(0, 0);
    }

    window.DemarcheDebuter = {
        ID, MOTS, aller: cadre.aller, etapes: lesEtapes, suivreLaChaine: cadre.suivreLaChaine, accueil: cadre.accueil,
        ouvrirLaDemo, suivreLeParcours, basculerDemarche, basculerRaccourci, garderLesRaccourcis, ouvrirLAide,
        voirLesParcours: () => window.Assistance.ouvrirPanneau(), ecrire: () => window.ouvrirModalRapportBug(),
        pur: { etapesSelon }
    };
})();
