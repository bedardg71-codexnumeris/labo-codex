/* ===============================
   MODULE ACCUEIL-DEMARCHES : « Tes démarches (étape par étape) », à l'accueil
   Date : 29 décembre 2026 (accueil unique, lot B ; cadrage `plans de travail/CADRAGE-2026-12-29-accueil-unique.md`)

   Vocation
     Une DÉMARCHE est une suite d'étapes reliées qui mène à un résultat : elle dit quoi faire et où l'on en est. Un outil
     (« Tes raccourcis », accueil-outils.js) est indépendant. Une démarche s'ajoute et se retire dans la même banque que les
     outils ; sans démarche choisie, l'accueil est celui d'avant.

   LE REGISTRE (`DEMARCHES`)
     Ajouter une démarche = ajouter une fiche : son identifiant, son titre, sa phrase, et ses fonctions :
       exemple        (facultatif, 1.320) l'identifiant de son exemple au registre des parcours (js/assistance.js) :
                      « Voir un exemple » le joue dans la démonstration, avec la classe fictive
       etapes()       les étapes et leur avancement, LU dans les données (jamais enregistré)
       enRoute(e)     vrai quand le plus gros est réglé : la démarche peut se replier
       ouvrir(id)     l'écran d'une étape
       dates(e)       vrai quand la ligne qui demande les dates du trimestre a sa place ; `poserLesDates()`, où elles se posent
     et `suite`, l'étape et le mot du bouton de la rangée repliée.
     Une démarche qui recommence à chaque objet (une grille) a de plus :
       parObjet       vrai : elle se replie sans attendre les dates, et ne pousse jamais l'agenda vers le bas
       titreReplie()  le nom de la rangée repliée (« ‹grille› est prête »)
       fin()          le mot du bouton qui retire la démarche une fois finie (« Débuter avec Luciole ») ; elle se replie sans les dates
       enChantier()   vrai quand un objet est commencé ; `recommencer()` le laisse et repart ; `autre`, le mot de ce geste

   DONNÉE : `demarchesAccueil` (globale), { version: 1, cartes: [identifiants] }. `debut: [gestes]` s'y ajoute pour « Débuter avec
     Luciole » (31 déc. 2026) : la démo ouverte, les raccourcis gardés, l'Aide ouverte. Seul écrivain : ce module, sur un geste,
     et une fois à la première ouverture ou au passage depuis l'ancienne vue simple (`mettreEnPlace`). Absente : aucune
     démarche. Déplier ou replier à la main vaut pour la visite et ne s'écrit pas. Dans la démonstration, l'accueil est celui
     de la démo : le choix de la personne n'y est ni montré ni touché, et ce qu'on y change vaut pour la visite.

   Sécurité : toute valeur interpolée passe par `echapperHtml` ; aucun gestionnaire en ligne (`data-action`, main.js).
   =============================== */
