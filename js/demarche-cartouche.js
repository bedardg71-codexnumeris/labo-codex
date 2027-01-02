/* ===============================
   MODULE DEMARCHE-CARTOUCHE : « Construire une cartouche », une démarche (étape par étape) de l'accueil
   Date : 30 décembre 2026 (rapport : plans de travail/RAPPORT-2026-12-30-demarche-cartouche.md)

   Vocation
     Trois étapes, de la production à la cartouche qu'elle emploie. La production donne la grille et l'échelle ; les commentaires
     viennent d'une autre cartouche, de la personne ou d'une rencontre avec une IA ; la relecture précède l'association, qui est
     un geste explicite. La démarche s'inscrit dans le registre de `accueil-demarches.js`, son cadre est `demarche-cadre.js`.

   LES COCHES se lisent dans les données : une production dont la grille a des critères et l'échelle des niveaux ; toutes les
     cases remplies (la règle de la fiche, `casesDeLaMatrice`) ; la production emploie la cartouche. Une cartouche incomplète ne
     bloque rien. Les cases d'un critère algorithmique ne comptent pas.

   DONNÉE : `cartoucheEnChantier` (par trimestre), { version: 1, productionId, cartoucheId, nom, echelleId, depart }. `nom` vaut
     tant que la cartouche n'existe pas ; `echelleId`, quand la production n'en a pas. Seul écrivain : ce module. La cartouche
     naît au premier commentaire. Elle s'écrit par `CartoucheParEtapes` (js/cartouches-par-etapes.js), la production par `modifierEtAnnoncer`.

   Sécurité : toute valeur interpolée passe par `esc` (`echapperHtml`) ; aucun gestionnaire en ligne (dispatcher de main.js).
   MOTS : ceux de la maquette essayée par Grégoire (30 déc. 2026) ; les autres sont PROPOSÉS (rapport).
   =============================== */
