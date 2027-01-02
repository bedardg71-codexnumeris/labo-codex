/* ===============================
   MODULE DEMARCHE-ECHELLE : « Construire une échelle », une démarche (étape par étape) de l'accueil
   Date : 31 décembre 2026 (rapport : plans de travail/RAPPORT-2026-12-31-demarche-echelle.md)

   Vocation
     Trois étapes, des niveaux à l'échelle en service. Les niveaux viennent d'une copie, de la personne ou d'une rencontre avec une
     IA ; les pourcentages, les valeurs et les seuils sont à elle ; la relecture précède l'emploi, un geste explicite : une
     production (cumulative, hybride) ou toutes les cibles (« Par standards »). Registre : `accueil-demarches.js` ; cadre :
     `demarche-cadre.js` ; règles et écritures : `echelles-par-etapes.js`.

   LES COCHES se lisent dans les données : au moins deux niveaux nommés, aux codes différents ; tous les nombres remplis ; l'échelle
     associée ou adoptée. Un nombre manquant ne bloque pas la relecture, mais l'échelle ne s'emploie que complète.

   DONNÉE : `echelleEnChantier` (par trimestre), { version: 1, echelleId, depart, nom, sansDonnee, brouillon, ajouts }. Seul
     écrivain : ce module. `brouillon` ({ niveaux, seuilSuffisance, seuilMaitrise, depuis }) tient l'échelle tant qu'elle est
     incomplète (#574) ; complète, elle passe en base et le brouillon s'efface. Celle de la base fait foi si la fiche l'a changée depuis.

   UNE ÉCHELLE QUI A SERVI (évaluations, cartouches, niveaux inscrits, autre pratique) se lit ici et se change dans sa fiche.

   Sécurité : toute valeur interpolée passe par `esc` (`echapperHtml`) ; aucun gestionnaire en ligne (dispatcher de main.js).
   MOTS : ceux de la maquette essayée par Grégoire (31 déc. 2026) ; les autres sont PROPOSÉS (rapport).
   =============================== */
