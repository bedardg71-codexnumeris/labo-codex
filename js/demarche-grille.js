/* ===============================
   MODULE DEMARCHE-GRILLE : la démarche « Construire une grille »
   Date : 30 décembre 2026 (rapport : plans de travail/RAPPORT-2026-12-30-demarche-grille.md)

   Vocation
     Trois étapes, de tes critères à la production que tu évalues. L'étape 1 part de ce que la personne a en main : une grille
     déjà faite (« Mon matériel »), une idée de ses critères (écrits ici) ou une réflexion à mener avec une IA (le skill, puis
     le fichier importé). La démarche s'inscrit dans le registre de `accueil-demarches.js`.

   LES COCHES sont celles de la fiche d'une grille (`etapesChaineGrille`, js/grilles.js) : au moins un critère nommé ; un total
     de 100 % ou une grille en points ; une production qui emploie la grille. Rien de l'avancement n'est enregistré.

   DONNÉE : `grilleEnChantier` (par trimestre), { version: 1, grilleId, echelleId, depart }. Seul écrivain : ce module. Une seule
     grille à la fois ; les autres restent dans Conception › Grilles. Une grille supprimée ramène à l'étape 1.
     La grille s'écrit par `GrilleParEtapes` et `modifierCritereGrille` (js/grilles.js), la production par `modifierEtAnnoncer`.

   VUE DÉTAILLÉE : la fiche de la grille, « Mon matériel » et les productions s'ouvrent avec la chaîne en tête, tant qu'on y est.

   Sécurité : toute valeur interpolée passe par `esc` (`echapperHtml`) ; aucun gestionnaire en ligne (dispatcher de main.js).
   MOTS : ceux de la maquette essayée par Grégoire (30 déc. 2026) ; les autres sont PROPOSÉS (rapport).
   =============================== */