(function () {
    'use strict';

    const CLE = 'demarchesAccueil';
    const GESTE = 'Démarches de l’accueil';

    const MOTS = Object.freeze({
        // VALIDÉS par Grégoire, 29 déc. 2026, 16 h 58
        titre: 'Tes démarches', precision: '(étape par étape)',
        banque: 'Démarches (accomplir une tâche, étape par étape)',   // ↻ 30 déc. 2026, 11 h 47 : formule de Grégoire
        voir: 'Voir les étapes', replier: 'Replier',
        dates: 'Pose les dates de ton trimestre pour voir ton agenda ici.',
        // PROPOSÉS, à valider
        datesLien: 'Poser les dates',
        ajouter: 'Ajouter', retirer: 'Retirer',
        retiree: (t) => `${t} : retirée`,
        banqueAide: 'Une démarche ajoutée se place en haut de l’accueil.',   // 30 déc. 2026
        // 1.320 (tri des parcours, Grégoire, 31 déc. 2026) : le mot est le sien ; il joue l'exemple dans la démonstration.
        exemple: 'Voir un exemple'
    });

    // 1.320 (tri des parcours, Grégoire, 31 déc. 2026, « Une démarche, et SOLO à part ») : « Automatiser tes commentaires »
    // quitte les parcours et devient une démarche. Elle garde le guide de l'ancien parcours (js/parcours-commentaires.js, ses
    // bulles validées le 22 nov. 2026), lancé d'ici sur les vraies données. Ces mots-ci : validés par Grégoire, 31 déc. 2026, 20 h 49.
    const MOTS_COMMENTAIRES = Object.freeze({
        phrase: 'Règle un critère qui compte ce que tu relèves, puis laisse l’application écrire le commentaire.',
        etapes: Object.freeze([
            { id: 'critere', titre: 'Ton critère algorithmique', texte: 'Dans ta grille, règle ce que tu comptes, tes codes et la note.', lien: 'Commencer', lienFait: 'Revoir' },
            { id: 'production', titre: 'Une première production', texte: 'Pose tes codes sur une production : le commentaire s’écrit.', lien: 'Continuer', lienFait: 'Refaire' }
        ])
    });

    /** Ses deux étapes, lues : une grille porte un critère algorithmique ; le guide a été suivi jusqu'au bout. */
    function etapesDesCommentaires() {
        const grilles = (typeof obtenirDonneesSelonMode === 'function' && obtenirDonneesSelonMode('grillesTemplates')) || [];
        const critere = grilles.some((g) => g && Array.isArray(g.criteres) && g.criteres.some((c) => c && c.type === 'algorithmique'));
        const guide = !!window.Assistance && window.Assistance.etatDe('commentaires').etat === 'fait';
        return [critere, guide].map((faite, i) => {
            const m = MOTS_COMMENTAIRES.etapes[i];
            return { id: m.id, titre: m.titre, texte: m.texte, lien: faite ? m.lienFait : m.lien, faite, etat: '', ton: '' };
        });
    }

    const VS = () => window.VueSimple;
    const DG = () => window.DemarcheGrille;
    const DC = () => window.DemarcheCartouche;
    const DE = () => window.DemarcheEchelle;
    const DK = () => window.DemarcheCarte;
    const DP = () => window.DemarcheProduction;
    const DR = () => window.DemarcheRecevoir;
    const DCL = () => window.DemarcheClasse;
    const DD = () => window.DemarcheDebuter;
    const faite = (etapes, id) => etapes.some((e) => e.id === id && e.faite);

    const DEMARCHES = Object.freeze([
        // 31 déc. 2026 : « Débuter avec Luciole » (js/demarche-debuter.js), seule sur l'accueil d'un espace encore vide. Finie,
        // elle se replie sous « Ton accueil est prêt » et offre de se retirer.
        Object.freeze({
            id: 'debuter-avec-luciole',
            titre: 'Débuter avec Luciole',
            phrase: () => DD().MOTS.phrase,
            titreReplie: () => DD().MOTS.prete,
            etapes: () => DD().etapes(),
            enRoute: (etapes) => etapes.every((e) => e.faite),
            ouvrir: (etape) => DD().aller(etape),
            dates: () => false,
            fin: () => DD().MOTS.fin
        }),
        Object.freeze({
            id: 'construire-une-note',
            titre: 'Construire une note',
            phrase: () => VS().MOTS.sousTitreAccueil,
            etapes: () => VS().etapes(),
            enRoute: (etapes) => faite(etapes, 'classe') && faite(etapes, 'pratique'),
            ouvrir: (etape) => VS().aller(etape),
            dates: (etapes) => faite(etapes, 'classe'),
            poserLesDates: () => VS().poserLesDates(),
            suite: Object.freeze({ etape: 'resultats', mot: () => VS().MOTS.pratiqueSuite })
        }),
        // 30 déc. 2026 : « Mettre ta classe en place » (js/demarche-classe.js). Sa première étape est celle de « Construire une note ».
        Object.freeze({
            id: 'mettre-ta-classe-en-place',
            titre: 'Mettre ta classe en place',
            phrase: () => DCL().MOTS.phrase,
            etapes: () => DCL().etapes(),
            enRoute: (etapes) => etapes.every((e) => e.faite),
            ouvrir: (etape) => DCL().aller(etape),
            dates: () => false,   // ses dates sont dans sa première étape
            exemple: 'classe',
            suite: Object.freeze({ etape: 'presences', mot: () => DCL().MOTS.etapes[2].lienFait })
        }),
        // 31 déc. 2026 : « Planifier un cours » (js/demarche-carte.js), la carte d'alignement, de son point de départ à sa mise en service.
        Object.freeze({
            id: 'planifier-un-cours',
            titre: 'Planifier un cours',
            parObjet: true,
            phrase: () => (DK().nomEnChantier() ? DK().MOTS.enChantier(DK().nomEnChantier()) : DK().MOTS.phrase),
            titreReplie: () => DK().MOTS.prete(DK().nomEnChantier()),
            etapes: () => DK().etapes(),
            enRoute: (etapes) => etapes.every((e) => e.faite),
            ouvrir: (etape) => DK().aller(etape),
            dates: () => false,
            enChantier: () => !!DK().nomEnChantier(),
            autre: () => DK().MOTS.autre,
            recommencer: () => DK().recommencer()
        }),
        // 30 déc. 2026 : une grille à la fois, « Construire une grille » (js/demarche-grille.js).
        Object.freeze({
            id: 'construire-une-grille',
            titre: 'Construire une grille',
            parObjet: true,
            phrase: () => (DG().nomEnChantier() ? DG().MOTS.enChantier(DG().nomEnChantier()) : DG().MOTS.phrase),
            titreReplie: () => DG().MOTS.prete(DG().nomEnChantier()),
            etapes: () => DG().etapes(),
            enRoute: (etapes) => etapes.every((e) => e.faite),
            ouvrir: (etape) => DG().aller(etape),
            dates: () => false,
            exemple: 'evaluer',
            enChantier: () => !!DG().nomEnChantier(),
            autre: () => DG().MOTS.autre,
            recommencer: () => DG().recommencer()
        }),
        // 31 déc. 2026 : « Construire une échelle » (js/demarche-echelle.js), de ses niveaux à son emploi.
        Object.freeze({
            id: 'construire-une-echelle',
            titre: 'Construire une échelle',
            parObjet: true,
            phrase: () => (DE().nomEnChantier() ? DE().MOTS.enChantier(DE().nomEnChantier()) : DE().MOTS.phrase),
            titreReplie: () => DE().MOTS.prete(DE().nomEnChantier()),
            etapes: () => DE().etapes(),
            enRoute: (etapes) => etapes.every((e) => e.faite),
            ouvrir: (etape) => DE().aller(etape),
            dates: () => false,
            enChantier: () => !!DE().nomEnChantier(),
            autre: () => DE().MOTS.autre,
            recommencer: () => DE().recommencer()
        }),
        // 30 déc. 2026 : « Construire une cartouche » (js/demarche-cartouche.js). Associée, elle est prête, même incomplète.
        Object.freeze({
            id: 'construire-une-cartouche',
            titre: 'Construire une cartouche',
            parObjet: true,
            phrase: () => (DC().nomEnChantier() ? DC().MOTS.enChantier(DC().nomEnChantier()) : DC().MOTS.phrase),
            titreReplie: () => DC().MOTS.prete(DC().nomEnChantier()),
            etapes: () => DC().etapes(),
            enRoute: (etapes) => faite(etapes, 'relecture'),
            ouvrir: (etape) => DC().aller(etape),
            dates: () => false,
            exemple: 'evaluer',
            enChantier: () => !!DC().nomEnChantier(),
            autre: () => DC().MOTS.autre,
            recommencer: () => DC().recommencer()
        }),
        // 30 déc. 2026 : « Préparer une production » (js/demarche-production.js), de son nom à ses consignes transmises.
        Object.freeze({
            id: 'preparer-une-production',
            titre: 'Préparer une production',
            parObjet: true,
            phrase: () => (DP().nomEnChantier() ? DP().MOTS.enChantier(DP().nomEnChantier()) : DP().MOTS.phrase),
            titreReplie: () => DP().MOTS.prete(DP().nomEnChantier()),
            etapes: () => DP().etapes(),
            enRoute: (etapes) => etapes.every((e) => e.faite),
            ouvrir: (etape) => DP().aller(etape),
            dates: () => false,
            exemple: 'evaluer',
            enChantier: () => !!DP().nomEnChantier(),
            autre: () => DP().MOTS.autre,
            recommencer: () => DP().recommencer()
        }),
        // 30 déc. 2026 : « Recevoir les productions » (js/demarche-recevoir.js), des fichiers déposés à la dernière évaluation.
        Object.freeze({
            id: 'recevoir-les-productions',
            titre: 'Recevoir les productions',
            parObjet: true,
            phrase: () => (DR().nomEnChantier() ? DR().MOTS.enChantier(DR().nomEnChantier()) : DR().MOTS.phrase),
            titreReplie: () => DR().MOTS.prete(DR().nomEnChantier()),
            etapes: () => DR().etapes(),
            enRoute: (etapes) => etapes.every((e) => e.faite),
            ouvrir: (etape) => DR().aller(etape),
            dates: () => false,
            exemple: 'recevoir',
            enChantier: () => !!DR().nomEnChantier(),
            autre: () => DR().MOTS.autre,
            recommencer: () => DR().recommencer()
        }),
        // 1.320 : « Automatiser tes commentaires », le guide de l'ancien parcours (voir `MOTS_COMMENTAIRES`).
        Object.freeze({
            id: 'automatiser-tes-commentaires',
            titre: 'Automatiser tes commentaires',
            phrase: () => MOTS_COMMENTAIRES.phrase,
            etapes: () => etapesDesCommentaires(),
            enRoute: (etapes) => etapes.every((e) => e.faite),
            ouvrir: () => window.Assistance.guiderExemple('commentaires'),
            dates: () => false,
            exemple: 'commentaires'
        })
    ]);

    const DEBUTER = DEMARCHES[0].id, NOTE = DEMARCHES[1].id;
    const parId = (id) => DEMARCHES.find((d) => d.id === id) || null;
    const esc = (t) => echapperHtml(t == null ? '' : String(t));

    /* ============================ Fonctions pures (éprouvées par Vitest) ============================ */

    /** Les identifiants rangés, sans doublon ; une valeur absente ou abîmée ne donne aucune démarche. */
    function rangees(valeur) {
        const cartes = valeur && typeof valeur === 'object' && Array.isArray(valeur.cartes) ? valeur.cartes : [];
        return cartes.filter((id, i) => typeof id === 'string' && id && cartes.indexOf(id) === i);
    }

    /** Les gestes faits dans « Débuter avec Luciole » (`debut`), sans doublon. */
    function gestes(valeur) {
        const faits = valeur && typeof valeur === 'object' && Array.isArray(valeur.debut) ? valeur.debut : [];
        return faits.filter((g, i) => typeof g === 'string' && g && faits.indexOf(g) === i);
    }

    /** Ce qui se range : les démarches, et les gestes de « Débuter avec Luciole » quand il y en a. */
    function aRanger(cartes, faits) {
        return faits.length ? { version: 1, cartes, debut: faits } : { version: 1, cartes };
    }

    /** Une démarche de plus (à la fin) ou de moins. Une démarche inconnue de cette version reste rangée ; les gestes aussi. */
    function avecOuSans(valeur, id) {
        const cartes = rangees(valeur);
        return aRanger(cartes.includes(id) ? cartes.filter((x) => x !== id) : [...cartes, id], gestes(valeur));
    }

    /** Un geste de plus, une seule fois. */
    const avecLeGeste = (valeur, geste) => aRanger(rangees(valeur), [...gestes(valeur).filter((g) => g !== geste), geste]);

    /**
     * La démarche de départ : « Débuter avec Luciole » à la toute première ouverture (rien de choisi, rien de bâti) ; « Construire
     * une note » pour qui vivait dans l'ancienne vue simple, et connaît donc déjà Luciole (Grégoire, 31 déc. 2026, 14 h 31).
     */
    const depart = ({ choix, marque, vide }) => (vide && choix !== 'simple' && marque !== 'simple' ? DEBUTER : NOTE);

    /** La première étape qui n'est pas faite : elle porte le seul bouton plein. */
    const prochaine = (etapes) => (etapes.find((e) => !e.faite) || {}).id || '';

    /* ============================ Lecture et écriture ============================ */

    const enDemo = () => typeof estEnModeDemo === 'function' && estEnModeDemo();
    let dansLaDemo = null;   // le choix fait dans la démonstration : le temps de la visite

    function lire() {
        if (enDemo()) return dansLaDemo;
        try { return db.getSync(CLE, null); } catch (e) { return null; }
    }

    function ecrire(valeur, options) {
        if (enDemo()) { dansLaDemo = valeur; return; }
        window.sauvegarderDonneesSelonMode(CLE, valeur, options);
    }

    /**
     * L'accueil de départ, posé une seule fois, comme un vrai choix : la première démarche ouverte et deux outils, à la
     * première ouverture et pour qui vivait dans la vue simple (`VueSimpleDonnees.accueilAllege`). Appelé à chaque dessin de
     * l'accueil : un codex qu'on vient d'ouvrir est jugé à son tour. Un choix déjà rangé, même vide, n'est jamais touché.
     */
    function mettreEnPlace() {
        const D = window.VueSimpleDonnees;
        if (!D || !VS() || window.dbReady !== true || enDemo() || lire() !== null) return;
        let choix = null;
        try { choix = window.localStorage.getItem(D.CLE_CHOIX); } catch (e) { /* stockage refusé : aucun choix */ }
        const pilote = typeof navigator !== 'undefined' && navigator.webdriver === true;
        const vide = D.applicationVide(db.getSync('trimestres', [])), marque = db.getSync(D.CLE_MARQUE, null);
        if (!D.accueilAllege({ choix, vide, marque, pilote })) return;
        ecrire(avecOuSans(null, depart({ choix, marque, vide })), { discret: true });
        if (window.AccueilOutils) window.AccueilOutils.poserLeDepartAllege();
        if (window.VuesEcrans) window.VuesEcrans.mettreEnPlace();
    }

    /**
     * Un codex vient d'être ouvert (codex.js). Ce que son fichier porte est déjà là. Ce qu'il ne porte pas et que cet appareil
     * avait reçu d'office à sa première ouverture s'en va : le prochain dessin juge l'accueil de la personne à qui est le
     * codex (`mettreEnPlace`). Un accueil composé à la main sur l'appareil reste.
     * @param {Object} fichier - les données du codex ouvert
     */
    async function apresOuvertureDUnCodex(fichier) {
        if (enDemo()) return;
        const pose = lire();
        const dOffice = rangees(pose).length === 1 && [DEBUTER, NOTE].includes(rangees(pose)[0]) && !gestes(pose).length;
        if (!(CLE in fichier) && dOffice) await db.remove(CLE);
        if (window.AccueilOutils) await window.AccueilOutils.apresOuvertureDUnCodex(fichier);
        if (window.VuesEcrans) await window.VuesEcrans.apresOuvertureDUnCodex(fichier);
    }

    const choisies = () => (VS() ? rangees(lire()).map(parId).filter(Boolean) : []);

    /* ============================ Dessin ============================ */

    const deplis = new Set();   // les démarches dépliées à la main, le temps de la visite

    const COCHE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

    /** Le « − » qui retire la démarche pendant qu'on personnalise (Grégoire, 30 déc. 2026) : au coin de sa première carte, comme pour un outil. */
    const pastilleHTML = (demarche) => `<button type="button" class="auj-to-pastille" data-action="AccueilDemarches.retirer" data-param="${esc(demarche.id)}" aria-label="${esc(MOTS.retirer + ' ' + demarche.titre)}"><i></i></button>`;

    function etapeHTML(demarche, e, i, laProchaine, relie) {
        const classes = ['aud-etape', e.faite ? 'aud-etape--faite' : '', e.id === laProchaine ? 'aud-etape--ici' : '', relie ? 'aud-etape--reliee' : ''].filter(Boolean).join(' ');
        return `<li class="${classes}">${i === 0 ? pastilleHTML(demarche) : ''}
            <span class="aud-rang">${e.faite ? `${COCHE}<span class="u-lecteur-ecran">Étape ${i + 1}, faite</span>` : i + 1}</span>
            <h4 class="aud-etape-titre">${esc(e.titre)}</h4>
            <p class="aud-etape-texte">${esc(e.texte)}</p>
            ${e.etat ? `<p class="aud-etape-etat">${esc(e.etat)}</p>` : ''}
            <button type="button" class="btn ${e.id === laProchaine ? 'btn-principal' : 'btn-neutre'} aud-bouton" data-action="AccueilDemarches.ouvrir" data-param="${esc(demarche.id + '|' + e.id)}">${esc(e.lien)}</button>
        </li>`;
    }

    /** « Voir un exemple » : seulement si la démarche en a un, et qu'il est bien un exemple (un banc peut le rouvrir comme parcours). */
    const aUnExemple = (demarche) => !!demarche.exemple && !!window.Assistance && typeof window.Assistance.estExemple === 'function' && window.Assistance.estExemple(demarche.exemple);
    const boutonExempleHTML = (demarche) => (aUnExemple(demarche)
        ? `<button type="button" class="auj-lien aud-exemple" data-action="AccueilDemarches.voirExemple" data-param="${esc(demarche.id)}">${MOTS.exemple}</button>` : '');

    const boutonPliHTML = (demarche, ouvert) => `<button type="button" class="auj-lien aud-pli" data-action="AccueilDemarches.plier" data-param="${esc(demarche.id)}" aria-expanded="${ouvert}">${ouvert ? MOTS.replier : MOTS.voir}</button>`;

    /** « Construire une autre grille » : l'objet commencé reste où il est rangé, la démarche repart. */
    const boutonAutreHTML = (demarche, classe) => `<button type="button" class="btn ${classe} aud-bouton" data-action="AccueilDemarches.recommencer" data-param="${esc(demarche.id)}">${esc(demarche.autre())}</button>`;

    function ouverteHTML(demarche, etapes, pliable, datesPosees) {
        const laProchaine = prochaine(etapes);
        const cartes = etapes.map((e, i) => etapeHTML(demarche, e, i, laProchaine, i > 0 && etapes[i - 1].faite)).join('');
        const dates = !datesPosees && demarche.dates(etapes)
            ? `<p class="aud-dates"><span>${MOTS.dates}</span> <button type="button" class="btn btn-neutre aud-bouton" data-action="AccueilDemarches.poserLesDates" data-param="${esc(demarche.id)}">${MOTS.datesLien}</button></p>` : '';
        return `<div class="aud-tete"><h3 class="aud-nom" tabindex="-1">${esc(demarche.titre)}</h3><span class="aud-gestes">${boutonExempleHTML(demarche)}${pliable ? boutonPliHTML(demarche, true) : ''}</span></div>
            <p class="auj-attenue aud-phrase">${esc(demarche.phrase())}</p>
            <ol class="aud-etapes${etapes.length === 3 ? ' aud-etapes--trois' : ''}">${cartes}</ol>${dates}${demarche.parObjet && demarche.enChantier() ? `<p class="aud-dates">${boutonAutreHTML(demarche, 'btn-neutre')}</p>` : ''}`;
    }

    /** Repliée : une rangée, avec les étapes et leur avancement. */
    function replieeHTML(demarche, etapes) {
        const maillons = etapes.map((e) => `<li class="aud-maillon${e.faite ? ' aud-etape--faite' : ''}"><button type="button" class="aud-maillon-bouton" data-action="AccueilDemarches.ouvrir" data-param="${esc(demarche.id + '|' + e.id)}">
            <span class="aud-rang">${e.faite ? COCHE : ''}</span><span>${esc(e.titre)}${e.etat ? ` <span class="aud-maillon-etat">${esc(e.etat)}</span>` : ''}${e.faite ? '<span class="u-lecteur-ecran">, faite</span>' : ''}</span></button></li>`).join('');
        const suite = demarche.parObjet ? boutonAutreHTML(demarche, 'btn-neutre')
            : demarche.fin ? `<button type="button" class="btn btn-neutre aud-bouton" data-action="AccueilDemarches.retirer" data-param="${esc(demarche.id)}">${esc(demarche.fin())}</button>`
            : `<button type="button" class="btn btn-principal aud-bouton" data-action="AccueilDemarches.ouvrir" data-param="${esc(demarche.id + '|' + demarche.suite.etape)}">${esc(demarche.suite.mot())}</button>`;
        return `${pastilleHTML(demarche)}<div class="aud-tete"><h3 class="aud-nom" tabindex="-1">${esc(demarche.titreReplie ? demarche.titreReplie() : demarche.titre)}</h3>
                <span class="aud-gestes">${boutonExempleHTML(demarche)}${boutonPliHTML(demarche, false)}${suite}</span></div>
            <ol class="aud-maillons">${maillons}</ol>`;
    }

    /**
     * La section, pour l'accueil. Repliée d'elle-même quand la démarche est en route ET que les dates sont posées.
     * @param {boolean} datesPosees - le trimestre actif a ses dates (l'agenda a de quoi se montrer)
     * @returns {{html: string, repliee: boolean}|null} null sans démarche choisie ; `repliee` : l'agenda passe devant
     */
    function generer(datesPosees) {
        const montrees = choisies();
        if (!montrees.length) return null;
        let toutesRepliables = true;
        const blocs = montrees.map((d) => {
            const etapes = d.etapes();
            const pliable = (datesPosees || !!d.parObjet || !!d.fin) && d.enRoute(etapes);
            if (!pliable && !d.parObjet) toutesRepliables = false;
            const repliee = pliable && !deplis.has(d.id);
            return `<div${repliee ? ' class="aud-demarche--repliee"' : ''} data-demarche="${esc(d.id)}">${repliee ? replieeHTML(d, etapes) : ouverteHTML(d, etapes, pliable, datesPosees)}</div>`;
        }).join('');
        const reglage = !!window.AccueilOutils && window.AccueilOutils.enReglage();
        const html = `<section class="aud${reglage ? ' aud--reglage' : ''}" id="aud" aria-labelledby="aud-titre">
            <h2 class="auj-section-titre aud-titre" id="aud-titre">${MOTS.titre} <span class="aud-precision">${MOTS.precision}</span></h2>${blocs}</section>`;
        return { html, repliee: toutesRepliables };
    }

    /** Les démarches dans la banque de « Tes raccourcis », en tête. */
    function banqueHTML() {
        if (!VS()) return '';
        const la = rangees(lire());
        const puces = DEMARCHES.map((d) => {
            const presente = la.includes(d.id);
            return `<button type="button" class="aud-puce" data-action="AccueilDemarches.basculer" data-param="${esc(d.id)}" aria-pressed="${presente}"><span>${esc(d.titre)}</span><span class="aud-puce-etat">${presente ? MOTS.retirer : MOTS.ajouter}</span></button>`;
        }).join('');
        return `<h4 class="auj-to-banque-genre">${MOTS.banque}</h4><p class="auj-attenue auj-to-banque-aide">${MOTS.banqueAide}</p><div class="auj-to-puces">${puces}</div>`;
    }

    /* ============================ Gestes ============================ */

    /** Redessine l'accueil ; le bouton touché reste sous le doigt, avec le focus, même si la page s'allonge au-dessus de lui. */
    function redessiner(selecteur) {
        const avant = document.querySelector(selecteur);
        const haut = avant ? avant.getBoundingClientRect().top : null;
        window.redessinerAccueilSiVisible();
        const apres = document.querySelector(selecteur);
        if (!apres) return;
        apres.focus({ preventScroll: true });
        if (haut !== null) window.scrollBy(0, apres.getBoundingClientRect().top - haut);
    }

    /** Amène à l'écran la démarche qu'on vient d'ajouter : elle se place en haut, bien au-dessus de la banque. */
    function montrer(id) {
        const bloc = document.querySelector(`[data-demarche="${id}"]`);
        if (!bloc) return;
        bloc.querySelector('.aud-nom').focus({ preventScroll: true });
        const premiere = !bloc.previousElementSibling || !bloc.previousElementSibling.matches('[data-demarche]');
        const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        (premiere ? bloc.parentElement : bloc).scrollIntoView({ block: 'start', behavior: calme ? 'auto' : 'smooth' });
    }

    /** Range le choix ; « Annuler » (accueil-outils.js) saura remettre celui d'avant, chaque démarche à sa place. */
    function changer(id) {
        const avant = rangees(lire());
        window.AccueilOutils.noterPourAnnuler(() => {
            ecrire(aRanger(avant, gestes(lire())), { geste: GESTE });
            redessiner('[data-to="annuler"]');
            if (avant.includes(id)) montrer(id);
        });
        ecrire(avecOuSans(lire(), id), { geste: GESTE });
    }

    const direRetiree = (id) => window.AccueilOutils.avis(MOTS.retiree(parId(id).titre));

    /**
     * Depuis la banque : ajoute la démarche à l'accueil, ou l'en retire. Ajoutée, la page y mène (Grégoire, 30 déc. 2026 :
     * « on ne voit pas cet ajout ») ; retirée, la banque reste sous le doigt.
     */
    function basculer(id) {
        if (!parId(id)) return;
        changer(id);
        redessiner(`.aud-puce[data-param="${id}"]`);
        if (rangees(lire()).includes(id)) montrer(id); else direRetiree(id);
        window.mesurerGesteSi?.(rangees(lire()).includes(id), 'Démarche ajoutée');
    }

    /* ---------- Pour « Débuter avec Luciole » (js/demarche-debuter.js), hors de l'accueil ---------- */

    /** Une démarche de plus ou de moins, choisie dans l'étape 2. */
    function basculerHorsAccueil(id) {
        if (parId(id)) ecrire(avecOuSans(lire(), id), { geste: GESTE });
    }

    /** Un geste de la démarche vient d'être fait ; déjà rangé, rien ne s'écrit. */
    function noterDebut(geste) {
        if (!gestes(lire()).includes(geste)) ecrire(avecLeGeste(lire(), geste), { discret: true });
    }

    /** Par le « − » de la démarche : la page ne bouge pas, le focus passe à la démarche qui reste, sinon à « Terminé ». */
    function retirer(id) {
        if (!parId(id) || !rangees(lire()).includes(id)) return;
        changer(id);
        window.redessinerAccueilSiVisible();
        (document.querySelector('.aud .auj-to-pastille') || document.querySelector('[data-to="reglage"]')).focus({ preventScroll: true });
        direRetiree(id);
    }

    function plier(id) {
        if (!parId(id)) return;
        if (!deplis.delete(id)) deplis.add(id);
        redessiner(`.aud-pli[data-param="${id}"]`);
    }

    /** « démarche|étape » : ouvre l'écran de l'étape. */
    function ouvrir(param) {
        const [id, etape] = String(param || '').split('|');
        const demarche = parId(id);
        if (!demarche) return;
        demarche.ouvrir(etape);
        // Le compteur de pages : après le tour, quand l'écran de l'étape est la page courante (le geste porte son adresse).
        setTimeout(() => window.mesurerGeste?.('Démarche ouverte'), 0);
    }

    /** « Voir un exemple » : l'exemple de la démarche, joué dans la démonstration (js/assistance.js en tient les gardes). */
    function voirExemple(id) {
        const demarche = parId(id);
        if (demarche && aUnExemple(demarche)) window.Assistance.voirExemple(demarche.exemple);
    }

    /**
     * La démarche, à sa prochaine étape, sur les vraies données (« Le refaire avec ma classe », à la fin d'un exemple) :
     * la démonstration se referme d'abord ; un import en cours l'en empêche, et rien ne s'ouvre.
     */
    async function commencer(id) {
        const demarche = parId(id);
        if (!demarche) return;
        if (enDemo() && typeof desactiverModeDemo === 'function') await desactiverModeDemo();
        if (enDemo()) return;
        const etapes = demarche.etapes();
        ouvrir(`${id}|${prochaine(etapes) || etapes[0].id}`);
    }

    /** Une démarche par objet repart : le prochain dessin montre sa première étape. Celle qui rend `false` garde son objet (une question a reçu non). */
    async function recommencer(id) {
        const demarche = parId(id);
        if (!demarche || !demarche.recommencer) return;
        const suite = demarche.recommencer();
        if (suite instanceof Promise && (await suite) === false) return;
        deplis.delete(id);
        redessiner(`[data-demarche="${id}"] .btn-principal`);
    }

    /** L'écran de la démarche où les dates du trimestre se posent. */
    function poserLesDates(id) {
        const demarche = parId(id);
        if (demarche) demarche.poserLesDates();
    }

    window.AccueilDemarches = { CLE, MOTS, DEMARCHES, lire, debut: () => gestes(lire()), noterDebut, basculerHorsAccueil, mettreEnPlace, apresOuvertureDUnCodex, generer, banqueHTML, basculer, retirer, plier, ouvrir, voirExemple, commencer, recommencer, poserLesDates, pur: { rangees, gestes, avecOuSans, avecLeGeste, depart, prochaine } };
})();