(function () {
    'use strict';

    const CLE = 'cartoucheEnChantier';
    const SECTION = 'demarche-cartouche';

    const MOTS = Object.freeze({
        titre: 'Construire une cartouche',
        phrase: 'Une cartouche réunit les commentaires que tu écrirais dans la marge, préparés d’avance.',
        enChantier: (nom) => `En chantier : ${nom}`,
        prete: (nom) => `${nom} est prête`,
        autre: 'Construire une autre cartouche',
        chaine: 'Étapes de ta cartouche',
        etapes: [
            { id: 'production', titre: 'Ta production', texte: 'Choisis le travail que tu évalueras. Sa grille et son échelle suivent.', lien: 'Choisir la production', lienFait: 'Voir la production' },
            { id: 'commentaires', titre: 'Tes commentaires', texte: 'Prépare ce que l’étudiant·e lira, pour chaque critère et chaque niveau.', lien: 'Commencer', lienFait: 'Voir mes commentaires' },
            { id: 'relecture', titre: 'Relire et associer', texte: 'Relis tes commentaires comme les lira l’étudiant·e, puis associe ta cartouche.', lien: 'Relire', lienFait: 'Relire de nouveau' }
        ],
        sansTrimestre: 'Tes cartouches se rangent dans ton trimestre. Donne d’abord le nom de ton cours ; ta liste d’étudiant·es viendra plus tard.',
        quelle: 'Pour quelle production ?',
        aucuneProduction: 'Ce cours n’a pas encore de production.',
        nouvelle: '+ Nouvelle production',
        sansGrille: 'Pas encore de grille', utilise: (nom) => `utilise déjà ${nom}`,
        grilleDAbord: 'Il lui faut d’abord une grille',
        grilleDAbordTexte: 'Une cartouche a une rangée par critère : elle part de la grille de la production.',
        construireGrille: 'Construire une grille',
        repris: 'Ce que Luciole reprend', grille: 'Grille', echelle: 'Échelle',
        criteres: (n) => `${n} critère${n > 1 ? 's' : ''}`, niveaux: (n) => `${n} niveau${n > 1 ? 'x' : ''}`,
        quelleEchelle: 'Cette production n’a pas d’échelle. Choisis celle de ta cartouche.', choisir: 'Choisir une échelle',
        nom: 'Nom de ta cartouche', nomPour: (production) => `Cartouche ${production}`,
        rienAEcrire: 'Tous les critères de cette grille sont algorithmiques. Leurs commentaires s’écrivent à partir du comptage effectué : cette production n’a pas besoin d’une cartouche.',
        // Texte de Grégoire, 30 déc. 2026, 12 h 36
        algorithmique: (noms) => (noms.length > 1 ? `${noms.join(', ')} : leurs commentaires s’écrivent à partir du comptage effectué.` : `${noms[0]} : son commentaire s’écrit à partir du comptage effectué.`),
        manqueProduction: 'Il manque ta production.', manqueCommentaires: 'Il manque tes commentaires.',
        question: 'Qu’est-ce que tu as en main ?',
        departs: [
            { id: 'reprendre', titre: 'J’ai déjà une cartouche', texte: 'Reprends celle d’une autre production, puis ajuste-la.', lien: 'Choisir la cartouche' },
            { id: 'ecrire', titre: 'J’écris mes commentaires', texte: 'Remplis les cases dans Luciole, un critère à la fois.', lien: 'Écrire mes commentaires' },
            { id: 'ia', titre: 'Je veux y réfléchir avec une IA', texte: 'Pars avec un guide et ton modèle, reviens avec un fichier.', lien: 'Obtenir le guide pour mon IA' }
        ],
        changer: 'Changer de départ',
        reprendreTitre: 'Reprends une cartouche',
        reprendreTexte: (production) => `Luciole en fait une copie pour ${production}. L’originale ne change pas.`,
        aucuneSource: 'Aucune cartouche de ce trimestre n’a de commentaires pour les critères et les niveaux de cette production.',
        source: (grille, n, total) => `${grille} · ${n} commentaire${n > 1 ? 's' : ''} sur ${total}`, memeGrille: 'Même grille', autreGrille: (nom) => `Grille : ${nom}`,
        reprendre: 'Reprendre cette cartouche',
        copiee: 'Ta copie est prête. Ajuste ce qui change d’une production à l’autre.',
        iaTitre: 'Réfléchis avec une IA',
        iaPhrase: 'L’IA reste hors de Luciole : tu travailles avec celle de ton choix, puis tu reviens avec un fichier.',
        modele: 'Donne-lui aussi ton modèle',
        modeleTexte: 'Il porte les noms exacts de tes critères et de tes niveaux. Sans eux, Luciole ne saurait pas où ranger les commentaires.',
        telecharger: 'Télécharger mon modèle', telecharge: 'Ton modèle est téléchargé. Donne-le à ton IA.',
        iaRetour: 'De retour avec ton fichier',
        iaRetourTexte: 'Importe le fichier texte (.md ou .txt) que l’IA t’a remis. Luciole vérifie que les critères et les niveaux concordent, puis range chaque commentaire dans sa case.',
        importer: 'Importer mon fichier',
        ranges: (n, total) => `${n} commentaire${n > 1 ? 's' : ''} rangé${n > 1 ? 's' : ''} sur ${total}. Relis-les avant de continuer.`,
        rapproche: (lu, critere) => `${lu} est rangé sous ${critere}.`,
        aucunRange: 'Aucun commentaire de ce fichier ne correspond à tes critères et à tes niveaux. Demande à l’IA de remplir ton modèle sans changer les noms.',
        echecEcriture: 'Ta cartouche n’a pas pu être enregistrée.',
        ecrireAide: 'Écris ce que l’étudiant·e lira à chaque niveau. Une case peut rester vide.',
        compte: (n, total) => `${n} sur ${total}`, listeCriteres: 'Critères',
        critereSuivant: (nom) => `Critère suivant : ${nom}`, fiche: 'Voir la fiche détaillée',
        relire: 'Relis comme ton étudiant·e', vide: 'Case vide', modifier: 'Modifier ces commentaires',
        casesVides: (n) => `${n > 1 ? `${n} cases sont vides` : 'Une case est vide'}. Tu peux associer ta cartouche maintenant et compléter plus tard.`,
        associer: (production) => `Associer à ${production}`,
        associee: (production) => `associée à ${production}`, estAssociee: (nom, production) => `${nom} est associée à ${production}.`,
        dejaUne: (production, nom) => `${production} utilise déjà ${nom}`,
        remplacerPar: (nom) => `La remplacer par ${nom} ? L’ancienne reste dans Conception › Cartouches.`,
        remplacer: 'Remplacer', garder: 'Garder l’actuelle',
        gardee: (production, nom) => `${production} garde ${nom}. Ta cartouche reste en chantier.`,
        laissee: (nom) => `${nom} reste dans Conception › Cartouches.`
    });

    const { nomDeLaProduction, productionsDuCours, etapeSuivante, clicFini } = window.DemarcheCadre;
    const esc = (t) => echapperHtml(t == null ? '' : String(t));
    const C = () => window.CartoucheParEtapes;
    const guillemets = (nom) => `«\u00a0${nom}\u00a0»`;
    const rempli = (t) => !!String(t == null ? '' : t).trim();
    const parId = (liste, id) => (id ? liste.find((x) => x.id === id) || null : null);

    /* ============================ Fonctions pures (éprouvées par Vitest) ============================ */

    const texteOuVide = (v) => (typeof v === 'string' ? v : '');
    const DEPARTS = MOTS.departs.map((d) => d.id);

    function nettoyer(valeur) {
        const v = valeur && typeof valeur === 'object' && !Array.isArray(valeur) ? valeur : {};
        return { version: 1, productionId: texteOuVide(v.productionId), cartoucheId: texteOuVide(v.cartoucheId), nom: texteOuVide(v.nom), echelleId: texteOuVide(v.echelleId), depart: DEPARTS.includes(v.depart) ? v.depart : '' };
    }

    /** Les critères nommés de la grille : ceux qui se commentent, et les algorithmiques. */
    function criteresDe(grille) {
        const nommes = ((grille && grille.criteres) || []).filter((c) => c && rempli(c.nom));
        return { aEcrire: nommes.filter((c) => c.type !== 'algorithmique'), algorithmiques: nommes.filter((c) => c.type === 'algorithmique') };
    }

    /** Ne garde que les commentaires non vides des cases à remplir. */
    function commentairesUtiles(commentaires, criteres, niveaux) {
        const utiles = {};
        criteres.forEach((c) => niveaux.forEach((n) => { const k = `${c.id}_${n.code}`; if (rempli((commentaires || {})[k])) utiles[k] = commentaires[k]; }));
        return utiles;
    }

    /** Ce qu'une cartouche existante donne à ces cases : ses critères se rejoignent par identifiant, puis par nom. Rien si deux critères se confondent. */
    function repriseDe(source, criteres, niveaux) {
        const r = window.cartoucheCorrespondance.remapper(source, criteres);
        return r.collisions.length ? {} : commentairesUtiles(r.commentaires, criteres, niveaux);
    }

    /** Un nom libre : « X », puis « X (2) ». */
    function nomLibre(voulu, noms) {
        let nom = voulu;
        for (let i = 2; noms.includes(nom); i++) nom = `${voulu} (${i})`;
        return nom;
    }

    /* ============================ Lecture ============================ */

    const collection = (nom) => (db.getSync(cle(nom), []) || []).filter((x) => x && x.id);
    const aUnTrimestre = () => cle(CLE) !== CLE;
    const lire = () => { try { return nettoyer(aUnTrimestre() ? db.getSync(cle(CLE), null) : null); } catch (e) { return nettoyer(null); } };
    const ecrire = (change) => window.sauvegarderDonneesSelonMode(CLE, Object.assign(lire(), change), { discret: true });

    /** L'échelle et ses niveaux : ceux de la cartouche, sinon de la production, sinon l'échelle choisie ici. */
    function colonnes(repere, production, cartouche) {
        const echelles = collection('echellesTemplates');
        if (cartouche) return { echelle: parId(echelles, cartouche.echelleId), niveaux: C().niveaux(cartouche, echelles) };
        const echelle = production && parId(echelles, production.echelleId || repere.echelleId);
        return { echelle, niveaux: ((echelle && echelle.niveaux) || []).filter(Boolean) };
    }

    /** Tout ce que l'écran lit, d'un coup : la production, sa grille, la cartouche, les colonnes, les critères. */
    function chantier() {
        const repere = lire();
        const production = parId(repere.productionId ? productionsVisiblesPourLaChaine() : [], repere.productionId);
        const grille = production && parId(collection('grillesTemplates'), production.grilleId);
        const cartouche = grille && parId(C().toutes(grille.id), repere.cartoucheId);
        const { echelle, niveaux } = colonnes(repere, production, cartouche);
        const { aEcrire, algorithmiques } = criteresDe(grille);
        const pret = !!production && aEcrire.length + algorithmiques.length > 0 && niveaux.length > 0;
        const { total, remplies } = C().cases({ criteres: aEcrire, commentaires: cartouche ? cartouche.commentaires : {} }, pret ? niveaux : []);
        const associee = !!cartouche && production.cartoucheId === cartouche.id;
        return { repere, production, grille, cartouche, echelle, niveaux, aEcrire, algorithmiques, pret, total, remplies, associee, nom: cartouche ? cartouche.nom : repere.nom };
    }

    function lesEtapes() {
        const x = chantier();
        const faites = [x.pret, x.total > 0 && x.remplies === x.total, x.associee];
        const infos = [x.pret ? nomDeLaProduction(x.production) : '', x.remplies ? MOTS.compte(x.remplies, x.total) : '', x.associee ? MOTS.associee(nomDeLaProduction(x.production)) : ''];
        return MOTS.etapes.map((m, i) => ({ id: m.id, titre: m.titre, texte: m.texte, lien: faites[i] ? m.lienFait : m.lien, faite: faites[i], etat: infos[i], ton: '' }));
    }

    const nomEnChantier = () => { const x = chantier(); return x.production ? x.nom || nomDeLaProduction(x.production) : ''; };

    /* ============================ Le cadre d'un écran (js/demarche-cadre.js) ============================ */

    let _k = 0;              // le critère montré, aux étapes 2 et 3
    let _recu = [];          // ce qui vient d'arriver dans les cases : montré jusqu'au prochain écran
    let _demande = false;    // la question avant de remplacer la cartouche d'une production

    const cadre = window.DemarcheCadre.creer({
        module: 'DemarcheCartouche', section: SECTION, mots: MOTS, cles: /(grillesTemplates|echellesTemplates|productions|cartouches_[^/]+)$/, suite: false,
        aUnTrimestre, objet: () => { const x = chantier(); return x.pret ? x.nom : ''; }, etapes: lesEtapes,
        rendus: { production: () => etapeProductionHTML(), commentaires: () => etapeCommentairesHTML(), relecture: () => etapeRelectureHTML() },
        arrivee: () => { _demande = false; },
        apresDonnees: () => suivreLesComptes()
    });
    const { hote, bouton, rendre, dire, focus, unALaFois, ouvrirComplet } = cadre;

    /** Les écritures se suivent : un commentaire quitté coup sur coup attend le précédent, et un écran s'ouvre après la dernière. */
    let _file = Promise.resolve();
    const enFile = (geste) => { const suite = _file.then(geste); _file = suite.catch(() => {}); return suite; };

    async function aller(etape) {
        await _file;
        if (etape === 'relecture') _k = 0;
        cadre.aller(etape);
        _recu = [];
    }

    const titreHTML = (mot) => `<h2 class="vs-titre">${esc(mot)}</h2>`;
    const manqueHTML = (phrase, etape) => `<p class="vs-intro">${esc(phrase)}</p><p class="vs-gestes">${bouton('aller', MOTS.etapes[etape].lien, { param: MOTS.etapes[etape].id, plein: true })}</p>`;
    const suiteHTML = (rang) => bouton('aller', etapeSuivante(MOTS.etapes[rang]), { param: MOTS.etapes[rang].id, plein: true });

    /* ============================ Étape 1 : la production ============================ */

    function productionHTML(p, x) {
        const grille = parId(collection('grillesTemplates'), p.grilleId);
        const actuelle = grille ? parId(C().toutes(grille.id), p.cartoucheId) : null;
        const note = `${grille ? grille.nom : MOTS.sansGrille}${actuelle && !(x.cartouche && x.cartouche.id === actuelle.id) ? ` · ${MOTS.utilise(guillemets(actuelle.nom))}` : ''}`;
        return `<label class="vs-choix"><input type="radio" name="dc-production" data-param="${esc(p.id)}" data-on-change="DemarcheCartouche.choisirProduction"${x.production && x.production.id === p.id ? ' checked' : ''}>
            <span><strong>${esc(nomDeLaProduction(p))}</strong><br><span class="vs-note">${esc(note)}</span></span></label>`;
    }

    function choixEchelleHTML(x) {
        const options = collection('echellesTemplates').filter((e) => (e.niveaux || []).length && C().estDansSelection(e)).map((e) => `<option value="${esc(e.id)}"${x.echelle && x.echelle.id === e.id ? ' selected' : ''}>${esc(e.nom)}</option>`).join('');
        return `<div class="groupe-form"><label for="dc-echelle">${esc(MOTS.quelleEchelle)}</label><select id="dc-echelle" class="controle-form vs-select" data-on-change="DemarcheCartouche.choisirEchelle">
            <option value=""${x.echelle ? '' : ' selected'} disabled>${esc(MOTS.choisir)}</option>${options}</select></div>`;
    }

    function reprisHTML(x) {
        const nb = x.aEcrire.length + x.algorithmiques.length;
        if (!nb) return `<div class="vs-bloc"><h3 class="vs-sous-titre">${esc(MOTS.grilleDAbord)}</h3><p class="vs-note">${esc(MOTS.grilleDAbordTexte)}</p>${bouton('versLaGrille', MOTS.construireGrille, { plein: true })}</div>`;
        if (!x.aEcrire.length) return `<div class="vs-bloc"><p class="vs-note">${esc(MOTS.rienAEcrire)}</p></div>`;
        const aChoisir = !x.cartouche && !parId(collection('echellesTemplates'), x.production.echelleId);
        const echelle = x.pret ? `${x.echelle ? `${esc(x.echelle.nom)}, ` : ''}${esc(MOTS.niveaux(x.niveaux.length))}` : '';
        return `<div class="vs-bloc"><h3 class="vs-sous-titre">${esc(MOTS.repris)}</h3>
            <dl class="dc-repris"><dt>${esc(MOTS.grille)}</dt><dd>${esc(x.grille.nom)}, ${esc(MOTS.criteres(nb))}</dd>${echelle ? `<dt>${esc(MOTS.echelle)}</dt><dd>${echelle}</dd>` : ''}</dl>
            ${aChoisir ? choixEchelleHTML(x) : ''}
            ${x.pret ? `<div class="groupe-form"><label for="dc-nom">${esc(MOTS.nom)}</label><input type="text" id="dc-nom" class="controle-form" maxlength="200" value="${esc(x.nom)}" data-on-change="DemarcheCartouche.renommer"><div id="dc-nom-retour"></div></div>` : ''}</div>
            ${x.pret ? `<p class="vs-gestes">${suiteHTML(1)}</p>` : ''}`;
    }

    function etapeProductionHTML() {
        const x = chantier();
        const lignes = productionsDuCours().map((p) => productionHTML(p, x)).join('');
        return `${titreHTML(MOTS.quelle)}<div class="vs-bloc" role="radiogroup" aria-label="${esc(MOTS.quelle)}">${lignes || `<p class="vs-note">${esc(MOTS.aucuneProduction)}</p>`}<p class="vs-gestes">${bouton('nouvelleProduction', MOTS.nouvelle)}</p></div>${x.production ? reprisHTML(x) : ''}`;
    }

    /* ============================ Étape 2 : les commentaires ============================ */

    const compteDe = (c, x) => C().cases({ criteres: [c], commentaires: x.cartouche ? x.cartouche.commentaires : {} }, x.niveaux);

    /** Les critères, un à la fois ; puis la phrase de ceux qui ne se commentent pas ici. */
    function criteresHTML(x) {
        const onglets = x.aEcrire.map((c, i) => { const n = compteDe(c, x); return `<button type="button" class="btn btn-neutre dc-critere" data-action="DemarcheCartouche.voirCritere" data-param="${i}" aria-pressed="${i === _k}">${esc(c.nom)} <small data-dc-compte="${i}">${esc(MOTS.compte(n.remplies, n.total))}</small></button>`; }).join('');
        const algo = x.algorithmiques.length ? `<p class="vs-note">${esc(MOTS.algorithmique(x.algorithmiques.map((c) => String(c.nom).trim())))}</p>` : '';
        return `<div class="dc-criteres" role="group" aria-label="${esc(MOTS.listeCriteres)}">${onglets}</div>${algo}`;
    }

    /** Le nom d'un niveau ; pour une grille analytique, ses bornes, comme dans la fiche. */
    const niveauHTML = (n, grille) => (window.grilleEstAnalytique(grille) ? `<strong>${esc(window.libellePalier(n))}</strong>` : `<strong>${esc(n.code)}</strong> ${esc(n.nom)}`);
    const texteDe = (x, c, n) => (x.cartouche && (x.cartouche.commentaires || {})[`${c.id}_${n.code}`]) || '';

    function ecrireHTML(x) {
        const c = x.aEcrire[_k];
        const suivant = x.aEcrire[_k + 1];
        const champs = x.niveaux.map((n, j) => `<div class="groupe-form"><label for="dc-t${j}">${niveauHTML(n, x.grille)}</label><textarea id="dc-t${j}" class="controle-form dc-texte" rows="3" data-param="${j}" data-on-change="DemarcheCartouche.commenter">${esc(texteDe(x, c, n))}</textarea></div>`).join('');
        return `${titreHTML(MOTS.etapes[1].titre)}<div id="dc-retour">${_recu.map((m, i) => `<p class="${i ? 'vs-note' : 'vs-succes'}" role="status">${esc(m)}</p>`).join('')}</div>${criteresHTML(x)}
            <div class="vs-bloc"><h3 class="vs-sous-titre">${esc(c.nom)}</h3><p class="vs-note">${esc(MOTS.ecrireAide)}</p>${champs}</div>
            <p class="vs-gestes">${suivant ? bouton('voirCritere', MOTS.critereSuivant(suivant.nom), { param: _k + 1 }) : ''}${suiteHTML(2)}${x.cartouche ? bouton('voirLaFiche', MOTS.fiche) : ''}${x.remplies ? '' : bouton('partir', MOTS.changer, { param: '' })}</p>`;
    }

    /** Les cartouches du trimestre qui ont quelque chose à donner à ces cases, la plus complète d'abord. */
    function sources(x) {
        return collection('grillesTemplates').flatMap((g) => C().toutes(g.id).filter((c) => C().estDansSelection(c) && !(x.cartouche && c.id === x.cartouche.id)).map((c) => {
            const commentaires = repriseDe(c, x.aEcrire, x.niveaux);
            return { cartouche: c, grille: g, commentaires, n: Object.keys(commentaires).length };
        })).filter((s) => s.n).sort((a, b) => b.n - a.n);
    }

    function reprendreHTML(x) {
        const choix = sources(x).map((s, i) => `<label class="vs-choix"><input type="radio" name="dc-source" value="${esc(s.cartouche.id)}"${i ? '' : ' checked'}>
            <span><strong>${esc(s.cartouche.nom)}</strong><br><span class="vs-note">${esc(MOTS.source(s.grille.id === x.grille.id ? MOTS.memeGrille : MOTS.autreGrille(s.grille.nom), s.n, x.total))}</span></span></label>`).join('');
        return `${titreHTML(MOTS.reprendreTitre)}<p class="vs-intro">${esc(MOTS.reprendreTexte(nomDeLaProduction(x.production)))}</p>
            <div class="vs-bloc" role="radiogroup" aria-label="${esc(MOTS.reprendreTitre)}">${choix || `<p class="vs-note">${esc(MOTS.aucuneSource)}</p>`}<div id="dc-retour"></div></div>
            <p class="vs-gestes">${choix ? bouton('reprendre', MOTS.reprendre, { plein: true }) : ''}${bouton('partir', MOTS.changer, { param: '' })}</p>`;
    }

    const iaHTML = () => `${titreHTML(MOTS.iaTitre)}<p class="vs-intro">${esc(MOTS.iaPhrase)}</p>${window.BibliothequeIA.zoneHTML('cartouche')}
        <div class="vs-bloc"><h3 class="vs-sous-titre">${esc(MOTS.modele)}</h3><p class="vs-note">${esc(MOTS.modeleTexte)}</p>${bouton('telechargerModele', MOTS.telecharger)}</div>
        <div class="vs-bloc"><h3 class="vs-sous-titre">${esc(MOTS.iaRetour)}</h3><p class="vs-note">${esc(MOTS.iaRetourTexte)}</p>
            <input type="file" id="dc-fichier" class="u-hide" accept=".md,.txt,.text,text/plain,text/markdown" data-rechoisir data-on-change="DemarcheCartouche.importer" aria-label="${esc(MOTS.importer)}">
            ${bouton('choisirFichier', MOTS.importer, { plein: true })}<div id="dc-retour"></div></div>
        <p class="vs-gestes">${bouton('partir', MOTS.changer, { param: '' })}</p>`;

    const departsHTML = () => `${titreHTML(MOTS.question)}<div class="dg-departs">${MOTS.departs.map((d) => `<section class="vs-bloc dg-depart">
        <h3 class="vs-sous-titre">${esc(d.titre)}</h3><p class="vs-note">${esc(d.texte)}</p>${bouton('partir', d.lien, { param: d.id })}</section>`).join('')}</div>`;

    function etapeCommentairesHTML() {
        const x = chantier();
        if (!x.pret) return titreHTML(MOTS.etapes[1].titre) + manqueHTML(MOTS.manqueProduction, 0);
        if (!x.aEcrire.length) return `${titreHTML(MOTS.etapes[1].titre)}<p class="vs-intro">${esc(MOTS.rienAEcrire)}</p>`;
        _k = Math.min(_k, x.aEcrire.length - 1);
        if (x.remplies || x.repere.depart === 'ecrire') return ecrireHTML(x);
        return x.repere.depart === 'reprendre' ? reprendreHTML(x) : x.repere.depart === 'ia' ? iaHTML() : departsHTML();
    }

    /* ============================ Étape 3 : relire, associer ============================ */

    function associerHTML(x) {
        const production = nomDeLaProduction(x.production);
        if (x.associee) return `<p class="vs-succes" role="status">${esc(MOTS.estAssociee(x.nom, production))}</p><p class="vs-gestes">${bouton('accueil', window.DemarcheCadre.MOTS.accueil, { plein: true })}</p>`;
        const vides = x.total - x.remplies;
        const actuelle = parId(C().toutes(x.grille.id), x.production.cartoucheId);
        if (_demande && actuelle) return `<div class="vs-bloc" role="alertdialog" aria-labelledby="dc-question"><h3 class="vs-sous-titre" id="dc-question">${esc(MOTS.dejaUne(production, guillemets(actuelle.nom)))}</h3>
            <p class="vs-note">${esc(MOTS.remplacerPar(guillemets(x.nom)))}</p><p class="vs-gestes">${bouton('remplacer', MOTS.remplacer, { plein: true })}${bouton('garder', MOTS.garder)}</p></div>`;
        return `${vides ? `<p class="vs-note">${esc(MOTS.casesVides(vides))}</p>` : ''}<p class="vs-gestes">${bouton('associer', MOTS.associer(production), { plein: true })}</p><div id="dc-retour"></div>`;
    }

    function etapeRelectureHTML() {
        const x = chantier();
        if (!x.pret) return titreHTML(MOTS.etapes[2].titre) + manqueHTML(MOTS.manqueProduction, 0);
        if (!x.aEcrire.length) return `${titreHTML(MOTS.etapes[2].titre)}<p class="vs-intro">${esc(MOTS.rienAEcrire)}</p>`;
        if (!x.remplies) return titreHTML(MOTS.etapes[2].titre) + manqueHTML(MOTS.manqueCommentaires, 1);
        _k = Math.min(_k, x.aEcrire.length - 1);
        const c = x.aEcrire[_k];
        const lus = x.niveaux.map((n) => { const t = texteDe(x, c, n); return `<dt>${niveauHTML(n, x.grille)}</dt><dd>${rempli(t) ? esc(t) : `<span class="vs-note">${esc(MOTS.vide)}</span>`}</dd>`; }).join('');
        return `${titreHTML(MOTS.relire)}${criteresHTML(x)}<div class="vs-bloc"><h3 class="vs-sous-titre">${esc(c.nom)}</h3><dl class="dc-lu">${lus}</dl>${bouton('aller', MOTS.modifier, { param: 'commentaires' })}</div>${associerHTML(x)}`;
    }

    /** Les comptes des critères suivent ce qui s'enregistre, sans toucher aux champs. */
    function suivreLesComptes() {
        const x = chantier();
        hote().querySelectorAll('[data-dc-compte]').forEach((n) => { const c = x.aEcrire[Number(n.dataset.dcCompte)]; if (c) { const k = compteDe(c, x); n.textContent = MOTS.compte(k.remplies, k.total); } });
    }

    /* ============================ Gestes ============================ */

    const nomsPris = (grille) => C().toutes(grille.id).map((c) => String(c.nom || '').trim());

    /** La production choisie devient celle de la démarche. La cartouche suit si la grille et l'échelle sont les mêmes ; sinon elle reste où elle est rangée. */
    async function choisirProduction(id) {
        await _file;
        const avant = chantier();
        const p = productionsVisiblesPourLaChaine().find((y) => y.id === String(id));
        if (!p) return;
        const grille = parId(collection('grillesTemplates'), p.grilleId);
        const suit = !!avant.cartouche && !!grille && grille.id === avant.grille.id && (!p.echelleId || p.echelleId === avant.cartouche.echelleId);
        if (suit) ecrire({ productionId: p.id });
        else {
            if (!p.echelleId && typeof window.assurerEchelleIdmeDeDepart === 'function') await window.assurerEchelleIdmeDeDepart();
            const nom = nomLibre(MOTS.nomPour(nomDeLaProduction(p)), grille ? nomsPris(grille) : []);
            ecrire({ productionId: p.id, cartoucheId: '', nom, echelleId: '', depart: '' });
            _k = 0;
            if (avant.cartouche) notifications.info(MOTS.laissee(guillemets(avant.cartouche.nom)));
        }
        rendre();
        focus(`[name="dc-production"][data-param="${CSS.escape(p.id)}"]`);
    }

    function choisirEchelle(el) { ecrire({ echelleId: el.value }); rendre(); focus('#dc-echelle'); }

    const renommer = (el) => enFile(async () => {
        const x = chantier();
        const nom = el.value.trim();
        const refuse = x.cartouche ? (await C().renommer(x.cartouche.id, x.grille.id, nom)).refuse : C().refusDuNom(nom, C().toutes(x.grille.id), null);
        if (!refuse && !x.cartouche) ecrire({ nom });
        await clicFini();
        dire('dc-nom-retour', refuse, true);
        if (refuse) return;
        const montre = hote().querySelector('.dg-nom strong');
        if (montre) montre.textContent = nom;
    });

    function versLaGrille() { window.DemarcheGrille.aller('criteres'); }

    function nouvelleProduction() {
        ouvrirComplet('conception', 'productions', 'production');
        setTimeout(() => { if (cadre.passeParLa()) window.creerNouvelleProduction(); }, 150);
    }

    function partir(depart) {
        ecrire({ depart });
        _k = 0;
        rendre();
        window.scrollTo(0, 0);
        if (depart === 'ecrire') focus('#dc-t0');
    }

    async function voirCritere(k) { await _file; _k = Number(k); _recu = []; rendre(); window.scrollTo(0, 0); focus(`.dc-critere[data-param="${_k}"]`); }

    /** Range des commentaires dans la cartouche en chantier ; elle naît au premier. Rend vrai si c'est enregistré. */
    async function ranger(commentaires, ajouts) {
        const x = chantier();
        let id = x.cartouche && x.cartouche.id;
        if (!id) {
            id = await C().creer(x.nom || nomLibre(MOTS.nomPour(nomDeLaProduction(x.production)), nomsPris(x.grille)), x.grille, x.echelle);
            if (!id) return false;
            ecrire({ cartoucheId: id, depart: 'ecrire' });
        }
        return C().commenter(id, x.grille, commentaires, ajouts);
    }

    /** Le critère et le niveau se lisent au geste : l'écran peut avoir changé quand l'écriture vient. */
    function commenter(j, el) {
        const x = chantier();
        const cleCase = `${x.aEcrire[_k].id}_${x.niveaux[Number(j)].code}`;
        const texte = el.value.trim();
        return enFile(async () => {
            if (!texte && !chantier().cartouche) return;   // une case laissée vide ne fait naître aucune cartouche
            const naissance = !chantier().cartouche;
            const fait = await ranger({ [cleCase]: texte });
            await clicFini();
            dire('dc-retour', fait ? '' : MOTS.echecEcriture, true);
            if (fait && naissance) { const nom = hote().querySelector('.dg-nom strong'); if (nom) nom.textContent = chantier().nom; }
        });
    }

    async function recevoir(commentaires, messages, ajouts) {
        if (!await enFile(() => ranger(commentaires, ajouts))) { dire('dc-retour', MOTS.echecEcriture, true); return; }
        _k = 0;
        _recu = messages;
        rendre();
        window.scrollTo(0, 0);
    }

    async function reprendre() {
        const choisie = hote().querySelector('[name="dc-source"]:checked');
        const source = choisie && sources(chantier()).find((s) => s.cartouche.id === choisie.value);
        if (source) await recevoir(source.commentaires, [MOTS.copiee], { inspireDe: BibliothequeUI.forgerInspireDe(source.cartouche) });
    }

    function telechargerModele() {
        const x = chantier();
        C().telechargerLeModele(Object.assign({}, x.grille, { criteres: x.aEcrire }), x.echelle, Object.assign({}, x.production, { nom: nomDeLaProduction(x.production) }), x.nom);
        notifications.succes(MOTS.telecharge);
    }

    const choisirFichier = () => document.getElementById('dc-fichier').click();

    async function importer(el) {
        const fichier = el.files && el.files[0];
        if (!fichier) return;
        let texte;
        try { texte = await window.cartoucheImportTexte.lireTexte(fichier); } catch (e) { dire('dc-retour', e.message, true); return; }
        const x = chantier();
        const lu = C().lireTexte(texte, x.aEcrire.concat(x.algorithmiques), x.niveaux);
        const utiles = commentairesUtiles(lu.commentaires, x.aEcrire, x.niveaux);
        const n = Object.keys(utiles).length;
        if (!n) { dire('dc-retour', MOTS.aucunRange, true); return; }
        await recevoir(utiles, [MOTS.ranges(n, x.total)].concat(C().ecartsDuTexte(lu), lu.rapprochements.map((r) => MOTS.rapproche(guillemets(r.lu), guillemets(r.critere)))));
    }

    function voirLaFiche() {
        const x = chantier();
        ouvrirComplet('conception', 'retroactions', 'commentaires');
        setTimeout(() => { if (cadre.passeParLa()) window.chargerCartouchePourModif(x.cartouche.id, x.grille.id); }, 150);   // comme la fiche d'une grille : l'arrivée remet la liste
    }

    /** La production reçoit la cartouche. Si elle en emploie une autre, la question d'abord. Ses évaluations gardent la leur. */
    async function associer(sansDemander) {
        const x = chantier();
        if (sansDemander !== true && parId(C().toutes(x.grille.id), x.production.cartoucheId)) { _demande = true; rendre(); focus('[data-action="DemarcheCartouche.remplacer"]'); return; }
        await modifierEtAnnoncer(cle('productions'), (lues) => {
            const p = (lues || []).find((y) => y && y.id === x.production.id);
            if (!p || p.grilleId !== x.grille.id) return undefined;
            p.cartoucheId = x.cartouche.id;
            // Sans échelle à elle, la production prend celle de la cartouche : dès qu'un trimestre en a deux, Évaluer n'en choisit aucune et refuse la note.
            const echelles = collection('echellesTemplates');
            if (!parId(echelles, p.echelleId) && parId(echelles, x.cartouche.echelleId)) p.echelleId = x.cartouche.echelleId;
            return lues;
        }, [], { geste: 'Associer la cartouche à la production' });
        _demande = false;
        rendre();
        focus('[data-action="DemarcheCartouche.accueil"]');
    }

    function garder() {
        const x = chantier();
        const actuelle = parId(C().toutes(x.grille.id), x.production.cartoucheId);
        _demande = false;
        rendre();
        if (actuelle) notifications.info(MOTS.gardee(nomDeLaProduction(x.production), guillemets(actuelle.nom)));
    }

    /* ============================ Pour l'accueil ============================ */

    /** Libère la démarche : la cartouche reste dans Conception › Cartouches. */
    function recommencer() {
        _k = 0;
        if (aUnTrimestre()) ecrire({ productionId: '', cartoucheId: '', nom: '', echelleId: '', depart: '' });
    }

    window.DemarcheCartouche = {
        CLE, MOTS, aller, etapes: lesEtapes, recommencer, nomEnChantier, accueil: cadre.accueil, nommerLeCours: cadre.nommerLeCours,
        choisirProduction, choisirEchelle, renommer, versLaGrille, nouvelleProduction, partir, voirCritere, commenter,
        reprendre: unALaFois(reprendre), telechargerModele, choisirFichier, importer: unALaFois(importer), voirLaFiche,
        associer: unALaFois(() => associer(false)), remplacer: unALaFois(() => associer(true)), garder,
        pur: { nettoyer, criteresDe, commentairesUtiles, repriseDe, nomLibre }
    };
})();