(function () {
    'use strict';

    const CLE = 'grilleEnChantier';
    const SECTION = 'demarche-grille';
    const TAILLE_MAX = 2 * 1024 * 1024;   // un fichier de grille pèse quelques dizaines de Ko

    const MOTS = Object.freeze({
        titre: 'Construire une grille',
        phrase: 'Trois étapes, de tes critères à la production que tu évalues.',
        enChantier: (nom) => `En chantier : ${nom}`,
        prete: (nom) => `${nom} est prête`,
        autre: 'Construire une autre grille',
        chaine: 'Étapes de ta grille',
        suivante: 'Étape suivante :',
        accueil: 'Revenir à l’accueil',
        etapes: [
            { id: 'criteres', titre: 'Tes critères', texte: 'Pars de ce que tu as en main : une grille, une idée ou une réflexion à mener avec une IA.', lien: 'Commencer', lienFait: 'Voir mes critères' },
            { id: 'ponderation', titre: 'Ta pondération', texte: 'Dis ce que chaque critère vaut. Si ta grille a des niveaux, vois l’échelle qu’elle emploie.', lien: 'Régler ma pondération', lienFait: 'Revoir ma pondération' },
            { id: 'production', titre: 'Ta production', texte: 'Associe ta grille au travail qu’elle servira à évaluer.', lien: 'Choisir la production', lienFait: 'Voir la production' }
        ],
        question: 'Qu’est-ce que tu as en main ?',
        departs: [
            { id: 'collage', titre: 'J’ai déjà une grille', texte: 'Colle ton tableau, copié de Word ou de Pages. Une photo ou un PDF ne se lisent pas.', lien: 'Coller ma grille' },
            { id: 'idee', titre: 'J’ai une idée de mes critères', texte: 'Écris-les dans Luciole, un à la fois.', lien: 'Écrire mes critères' },
            { id: 'ia', titre: 'Je veux y réfléchir avec une IA', texte: 'Pars avec un skill, reviens avec un fichier à importer.', lien: 'Préparer la rencontre' }
        ],
        changer: 'Changer de départ',
        sansTrimestre: 'Tes grilles se rangent dans ton trimestre. Commence par ta liste d’étudiant·es : ton trimestre naît avec elle.',
        sansTrimestreLien: 'Coller ma liste',
        nom: 'Nom de ta grille', nomExemple: 'Par exemple : Grille d’analyse',
        evalues: 'Ce que tu évalues', critere: (n) => `Critère ${n}`, critereExemple: 'Nom du critère',
        // Demandés par Grégoire, 30 déc. 2026, 12 h 26 ; les deux notes et le bouton sont PROPOSÉS
        type: 'Comment l’évalues-tu ?', typeDe: (nom) => `Comment évalues-tu ${nom} ?`,
        types: [
            { id: 'holistique', mot: 'Holistique : un niveau, d’un seul regard' },
            { id: 'analytique', mot: 'Analytique : des points, élément par élément' },
            { id: 'algorithmique', mot: 'Algorithmique : un compte, comme des erreurs sur des mots' }
        ],
        toutEnPoints: 'Un critère analytique se note en points : toute la grille compte alors en points.',
        aRegler: 'À régler dans la fiche détaillée',
        aReglerTexte: (noms) => `${noms} : ce que tu comptes et le calcul de la note.`,
        reglerCalcul: 'Régler le calcul',
        ajouter: '+ Ajouter un critère', retirer: 'Retirer', creer: 'Créer ma grille',
        aucunCritere: 'Écris au moins un critère.',
        fiche: 'Voir la fiche détaillée',
        iaTitre: 'Réfléchis avec une IA',
        iaPhrase: 'L’IA reste hors de Luciole : tu travailles avec celle de ton choix, puis tu reviens avec un fichier.',
        iaEchelle: 'Avant de partir : ton échelle',
        iaEchelleAide: 'L’IA décrit tes critères niveau par niveau. Donne-lui l’échelle que tu emploies.',
        iaCopier: 'Copier mon échelle', iaCopiee: 'Ton échelle est copiée. Colle-la dans ta conversation.', iaNonCopiee: 'La copie n’a pas fonctionné.',
        iaRetour: 'De retour avec ton fichier',
        iaRetourAide: 'Importe le fichier .json que l’IA t’a remis. Ta grille s’ouvre tout de suite, pour que tu la relises.',
        iaImporter: 'Importer mon fichier',
        nomImporte: 'Ma grille',
        echecs: {
            lecture: 'Ce fichier ne se lit pas comme une grille. Demande à l’IA le fichier .json de ta grille.',
            taille: 'Ce fichier est trop gros pour une grille.',
            plusieurs: 'Ce fichier contient plusieurs grilles. Importe-les dans Conception › Grilles, « Consulter la bibliothèque ».',
            criteres: 'Cette grille n’a aucun critère nommé.',
            ecriture: 'Ta grille n’a pas pu être enregistrée.'
        },
        recue: 'Ta grille est importée. Relis ses critères avant de continuer.',
        niveauxAilleurs: (codes) => `Ton fichier décrit des niveaux que ton échelle n’a pas : ${codes}. Leurs textes sont gardés dans la fiche détaillée.`,
        manque: 'Il manque tes critères.',
        poids: 'Ce que chaque critère vaut',
        reste: (t) => `il reste ${t} à répartir`, trop: (t) => `${t} de trop`,
        niveaux: 'Tes niveaux',
        niveauxAide: 'Les critères par niveaux s’évaluent avec cette échelle. Tu peux décrire ses niveaux plus tard.',
        echelle: 'Échelle', plusieursEchelles: 'Plusieurs échelles', decrire: 'Décrire les niveaux',
        quelTravail: 'Quel travail évalueras-tu avec cette grille ?',
        aucuneProduction: 'Ce cours n’a pas encore de production.',
        emploie: (nom) => `emploie déjà ${nom}`,
        sansTitre: 'Production sans titre',
        nouvelle: '+ Nouvelle production'
    });

    const esc = (t) => echapperHtml(t == null ? '' : String(t));
    const G = () => window.GrilleParEtapes;
    const nomDe = (c) => String((c && c.nom) == null ? '' : c.nom).trim();
    const nommes = (criteres) => (criteres || []).filter(nomDe);
    const guillemets = (nom) => `«\u00a0${nom}\u00a0»`;

    /* ============================ Fonctions pures (éprouvées par Vitest) ============================ */

    const texteOuVide = (v) => (typeof v === 'string' ? v : '');
    const DEPARTS = ['idee', 'ia'];

    function nettoyer(valeur) {
        const v = valeur && typeof valeur === 'object' && !Array.isArray(valeur) ? valeur : {};
        return { version: 1, grilleId: texteOuVide(v.grilleId), echelleId: texteOuVide(v.echelleId), depart: DEPARTS.includes(v.depart) ? v.depart : '' };
    }

    /** La grille d'un fichier : `{ grille }` ou `{ refus }` (une clé de MOTS.echecs). Les formes que Luciole exporte sont lues aussi. */
    function grilleDuFichier(texte) {
        let lu;
        try { lu = JSON.parse(String(texte).replace(/^\uFEFF/, '')); } catch (e) { return { refus: 'lecture' }; }
        const contenu = lu && lu.contenu ? lu.contenu : lu;
        const liste = Array.isArray(contenu) ? contenu : contenu && Array.isArray(contenu.grilles) ? contenu.grilles : [contenu];
        if (liste.length > 1) return { refus: 'plusieurs' };
        const grille = liste[0];
        if (!grille || typeof grille !== 'object' || !Array.isArray(grille.criteres)) return { refus: 'lecture' };
        return nommes(grille.criteres).length ? { grille } : { refus: 'criteres' };
    }

    /** Les codes de niveau décrits dans la grille et absents de l'échelle. */
    function niveauxAbsents(criteres, echelle) {
        const connus = ((echelle && echelle.niveaux) || []).map((n) => String(n && n.code));
        const decrits = (criteres || []).flatMap((c) => Object.keys((c && c.descripteurs && c.descripteurs.parNiveau) || {}));
        return [...new Set(decrits)].filter((code) => !connus.includes(code));
    }

    /** L'échelle, en texte, pour la conversation avec l'IA. */
    function echelleEnTexte(echelle) {
        const lignes = (echelle.niveaux || []).map((n) => `- ${n.code} : ${n.nom || ''} (${n.min} à ${formaterPourcentage(n.max)})${n.description ? `. ${n.description}` : ''}`);
        return [`Mon échelle de performance : ${echelle.nom || ''}`].concat(lignes).join('\n');
    }

    /* ============================ Lecture ============================ */

    const collection = (nom) => (db.getSync(cle(nom), []) || []).filter((x) => x && x.id);
    const aUnTrimestre = () => cle(CLE) !== CLE;
    const lire = () => { try { return nettoyer(aUnTrimestre() ? db.getSync(cle(CLE), null) : null); } catch (e) { return nettoyer(null); } };
    const ecrire = (change) => window.sauvegarderDonneesSelonMode(CLE, Object.assign(lire(), change), { discret: true });

    function grille() {
        const id = lire().grilleId;
        return id ? collection('grillesTemplates').find((g) => g.id === id) || null : null;
    }

    const nomDeLaProduction = (p) => String(p.titre || p.description || '').trim() || MOTS.sansTitre;

    /** Les productions du cours actif, comme le tableau de notation : une production sans cours en est. */
    function productionsDuCours() {
        const actif = db.getSync('groupeCoursActif', null);
        const groupe = actif && collection('groupesCours').find((g) => g.id === actif.id);
        return productionsVisiblesPourLaChaine().filter((p) => p.id && p.type !== 'portfolio' && (!p.coursId || !groupe || p.coursId === groupe.coursId));
    }

    /** L'état des trois étapes, par la règle de la fiche ; `info` se lit sur la chaîne et sur les cartes. */
    function lesEtapes() {
        const g = grille();
        const criteres = g ? g.criteres : [];
        const productions = g ? productionsVisiblesPourLaChaine().filter((p) => p.grilleId === g.id) : [];
        const regle = window.etapesChaineGrille(criteres, productions, g && g.id);
        const nommee = regle[0].reglee;
        return MOTS.etapes.map((m, i) => {
            const faite = i === 1 ? nommee && regle[1].reglee : regle[i].reglee;
            const infos = [nommee ? regle[0].info : '', nommee ? regle[1].info : '', productions.map(nomDeLaProduction).join(', ')];
            return { id: m.id, titre: m.titre, texte: m.texte, lien: faite ? m.lienFait : m.lien, faite, etat: infos[i], ton: nommee ? regle[i].ton || '' : '' };
        });
    }

    /* ============================ Le cadre d'un écran : la chaîne et la suite ============================ */

    let _ecran = 'criteres';
    let _brouillon = null;    // « J'ai une idée » : { nom, criteres: ['…'] } ; rien n'est écrit avant « Créer ma grille »
    let _neuf = false;        // une ligne de plus, sans nom : elle ne s'écrit qu'une fois nommée
    let _passage = null;      // { cible, etape, atteinte } : l'écran complet ouvert depuis la démarche
    let _enCours = false;

    const hote = () => document.getElementById('demarche-grille-contenu');
    const visible = () => { const s = document.getElementById('section-' + SECTION); return !!s && s.classList.contains('active'); };

    /** Le seul point d'écriture de HTML : les chaînes sont bâties ci-dessous, où toute valeur passe par `esc`. */
    const poser = (noeud, html) => { if (noeud) noeud.innerHTML = html; };
    const bouton = (action, mot, options) => {
        const o = options || {};
        const param = o.param === undefined ? '' : ` data-param="${esc(o.param)}"`;
        return `<button type="button" class="btn ${o.plein ? 'btn-principal' : 'btn-neutre'}${o.petit ? ' vs-petit' : ''}" data-action="DemarcheGrille.${action}"${param}${o.aria ? ` aria-label="${esc(o.aria)}"` : ''}>${esc(mot)}</button>`;
    };

    /** La tête : le nom de la démarche et de la grille, puis la chaîne ; la même au-dessus d'un écran complet. */
    function teteHTML() {
        const g = grille();
        return `<p class="dg-nom">${esc(MOTS.titre)}${g ? ` · <strong>${esc(g.nom)}</strong>` : ''}</p>
            <nav class="vs-chaine vs-chaine--ecran" data-dg-chaine></nav><p class="vs-gestes vs-suite" data-dg-suite></p>`;
    }

    function suivreLaTete(racine, ici) {
        const etapes = lesEtapes();
        const nav = racine.querySelector('[data-dg-chaine]');
        if (!nav) return;
        window.ChaineEtapes.dessiner(nav, etapes.map((e, i) => ({
            id: e.id, libelle: e.titre, info: e.etat, reglee: e.faite, ton: e.ton || 'neutre', ouverte: e.id === ici, arrivee: i === etapes.length - 1
        })), { libelle: MOTS.chaine, surClic: (id) => aller(id) });
        const place = racine.querySelector('[data-dg-suite]');
        const rang = etapes.findIndex((e) => e.id === ici);
        const suivante = etapes[rang + 1];
        let html = '';
        if (etapes[rang].faite) html = suivante ? bouton('aller', `${MOTS.suivante} ${suivante.titre.charAt(0).toLowerCase()}${suivante.titre.slice(1)}`, { param: suivante.id, plein: true }) : bouton('accueil', MOTS.accueil, { plein: true });
        poser(place, html);
    }

    /* ============================ Étape 1 : les critères ============================ */

    const departsHTML = () => `<h2 class="vs-titre">${esc(MOTS.question)}</h2><div class="dg-departs">${MOTS.departs.map((d) => `<section class="vs-bloc dg-depart">
        <h3 class="vs-sous-titre">${esc(d.titre)}</h3><p class="vs-note">${esc(d.texte)}</p>${bouton('partir', d.lien, { param: d.id })}</section>`).join('')}</div>`;

    const champNomHTML = (nom, geste) => `<div class="vs-bloc groupe-form"><label for="dg-nom">${esc(MOTS.nom)}</label>
        <input type="text" id="dg-nom" class="controle-form" maxlength="200" value="${esc(nom)}" placeholder="${esc(MOTS.nomExemple)}" ${geste}><div id="dg-nom-retour"></div></div>`;

    /** Le type d'un critère, sous son nom. Un critère d'avant les types se lit comme holistique (`estParNiveaux`). */
    const typeHTML = (c, i, geste) => `<div class="dg-type"><label for="dg-type-${i}">${esc(MOTS.type)}</label><select id="dg-type-${i}" class="controle-form vs-select" data-param="${i}"
        aria-label="${esc(MOTS.typeDe(nomDe(c) || MOTS.critere(i + 1).toLowerCase()))}" data-on-change="DemarcheGrille.${geste}">${MOTS.types.map((t) => `<option value="${esc(t.id)}"${t.id === typeDe(c) ? ' selected' : ''}>${esc(t.mot)}</option>`).join('')}</select></div>`;
    const typeDe = (c) => (MOTS.types.some((t) => t.id === c.type) ? c.type : 'holistique');
    const enPointsHTML = (criteres) => `<p class="vs-note" id="dg-points" role="status">${criteres.some((c) => typeDe(c) === 'analytique') ? esc(MOTS.toutEnPoints) : ''}</p>`;

    const ligneHTML = (nom, i, geste, retrait) => `<div class="dg-ligne"><input type="text" class="controle-form" maxlength="200" data-dg-critere="${i}" data-param="${i}" value="${esc(nom)}"
        aria-label="${esc(MOTS.critere(i + 1))}" placeholder="${esc(MOTS.critereExemple)}" ${geste}>${bouton(retrait, MOTS.retirer, { param: i, petit: true, aria: `${MOTS.retirer} : ${nom || MOTS.critere(i + 1)}` })}</div>`;

    const critereHTML = (ligne, type) => `<div class="dg-critere">${ligne}${type}</div>`;
    const critereVide = () => ({ nom: '', type: 'holistique' });

    function ideeHTML() {
        const b = _brouillon || (_brouillon = { nom: '', criteres: [critereVide()] });
        return `<h2 class="vs-titre">${esc(MOTS.etapes[0].titre)}</h2>${champNomHTML(b.nom, 'data-on-input="DemarcheGrille.noterNom"')}
            <div class="vs-bloc"><h3 class="vs-sous-titre">${esc(MOTS.evalues)}</h3>${b.criteres.map((c, i) => critereHTML(ligneHTML(c.nom, i, 'data-on-input="DemarcheGrille.noterCritere"', 'oterDuBrouillon'), typeHTML(c, i, 'noterType'))).join('')}${enPointsHTML(b.criteres)}
            ${bouton('ajouterAuBrouillon', MOTS.ajouter)}<div id="dg-retour"></div></div>
            <p class="vs-gestes">${bouton('creer', MOTS.creer, { plein: true })}${bouton('partir', MOTS.changer, { param: '' })}</p>`;
    }

    function choixEchelleHTML(choisie, geste, enTete) {
        const options = collection('echellesTemplates').map((e) => `<option value="${esc(e.id)}"${e.id === choisie ? ' selected' : ''}>${esc(e.nom)}</option>`).join('');
        const e = collection('echellesTemplates').find((x) => x.id === choisie);
        const niveaux = e ? `<p class="vs-note">${(e.niveaux || []).map((n) => `${esc(n.code)} : ${esc(n.nom)}`).join(' · ')}</p>` : '';
        return `<div class="groupe-form"><label for="dg-echelle">${esc(MOTS.echelle)}</label><select id="dg-echelle" class="controle-form vs-select" data-on-change="DemarcheGrille.${geste}">${enTete || ''}${options}</select></div>${niveaux}`;
    }

    /** L'échelle de la rencontre : celle qu'on a choisie, sinon la première du trimestre. */
    function echelleDeLaRencontre() {
        const echelles = collection('echellesTemplates');
        return echelles.find((e) => e.id === lire().echelleId) || echelles[0] || null;
    }

    function iaHTML() {
        const echelle = echelleDeLaRencontre();
        return `<h2 class="vs-titre">${esc(MOTS.iaTitre)}</h2><p class="vs-intro">${esc(MOTS.iaPhrase)}</p>
            ${echelle ? `<div class="vs-bloc"><h3 class="vs-sous-titre">${esc(MOTS.iaEchelle)}</h3><p class="vs-note">${esc(MOTS.iaEchelleAide)}</p>${choixEchelleHTML(echelle.id, 'choisirEchelleRencontre')}${bouton('copierEchelle', MOTS.iaCopier)}</div>` : ''}
            ${window.BibliothequeIA.zoneHTML('grille')}
            <div class="vs-bloc"><h3 class="vs-sous-titre">${esc(MOTS.iaRetour)}</h3><p class="vs-note">${esc(MOTS.iaRetourAide)}</p>
                <input type="file" id="dg-fichier" class="u-hide" accept=".json,application/json" data-rechoisir data-on-change="DemarcheGrille.importer" aria-label="${esc(MOTS.iaImporter)}">
                ${bouton('choisirFichier', MOTS.iaImporter, { plein: true })}<div id="dg-retour"></div></div>
            <p class="vs-gestes">${bouton('partir', MOTS.changer, { param: '' })}</p>`;
    }

    function criteresHTML(g) {
        const lignes = (g.criteres || []).map((c, i) => critereHTML(ligneHTML(nomDe(c), i, 'data-on-change="DemarcheGrille.nommerCritere"', 'retirerCritere'), typeHTML(c, i, 'changerType'))).join('');
        const plus = _neuf || !lignes ? `<div class="dg-ligne"><input type="text" id="dg-neuf" class="controle-form" maxlength="200" aria-label="${esc(MOTS.critere((g.criteres || []).length + 1))}" placeholder="${esc(MOTS.critereExemple)}" data-on-change="DemarcheGrille.nommerNouveau"></div>` : '';
        return `<h2 class="vs-titre">${esc(MOTS.etapes[0].titre)}</h2>${champNomHTML(g.nom, 'data-on-change="DemarcheGrille.renommer"')}
            <div class="vs-bloc"><h3 class="vs-sous-titre">${esc(MOTS.evalues)}</h3><div id="dg-retour"></div>${lignes}${enPointsHTML(g.criteres || [])}${plus}<p class="vs-gestes">${bouton('ajouterCritere', MOTS.ajouter)}${bouton('voirLaFiche', MOTS.fiche, { param: 'criteres' })}</p></div>`;
    }

    function etapeCriteresHTML() {
        const g = grille();
        if (g) return criteresHTML(g);
        const depart = lire().depart;
        return depart === 'idee' ? ideeHTML() : depart === 'ia' ? iaHTML() : departsHTML();
    }

    /* ============================ Étape 2 : la pondération, l'échelle ============================ */

    const manqueHTML = () => `<p class="vs-intro">${esc(MOTS.manque)}</p><p class="vs-gestes">${bouton('aller', MOTS.etapes[0].lien, { param: 'criteres', plein: true })}</p>`;

    function totalHTML(g) {
        const etat = window.etatPonderation(g.criteres);
        const ecart = etat.reglee ? '' : etat.enDessous ? MOTS.reste(formaterPourcentage(100 - etat.total)) : MOTS.trop(formaterPourcentage(etat.total - 100));
        return `Total : ${esc(G().texteDuTotal(g.criteres, etat.total))}${ecart ? ` (${esc(ecart)})` : ''}`;
    }

    /** L'échelle des critères par niveaux ; `id` vide quand ils n'emploient pas tous la même. */
    function echelleDesNiveaux(g) {
        const parNiveaux = (g.criteres || []).filter(G().estParNiveaux);
        if (!parNiveaux.length) return null;
        const ids = [...new Set(parNiveaux.map((c) => G().echelleAffichee(c, g.criteres, collection('echellesTemplates')).id))];
        return { id: ids.length === 1 ? ids[0] || '' : '' };
    }

    /** Les critères algorithmiques : leur calcul se règle dans la fiche, qui a son atelier. */
    function calculHTML(g) {
        const noms = nommes(g.criteres).filter((c) => c.type === 'algorithmique').map(nomDe);
        return !noms.length ? '' : `<div class="vs-bloc"><h3 class="vs-sous-titre">${esc(MOTS.aRegler)}</h3><p class="vs-note">${esc(MOTS.aReglerTexte(noms.join(', ')))}</p>${bouton('voirLaFiche', MOTS.reglerCalcul, { param: 'ponderation' })}</div>`;
    }

    function etapePonderationHTML() {
        const g = grille();
        const titre = `<h2 class="vs-titre">${esc(MOTS.etapes[1].titre)}</h2>`;
        if (!g || !nommes(g.criteres).length) return titre + manqueHTML();
        const unite = G().enPoints(g.criteres) ? 'points' : '%';
        const lignes = g.criteres.map((c, i) => (nomDe(c) ? `<div class="dg-ligne dg-poids"><label for="dg-poids-${i}">${esc(nomDe(c))}</label><span class="dg-valeur"><input type="text" inputmode="numeric" id="dg-poids-${i}" class="controle-form" data-param="${i}" value="${esc(c.ponderation)}" data-on-change="DemarcheGrille.peser"> ${unite}</span></div>` : '')).join('');
        const echelle = echelleDesNiveaux(g);
        const enTete = echelle && !collection('echellesTemplates').some((e) => e.id === echelle.id) ? `<option value="" selected disabled>${esc(MOTS.plusieursEchelles)}</option>` : '';
        const niveaux = !echelle ? '' : `<div class="vs-bloc"><h3 class="vs-sous-titre">${esc(MOTS.niveaux)}</h3><p class="vs-note">${esc(MOTS.niveauxAide)}</p>${choixEchelleHTML(echelle.id, 'choisirEchelle', enTete)}${bouton('voirLaFiche', MOTS.decrire, { param: 'ponderation' })}</div>`;
        return `${titre}<div class="vs-bloc"><h3 class="vs-sous-titre">${esc(MOTS.poids)}</h3>${lignes}<p class="dg-total" id="dg-total" role="status">${totalHTML(g)}</p></div>${niveaux}${calculHTML(g)}`;
    }

    /* ============================ Étape 3 : la production ============================ */

    function etapeProductionHTML() {
        const g = grille();
        const titre = `<h2 class="vs-titre">${esc(MOTS.etapes[2].titre)}</h2>`;
        if (!g || !nommes(g.criteres).length) return titre + manqueHTML();
        const grilles = collection('grillesTemplates');
        const lignes = productionsDuCours().map((p) => {
            const autre = p.grilleId && p.grilleId !== g.id ? grilles.find((x) => x.id === p.grilleId) : null;   // une grille disparue ne retient rien
            return `<label class="vs-choix"><input type="checkbox" data-param="${esc(p.id)}" data-on-change="DemarcheGrille.associer"${p.grilleId === g.id ? ' checked' : ''}${autre ? ' disabled' : ''}>
                <span>${esc(nomDeLaProduction(p))}${autre ? ` <span class="vs-note">(${esc(MOTS.emploie(guillemets(autre.nom)))})</span>` : ''}</span></label>`;
        }).join('');
        return `${titre}<p class="vs-intro">${esc(MOTS.quelTravail)}</p><div class="vs-bloc">${lignes || `<p class="vs-note">${esc(MOTS.aucuneProduction)}</p>`}<p class="vs-gestes">${bouton('nouvelleProduction', MOTS.nouvelle)}</p></div>`;
    }

    /* ============================ Le dessin ============================ */

    const RENDUS = { criteres: etapeCriteresHTML, ponderation: etapePonderationHTML, production: etapeProductionHTML };

    function rendre() {
        const n = hote();
        if (!n) return;
        if (!aUnTrimestre()) {
            poser(n, `<h2 class="vs-titre">${esc(MOTS.titre)}</h2><p class="vs-intro">${esc(MOTS.sansTrimestre)}</p><p class="vs-gestes">${bouton('versLaListe', MOTS.sansTrimestreLien, { plein: true })}</p>`);
            return;
        }
        poser(n, teteHTML() + RENDUS[_ecran]());
        suivreLaTete(n, _ecran);
    }

    function dire(id, mot, erreur) {
        poser(document.getElementById(id), mot ? `<p class="${erreur ? 'vs-erreur' : 'vs-succes'}" role="${erreur ? 'alert' : 'status'}">${esc(mot)}</p>` : '');
    }

    /** L'écran d'une étape. « Accueil » reste marqué : la démarche s'y trouve. */
    function aller(etape) {
        _ecran = RENDUS[etape] ? etape : 'criteres';
        _neuf = false;
        oublierLePassage();
        afficherSection(SECTION);
        rendre();
        document.querySelectorAll('.navigation-principale button[data-onglet="accueil"]').forEach((b) => b.classList.add('actif'));
        window.scrollTo(0, 0);
    }

    const focus = (selecteur) => { const n = hote().querySelector(selecteur); if (n) n.focus(); };

    /** Un geste d'écriture à la fois : un double clic ne crée pas deux grilles. */
    const unALaFois = (geste) => async function () {
        if (_enCours) return;
        _enCours = true;
        try { await geste.apply(null, arguments); } finally { _enCours = false; }
    };

    /* ============================ Gestes de l'étape 1 ============================ */

    async function partir(depart) {
        if (depart === 'collage') { ouvrirComplet('conception', 'materiel', 'criteres'); return; }
        if (depart === 'ia' && typeof window.assurerEchelleIdmeDeDepart === 'function') await window.assurerEchelleIdmeDeDepart();
        ecrire({ depart });
        rendre();
        window.scrollTo(0, 0);
        if (depart === 'idee') focus('#dg-nom');
    }

    const noterNom = (el) => { _brouillon.nom = el.value; };
    const noterCritere = (i, el) => { _brouillon.criteres[i].nom = el.value; };
    const noterType = (i, el) => { _brouillon.criteres[i].type = el.value; rendre(); focus(`#dg-type-${i}`); };
    function ajouterAuBrouillon() { _brouillon.criteres.push(critereVide()); rendre(); focus(`[data-dg-critere="${_brouillon.criteres.length - 1}"]`); }
    function oterDuBrouillon(i) { _brouillon.criteres.splice(i, 1); if (!_brouillon.criteres.length) _brouillon.criteres.push(critereVide()); rendre(); }

    async function creer() {
        const criteres = nommes(_brouillon.criteres);
        dire('dg-nom-retour', '');
        dire('dg-retour', criteres.length ? '' : MOTS.aucunCritere, true);
        const essai = criteres.length ? await G().creer(_brouillon.nom, criteres) : null;
        if (!essai) return;
        if (essai.refuse) { dire('dg-nom-retour', essai.refuse, true); focus('#dg-nom'); return; }
        if (!essai.id) { dire('dg-retour', MOTS.echecs.ecriture, true); return; }
        _brouillon = null;
        mettreEnChantier(essai.id);
        aller('ponderation');
    }

    /** Cette grille devient celle de la démarche. */
    const mettreEnChantier = (id) => ecrire({ grilleId: id, depart: '' });

    /** « Mon matériel » vient de créer une grille (materiel.js). Venue de la démarche, elle s'ouvre à la relecture. */
    function grilleNee(id) {
        if (!id || !_passage || _passage.cible !== 'conception-materiel') return;
        mettreEnChantier(id);
        aller('criteres');
    }

    function choisirEchelleRencontre(el) { ecrire({ echelleId: el.value }); rendre(); focus('#dg-echelle'); }

    async function copierEchelle() {
        const fait = await window.SkillsIA.copierAuPressePapier(echelleEnTexte(echelleDeLaRencontre()));
        notifications[fait ? 'succes' : 'erreur'](fait ? MOTS.iaCopiee : MOTS.iaNonCopiee);
    }

    const choisirFichier = () => document.getElementById('dg-fichier').click();

    async function importer(el) {
        const fichier = el.files && el.files[0];
        if (!fichier) return;
        const lue = fichier.size > TAILLE_MAX ? { refus: 'taille' } : grilleDuFichier(await fichier.text());
        if (lue.refus) { dire('dg-retour', MOTS.echecs[lue.refus], true); return; }
        const echelle = echelleDeLaRencontre();
        const { id } = await G().recevoir(lue.grille, echelle && echelle.id, MOTS.nomImporte);
        if (!id) { dire('dg-retour', MOTS.echecs.ecriture, true); return; }
        mettreEnChantier(id);
        aller('criteres');
        const absents = niveauxAbsents(grille().criteres.filter((c) => c.descripteurs && echelle && c.descripteurs.echelleId === echelle.id), echelle);
        dire('dg-retour', absents.length ? `${MOTS.recue} ${MOTS.niveauxAilleurs(absents.join(', '))}` : MOTS.recue);
    }

    async function renommer(el) {
        const { refuse } = await G().renommer(grille().id, el.value);
        dire('dg-nom-retour', refuse, true);
        if (!refuse) hote().querySelector('.dg-nom strong').textContent = grille().nom;
    }

    async function nommerCritere(i, el) {
        const r = await window.modifierCritereGrille(grille().id, i, 'nom', el.value.trim());
        window.marquerChampRefuse(el, r && r.refuse);
        if (r && r.ok) await G().suivre(grille().id);
    }

    /** Le type s'enregistre comme dans la fiche ; textes de niveaux et pondération restent. */
    async function changerType(i, el) {
        await window.modifierCritereGrille(grille().id, i, 'type', el.value);
        await G().suivre(grille().id);
        rendre();
        focus(`#dg-type-${i}`);
    }

    function ajouterCritere() { _neuf = true; rendre(); focus('#dg-neuf'); }

    async function nommerNouveau(el) {
        if (!el.value.trim()) return;
        _neuf = false;
        const versAjouter = document.activeElement && document.activeElement.dataset.action === 'DemarcheGrille.ajouterCritere';
        await G().ajouterCritere(grille().id, el.value);
        rendre();
        if (versAjouter) focus('[data-action="DemarcheGrille.ajouterCritere"]');
    }

    async function retirerCritere(i) { await window.supprimerCritereGrille(grille().id, i); await G().suivre(grille().id); rendre(); }

    /* ============================ Gestes des étapes 2 et 3 ============================ */

    /** Un poids s'enregistre en quittant son champ ; vide, il reste à donner. Un texte qui n'est pas un nombre ne s'écrit pas. */
    async function peser(i, el) {
        const lu = el.value.replace('%', '').replace(',', '.').trim();
        const refuse = lu !== '' && !(Number(lu) >= 0);
        window.marquerChampRefuse(el, refuse ? 'Écris un nombre.' : null);
        if (refuse) return;
        await window.modifierCritereGrille(grille().id, i, 'ponderation', lu);
        await G().suivre(grille().id);
        poser(document.getElementById('dg-total'), totalHTML(grille()));
    }

    async function choisirEchelle(el) { await G().poserEchelle(grille().id, el.value); rendre(); focus('#dg-echelle'); }

    /** La production reçoit la grille, ou la rend. Ses évaluations gardent la leur. */
    async function associer(productionId, el) {
        const g = grille();
        const associee = el.checked;
        await modifierEtAnnoncer(cle('productions'), (lues) => {
            const p = (lues || []).find((x) => x && x.id === String(productionId));
            if (!p) return undefined;
            p.grilleId = associee ? g.id : '';
            if (!associee) p.cartoucheId = '';   // une cartouche appartient à sa grille
            return lues;
        }, [], { geste: 'Associer la grille à la production' });
        rendre();
        focus(`[data-param="${CSS.escape(String(productionId))}"]`);
    }

    function nouvelleProduction() {
        ouvrirComplet('conception', 'productions', 'production');
        setTimeout(() => { if (_passage) window.creerNouvelleProduction(); }, 150);
    }

    /* ============================ Le passage par un écran complet ============================ */

    /** Ouvre un écran complet, la chaîne en tête : elle ramène à l'étape. */
    function ouvrirComplet(section, sousSection, etape) {
        _passage = { cible: `${section}-${sousSection}`, etape, atteinte: false };
        naviguerVers(section, sousSection);
        window.scrollTo(0, 0);
    }

    function voirLaFiche(etape) {
        const id = grille().id;
        ouvrirComplet('conception', 'grille-criteres', etape);
        setTimeout(() => { if (_passage) window.ouvrirGrilleDepuisListe(id); }, 150);   // l'arrivée remet la liste après 100 ms (navigation.js)
    }

    function oublierLePassage() {
        _passage = null;
        document.querySelectorAll('.dg-tete').forEach((n) => n.remove());
    }

    function suivreLaNavigation(id) {
        if (!_passage) return;
        if (id !== _passage.cible) { if (_passage.atteinte) oublierLePassage(); return; }
        _passage.atteinte = true;
        const cible = document.getElementById(id);
        cible.querySelectorAll(':scope > .dg-tete').forEach((n) => n.remove());
        const tete = document.createElement('div');
        tete.className = 'dg-tete section-vue-simple';
        poser(tete, teteHTML());
        cible.prepend(tete);
        suivreLaTete(tete, _passage.etape);
    }

    /** Une donnée vient d'être enregistrée : les chaînes à l'écran la suivent, sans redessiner les champs. */
    function suivreLesDonnees(e) {
        const quoi = String((e && e.detail && e.detail.cle) || '');
        if (!/(grillesTemplates|productions)$/.test(quoi)) return;
        const tete = document.querySelector('.dg-tete');
        if (tete && _passage) suivreLaTete(tete, _passage.etape);
        if (visible()) suivreLaTete(hote(), _ecran);
    }

    /** Le groupe, le trimestre ou le mode a changé : l'étape affichée suit. */
    function suivreLEntete() { if (!_enCours && visible()) rendre(); }

    /* ============================ Pour l'accueil ============================ */

    /** Libère la démarche : la grille reste dans Conception › Grilles. */
    function recommencer() {
        _brouillon = null;
        if (aUnTrimestre()) ecrire({ grilleId: '', depart: '' });
    }

    const nomEnChantier = () => { const g = grille(); return g ? g.nom : ''; };

    function initialiser() {
        window.addEventListener('sectionAffichee', (e) => suivreLaNavigation(e && e.detail ? e.detail.idSousSection : ''));
        window.addEventListener('donnees-enregistrees', suivreLesDonnees);
        window.addEventListener('modeChanged', suivreLEntete);
        const conception = document.getElementById('section-conception');
        if (conception && typeof MutationObserver === 'function') {   // l'accueil s'ouvre sans annoncer de sous-section
            new MutationObserver(() => { if (_passage && _passage.atteinte && !conception.classList.contains('active')) oublierLePassage(); })
                .observe(conception, { attributes: true, attributeFilter: ['class'] });
        }
    }

    window.DemarcheGrille = {
        CLE, MOTS, aller, etapes: lesEtapes, recommencer, nomEnChantier, grilleNee, suivreLEntete,
        accueil: () => afficherSection('accueil'), versLaListe: () => window.VueSimple.aller('classe'),
        partir: unALaFois(partir), noterNom, noterCritere, noterType, ajouterAuBrouillon, oterDuBrouillon, creer: unALaFois(creer),
        choisirEchelleRencontre, copierEchelle, choisirFichier, importer: unALaFois(importer),
        renommer, nommerCritere, changerType: unALaFois(changerType), ajouterCritere, nommerNouveau, retirerCritere: unALaFois(retirerCritere),
        peser, choisirEchelle: unALaFois(choisirEchelle), associer: unALaFois(associer), nouvelleProduction, voirLaFiche,
        pur: { nettoyer, grilleDuFichier, niveauxAbsents, echelleEnTexte }
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialiser);
    else initialiser();
})();
