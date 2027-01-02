/* ===============================
   MODULE DEMARCHE-PRODUCTION : « Préparer une production », une démarche (étape par étape) de l'accueil
   Date : 30 décembre 2026 (rapport : plans de travail/RAPPORT-2026-12-30-demarche-production.md)

   Vocation
     Trois étapes, du travail à remettre aux consignes transmises. La grille et la cartouche ont chacune leur démarche. L'étape 1
     suit la pratique : la pondération là où la fiche l'exige ; en « Par standards », les cibles visées. La démarche s'inscrit
     dans le registre de `accueil-demarches.js`, son cadre est `demarche-cadre.js`.

   LES COCHES se lisent dans les données : la production existe ; son objectif et sa tâche sont écrits (la règle de la fiche) ;
     ses consignes sont transmises au groupe actif, avec une date. Une étape non cochée ne bloque rien, sauf la première :
     sans production, il n'y a pas où ranger des consignes.

   DONNÉE : `productionEnChantier` (par trimestre), { version: 1, productionId, nom, type, ponderation, cibles, depart }. `nom`,
     `type`, `ponderation` et `cibles` valent tant que la production n'existe pas ; elle naît dès que ce que la fiche exige est
     là. Seul écrivain : ce module. La production s'écrit par `ProductionParEtapes` (js/productions-par-etapes.js).

   Sécurité : toute valeur interpolée passe par `esc` (`echapperHtml`) ; aucun gestionnaire en ligne (dispatcher de main.js).
   MOTS : ceux de la maquette acceptée par Grégoire (30 déc. 2026, 14 h 21) ; les autres sont PROPOSÉS (rapport).
   =============================== */