(function () {
    'use strict';

    const CLE = 'echelleEnChantier';
    const SECTION = 'demarche-echelle';
    const AUCUN = 'aucun';
    const TAILLE_MAX = 1024 * 1024;

    const MOTS = Object.freeze({
        titre: 'Construire une échelle',
        phrase: 'Une échelle dit les niveaux de performance que tu emploies pour évaluer.',
        enChantier: (nom) => `En chantier : ${nom}`,
        prete: (nom) => `${nom} est en service`,
        autre: 'Construire une autre échelle',
        chaine: 'Étapes de ton échelle',
        etapes: [
            { id: 'niveaux', titre: 'Tes niveaux', texte: 'Nomme les niveaux de performance, du plus faible au plus fort.', lien: 'Commencer', lienFait: 'Voir mes niveaux' },
            { id: 'nombres', titre: 'Tes pourcentages et tes seuils', texte: 'Dis où commence chaque niveau, ce qu’il vaut et où se situent la réussite et la maîtrise.', lien: 'Fixer les nombres', lienFait: 'Voir les nombres',
                standards: { titre: 'Tes valeurs et tes seuils', texte: 'Dis ce que vaut chaque niveau et où se situent la réussite et la maîtrise.' } },
            { id: 'employer', titre: 'Relire et employer', texte: 'Relis ton échelle, puis associe-la à une production.', lien: 'Relire', lienFait: 'Relire de nouveau',
                standards: { texte: 'Relis ton échelle, puis adopte-la pour toutes les cibles du cours.' } }
        ],
        sansTrimestre: 'Tes échelles se rangent dans ton trimestre. Donne d’abord le nom de ton cours ; ta liste d’étudiant·es viendra plus tard.',
        nomDeDepart: 'Mon échelle',
        question: 'D’où pars-tu ?',
        departs: [
            { id: 'luciole', titre: 'Je pars d’une échelle de Luciole', texte: 'Tu en modifies une copie : les mots, les niveaux et les nombres.', lien: 'Voir l’échelle' },
            { id: 'coller', titre: 'J’ai déjà mes niveaux', texte: 'Écris-les ou colle-les, un par ligne.', lien: 'Écrire mes niveaux' },
            { id: 'ia', titre: 'Je veux y réfléchir avec une IA', texte: 'Pars avec un guide, reviens avec un fichier.', lien: 'Obtenir le guide pour mon IA' }
        ],
        changer: 'Changer de départ',
        lucioleTitre: 'Choisis une échelle de Luciole',
        lucioleTexte: 'Tu travailles sur une copie : l’échelle de Luciole reste intacte.', sansPratique: 'Le choix dépend de ta pratique de notation, que tu n’as pas encore choisie.',
        partirDe: 'Partir de cette échelle', copiee: 'Ta copie est prête. Change ce que tu veux.',
        rienAJuger: 'Il n’y a rien à juger pour ce critère.',
        collerTitre: 'Écris ou colle tes niveaux', collerChamp: 'Un niveau par ligne, du plus faible au plus fort', collerAide: 'Commence chaque ligne par le code, puis le nom.', collerExemple: 'A : Atteint',
        ranger: 'Ranger mes niveaux', rienColle: 'Écris d’abord tes niveaux.',
        ranges: 'Tes niveaux sont rangés. Relis-les avant de continuer.', sansCode: 'Il manque un code à certains niveaux. Complète-les avant de continuer.',
        iaTitre: 'Réfléchis avec une IA', iaPhrase: 'L’IA reste hors de Luciole : tu travailles avec celle de ton choix, puis tu reviens avec un fichier.',
        iaRetour: 'De retour avec ton fichier', iaRetourTexte: 'L’IA te remet un fichier dont le nom finit par .json. Les niveaux et les nombres y sont : tu les relis avant de continuer.',
        choisirFichier: 'Choisir le fichier', fichierLu: 'Le fichier est lu. Relis chaque niveau avant de continuer.', plusieurs: (n) => `Ce fichier contient ${n} échelles. Luciole a pris la première.`,
        fichierRefuse: 'Luciole ne trouve pas d’échelle dans ce fichier. Demande à l’IA le fichier .json prévu par le skill.',
        nom: 'Nom de l’échelle', nomVide: 'Donne un nom à ton échelle.', nomPris: 'Une autre échelle porte déjà ce nom.',
        ordre: 'Du plus faible au plus fort', ordreAide: 'Le code paraît sur la copie. La description est facultative : elle dit ce que le niveau montre, quel que soit le critère.',
        rang: (i) => `Niveau ${i}`, code: 'Code', nomDuNiveau: 'Nom', description: 'Description', retirer: 'Retirer', retirerNiveau: (n) => `Retirer le niveau ${n}`, ajouter: 'Ajouter un niveau',
        memeCode: 'Deux niveaux ont le même code. Donne un code différent à chacun.',
        dAbordNiveaux: 'Il faut d’abord au moins deux niveaux, chacun avec un code différent et un nom.',
        nombres: 'Où commence chaque niveau et ce qu’il vaut', nombresAide: '« Compte pour » est le nombre qui entre dans le calcul de la note. C’est toi qui le fixes.',
        valeurs: 'Ce que vaut chaque niveau', valeursAide: 'Par standards, la note se calcule avec la valeur de chaque niveau. Les plages ne changent pas la note : Luciole les remplit.',
        aPartirDe: 'À partir de', comptePour: 'Compte pour', nombre: 'Écris un nombre de 0 à 100.',
        plage: (de, a) => `de ${de} à ${a}`, debut: (de) => `à partir de ${de}`,
        zero: 'Rien à juger pour ce critère : aucun pourcentage ne donne ce niveau, tu le choisis.',
        integrite: 'Tout le travail est non recevable (plagiat, IA non autorisée) ? Ce n’est pas un niveau de l’échelle : tu le marques dans « Intégrité académique », au moment d’évaluer.',
        seuils: 'Seuils de réussite et de maîtrise', choisirNiveau: 'Choisir un niveau',
        suffisance: 'Seuil minimal de réussite', suffisanceAide: 'À partir de ce niveau, c’est réussi.',
        maitrise: 'Seuil de maîtrise', maitriseAide: 'À partir de ce niveau, la qualité des résultats devient stable d’une production à l’autre.',
        sansDonnee: 'Niveau « sans donnée »', sansDonneeAide: 'Le niveau qui dit qu’il n’y a encore rien à juger. Il se distingue d’une performance faible.', sansDonneePlusTard: 'Il sert seulement en « Par standards ».',
        aucun: 'Aucun de mes niveaux ne dit cela',
        manques: { debuts: 'des débuts de plage', debutsQuiMontent: 'des débuts de plage qui montent d’un niveau au suivant', valeurs: 'des valeurs à « Compte pour »', valeursQuiMontent: 'des valeurs qui montent d’un niveau au suivant',
            suffisance: 'le seuil minimal de réussite', maitrise: 'le seuil de maîtrise', ordreDesSeuils: 'un seuil de maîtrise au moins aussi haut que le seuil minimal de réussite',
            sansDonnee: 'le niveau « sans donnée »', sansDonneeAZero: 'un niveau « sans donnée » qui compte pour 0\u00a0%' },
        plusTard: (manque) => `Il manque ${manque}. Tu peux continuer et compléter plus tard.`,
        reglee: (s, m) => `réussite à ${s}, maîtrise à ${m}`, niveaux: (codes) => `${codes.length} niveau${codes.length > 1 ? 'x' : ''} : ${codes.join(', ')}`,
        servie: 'Cette échelle a déjà servi', servieTexte: 'Changer ses niveaux ou ses nombres pourrait changer des notes : ce choix se fait dans sa fiche détaillée, pas ici.', fiche: 'Ouvrir la fiche détaillée',
        manqueNiveaux: 'Il manque tes niveaux.',
        relire: 'Relis comme ton étudiant·e', modifier: 'Modifier ces niveaux',
        avant: 'Avant de t’en servir', avantTexte: (manque) => `Il manque ${manque}. Sans ces choix, Luciole ne peut pas calculer une note avec cette échelle.`, completer: 'Compléter',
        associer: 'Associer à une production', aucuneProduction: 'Ce cours n’a pas encore de production.', nouvelle: '+ Nouvelle production',
        utilise: (nom) => `utilise ${nom}`, dejaDans: (nom, n) => `${nom ? `emploie déjà ${nom} dans` : 'a déjà'} ${n} évaluation${n > 1 ? 's' : ''}`, dejaCartouche: (nom) => `emploie déjà ${nom} avec une cartouche`,
        siennes: (n) => `sert déjà dans ${n} évaluation${n > 1 ? 's' : ''}`, sienneCartouche: 'sert déjà avec une cartouche',
        pasRemplacee: 'Luciole ne remplace pas ici une échelle qui a déjà servi : cela pourrait changer des notes.', lesProductions: 'Ouvrir Conception › Productions',
        cibles: 'Toutes les cibles du cours', ciblesTexte: 'Par standards, la même échelle sert pour toutes les cibles.', actuelle: (nom) => `Ta pratique emploie ${nom}. Elle reste dans Conception › Échelles de performance.`,
        adopter: 'Adopter cette échelle', adoptee: 'Cette échelle est adoptée.',
        autreSert: 'Une autre échelle sert déjà', autreSertTexte: (n, nom) => `Des niveaux sont déjà inscrits pour ${n} étudiant·e${n > 1 ? 's' : ''}${nom ? ` avec ${nom}` : ''}. La remplacer pourrait changer des notes : ce choix se fait dans la fiche détaillée de ta pratique, pas ici.`,
        pourToutes: 'adoptée pour toutes les cibles', associeeA: (noms) => `associée à ${noms}`,
        echec: 'Ton échelle n’a pas pu être enregistrée.',
        laissee: (nom) => `${nom} reste dans Conception › Échelles de performance.`,
        abandonTitre: (nom) => `Laisser ${nom} ?`, abandonTexte: 'Il lui manque encore des niveaux ou des nombres. Luciole ne la range pas dans tes échelles avant : ce que tu as écrit serait perdu.',
        abandonModifs: 'Tes derniers changements sont incomplets et seraient perdus. L’échelle d’avant reste dans Conception › Échelles de performance.', abandonner: 'Laisser tomber', garder: 'Continuer cette échelle'
    });

    const { nomDeLaProduction, productionsDuCours, etapeSuivante, clicFini } = window.DemarcheCadre;
    const esc = (t) => echapperHtml(t == null ? '' : String(t));
    const E = () => window.EchelleParEtapes;
    const guillemets = (nom) => `«\u00a0${nom}\u00a0»`;
    const enListe = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} et ${a[a.length - 1]}`);
    const fr = (n) => window.formaterNombre(n);
    const pct = (n) => window.formaterPourcentage(n);

    /* ============================ Lecture ============================ */

    const texteOuVide = (v) => (typeof v === 'string' ? v : '');
    const DEPARTS = MOTS.departs.map((d) => d.id);

    function nettoyer(valeur) {
        const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
        const v = objet(valeur) || {};
        const b = objet(v.brouillon);
        return {
            version: 1, echelleId: texteOuVide(v.echelleId), depart: DEPARTS.includes(v.depart) ? v.depart : '', nom: texteOuVide(v.nom), sansDonnee: texteOuVide(v.sansDonnee), ajouts: objet(v.ajouts) || {},
            brouillon: b && Array.isArray(b.niveaux) ? { niveaux: b.niveaux.map(E().niveau), seuilSuffisance: texteOuVide(b.seuilSuffisance), seuilMaitrise: texteOuVide(b.seuilMaitrise), depuis: texteOuVide(b.depuis) } : null
        };
    }

    const aUnTrimestre = () => cle(CLE) !== CLE;
    const lire = () => { try { return nettoyer(aUnTrimestre() ? db.getSync(cle(CLE), null) : null); } catch (e) { return nettoyer(null); } };
    const ecrire = (change) => window.sauvegarderDonneesSelonMode(CLE, Object.assign(lire(), change), { discret: true });

    /** Le niveau « sans donnée » : celui qu'on a désigné, sinon celui de la pratique qui emploie déjà l'échelle, sinon le « 0 » qui vaut 0. */
    function sansDonneeDe(repere, niveaux, pratique) {
        if (repere.sansDonnee) return repere.sansDonnee;
        if (pratique && repere.echelleId && pratique.configuration.echelleId === repere.echelleId) return String(pratique.configuration.niveauSansDonnee || '');
        return niveaux.some((n) => n.code === '0' && n.valeurCalcul === 0) ? '0' : '';
    }

    /** Ce qu'on est en train d'écrire : le brouillon s'il part de l'échelle telle qu'elle est en base, sinon l'échelle rangée. */
    function contenuEnCours(repere, base, standards) {
        const enBrouillon = !!repere.brouillon && (!base || (base.dateModification || '') === repere.brouillon.depuis);
        const source = (enBrouillon ? repere.brouillon : base) || {};
        return { enBrouillon, niveaux: E().poserLesPlages((source.niveaux || []).filter(Boolean).map(E().niveau), standards), seuilSuffisance: source.seuilSuffisance || '', seuilMaitrise: source.seuilMaitrise || '' };
    }

    /** Qui emploie l'échelle rangée : la pratique pour toutes les cibles, ou des productions. */
    function emploiDe(base, pratique, sansDonnee) {
        const c = pratique && pratique.configuration;
        return {
            adoptee: !!base && !!c && c.echelleId === base.id && E().memeCode(c.niveauSansDonnee, sansDonnee),
            associees: base && !pratique ? productionsDuCours().filter((p) => p.echelleId === base.id) : [],
            aServi: !!base && E().ouElleSert(base.id)
        };
    }

    /** Tout ce que l'écran lit, d'un coup. `standards` : la pratique du groupe est « Par standards » ; `sansPratique` : aucune n'est choisie. */
    function chantier() {
        const repere = lire();
        const pratique = E().pratiqueParStandards();
        const standards = !!pratique;
        const base = E().toutes().find((e) => e.id === repere.echelleId) || null;
        const contenu = contenuEnCours(repere, base, standards);
        const sansDonnee = sansDonneeDe(repere, contenu.niveaux, pratique);
        const nommes = E().niveauxNommes(contenu.niveaux);
        const manques = nommes ? E().manquesDeLEchelle(contenu, standards) : [];
        const dePratique = standards ? E().manqueDuSansDonnee(contenu.niveaux, sansDonnee) : '';
        if (dePratique) manques.push(dePratique);
        const complete = nommes && !manques.length;
        const emploi = emploiDe(base, pratique, sansDonnee);
        return Object.assign(contenu, emploi, {
            repere, pratique, standards, sansPratique: window.designerPratiqueActive().etat !== 'ok', base, sansDonnee, nommes, manques, complete,
            servie: complete && (standards ? emploi.adoptee : emploi.associees.length > 0), nom: base ? base.nom : repere.nom || MOTS.nomDeDepart
        });
    }

    const motsDeLEtape = (i, standards) => Object.assign({}, MOTS.etapes[i], standards ? MOTS.etapes[i].standards : null);

    function lesEtapes() {
        const x = chantier();
        const faites = [x.nommes, x.complete, x.servie];
        const emploi = !x.servie ? '' : x.standards ? MOTS.pourToutes : MOTS.associeeA(enListe(x.associees.map(nomDeLaProduction)));
        const infos = [x.niveaux.length ? MOTS.niveaux(x.niveaux.map((n) => n.code || '?')) : '', x.complete ? MOTS.reglee(x.seuilSuffisance, x.seuilMaitrise) : '', emploi];
        return MOTS.etapes.map((_, i) => { const m = motsDeLEtape(i, x.standards); return { id: m.id, titre: m.titre, texte: m.texte, lien: faites[i] ? m.lienFait : m.lien, faite: faites[i], etat: infos[i], ton: '' }; });
    }

    const nomEnChantier = () => { const x = chantier(); return x.niveaux.length ? x.nom : ''; };

    /* ============================ Le cadre d'un écran (js/demarche-cadre.js) ============================ */

    let _recu = [];          // ce qui vient d'arriver : montré jusqu'au prochain écran
    let _colle = '';         // le texte collé, le temps de la visite
    const _avant = {};       // l'échelle qu'une production employait avant qu'on la coche, le temps de la visite

    const cadre = window.DemarcheCadre.creer({
        module: 'DemarcheEchelle', section: SECTION, mots: MOTS, cles: /(echellesTemplates|productions|pratiquesConfigurables)$/, suite: false,
        aUnTrimestre, objet: () => nomEnChantier(), etapes: lesEtapes,
        rendus: { niveaux: () => etapeNiveauxHTML(), nombres: () => etapeNombresHTML(), employer: () => etapeEmployerHTML() }
    });
    const { hote, poser, bouton, rendre, dire, focus, unALaFois, ouvrirComplet } = cadre;

    /** Les écritures se suivent : un champ quitté coup sur coup attend le précédent, et un écran s'ouvre après la dernière. */
    let _file = Promise.resolve();
    const enFile = (geste) => { const suite = _file.then(geste); _file = suite.catch(() => {}); return suite; };

    async function aller(etape) { await _file; cadre.aller(etape); _recu = []; }

    const titreHTML = (mot) => `<h2 class="vs-titre">${esc(mot)}</h2>`;
    const suiteHTML = (rang, x) => `<p class="vs-gestes">${bouton('aller', etapeSuivante(motsDeLEtape(rang, x.standards)), { param: MOTS.etapes[rang].id, plein: true })}</p>`;
    const versNiveauxHTML = (titre, phrase, mot) => `${titreHTML(titre)}<p class="vs-intro">${esc(phrase)}</p><p class="vs-gestes">${bouton('aller', mot, { param: 'niveaux', plein: true })}</p>`;
    const changerHTML = () => `<p class="vs-gestes">${bouton('partir', MOTS.changer, { param: '' })}</p>`;

    /** Une échelle qui a servi se lit ; elle se change dans sa fiche. */
    function servieHTML(etape, x) {
        const lignes = x.niveaux.map((n) => `<dt><strong>${esc(n.code)}</strong> ${esc(n.nom)}</dt><dd>${etape === 'niveaux' ? esc(n.description) : `${x.standards ? '' : `${esc(plageDe(n, x))}<br>`}${esc(`${MOTS.comptePour} ${pct(n.valeurCalcul)}`)}`}</dd>`).join('');
        return `<div class="vs-bloc"><h3 class="vs-sous-titre">${esc(MOTS.servie)}</h3><p class="vs-note">${esc(MOTS.servieTexte)}</p>${bouton('voirLaFiche', MOTS.fiche, { param: etape })}</div><div class="vs-bloc"><dl class="dc-lu">${lignes}</dl></div>`;
    }

    /* ============================ Étape 1 : les niveaux ============================ */

    const departsHTML = () => `${titreHTML(MOTS.question)}<div class="dg-departs">${MOTS.departs.map((d) => `<section class="vs-bloc dg-depart">
        <h3 class="vs-sous-titre">${esc(d.titre)}</h3><p class="vs-note">${esc(d.texte)}</p>${bouton('partir', d.lien, { param: d.id })}</section>`).join('')}</div>`;

    function lucioleHTML(x) {
        const deux = E().deLuciole();
        const offertes = x.standards ? ['standards'] : x.sansPratique ? ['idme', 'standards'] : ['idme'];
        const blocs = offertes.map((id) => `<div class="vs-bloc"><h3 class="vs-sous-titre">${esc(deux[id].nom)}</h3>
            <p class="vs-note">${deux[id].niveaux.map((n) => `<strong>${esc(n.code)}</strong> ${esc(n.nom)}`).join(', ')}</p>${bouton('copier', MOTS.partirDe, { param: id, aria: `${MOTS.partirDe} : ${deux[id].nom}` })}</div>`).join('');
        return `${titreHTML(MOTS.lucioleTitre)}<p class="vs-intro">${esc(MOTS.lucioleTexte)}${x.sansPratique ? ` ${esc(MOTS.sansPratique)}` : ''}</p>${blocs}<div id="de-retour"></div>${changerHTML()}`;
    }

    const collerHTML = () => `${titreHTML(MOTS.collerTitre)}<div class="vs-bloc"><div class="groupe-form"><label for="de-colle">${esc(MOTS.collerChamp)}</label><p class="vs-note" id="de-colle-aide">${esc(MOTS.collerAide)}</p>
        <textarea id="de-colle" class="controle-form dc-texte" rows="6" aria-describedby="de-colle-aide" placeholder="${esc(MOTS.collerExemple)}" data-on-change="DemarcheEchelle.noterColle">${esc(_colle)}</textarea></div>
        <div id="de-retour"></div><p class="vs-gestes">${bouton('rangerColle', MOTS.ranger, { plein: true })}</p></div>${changerHTML()}`;

    const iaHTML = () => `${titreHTML(MOTS.iaTitre)}<p class="vs-intro">${esc(MOTS.iaPhrase)}</p>${window.BibliothequeIA.zoneHTML('echelle')}
        <div class="vs-bloc"><h3 class="vs-sous-titre">${esc(MOTS.iaRetour)}</h3><p class="vs-note">${esc(MOTS.iaRetourTexte)}</p>
            <input type="file" id="de-fichier" class="u-hide" accept=".json,application/json" data-rechoisir data-on-change="DemarcheEchelle.importer" aria-label="${esc(MOTS.choisirFichier)}">
            ${bouton('choisirFichier', MOTS.choisirFichier, { plein: true })}<div id="de-retour"></div></div>${changerHTML()}`;

    function niveauHTML(n, i) {
        const champ = (nom, mot, reste) => `<div class="groupe-form de-${nom}"><label for="de-${nom}-${i}">${esc(mot)}</label><input type="text" id="de-${nom}-${i}" class="controle-form" autocomplete="off" value="${esc(n[nom])}" data-param="${i}|${nom}" data-on-change="DemarcheEchelle.noter" ${reste}></div>`;
        return `<div class="de-niveau" role="group" aria-label="${esc(MOTS.rang(i + 1))}">${champ('code', MOTS.code, 'maxlength="20"')}${champ('nom', MOTS.nomDuNiveau, 'maxlength="100"')}
            ${bouton('retirer', MOTS.retirer, { param: i, aria: MOTS.retirerNiveau(n.code || i + 1) })}
            <div class="groupe-form de-description"><label for="de-description-${i}">${esc(MOTS.description)}</label><textarea id="de-description-${i}" class="controle-form dc-texte" rows="1" maxlength="500" data-param="${i}|description" data-on-change="DemarcheEchelle.noter">${esc(n.description)}</textarea></div></div>`;
    }

    const recuHTML = () => _recu.map((m, i) => `<p class="${i ? 'vs-note' : 'vs-succes'}" role="status">${esc(m)}</p>`).join('');

    function etapeNiveauxHTML() {
        const x = chantier();
        if (x.aServi) return titreHTML(MOTS.etapes[0].titre) + servieHTML('niveaux', x) + suiteHTML(1, x);
        if (!x.niveaux.length) return x.repere.depart === 'luciole' ? lucioleHTML(x) : x.repere.depart === 'coller' ? collerHTML() : x.repere.depart === 'ia' ? iaHTML() : departsHTML();
        return `${titreHTML(MOTS.etapes[0].titre)}<div id="de-retour">${recuHTML()}</div>
            <div class="vs-bloc"><div class="groupe-form"><label for="de-nom">${esc(MOTS.nom)}</label><input type="text" id="de-nom" class="controle-form" maxlength="200" autocomplete="off" value="${esc(x.nom)}" data-on-change="DemarcheEchelle.renommer"><div id="de-nom-retour"></div></div></div>
            <div class="vs-bloc"><h3 class="vs-sous-titre">${esc(MOTS.ordre)}</h3><p class="vs-note">${esc(MOTS.ordreAide)}</p>${x.niveaux.map(niveauHTML).join('')}<p class="vs-gestes">${bouton('ajouter', MOTS.ajouter)}</p></div>${suiteHTML(1, x)}`;
    }

    /* ============================ Étape 2 : les nombres ============================ */

    const premierDe = (x) => x.niveaux.find((n) => !E().estLeZero(n, x.standards));

    function plageDe(n, x) {
        if (E().estLeZero(n, x.standards)) return MOTS.zero;
        return n.min === '' ? '' : n.max === '' ? MOTS.debut(pct(n.min)) : MOTS.plage(fr(n.min), pct(n.max));
    }

    function nombreHTML(n, i, x) {
        const champ = (nom, mot, fixe) => `<div class="de-nombre"><label for="de-${nom}-${i}">${esc(mot)}<span class="u-lecteur-ecran"> ${esc(n.code)}</span></label><span class="dg-valeur"><input type="text" inputmode="decimal" id="de-${nom}-${i}" class="controle-form" autocomplete="off" value="${esc(fr(n[nom]))}" data-param="${i}|${nom}" data-on-change="DemarcheEchelle.compter"${fixe ? ' readonly' : ''}> %</span></div>`;
        const debut = x.standards || E().estLeZero(n, x.standards) ? '' : champ('min', MOTS.aPartirDe, n === premierDe(x));
        return `<div class="de-ligne"><div class="de-qui"><strong>${esc(n.code)}</strong> ${esc(n.nom)}${x.standards ? '' : `<br><span class="vs-note" data-de-plage="${i}">${esc(plageDe(n, x))}</span>`}</div>${debut}${champ('valeurCalcul', MOTS.comptePour)}</div>`;
    }

    function choixHTML(id, mot, aide, valeur, x, reste) {
        const options = x.niveaux.map((n) => `<option value="${esc(n.code)}"${valeur && E().memeCode(n.code, valeur) ? ' selected' : ''}>${esc(n.code)} · ${esc(n.nom)}</option>`).join('');
        return `<div class="groupe-form"><label for="de-${id}">${esc(mot)}</label><p class="vs-note" id="de-${id}-aide">${esc(aide)}</p><select id="de-${id}" class="controle-form vs-select" aria-describedby="de-${id}-aide" data-param="${id}" data-on-change="DemarcheEchelle.designer"><option value="">${esc(MOTS.choisirNiveau)}</option>${options}${reste || ''}</select></div>`;
    }

    const manqueDit = (x) => enListe(x.manques.map((m) => MOTS.manques[m]));
    const resteDit = (x) => (x.manques.length ? MOTS.plusTard(manqueDit(x)) : '');

    function etapeNombresHTML() {
        const x = chantier();
        const titre = motsDeLEtape(1, x.standards).titre;
        if (!x.nommes) return versNiveauxHTML(titre, MOTS.dAbordNiveaux, MOTS.etapes[0].lienFait);
        if (x.aServi) return titreHTML(titre) + servieHTML('nombres', x) + suiteHTML(2, x);
        const zero = x.niveaux.some((n) => E().estLeZero(n, x.standards));
        const sansDonnee = x.standards || x.sansPratique ? `<div class="vs-bloc">${choixHTML('sansDonnee', MOTS.sansDonnee, MOTS.sansDonneeAide + (x.standards ? '' : ` ${MOTS.sansDonneePlusTard}`), x.sansDonnee, x, `<option value="${AUCUN}"${x.sansDonnee === AUCUN ? ' selected' : ''}>${esc(MOTS.aucun)}</option>`)}</div>` : '';
        return `${titreHTML(titre)}<div id="de-retour"></div><div class="vs-bloc"><h3 class="vs-sous-titre">${esc(x.standards ? MOTS.valeurs : MOTS.nombres)}</h3><p class="vs-note">${esc(x.standards ? MOTS.valeursAide : MOTS.nombresAide)}</p>
            ${x.niveaux.map((n, i) => nombreHTML(n, i, x)).join('')}<div id="de-nombre-retour"></div>${zero ? `<p class="vs-note de-integrite">${esc(MOTS.integrite)}</p>` : ''}</div>
            <div class="vs-bloc"><h3 class="vs-sous-titre">${esc(MOTS.seuils)}</h3>${choixHTML('seuilSuffisance', MOTS.suffisance, MOTS.suffisanceAide, x.seuilSuffisance, x)}${choixHTML('seuilMaitrise', MOTS.maitrise, MOTS.maitriseAide, x.seuilMaitrise, x)}</div>
            ${sansDonnee}<p class="vs-note" id="de-reste" role="status">${esc(resteDit(x))}</p>${suiteHTML(2, x)}`;
    }

    /* ============================ Étape 3 : relire, employer ============================ */

    /** Ce que la production emploie, et ce qui empêche d'y toucher ici. */
    function etatDeLaProduction(p, x) {
        const nomDe = (id) => { const e = E().toutes().find((y) => y.id === id); return e ? guillemets(e.nom) : ''; };
        const b = E().blocage(p, x.base.id);
        const sienne = p.echelleId === x.base.id;
        if (!b) return { bloquee: false, note: sienne || !nomDe(p.echelleId) ? '' : MOTS.utilise(nomDe(p.echelleId)) };
        if (sienne) return { bloquee: true, note: b.evaluations ? MOTS.siennes(b.evaluations) : MOTS.sienneCartouche };
        return { bloquee: true, etrangere: true, note: b.evaluations ? MOTS.dejaDans(nomDe(b.echelleId), b.evaluations) : MOTS.dejaCartouche(nomDe(b.echelleId) || guillemets(b.cartouche)) };
    }

    function productionsHTML(x) {
        const etats = productionsDuCours().map((p) => ({ p, etat: etatDeLaProduction(p, x) }));
        const lignes = etats.map(({ p, etat }) => `<label class="vs-choix"><input type="checkbox" data-param="${esc(p.id)}" data-on-change="DemarcheEchelle.associer"${p.echelleId === x.base.id ? ' checked' : ''}${etat.bloquee ? ' disabled' : ''}>
            <span><strong>${esc(nomDeLaProduction(p))}</strong>${etat.note ? `<br><span class="vs-note">${esc(etat.note)}</span>` : ''}</span></label>`).join('');
        const bloquees = etats.some(({ etat }) => etat.etrangere) ? `<p class="vs-note">${esc(MOTS.pasRemplacee)}</p>${bouton('voirLesProductions', MOTS.lesProductions)}` : '';
        return `<div class="vs-bloc" role="group" aria-label="${esc(MOTS.associer)}"><h3 class="vs-sous-titre">${esc(MOTS.associer)}</h3>${lignes || `<p class="vs-note">${esc(MOTS.aucuneProduction)}</p>`}${bloquees}<p class="vs-gestes">${bouton('nouvelleProduction', MOTS.nouvelle)}</p></div>`;
    }

    function ciblesHTML(x) {
        const inscrits = E().inscritsDeLaPratique(x.pratique);
        const actuelle = E().toutes().find((e) => e.id === x.pratique.configuration.echelleId);
        const autre = actuelle && actuelle.id !== x.base.id ? guillemets(actuelle.nom) : '';
        if (!x.adoptee && inscrits) return `<div class="vs-bloc"><h3 class="vs-sous-titre">${esc(MOTS.autreSert)}</h3><p class="vs-note">${esc(MOTS.autreSertTexte(inscrits, autre))}</p>${bouton('voirLaPratique', MOTS.fiche)}</div>`;
        return `<div class="vs-bloc"><h3 class="vs-sous-titre">${esc(MOTS.cibles)}</h3><p class="vs-note">${esc(MOTS.ciblesTexte)}</p>${autre ? `<p class="vs-note">${esc(MOTS.actuelle(autre))}</p>` : ''}
            ${x.adoptee ? `<p class="vs-succes" role="status">${esc(MOTS.adoptee)}</p>` : bouton('adopter', MOTS.adopter, { plein: true })}</div>`;
    }

    function etapeEmployerHTML() {
        const x = chantier();
        if (!x.nommes) return versNiveauxHTML(MOTS.etapes[2].titre, x.niveaux.length ? MOTS.dAbordNiveaux : MOTS.manqueNiveaux, x.niveaux.length ? MOTS.etapes[0].lienFait : MOTS.etapes[0].lien);
        const lus = x.niveaux.map((n) => `<dt><strong>${esc(n.code)}</strong> ${esc(n.nom)}</dt><dd>${esc(n.description)}</dd>`).join('');
        const emploi = !x.complete ? `<div class="vs-bloc"><h3 class="vs-sous-titre">${esc(MOTS.avant)}</h3><p class="vs-note">${esc(MOTS.avantTexte(manqueDit(x)))}</p>${bouton('aller', MOTS.completer, { param: 'nombres' })}</div>`
            : !x.base ? `<div class="vs-bloc"><p class="vs-erreur" role="alert">${esc(MOTS.echec)}</p></div>` : x.standards ? ciblesHTML(x) : productionsHTML(x);
        return `${titreHTML(MOTS.relire)}<div class="vs-bloc"><h3 class="vs-sous-titre">${esc(x.nom)}</h3><dl class="dc-lu">${lus}</dl>${bouton('aller', MOTS.modifier, { param: 'niveaux' })}</div>${emploi}
            ${x.servie ? `<p class="vs-succes" role="status">${esc(`${MOTS.prete(x.nom)}.`)}</p><p class="vs-gestes">${bouton('accueil', window.DemarcheCadre.MOTS.accueil, { plein: true })}</p>` : ''}`;
    }

    /* ============================ Écrire ============================ */

    /**
     * Change l'échelle en chantier. Complète, elle se range dans Conception ; sinon le brouillon la garde. Adoptée, elle ne se range
     * que si son niveau « sans donnée » tient encore : la pratique ne désigne jamais un niveau absent. Rend vrai si tout est gardé.
     */
    async function changer(muter) {
        const avant = chantier();
        if (avant.aServi) return false;
        const e = { niveaux: avant.niveaux, seuilSuffisance: avant.seuilSuffisance, seuilMaitrise: avant.seuilMaitrise, sansDonnee: avant.repere.sansDonnee || (avant.adoptee ? avant.sansDonnee : '') };
        muter(e);
        e.niveaux = E().poserLesPlages(e.niveaux, avant.standards);
        const adoptee = avant.adoptee && !E().inscritsDeLaPratique(avant.pratique);
        const range = E().niveauxNommes(e.niveaux) && !E().manquesDeLEchelle(e, avant.standards).length && !(adoptee && E().manqueDuSansDonnee(e.niveaux, e.sansDonnee));
        const brouillon = { niveaux: e.niveaux, seuilSuffisance: e.seuilSuffisance, seuilMaitrise: e.seuilMaitrise, depuis: (avant.base && avant.base.dateModification) || '' };
        await ecrire({ brouillon, sansDonnee: e.sansDonnee });   // d'abord : rien ne se perd si l'échelle est refusée
        if (!range) return true;
        const nom = avant.base ? avant.nom : nomLibre(avant.nom);
        const id = await E().ranger({ id: avant.base && avant.base.id, nom, niveaux: e.niveaux, seuilSuffisance: e.seuilSuffisance, seuilMaitrise: e.seuilMaitrise, ajouts: avant.repere.ajouts });
        if (!id) return false;
        await ecrire({ echelleId: id, nom, brouillon: null });
        if (adoptee) await E().adopter(E().toutes().find((y) => y.id === id), e.niveaux.find((n) => E().memeCode(n.code, e.sansDonnee)).code);
        return true;
    }

    /** Un nom libre : « X », puis « X (2) ». */
    function nomLibre(voulu) {
        let nom = voulu;
        for (let i = 2; E().refusDuNom(nom, '') === 'pris'; i++) nom = `${voulu} (${i})`;
        return nom;
    }

    /** Ce qui suit une saisie, sans toucher aux champs : la chaîne, le nom, les plages, ce qui manque. */
    function suivreLaSaisie(garde) {
        const x = chantier();
        cadre.suivreLaChaine();
        const nom = hote().querySelector('.dg-nom strong');
        if (nom) nom.textContent = x.nom;
        hote().querySelectorAll('[data-de-plage]').forEach((n) => { const lu = x.niveaux[Number(n.dataset.dePlage)]; if (lu) n.textContent = plageDe(lu, x); });
        hote().querySelectorAll('[data-action="DemarcheEchelle.retirer"]').forEach((n, i) => { if (x.niveaux[i]) n.setAttribute('aria-label', MOTS.retirerNiveau(x.niveaux[i].code || i + 1)); });
        const reste = document.getElementById('de-reste');
        if (reste) reste.textContent = resteDit(x);
        const codes = x.niveaux.map((n) => n.code.toUpperCase()).filter(Boolean);
        dire('de-retour', !garde ? MOTS.echec : new Set(codes).size < codes.length ? MOTS.memeCode : '', true);
    }

    /** Un nouveau départ : ces niveaux deviennent l'échelle en chantier. */
    async function recevoir(e, messages) {
        await ecrire({ echelleId: '', nom: e.nom || MOTS.nomDeDepart, sansDonnee: '', ajouts: e.ajouts || {}, brouillon: null });
        const garde = await enFile(() => changer((y) => Object.assign(y, { niveaux: e.niveaux.map(E().niveau), seuilSuffisance: e.seuilSuffisance || '', seuilMaitrise: e.seuilMaitrise || '' })));
        _recu = garde ? messages : [];
        rendre();
        if (!garde) dire('de-retour', MOTS.echec, true);
        _recu = [];
        window.scrollTo(0, 0);
    }

    /* ============================ Gestes de l'étape 1 ============================ */

    async function partir(depart) {
        await ecrire({ depart });
        rendre();
        window.scrollTo(0, 0);
        if (depart === 'coller') focus('#de-colle');
    }

    async function copier(id) {
        const source = E().deLuciole()[id];
        if (!source) return;
        source.niveaux.filter((n) => n.code === '0' && !n.description).forEach((n) => { n.description = MOTS.rienAJuger; });
        await recevoir({ niveaux: source.niveaux, seuilSuffisance: source.seuilSuffisance, seuilMaitrise: source.seuilMaitrise, ajouts: { inspireDe: BibliothequeUI.forgerInspireDe(source) } }, [MOTS.copiee]);
    }

    function noterColle(el) { _colle = el.value; }

    async function rangerColle() {
        const niveaux = E().lireLignes(document.getElementById('de-colle').value);
        if (!niveaux.length) { dire('de-retour', MOTS.rienColle, true); focus('#de-colle'); return; }
        await recevoir({ niveaux }, [niveaux.every((n) => n.code) ? MOTS.ranges : MOTS.sansCode]);
        _colle = '';
    }

    const choisirFichier = () => document.getElementById('de-fichier').click();

    async function importer(el) {
        const fichier = el.files && el.files[0];
        if (!fichier) return;
        let lues = [];
        try { if (fichier.size <= TAILLE_MAX) lues = E().echellesDuFichier(JSON.parse((await fichier.text()).replace(/^\uFEFF/, ''))); } catch (e) { lues = []; }
        if (!lues.length) { dire('de-retour', MOTS.fichierRefuse, true); return; }
        const e = window.assainirImportJson(lues[0], 'echelle');
        const ajouts = { description: texteOuVide(e.description) };
        if (e.metadata_cc && e.metadata_cc.auteur_original) ajouts.inspireDe = BibliothequeUI.forgerInspireDe(e);   // l'échelle d'une autre personne garde son nom
        await recevoir({ nom: String(e.nom || '').trim(), niveaux: E().duPlusFaible(e.niveaux.map(E().niveau)), seuilSuffisance: texteOuVide(e.seuilSuffisance).trim(), seuilMaitrise: texteOuVide(e.seuilMaitrise).trim(), ajouts },
            [MOTS.fichierLu].concat(lues.length > 1 ? [MOTS.plusieurs(lues.length)] : []));
    }

    const renommer = (el) => enFile(async () => {
        const x = chantier();
        const nom = el.value.trim();
        const refus = E().refusDuNom(nom, x.base ? x.base.id : '');
        if (!refus && x.base) await E().renommer(x.base.id, nom);
        if (!refus) await ecrire(x.enBrouillon && x.base ? { nom, brouillon: Object.assign({}, x.repere.brouillon, { depuis: E().toutes().find((e) => e.id === x.base.id).dateModification || '' }) } : { nom });
        await clicFini();
        dire('de-nom-retour', refus === 'vide' ? MOTS.nomVide : refus ? MOTS.nomPris : '', true);
        if (!refus) suivreLaSaisie(true);
    });

    /** Un champ d'un niveau. Un code qui change emmène les seuils et le niveau « sans donnée » qui le désignaient. */
    function noter(param, el) {
        const [i, champ] = String(param).split('|');
        const valeur = el.value.trim();
        return enFile(async () => {
            const garde = await changer((e) => {
                const n = e.niveaux[Number(i)];
                if (!n) return;
                if (champ === 'code' && n.code) ['seuilSuffisance', 'seuilMaitrise', 'sansDonnee'].forEach((s) => { if (e[s] && E().memeCode(e[s], n.code)) e[s] = valeur; });
                n[champ] = valeur;
            });
            await clicFini();
            suivreLaSaisie(garde);
        });
    }

    async function ajouter() {
        await enFile(() => changer((e) => e.niveaux.push(E().niveau({}))));
        rendre();
        focus(`#de-code-${chantier().niveaux.length - 1}`);
    }

    async function retirer(i) {
        await enFile(() => changer((e) => {
            const [ote] = e.niveaux.splice(Number(i), 1);
            ['seuilSuffisance', 'seuilMaitrise', 'sansDonnee'].forEach((s) => { if (ote && e[s] && ote.code && E().memeCode(e[s], ote.code)) e[s] = ''; });
        }));
        rendre();
        focus('[data-action="DemarcheEchelle.ajouter"]');
    }

    /* ============================ Gestes des étapes 2 et 3 ============================ */

    function compter(param, el) {
        const [i, champ] = String(param).split('|');
        const lu = E().lireNombre(el.value);
        el.classList.toggle('champ-refuse', lu === null);
        dire('de-nombre-retour', lu === null ? MOTS.nombre : '', true);
        if (lu === null) return undefined;
        return enFile(async () => {
            const garde = await changer((e) => { if (e.niveaux[Number(i)]) e.niveaux[Number(i)][champ] = lu; });
            await clicFini();
            suivreLaSaisie(garde);
        });
    }

    const designer = (quoi, el) => { const code = el.value; return enFile(async () => { const garde = await changer((e) => { e[quoi] = code; }); await clicFini(); suivreLaSaisie(garde); }); };

    let _cases = 0;   // les cases touchées dont l'écriture n'est pas finie

    /** Deux cases touchées coup sur coup s'écrivent toutes les deux, dans l'ordre : l'état se lit au geste. */
    function associer(productionId, el) {
        const cochee = el.checked;
        _cases += 1;
        return enFile(async () => {
            try {
                const x = chantier();
                const p = productionsDuCours().find((y) => y.id === String(productionId));
                if (p && x.base && x.complete) {
                    if (cochee && p.echelleId !== x.base.id) _avant[p.id] = p.echelleId || '';
                    await E().associer(p.id, x.base.id, cochee, _avant[p.id]);
                }
                await clicFini();
            } finally { _cases -= 1; }
            if (_cases) return;   // une autre case attend : redessiner maintenant la décocherait sous le doigt
            rendre();
            focus(`[data-param="${CSS.escape(String(productionId))}"]`);
        });
    }

    async function adopter() {
        await _file;
        const x = chantier();
        const designe = x.niveaux.find((n) => E().memeCode(n.code, x.sansDonnee));
        if (x.complete && x.base && designe) await E().adopter(x.base, designe.code);
        rendre();
        focus('[data-action="DemarcheEchelle.accueil"]');
    }

    function nouvelleProduction() {
        ouvrirComplet('conception', 'productions', 'employer');
        setTimeout(() => { if (cadre.passeParLa()) window.creerNouvelleProduction(); }, 150);
    }

    function voirLaFiche(etape) {
        const { base } = chantier();
        ouvrirComplet('conception', 'echelle-performance', etape);
        setTimeout(() => { if (base && cadre.passeParLa()) window.ouvrirEchelleDepuisListe(base.id); }, 150);   // comme la fiche d'une grille : l'arrivée remet la liste
    }

    /* ============================ Pour l'accueil ============================ */

    /**
     * Libère la démarche : l'échelle complète reste dans Conception › Échelles de performance. Une échelle incomplète n'y est pas :
     * la question d'abord. Rend faux si la personne la garde.
     */
    async function recommencer() {
        await _file;
        if (!aUnTrimestre()) return true;
        const x = chantier();
        if (x.enBrouillon && x.niveaux.length && !(await window.uiDialogues.confirmerAction({ titre: MOTS.abandonTitre(guillemets(x.nom)), message: x.base ? MOTS.abandonModifs : MOTS.abandonTexte, texteConfirmer: MOTS.abandonner, texteAnnuler: MOTS.garder, variante: 'danger' }))) return false;
        await ecrire({ echelleId: '', depart: '', nom: '', sansDonnee: '', brouillon: null, ajouts: {} });
        if (x.base) notifications.info(MOTS.laissee(guillemets(x.nom)));
        return true;
    }

    window.DemarcheEchelle = {
        CLE, MOTS, aller, etapes: lesEtapes, recommencer, nomEnChantier, accueil: cadre.accueil, nommerLeCours: cadre.nommerLeCours,
        partir, copier: unALaFois(copier), noterColle, rangerColle: unALaFois(rangerColle), choisirFichier, importer: unALaFois(importer),
        renommer, noter, ajouter: unALaFois(ajouter), retirer: unALaFois(retirer), compter, designer, associer, adopter: unALaFois(adopter),
        nouvelleProduction, voirLaFiche, voirLesProductions: () => ouvrirComplet('conception', 'productions', 'employer'), voirLaPratique: () => ouvrirComplet('conception', 'pratiques-notation', 'employer'),
        pur: { nettoyer }
    };
})();