(function () {
    'use strict';

    const CLE = 'productionEnChantier';
    const SECTION = 'demarche-production';

    const MOTS = Object.freeze({
        titre: 'Préparer une production',
        phrase: 'Une production, c’est ce que fait l’étudiant·e lors d’une activité d’apprentissage : un texte, une prise de sang, une mesure sur le terrain, un stage.',
        enChantier: (nom) => `En chantier : ${nom}`,
        prete: (nom) => `${nom} est prête`,
        autre: 'Préparer une autre production',
        chaine: 'Étapes de ta production',
        etapes: [
            { id: 'production', titre: 'Ta production', texte: 'Donne-lui un nom, un type et sa pondération.', lien: 'Commencer', lienFait: 'Voir la production' },
            { id: 'consignes', titre: 'Tes consignes', texte: 'Prépare ce que l’étudiant·e doit savoir pour réaliser l’activité.', lien: 'Préparer mes consignes', lienFait: 'Voir mes consignes' },
            { id: 'transmettre', titre: 'Relire et transmettre', texte: 'Relis le document, fixe la date de remise, puis remets les consignes.', lien: 'Relire', lienFait: 'Relire de nouveau' }
        ],
        texteParStandards: 'Donne-lui un nom et un type, puis choisis les cibles qu’elle vise.',
        texteSansPonderation: 'Donne-lui un nom et un type.',
        sansTrimestre: 'Tes productions se rangent dans ton trimestre. Donne d’abord le nom de ton cours ; ta liste d’étudiant·es viendra plus tard.',
        quel: 'Quelle production prépares-tu ?',
        nom: 'Nom de la production', nomExemple: 'Ex. : Prise de sang 1',
        type: 'Type', choisirType: 'Choisir un type',
        typesDeLaPratique: 'Ces types viennent de ta pratique : eux seuls entrent dans la note.',
        ponderation: 'Pondération', ponderationAide: 'Sa part dans la note du cours',
        ponderationRefusee: 'Écris un nombre entier, de 1 à 100.',
        cibles: 'Cibles visées', ciblesAide: 'Facultatif. Par standards, la note vient de tes cibles : la production n’a pas de pondération.',
        sansCibles: 'Ta pratique n’a pas encore de cibles. Tu pourras les choisir plus tard, dans la fiche de la production.',
        outils: 'La grille et la cartouche ont chacune leur démarche. Tu pourras les ajouter avant ou après.',
        creee: (nom) => `${nom} est dans tes productions.`,
        echecEcriture: 'Ta production n’a pas pu être enregistrée.',
        manqueProduction: 'Il manque ta production.', manqueConsignes: 'Il manque tes consignes.',
        question: 'Qu’est-ce que tu as en main ?',
        departs: [
            { id: 'coller', titre: 'J’ai déjà mes consignes', texte: 'Colle ton texte, puis vérifie où va chaque partie.', lien: 'Remplir mes consignes avec un texte' },
            { id: 'ecrire', titre: 'Je les écris dans Luciole', texte: 'Remplis l’objectif, la tâche et, au besoin, les détails.', lien: 'Écrire mes consignes' },
            { id: 'ia', titre: 'Je veux y réfléchir avec une IA', texte: 'Pars avec un guide, reviens avec un texte.', lien: 'Obtenir le guide pour mon IA' }
        ],
        changer: 'Changer de départ',
        champs: [
            { id: 'objectif', titre: 'Objectif d’apprentissage', aide: 'À la fin de cette activité, l’étudiant·e sera capable de…' },
            { id: 'tache', titre: 'Description de la tâche', aide: 'La tâche permet de démontrer l’atteinte de l’objectif.' },
            { id: 'detailTache', titre: 'Détail de la tâche', aide: 'Facultatif : étapes, contraintes, lieu, matériel, ce qui est à remettre ou à montrer.' }
        ],
        collerTitre: 'Colle tes consignes', tonTexte: 'Ton texte',
        collerAide: 'Si ton texte porte les titres Objectif, Tâche ou Détails, Luciole range chaque partie dans son champ. Sinon, tout va dans le détail et tu déplaces ce qu’il faut.',
        zone: 'Texte de tes consignes', repartir: 'Répartir le texte', rienColle: 'Colle d’abord ton texte.',
        reparti: 'Ton texte est réparti. Relis chaque champ avant de continuer.',
        repartiEnPartie: 'Luciole n’a pas reconnu toutes les parties. Déplace ce qu’il faut entre les champs.',
        iaTitre: 'Réfléchis avec une IA',
        iaPhrase: 'L’IA reste hors de Luciole : tu travailles avec celle de ton choix, puis tu reviens avec un texte.',
        iaRetour: 'De retour avec ton texte',
        iaRetourAide: 'L’IA te remet un texte en trois parties : objectif, tâche et détails. Luciole les range dans leurs champs, puis tu relis.',
        aCompleter: { objectif: 'il reste l’objectif', tache: 'il reste la tâche' }, ecrites: 'objectif et tâche écrits',
        carte: 'Reprendre un objectif de ta carte d’alignement', carteChoisir: 'Choisir un objectif', carteVerifies: 'Vérifiés par cette production', carteSansTitre: 'Leçon sans titre',
        niveau: 'Trouver un verbe', niveauChoisir: 'Choisir un niveau cognitif', verbesAide: 'Les mêmes verbes que dans ta carte d’alignement. Touche un verbe pour commencer ton objectif.',
        fiche: 'Voir la fiche détaillée',
        relire: 'Relis comme ton étudiant·e', modifier: 'Modifier ces consignes', deLaNote: (p) => `${p} de la note`,
        ilManque: { objectif: 'Il manque l’objectif.', tache: 'Il manque la tâche.', deux: 'Il manque l’objectif et la tâche.' }, plusTard: 'Tu peux continuer et compléter plus tard.',
        date: 'Date de remise', dateDe: (groupe) => `Date de remise, ${groupe}`,
        horsTrimestre: 'Cette date est en dehors de ton trimestre.',
        pdf: 'Voir et télécharger le PDF',
        transmises: 'Consignes transmises', transmisesA: (groupe) => `Consignes transmises, ${groupe}`,
        transmisesAide: 'Coche quand tes étudiant·es ont reçu les consignes. La production compte alors parmi celles attendues.',
        manqueDate: 'Il manque la date de remise.', aRemettre: (date) => `à remettre le ${date}`,
        estPrete: (nom) => `${nom} est prête.`, transmiseMais: 'Consignes transmises. Il reste une étape à compléter.',
        laissee: (nom) => `${nom} reste dans Conception › Productions.`
    });

    const { nomDeLaProduction, etapeSuivante, clicFini } = window.DemarcheCadre;
    const esc = (t) => echapperHtml(t == null ? '' : String(t));
    const P = () => window.ProductionParEtapes;
    const guillemets = (nom) => `«\u00a0${nom}\u00a0»`;
    const rempli = (t) => !!String(t == null ? '' : t).trim();

    /* ============================ Fonctions pures (éprouvées par Vitest) ============================ */

    const texteOuVide = (v) => (typeof v === 'string' ? v : '');
    const DEPARTS = MOTS.departs.map((d) => d.id);

    function nettoyer(valeur) {
        const v = valeur && typeof valeur === 'object' && !Array.isArray(valeur) ? valeur : {};
        return {
            version: 1, productionId: texteOuVide(v.productionId), nom: texteOuVide(v.nom), type: texteOuVide(v.type), ponderation: texteOuVide(v.ponderation),
            cibles: Array.isArray(v.cibles) ? v.cibles.filter((c) => typeof c === 'string') : [], depart: DEPARTS.includes(v.depart) ? v.depart : ''
        };
    }

    /** « 15 » donne 15 ; tout ce qui n'est pas un entier de 1 à 100 donne 0. */
    function lirePonderation(texte) {
        const t = String(texte == null ? '' : texte).replace('%', '').trim();
        const n = /^\d{1,3}$/.test(t) ? Number(t) : 0;
        return n <= 100 ? n : 0;
    }

    /** Un titre en tête de ligne, avec ou sans marques de mise en forme ; ce qui suit ses deux-points est du texte. */
    const titreReconnu = (mots) => new RegExp(`^[\\s#*_>\\-•\\d.)]*(?:${mots})[\\s*_]*(?::[\\s*_]*(.*))?$`, 'i');
    const TITRES = [
        ['objectif', titreReconnu('objectifs?(?: d[’\'](?:apprentissage|enseignement))?')],
        ['tache', titreReconnu('(?:description de la )?t[âa]ches?')],
        ['detailTache', titreReconnu('(?:d[ée]tails?|consignes?)(?: de la t[âa]che)?')]
    ];

    /** Devant une ligne du texte qui a la forme d'un titre (« Consignes : … ») : un caractère invisible, que `repartir` retire. */
    const MARQUE = '\u2060';

    /** Les trois champs en un texte que `repartir` rend tel quel : trois titres, et rien d'autre de la production. */
    function composer(champs) {
        const partie = ([titre, nom]) => `${titre}\n${String((champs || {})[nom] || '').trim().split('\n').map((l) => (TITRES.some(([, forme]) => forme.test(l.trim())) ? MARQUE + l : l)).join('\n')}`;
        return [['Objectif', 'objectif'], ['Tâche', 'tache'], ['Détails', 'detailTache']].map(partie).join('\n\n').trim();
    }

    /** Range un texte collé dans les trois champs, selon ses titres. Ce qui précède le premier titre va dans le détail. */
    function repartir(texte) {
        const lignes = { objectif: [], tache: [], detailTache: [] };
        let champ = 'detailTache';
        String(texte == null ? '' : texte).normalize('NFC').split(/\r?\n/).forEach((ligne) => {
            let lu = null;
            const titre = TITRES.find(([, forme]) => { lu = forme.exec(ligne.trim()); return !!lu; });
            if (!titre) { lignes[champ].push(ligne.replace(MARQUE, '')); return; }
            champ = titre[0];
            if (rempli(lu[1])) lignes[champ].push(lu[1].trim());
        });
        return { objectif: lignes.objectif.join('\n').trim(), tache: lignes.tache.join('\n').trim(), detailTache: lignes.detailTache.join('\n').trim() };
    }

    /** Le verbe de la banque qui commence un texte, et son niveau ; null s'il n'y en a pas. */
    function verbeEnTete(texte, banque) {
        const t = String(texte == null ? '' : texte).normalize('NFC').trimStart().toLowerCase();
        for (const [niveau, verbes] of Object.entries(banque || {})) {
            const verbe = verbes.find((v) => t === v || t.startsWith(v + ' '));
            if (verbe) return { niveau, verbe };
        }
        return null;
    }

    /** Pose le verbe en tête ; celui de la banque qui y était lui cède la place, le reste ne bouge pas. */
    function avecVerbe(texte, verbe, banque) {
        const t = String(texte == null ? '' : texte).normalize('NFC').trim();
        const avant = verbeEnTete(t, banque);
        const reste = avant ? t.slice(avant.verbe.length).trim() : t;
        return `${verbe.charAt(0).toUpperCase()}${verbe.slice(1)} ${reste}`;
    }

    /** Un objectif de la carte s'ajoute à ce qui est écrit, sur sa ligne ; déjà là, rien ne change. */
    function avecObjectif(texte, objectif) {
        const lignes = String(texte == null ? '' : texte).split('\n').map((l) => l.trim()).filter(Boolean);
        return lignes.includes(objectif) ? lignes.join('\n') : lignes.concat([objectif]).join('\n');
    }

    /** Ce qui manque aux consignes : l'objectif, la tâche, les deux, ou rien. */
    function manqueAux(production) {
        const o = rempli(production && production.objectif), t = rempli(production && production.tache);
        return o && t ? '' : !o && !t ? 'deux' : o ? 'tache' : 'objectif';
    }

    /* ============================ Lecture ============================ */

    const aUnTrimestre = () => cle(CLE) !== CLE;
    const lire = () => { try { return nettoyer(aUnTrimestre() ? db.getSync(cle(CLE), null) : null); } catch (e) { return nettoyer(null); } };
    const ecrire = (change) => window.sauvegarderDonneesSelonMode(CLE, Object.assign(lire(), change), { discret: true });

    const parStandards = () => typeof window.obtenirTypePratiqueActive === 'function' && window.obtenirTypePratiqueActive() === 'cibles';
    const ciblesOffertes = () => (parStandards() && window.EnsemblesCibles.ciblesDeLaPratiqueActive()) || [];
    const ponderationExigee = (type) => ponderationExigeePourLeType(type);
    const groupeActifId = () => (db.getSync('groupeCoursActif', null) || {}).id || '';

    /** Tout ce que l'écran lit, d'un coup. `production` vaut null tant qu'elle n'est pas née. */
    function chantier() {
        const repere = lire();
        const production = P().toutes().find((p) => p.id === repere.productionId) || null;
        const lu = production ? { nom: production.titre, type: production.type, ponderation: String(production.ponderation || ''), cibles: (production.ciblesRenseignees || []).map(String) } : repere;
        const aDesConsignes = !!production && window.productionAConsignes(production);
        return { repere, production, nom: lu.nom, type: lu.type, ponderation: lu.ponderation, cibles: lu.cibles, aDesConsignes };
    }

    /** L'échéance qui coche : celle du groupe actif, comme dans la chaîne de la fiche. */
    function echeanceDe(production) {
        const groupes = P().groupesDe(production);
        const id = (groupes.find((g) => g.id === groupeActifId()) || groupes[0] || {}).id;
        const e = obtenirEcheanceEffective(production, id);
        return { date: e.date, due: !!(e.assignee && e.date) };
    }

    const texteEtape1 = () => (parStandards() ? MOTS.texteParStandards : ponderationExigee('examen') ? MOTS.etapes[0].texte : MOTS.texteSansPonderation);

    function infoProduction(x) {
        const visees = ciblesOffertes().filter((c) => x.cibles.includes(String(c.id))).length;
        const poids = parStandards() ? (visees ? `${visees} cible${visees > 1 ? 's' : ''}` : '') : x.ponderation && ponderationExigee(x.type) ? formaterPourcentage(Number(x.ponderation)) : '';
        return [getTypeLabel(x.type), poids].filter(Boolean).join(', ');
    }

    function lesEtapes() {
        const x = chantier();
        const p = x.production;
        const manque = p ? manqueAux(p) : 'deux';
        const e = p ? echeanceDe(p) : { due: false };
        const faites = [!!p && (!ponderationExigee(p.type) || p.ponderation > 0), !!p && !manque, e.due];
        const infos = [p ? infoProduction(x) : '', !manque ? MOTS.ecrites : MOTS.aCompleter[manque] || '', e.due ? MOTS.aRemettre(formaterDateCourte(e.date)) : ''];
        return MOTS.etapes.map((m, i) => ({ id: m.id, titre: m.titre, texte: i ? m.texte : texteEtape1(), lien: faites[i] ? m.lienFait : m.lien, faite: faites[i], etat: infos[i], ton: '' }));
    }

    const nomEnChantier = () => { const x = chantier(); return x.production ? nomDeLaProduction(x.production) : String(x.nom || '').trim(); };

    /* ============================ Le cadre d'un écran (js/demarche-cadre.js) ============================ */

    let _recu = null;        // { mot, partiel } : ce qui vient d'être réparti, montré jusqu'au prochain écran
    let _colle = '';         // le texte collé et pas encore réparti : le temps de la visite

    const cadre = window.DemarcheCadre.creer({
        module: 'DemarcheProduction', section: SECTION, mots: MOTS, cles: /(productions|ensemblesCibles|groupesCours)$/, suite: false,
        aUnTrimestre, objet: nomEnChantier, etapes: lesEtapes,
        rendus: { production: () => etapeProductionHTML(), consignes: () => etapeConsignesHTML(), transmettre: () => etapeTransmettreHTML() }
    });
    const { hote, bouton, rendre, dire, focus, unALaFois, ouvrirComplet } = cadre;

    /** Les écritures se suivent : un champ quitté coup sur coup attend le précédent, et un écran s'ouvre après la dernière. */
    let _file = Promise.resolve();
    const enFile = (geste) => { const suite = _file.then(geste); _file = suite.catch(() => {}); return suite; };

    async function aller(etape) {
        await _file;
        _niveau = null;
        cadre.aller(etape);
        _recu = null;
    }

    const titreHTML = (mot) => `<h2 class="vs-titre">${esc(mot)}</h2>`;
    const manqueHTML = (phrase, etape) => `<p class="vs-intro">${esc(phrase)}</p><p class="vs-gestes">${bouton('aller', MOTS.etapes[etape].lien, { param: MOTS.etapes[etape].id, plein: true })}</p>`;
    const suiteHTML = (rang) => bouton('aller', etapeSuivante(MOTS.etapes[rang]), { param: MOTS.etapes[rang].id, plein: true });
    const ficheHTML = () => bouton('voirLaFiche', MOTS.fiche);

    /* ============================ Étape 1 : la production ============================ */

    function ciblesHTML(x) {
        const cibles = ciblesOffertes();
        if (!cibles.length) return `<p class="vs-note">${esc(MOTS.sansCibles)}</p>`;
        return `<fieldset class="dp-cibles"><legend>${esc(MOTS.cibles)}</legend><p class="vs-note">${esc(MOTS.ciblesAide)}</p>${cibles.map((c) => `<label class="vs-choix"><input type="checkbox" data-param="${esc(c.id)}" data-on-change="DemarcheProduction.viser"${x.cibles.includes(String(c.id)) ? ' checked' : ''}><span>${esc(c.etiquette)}</span></label>`).join('')}</fieldset>`;
    }

    const ponderationHTML = (x) => `<div class="dg-ligne dg-poids"><label for="dp-ponderation">${esc(MOTS.ponderation)}<br><span class="vs-note">${esc(MOTS.ponderationAide)}</span></label><span class="dg-valeur"><input type="text" inputmode="numeric" id="dp-ponderation" class="controle-form" value="${esc(x.ponderation)}" data-on-change="DemarcheProduction.ponderer"> %</span></div><div id="dp-ponderation-retour"></div>`;

    const poidsHTML = (x) => (parStandards() ? ciblesHTML(x) : ponderationExigee(x.type || 'examen') ? ponderationHTML(x) : '');

    /** Le portfolio conteneur n'a ni consignes ni échéance : il se crée dans la fiche. */
    const typesCommuns = (actuel) => window.TYPES_PRODUCTION.filter((t) => t.id !== 'portfolio' || t.id === actuel);

    /** Par spécifications, les types de la pratique : une production d'un autre type n'entrerait ni au tableau ni dans la note. Le type déjà posé reste offert. */
    function typesOfferts(actuel) {
        const siens = window.typesDeLaPratiqueParSpecifications();
        if (!siens.length) return typesCommuns(actuel);
        const choix = siens.map((t) => {
            const commun = window.TYPES_PRODUCTION.find((c) => window.productionEstDuType({ type: c.id }, t));
            return { id: commun ? commun.id : String(t.id), libelle: t.nom };
        });
        const pose = actuel && !choix.some((c) => c.id === String(actuel)) && { id: actuel, libelle: getTypeLabel(actuel) };
        return pose ? choix.concat([pose]) : choix;
    }

    function etapeProductionHTML() {
        const x = chantier();
        const types = typesOfferts(x.type).map((t) => `<option value="${esc(t.id)}"${t.id === x.type ? ' selected' : ''}>${esc(t.libelleLong || t.libelle)}</option>`).join('');
        return `${titreHTML(MOTS.quel)}<div class="vs-bloc">
            <div class="groupe-form"><label for="dp-nom">${esc(MOTS.nom)}</label><input type="text" id="dp-nom" class="controle-form" maxlength="200" value="${esc(x.nom)}" placeholder="${esc(MOTS.nomExemple)}" data-on-change="DemarcheProduction.nommer"><div id="dp-nom-retour"></div></div>
            <div class="groupe-form"><label for="dp-type">${esc(MOTS.type)}</label><select id="dp-type" class="controle-form vs-select" data-on-change="DemarcheProduction.typer"><option value=""${x.type ? '' : ' selected'} disabled>${esc(MOTS.choisirType)}</option>${types}</select>${window.typesDeLaPratiqueParSpecifications().length ? `<p class="vs-note">${esc(MOTS.typesDeLaPratique)}</p>` : ''}</div>
            <div id="dp-poids">${poidsHTML(x)}</div></div><div id="dp-retour"></div>
            <p class="vs-note">${esc(MOTS.outils)}</p><p class="vs-gestes" id="dp-suite">${suiteDeLaProductionHTML(x)}</p>`;
    }

    const suiteDeLaProductionHTML = (x) => (x.production ? suiteHTML(1) + ficheHTML() : '');

    /* ============================ Étape 2 : les consignes ============================ */

    const collerHTML = (titre, aide) => `<div class="vs-bloc"><h3 class="vs-sous-titre">${esc(titre)}</h3><p class="vs-note">${esc(aide)}</p>
        <div class="groupe-form"><label for="dp-colle">${esc(MOTS.zone)}</label><textarea id="dp-colle" class="controle-form dc-texte" rows="8" data-on-input="DemarcheProduction.retenirLeTexte">${esc(_colle)}</textarea></div>
        ${bouton('repartir', MOTS.repartir, { plein: true })}<div id="dp-retour"></div></div><p class="vs-gestes">${bouton('partir', MOTS.changer, { param: '' })}</p>`;

    const iaHTML = () => `${titreHTML(MOTS.iaTitre)}<p class="vs-intro">${esc(MOTS.iaPhrase)}</p>${window.BibliothequeIA.zoneHTML('consignes')}${collerHTML(MOTS.iaRetour, MOTS.iaRetourAide)}`;

    const departsHTML = () => `${titreHTML(MOTS.question)}<div class="dg-departs">${MOTS.departs.map((d) => `<section class="vs-bloc dg-depart">
        <h3 class="vs-sous-titre">${esc(d.titre)}</h3><p class="vs-note">${esc(d.texte)}</p>${bouton('partir', d.lien, { param: d.id })}</section>`).join('')}</div>`;

    /* ---------- L'objectif, avec les mots de la carte d'alignement (Grégoire, 30 déc. 2026, 14 h 29) ---------- */

    const carte = () => window.planificationCarte;
    let _niveau = null;      // le niveau choisi à l'écran ; null : celui du verbe écrit, ou du bloc Évaluation de la carte

    function verbesHTML(niveau) {
        const n = carte().NIVEAUX_COGNITIFS.find((c) => c.id === niveau);
        if (!n) return '';
        return `<p class="vs-note">${esc(n.description)}. ${esc(MOTS.verbesAide)}</p><div class="dp-verbes">${carte().BANQUE_VERBES[n.id].map((v) => bouton('poserVerbe', v, { param: v })).join('')}</div>`;
    }

    function aideObjectifHTML(production) {
        const offre = P().objectifsDeLaCarte(production);
        const options = (textes) => textes.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join('');
        const groupe = (titre, textes) => (textes.length ? `<optgroup label="${esc(titre)}">${options(textes)}</optgroup>` : '');
        const reprise = offre.lecons.length ? `<label for="dp-carte">${esc(MOTS.carte)}</label><select id="dp-carte" class="controle-form vs-select" data-on-change="DemarcheProduction.reprendreObjectif"><option value="">${esc(MOTS.carteChoisir)}</option>${groupe(MOTS.carteVerifies, offre.verifies)}${offre.lecons.map((l) => groupe(l.titre || MOTS.carteSansTitre, l.textes)).join('')}</select>` : '';
        const lu = verbeEnTete(production.objectif, carte().BANQUE_VERBES);
        const niveau = _niveau === null ? (lu ? lu.niveau : offre.niveau) : _niveau;
        const niveaux = carte().NIVEAUX_COGNITIFS.map((n) => `<option value="${esc(n.id)}"${n.id === niveau ? ' selected' : ''}>${esc(`${n.ordre}. ${n.label}`)}</option>`).join('');
        return `<div class="dp-aide-objectif">${reprise}<label for="dp-niveau">${esc(MOTS.niveau)}</label><select id="dp-niveau" class="controle-form vs-select" data-on-change="DemarcheProduction.choisirNiveau"><option value="">${esc(MOTS.niveauChoisir)}</option>${niveaux}</select><div id="dp-verbes">${verbesHTML(niveau)}</div></div>`;
    }

    function choisirNiveau(el) {
        _niveau = el.value;
        cadre.poser(document.getElementById('dp-verbes'), verbesHTML(_niveau));
    }

    /** Écrit dans le champ, puis dans la production : ce qui est affiché est ce qui est gardé. */
    function ecrireObjectif(texte) {
        const champ = document.getElementById('dp-objectif');
        champ.value = texte;
        champ.focus();
        champ.setSelectionRange(texte.length, texte.length);
        return rediger('objectif', champ);
    }
    const objectifEcrit = () => document.getElementById('dp-objectif').value;
    const poserVerbe = (verbe) => ecrireObjectif(avecVerbe(objectifEcrit(), verbe, carte().BANQUE_VERBES));
    function reprendreObjectif(el) {
        const choisi = el.value;
        el.value = '';
        return choisi ? ecrireObjectif(avecObjectif(objectifEcrit(), choisi)) : undefined;
    }

    function ecrireHTML(x) {
        const champs = MOTS.champs.map((c) => `<div class="groupe-form"><label for="dp-${c.id}">${esc(c.titre)}</label><p class="vs-note" id="dp-${c.id}-aide">${esc(c.aide)}</p><textarea id="dp-${c.id}" class="controle-form dc-texte" rows="3" aria-describedby="dp-${c.id}-aide" data-param="${c.id}" data-on-change="DemarcheProduction.rediger">${esc(x.production[c.id])}</textarea>${c.id === 'objectif' ? aideObjectifHTML(x.production) : ''}</div>`).join('');
        return `${titreHTML(MOTS.etapes[1].titre)}<div id="dp-retour">${_recu ? `<p class="${_recu.partiel ? 'vs-note' : 'vs-succes'}" role="status">${esc(_recu.mot)}</p>` : ''}</div>
            <div class="vs-bloc">${champs}</div><p class="vs-gestes">${suiteHTML(2)}${ficheHTML()}${x.aDesConsignes ? '' : bouton('partir', MOTS.changer, { param: '' })}</p>`;
    }

    function etapeConsignesHTML() {
        const x = chantier();
        if (!x.production) return titreHTML(MOTS.etapes[1].titre) + manqueHTML(MOTS.manqueProduction, 0);
        if (x.aDesConsignes || x.repere.depart === 'ecrire') return ecrireHTML(x);
        return x.repere.depart === 'coller' ? titreHTML(MOTS.collerTitre) + collerHTML(MOTS.tonTexte, MOTS.collerAide) : x.repere.depart === 'ia' ? iaHTML() : departsHTML();
    }

    /* ============================ Étape 3 : relire, transmettre ============================ */

    /** Le document, par la fonction qui bâtit le PDF : ce qui se lit ici est ce qui se télécharge. */
    function documentHTML(x) {
        const blocs = window.blocsInformationDocument(null, { production: x.production, inclureObjectif: true, inclureDescription: true, inclureDetailTache: true });
        const note = [getTypeLabel(x.type), !parStandards() && x.ponderation && ponderationExigee(x.type) ? MOTS.deLaNote(formaterPourcentage(Number(x.ponderation))) : ''].filter(Boolean).join(', ');
        return `<div class="vs-bloc"><h3 class="vs-sous-titre">${esc(nomDeLaProduction(x.production))}</h3><p class="vs-note">${esc(note)}</p>
            <dl class="dp-document">${blocs.map((b) => `<dt>${esc(b.titre.replace(/\s*:$/, ''))}</dt><dd>${esc(b.texte)}</dd>`).join('')}</dl>${bouton('aller', MOTS.modifier, { param: 'consignes' })}</div>`;
    }

    /** Une date et une case par groupe du cours, comme dans la fiche ; le nom du groupe seulement s'il y en a plusieurs. */
    function echeancesHTML(x) {
        const cadreDates = db.getSync(cle('cadreCalendrier'), null) || {};
        const groupes = P().groupesDe(x.production);
        const lignes = groupes.map((g, i) => {
            const e = echeanceDuGroupe(x.production, g.id);
            const nom = groupes.length > 1 ? `gr. ${String(g.groupeNum || '?').padStart(5, '0')}` : '';
            const hors = e.date && ((cadreDates.dateDebut && e.date < cadreDates.dateDebut) || (cadreDates.finCours && e.date > cadreDates.finCours));
            return `<div class="dp-groupe"><div class="groupe-form"><label for="dp-date${i}">${esc(nom ? MOTS.dateDe(nom) : MOTS.date)}</label><input type="date" id="dp-date${i}" class="controle-form dp-date" value="${esc(e.date || '')}" data-param="${esc(g.id)}" data-on-change="DemarcheProduction.dater">${hors ? `<p class="vs-note">${esc(MOTS.horsTrimestre)}</p>` : ''}</div>
                <label class="vs-choix"><input type="checkbox" id="dp-transmis${i}" data-param="${esc(g.id)}" data-on-change="DemarcheProduction.transmettre"${e.assignee ? ' checked' : ''}><span>${esc(nom ? MOTS.transmisesA(nom) : MOTS.transmises)}</span></label>
                ${e.assignee && !e.date ? `<p class="vs-note" role="status">${esc(MOTS.manqueDate)}</p>` : ''}</div>`;
        }).join('');
        return `<div class="vs-bloc"><p class="vs-gestes">${bouton('voirLePdf', MOTS.pdf)}</p>${lignes}${lignes ? `<p class="vs-note">${esc(MOTS.transmisesAide)}</p>` : ''}</div>`;
    }

    /** L'entrée d'un groupe ; sans elle, une date d'avant les groupes vaut transmission, comme dans la fiche. */
    function echeanceDuGroupe(production, groupeId) {
        const e = obtenirEcheanceEffective(production, groupeId);
        return { date: e.date, assignee: e.assignee && (!!e.date || !!(production.echeancesParGroupe || {})[groupeId]) };
    }

    function etapeTransmettreHTML() {
        const x = chantier();
        const titre = titreHTML(MOTS.etapes[2].titre);
        if (!x.production) return titre + manqueHTML(MOTS.manqueProduction, 0);
        if (!x.aDesConsignes) return titre + manqueHTML(MOTS.manqueConsignes, 1);
        const manque = manqueAux(x.production);
        const fin = !echeanceDe(x.production).due ? '' : `<p class="vs-succes" role="status">${esc(manque ? MOTS.transmiseMais : MOTS.estPrete(nomDeLaProduction(x.production)))}</p><p class="vs-gestes">${bouton('accueil', window.DemarcheCadre.MOTS.accueil, { plein: true })}</p>`;
        return `${titreHTML(MOTS.relire)}${documentHTML(x)}${manque ? `<p class="vs-note">${esc(`${MOTS.ilManque[manque]} ${MOTS.plusTard}`)}</p>` : ''}${echeancesHTML(x)}<div id="dp-retour"></div>${fin}`;
    }

    /* ============================ Gestes ============================ */

    const echec = () => dire('dp-retour', MOTS.echecEcriture, true);

    /** La production naît dès que ce que la fiche exige est là : un nom libre, un type et, au besoin, une pondération. */
    async function naitreSiPossible() {
        const x = chantier();
        const poids = lirePonderation(x.ponderation);
        if (x.production || !x.type || P().refusDuNom(x.nom, P().toutes(), null) || (ponderationExigee(x.type) && !poids)) return;
        const permises = ciblesOffertes().map((c) => String(c.id));
        const id = await P().creer({ titre: x.nom, type: x.type, ponderation: poids, cibles: permises.length ? x.cibles.filter((c) => permises.includes(c)) : null });
        if (!id) { await clicFini(); echec(); return; }
        ecrire({ productionId: id, nom: '', type: '', ponderation: '', cibles: [] });
        await clicFini();
        if (!document.getElementById('dp-nom')) return;   // le clic a mené ailleurs
        dire('dp-retour', MOTS.creee(guillemets(String(x.nom).trim())));
        cadre.suivreLaChaine();   // l'annonce de l'écriture est venue avant le repère
        cadre.poser(document.getElementById('dp-suite'), suiteDeLaProductionHTML(chantier()));
    }

    /** Un champ de l'étape 1 : rangé dans le chantier tant que la production n'existe pas, dans la production ensuite. */
    async function changerUnChamp(brouillon, champs) {
        const x = chantier();
        if (!x.production) { ecrire(brouillon); await naitreSiPossible(); return; }
        if (!await P().changer(x.production.id, (p) => { Object.assign(p, champs); })) { await clicFini(); echec(); }
    }

    const nommer = (el) => enFile(async () => {
        const x = chantier();
        const nom = el.value.trim();
        const refuse = P().refusDuNom(nom, P().toutes(), x.production && x.production.id);
        const garde = !refuse || (!x.production && !nom);   // vide avant la naissance : le brouillon suit
        if (garde) await changerUnChamp({ nom }, { titre: nom });
        await clicFini();
        dire('dp-nom-retour', refuse, true);
        if (!garde) return;
        const montre = hote().querySelector('.dg-nom strong');
        if (montre) montre.textContent = nom; else suivreLeNom(nom);
    });

    /** Le premier nom : la tête de l'écran n'a pas encore sa place pour lui. */
    function suivreLeNom(nom) {
        const tete = hote().querySelector('.dg-nom');
        if (!tete || !nom) return;
        const fort = document.createElement('strong');
        fort.textContent = nom;
        tete.append(' · ', fort);
    }

    /** Le type change ce que l'étape demande (un artefact n'a pas de pondération). Seule cette partie se redessine, et seulement si
        elle change : la personne écrit peut-être déjà sa pondération (verdict du 31 déc. 2026 : un redessin tardif l'effaçait). */
    const typer = (el) => enFile(async () => {
        const type = el.value;
        const x = chantier();
        if (x.production && ponderationExigee(type) && !lirePonderation(x.ponderation)) {
            // La fiche refuserait ce type sans pondération : on la demande d'abord.
            await P().changer(x.production.id, (p) => { p.type = type; });
        } else await changerUnChamp({ type }, { type });
        await clicFini();
        const place = document.getElementById('dp-poids');
        if (!place) return;   // le clic a mené ailleurs
        const apres = chantier();
        const demandee = !parStandards() && ponderationExigee(apres.type || 'examen');
        if (!parStandards() && demandee !== !!document.getElementById('dp-ponderation')) cadre.poser(place, poidsHTML(apres));
        cadre.suivreLaChaine();
    });

    const ponderer = (el) => enFile(async () => {
        const n = lirePonderation(el.value);
        if (n) await changerUnChamp({ ponderation: String(n) }, { ponderation: n });
        else if (!chantier().production) ecrire({ ponderation: '' });
        await clicFini();
        dire('dp-ponderation-retour', n ? '' : MOTS.ponderationRefusee, true);
    });

    /** Les cibles d'un autre ensemble (un autre groupe, une autre pratique) restent, comme dans la fiche. */
    const viser = (id, el) => enFile(async () => {
        const autres = chantier().cibles.filter((c) => c !== String(id));
        const cibles = el.checked ? autres.concat([String(id)]) : autres;
        await changerUnChamp({ cibles }, { ciblesRenseignees: cibles });
    });

    async function partir(depart) {
        await _file;
        ecrire({ depart });
        rendre();
        window.scrollTo(0, 0);
        if (depart) focus(depart === 'ecrire' ? '#dp-objectif' : depart === 'coller' ? '#dp-colle' : '.vs-titre');
    }

    function retenirLeTexte(el) { _colle = el.value; }

    async function repartirLeTexte() {
        if (!rempli(_colle)) { dire('dp-retour', MOTS.rienColle, true); focus('#dp-colle'); return; }
        const x = chantier();
        const lu = repartir(_colle);
        // Des titres sans rien dessous : aucun champ à remplir.
        if (!Object.values(lu).some(rempli)) { dire('dp-retour', MOTS.rienColle, true); return; }
        if (!await enFile(() => P().changer(x.production.id, (p) => { Object.assign(p, lu); }))) { echec(); return; }
        _colle = '';
        _recu = manqueAux(lu) ? { mot: MOTS.repartiEnPartie, partiel: true } : { mot: MOTS.reparti };
        rendre();
        window.scrollTo(0, 0);
    }

    /** L'identifiant se lit au geste : l'écran peut avoir changé quand l'écriture vient. */
    function rediger(champ, el) {
        const id = chantier().production.id;
        const texte = el.value.trim();
        if (!MOTS.champs.some((c) => c.id === champ)) return undefined;
        return enFile(async () => {
            const fait = await P().changer(id, (p) => { p[champ] = texte; });
            await clicFini();
            dire('dp-retour', fait ? '' : MOTS.echecEcriture, true);
        });
    }

    async function poserEcheance(groupeId, change, selecteur) {
        const id = chantier().production.id;
        const fait = await enFile(() => P().changer(id, (p) => { Object.assign(p, P().avecEcheance(p, groupeId, change, groupeActifId(), P().groupesDe(p).map((g) => g.id))); }));
        await clicFini();
        if (!hote().querySelector(selecteur)) return;   // le clic a mené ailleurs
        const actif = document.activeElement;
        const ici = actif && actif.id && hote().contains(actif) ? `#${actif.id}` : selecteur;   // la personne est peut-être déjà au champ suivant
        rendre();
        if (!fait) echec();
        focus(ici);
    }
    const dater = (groupeId, el) => poserEcheance(groupeId, { date: el.value || null }, `#${el.id}`);
    const transmettre = (groupeId, el) => poserEcheance(groupeId, { assignee: el.checked }, `#${el.id}`);

    /** Les consignes seules : c'est ce qui se remet. La grille s'y ajoute depuis la fiche de la production. */
    const voirLePdf = () => window.ouvrirApercuPDFPour({ productionId: chantier().production.id });

    function voirLaFiche() {
        const x = chantier();
        ouvrirComplet('conception', 'productions', x.aDesConsignes ? 'consignes' : 'production');
        setTimeout(() => { if (cadre.passeParLa()) window.chargerProductionPourModif(x.production.id); }, 150);   // comme les fiches des grilles et des cartouches
    }

    /* ============================ Pour l'accueil ============================ */

    /** Libère la démarche : la production reste dans Conception › Productions. */
    function recommencer() {
        const x = chantier();
        _colle = '';
        if (aUnTrimestre()) ecrire(nettoyer(null));
        if (x.production) notifications.info(MOTS.laissee(guillemets(nomDeLaProduction(x.production))));
    }

    window.DemarcheProduction = {
        CLE, MOTS, aller, etapes: lesEtapes, recommencer, nomEnChantier, accueil: cadre.accueil, nommerLeCours: cadre.nommerLeCours,
        nommer, typer, ponderer, viser, partir, retenirLeTexte, repartir: unALaFois(repartirLeTexte), rediger, choisirNiveau, poserVerbe, reprendreObjectif, dater, transmettre, voirLePdf, voirLaFiche,
        pur: { nettoyer, lirePonderation, repartir, composer, manqueAux, verbeEnTete, avecVerbe, avecObjectif }
    };
})();
