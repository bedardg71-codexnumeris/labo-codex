/* ===============================
   MODULE DEMARCHE-CARTE : « Planifier un cours », une démarche (étape par étape) de l'accueil
   Date : 31 décembre 2026 (rapport : plans de travail/RAPPORT-2026-12-31-planifier-un-cours.md)

   Vocation
     Trois étapes, d'un point de départ à la carte d'alignement en service. La carte vient d'une rencontre avec une IA, d'une carte
     d'un autre trimestre ou de la bibliothèque, ou de quelques leçons écrites ici. Elle se relit semaine par semaine, puis devient la
     seule carte du cours : l'ancienne quitte le trimestre et reste en bibliothèque. Registre : `accueil-demarches.js` ; cadre :
     `demarche-cadre.js` ; règles et écritures : `carte-par-etapes.js`. Le détail (objectifs, activités) se place dans la carte complète.

   LES COCHES se lisent dans les données : une leçon titrée dans une semaine ; la carte relue, et inchangée depuis ; aucune autre
     carte remplie pour ce cours. Rien ne bloque : une carte incomplète est normale en début de trimestre.

   DONNÉE : `carteEnChantier` (par trimestre), { version: 1, parCours: { [coursId]: { carteId, depart, relue, attente, retour } } }.
     Seul écrivain : ce module. `relue` est l'empreinte de la carte au moment de la relecture ; `attente`, les lignes sans titre, qui
     ne deviennent des leçons qu'une fois nommées ; `retour`, ce qu'il faut pour remettre la carte remplacée (son entrée et ses notes de
     séance ; son contenu est dans la bibliothèque).

   Sécurité : toute valeur interpolée passe par `esc` (`echapperHtml`) ; aucun gestionnaire en ligne (dispatcher de main.js).
   MOTS : ceux de la maquette essayée par Grégoire (31 déc. 2026) ; les autres sont PROPOSÉS (rapport).
   =============================== */
(function () {
    'use strict';

    const CLE = 'carteEnChantier';
    const SECTION = 'demarche-carte';
    const TAILLE_MAX = 10 * 1024 * 1024;
    const OUVERTS_MONTRES = 6;

    const pluriel = (n, un, des) => `${n} ${n > 1 ? des : un}`;

    const MOTS = Object.freeze({
        titre: 'Planifier un cours',
        phrase: 'La carte d’alignement relie tes objectifs, tes activités et tes évaluations, semaine par semaine.',
        enChantier: (nom) => `En chantier : ${nom}`,
        prete: (nom) => `${nom} est en service`,
        autre: 'Préparer une nouvelle version',
        chaine: 'Étapes de ta carte',
        etapes: [
            { id: 'depart', titre: 'Ton point de départ', texte: 'Avec une IA, à partir d’une carte que tu as déjà, ou directement ici.', lien: 'Commencer', lienFait: 'Voir mes leçons' },
            { id: 'relire', titre: 'Relire ta carte', texte: 'Vois ton trimestre semaine par semaine et ce qui reste ouvert.', lien: 'Relire', lienFait: 'Relire de nouveau' },
            { id: 'service', titre: 'La mettre en service', texte: 'Une seule carte guide ton cours.', lien: 'Mettre en service', lienFait: 'Voir où elle sert' }
        ],
        sansTrimestre: 'Ta carte se range dans ton trimestre. Donne d’abord le nom de ton cours ; ta liste d’étudiant·es viendra plus tard.',
        question: 'D’où pars-tu ?',
        duCours: (cours) => `${cours ? `${cours}. ` : ''}La carte appartient au cours : elle sert à tous ses groupes.`,
        departs: [
            { id: 'ia', titre: 'Je veux y réfléchir avec une IA', texte: 'Pars avec un guide, reviens avec ta carte.', lien: 'Obtenir le guide pour mon IA' },
            { id: 'reprendre', titre: 'Je reprends une carte', texte: 'Celle d’un autre trimestre ou de ta bibliothèque.', lien: 'Choisir une carte' },
            { id: 'monter', titre: 'Je la monte ici', texte: 'Écris le titre de tes leçons et leur semaine.', lien: 'Écrire mes leçons' }
        ],
        dejaUne: (nom) => `Ce cours a déjà une carte : ${nom}.`, garderCelleCi: 'La relire telle quelle', gardee: 'C’est ta carte actuelle : ce que tu changes ici la change.',
        changer: 'Changer de départ',
        iaTitre: 'Planifie avec une IA', iaPhrase: 'L’IA reste hors de Luciole : tu travailles avec celle de ton choix, puis tu reviens avec un fichier.',
        sansSkill: 'Aucun skill de la carte n’est offert pour l’instant. Si tu as le tien, donne-le à ton IA.',
        iaDevis: 'Tu choisis d’abord jusqu’où elle t’aide. Aie sous la main ton devis ministériel ou tes cibles, si tu en as.',
        telecharger: 'Télécharger ma carte actuelle', telechargerAide: 'Donne aussi ta carte actuelle si tu veux la développer plutôt que recommencer. Tes mémos n’y sont pas.',
        iaRetour: 'De retour avec ton fichier', iaRetourTexte: 'Luciole vérifie le fichier avant d’ajouter quoi que ce soit.', intacte: 'Ta carte actuelle ne change pas.',
        choisirFichier: 'Choisir le fichier', fichierRefuse: 'Luciole ne trouve pas de carte dans ce fichier. Demande à l’IA le fichier .json prévu par le skill.',
        lu: (n) => `Le fichier est lu : ${n ? pluriel(n, 'leçon', 'leçons') : 'aucune leçon'}.`, pasChangee: (nom) => `${nom} n’a pas changé.`,
        ecartes: (n) => (n > 1 ? `${n} blocs d’un type inconnu ont été laissés de côté.` : 'Un bloc d’un type inconnu a été laissé de côté.'),
        reprendreTitre: 'Quelle carte reprends-tu ?', reprendreTexte: 'Tu travailles sur une copie : l’original ne change pas.', aucune: 'Aucune autre carte pour l’instant, ni dans tes trimestres ni dans ta bibliothèque.',
        bibliotheque: 'Ta bibliothèque', copier: 'En faire une copie', copiee: 'Ta copie est prête. Change ce que tu veux.', sansTitreDeCarte: 'Sans titre',
        lecons: (n) => pluriel(n, 'leçon', 'leçons'),
        tesLecons: 'Tes leçons', ligne: 'Une ligne par leçon', ligneAide: 'Le titre et la semaine suffisent pour commencer. Les objectifs, les activités et les évaluations se placent dans la carte complète.',
        semaine: 'Semaine', titreDeLecon: 'Titre', rang: (i) => `Leçon ${i}`, retirer: 'Retirer', retirerLecon: (n) => `Retirer la leçon ${n}`, ajouter: 'Ajouter une leçon', complete: 'Ouvrir la carte complète',
        semaineRefusee: (max) => `Écris un numéro de semaine, de 1 à ${max}.`, garnie: 'Une leçon qui a déjà un contenu se retire dans la carte complète.',
        echec: 'Rien n’a été enregistré.', nomDeDepart: (cours, trimestre, n) => `${[cours || 'Ma carte', trimestre].filter(Boolean).join(', ')} – version ${n}`,
        dAbord: 'Il faut d’abord au moins une leçon placée dans une semaine.', voirDepart: 'Voir mon point de départ',
        parSemaine: 'Ton trimestre, semaine par semaine', rienNePresse: 'Une carte incomplète est normale en début de trimestre. Rien ne presse.',
        ouverts: (n) => pluriel(n, 'point ouvert', 'points ouverts'), autresOuverts: (n) => (n > 1 ? `Voir les ${n} autres` : 'Voir l’autre'),
        manque: { activite: 'aucune activité ne sert cet objectif', evaluation: 'aucune évaluation ne vérifie cet objectif' }, ouvrir: 'Ouvrir', ouvrirAria: (t) => `Ouvrir dans la carte : ${t}`,
        semaines: 'Semaines', semaineN: (n) => `Semaine ${n}`, sansSemaine: 'Sans semaine', horsLecon: 'Hors d’une leçon', sansTitre: 'Sans titre', aDetailler: 'à détailler',
        evaluation: (e) => `Évaluation : ${e.titre || 'sans titre'}${e.visee ? ` (${e.visee})` : ''}`,
        relue: 'Tu as relu cette carte.', jaiRelu: 'J’ai relu ma carte', etatRelue: 'relue',
        remplacer: (vieilles, neuve) => `Remplacer ${vieilles} par ${neuve} ?`, boutonRemplacer: (vieilles) => `Remplacer ${vieilles}`,
        plusieurs: (n) => `Ton cours a ${n} cartes en ce moment : Luciole les lit toutes${n > 2 ? '' : ' les deux'}. ${n > 2 ? 'Les anciennes quitteront ce trimestre et resteront' : 'L’ancienne quittera ce trimestre et restera'} dans ta bibliothèque.`,
        nAPas: (neuve) => `Ce que ${neuve} n’a pas`,
        memos: (n, nom) => `${pluriel(n, 'mémo', 'mémos')} de ${nom}`,
        reliees: (noms) => `${noms.length > 1 ? `${noms.length} productions reliées` : '1 production reliée'} : ${noms.join(', ')}`,
        seances: (n) => `${pluriel(n, 'note de séance', 'notes de séance')} : ${n > 1 ? 'elles ne vont' : 'elle ne va'} pas en bibliothèque et ${n > 1 ? 'reviennent' : 'revient'} seulement si tu remets l’ancienne carte`,
        criteres: (n) => `${pluriel(n, 'critère de grille relié', 'critères de grille reliés')} à un objectif de l’ancienne carte : ${n > 1 ? 'liens' : 'lien'} à refaire dans Conception › Grilles. Aucune note ne change`,
        garder: 'Garder les deux pour l’instant', garderToutes: 'Tout garder pour l’instant', rienChange: 'Rien n’a changé.', pasRemplacee: 'Le remplacement n’a pas pu se faire.',
        enService: 'Ta carte est en service', ouSert: 'Où elle sert', accueilTitre: 'À l’accueil', accueilTexte: 'Les leçons de la semaine.', productionsTitre: 'Dans tes productions', productionsTexte: 'La date proposée, d’après la semaine de l’évaluation.',
        anciennes: (n) => (n > 1 ? 'Les cartes remplacées' : 'La carte remplacée'), enBibliotheque: (noms, n) => `${noms} ${n > 1 ? 'sont' : 'est'} dans ta bibliothèque.`, revenir: (noms) => `Revenir à ${noms}`,
        rangee: (noms, n) => `${noms} ${n > 1 ? 'sont' : 'est'} dans ta bibliothèque.`, revenue: (noms, n) => `${noms} ${n > 1 ? 'sont' : 'est'} de retour dans ton trimestre.`, pasRevenue: 'La carte n’a pas pu revenir.',
        laissee: (nom) => `${nom} reste dans ton trimestre.`
    });

    const { nomDeLaProduction, etapeSuivante, clicFini } = window.DemarcheCadre;
    const esc = (t) => echapperHtml(t == null ? '' : String(t));
    const C = () => window.CarteParEtapes;
    const pd = () => window.planificationDonnees;
    const guillemets = (nom) => `«\u00a0${nom || MOTS.sansTitreDeCarte}\u00a0»`;
    const enListe = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} et ${a[a.length - 1]}`);
    const nommer = (cartes) => enListe(cartes.map((c) => guillemets(c.nom)));

    /* ============================ Lecture ============================ */

    const texteOuVide = (v) => (typeof v === 'string' ? v : '');
    const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
    const ligneNette = (l) => ({ id: texteOuVide(objet(l).id), titre: texteOuVide(objet(l).titre), semaine: Number.isInteger(objet(l).semaine) ? l.semaine : '' });

    function nettoyer(valeur) {
        const v = objet(valeur);
        return {
            carteId: texteOuVide(v.carteId), depart: MOTS.departs.some((d) => d.id === v.depart) ? v.depart : '', relue: texteOuVide(v.relue),
            attente: (Array.isArray(v.attente) ? v.attente : []).map(ligneNette).filter((l) => l.id), retour: Array.isArray(v.retour) ? v.retour : []
        };
    }

    const aUnTrimestre = () => cle(CLE) !== CLE;
    const stock = () => { try { return aUnTrimestre() ? objet(db.getSync(cle(CLE), null)) : {}; } catch (e) { return {}; } };

    /** Le cours qu'on planifie : celui du groupe affiché. */
    function coursId() {
        const actif = db.getSync('groupeCoursActif', null);
        const groupe = actif && (db.getSync(cle('groupesCours'), []) || []).find((g) => g && g.id === actif.id);
        return (groupe && groupe.coursId) || (typeof window.obtenirCoursActifId === 'function' && window.obtenirCoursActifId()) || '';
    }

    function nomDuCours() {
        const cours = (db.getSync('cours', []) || []).find((c) => c && c.id === coursId());
        return cours ? cours.nomCours || cours.codeCours || '' : '';
    }

    const lire = () => nettoyer(objet(stock().parCours)[coursId()]);
    const ecrire = (change) => window.sauvegarderDonneesSelonMode(CLE, { version: 1, parCours: Object.assign({}, objet(stock().parCours), { [coursId()]: Object.assign(lire(), change) }) }, { discret: true });

    /** Tout ce que l'écran lit, d'un coup. */
    function chantier() {
        const repere = lire();
        const carte = repere.carteId && pd().chargerCarte(repere.carteId) ? C().entree(repere.carteId) : null;
        const lue = C().lireLaCarte(carte ? pd().chargerCarte(carte.id) : null);
        const placee = lue.lecons.some(C().placee);
        const autres = carte ? C().autresCartes(carte.id, coursId()) : [];
        return { repere, carte, lue, placee, autres, nom: carte ? carte.nom : '', relue: placee && !!repere.relue && repere.relue === C().empreinte(lue), seule: placee && !autres.length };
    }

    function lesEtapes() {
        const x = chantier();
        const faites = [x.placee, x.relue, x.seule];
        const infos = [x.lue.lecons.length ? MOTS.lecons(x.lue.lecons.length) : '', x.relue ? MOTS.etatRelue : '', x.seule ? x.nom : ''];
        return MOTS.etapes.map((m, i) => ({ id: m.id, titre: m.titre, texte: m.texte, lien: faites[i] ? m.lienFait : m.lien, faite: faites[i], etat: infos[i], ton: '' }));
    }

    const nomEnChantier = () => { const { carte } = chantier(); return carte ? carte.nom || MOTS.sansTitreDeCarte : ''; };

    /* ============================ Le cadre d'un écran (js/demarche-cadre.js) ============================ */

    let _recu = [];   // ce qui vient d'arriver : montré jusqu'au prochain écran

    const cadre = window.DemarcheCadre.creer({
        module: 'DemarcheCarte', section: SECTION, mots: MOTS, cles: /(planification_mindmap|carteEnChantier)$/, suite: false,
        aUnTrimestre, objet: nomEnChantier, etapes: lesEtapes, rendus: { depart: () => etapeDepartHTML(), relire: () => etapeRelireHTML(), service: () => etapeServiceHTML() }
    });
    const { bouton, rendre, dire, focus, unALaFois, ouvrirComplet } = cadre;

    /** Les écritures se suivent : un champ quitté coup sur coup attend le précédent, et un écran s'ouvre après la dernière. */
    let _file = Promise.resolve();
    const enFile = (geste) => { const suite = _file.then(geste); _file = suite.catch(() => {}); return suite; };

    async function aller(etape) { await _file; cadre.aller(etape); _recu = []; }

    const titreHTML = (mot) => `<h2 class="vs-titre">${esc(mot)}</h2>`;
    const note = (mot) => `<p class="vs-note">${esc(mot)}</p>`;
    const bloc = (titre, html) => `<div class="vs-bloc"><h3 class="vs-sous-titre">${esc(titre)}</h3>${html}</div>`;
    const gestes = (html) => `<p class="vs-gestes">${html}</p>`;
    const versEtape = (rang) => bouton('aller', etapeSuivante(MOTS.etapes[rang]), { param: MOTS.etapes[rang].id, plein: true });
    const recuHTML = () => _recu.map((m, i) => `<p class="${i ? 'vs-note' : 'vs-succes'}" role="status">${esc(m)}</p>`).join('');

    /* ============================ Étape 1 : le point de départ ============================ */

    const changerHTML = () => gestes(bouton('partir', MOTS.changer, { param: '' }));

    function departsHTML() {
        const actuelle = C().carteActuelle(coursId(), '');
        const deja = actuelle ? `<div class="vs-bloc">${note(MOTS.dejaUne(guillemets(actuelle.nom)))}${bouton('garderCelleCi', MOTS.garderCelleCi)}</div>` : '';
        return `${titreHTML(MOTS.question)}<p class="vs-intro">${esc(MOTS.duCours(nomDuCours()))}</p><div class="dg-departs">${MOTS.departs.map((d) => `<section class="vs-bloc dg-depart">
            <h3 class="vs-sous-titre">${esc(d.titre)}</h3>${note(d.texte)}${bouton('partir', d.lien, { param: d.id })}</section>`).join('')}</div>${deja}`;
    }

    function iaHTML() {
        const actuelle = C().carteActuelle(coursId(), '');
        const skill = window.SkillsIA.offerts('carte', window.SkillsIA.lireBibliotheque(), window.SkillsIA.lireReglages()).length ? window.BibliothequeIA.zoneHTML('carte') : '';
        return `${titreHTML(MOTS.iaTitre)}<p class="vs-intro">${esc(MOTS.iaPhrase)}</p>${skill}
            <div class="vs-bloc">${skill ? '' : note(MOTS.sansSkill)}${note(MOTS.iaDevis)}${actuelle ? note(MOTS.telechargerAide) + bouton('telecharger', MOTS.telecharger) : ''}</div>
            ${bloc(MOTS.iaRetour, `${note(`${MOTS.iaRetourTexte}${actuelle ? ` ${MOTS.intacte}` : ''}`)}
            <input type="file" id="dk-fichier" class="u-hide" accept=".json,application/json" data-rechoisir data-on-change="DemarcheCarte.importer" aria-label="${esc(MOTS.choisirFichier)}">
            ${bouton('choisirFichier', MOTS.choisirFichier, { plein: true })}<div id="dk-retour"></div>`)}${changerHTML()}`;
    }

    /** Les cartes qu'on peut copier : celles des autres trimestres, celles de ce cours d'abord, puis la bibliothèque. */
    function reprises() {
        const cours = coursId();
        const nbLecons = (contenu) => C().lireLaCarte(contenu).lecons.length;
        const desTrimestres = pd().listerTrimestresAvecCartes().flatMap((t) => {
            const contenus = objet(objet(db.getSync(window.cleSource('planification_mindmap', t.id), null)).cartes);
            return t.cartes.filter((c) => c.nbNoeuds > 0).map((c) => ({ id: `t|${t.id}|${c.id}`, nom: c.nom, ou: t.nom, lecons: nbLecons(contenus[c.id]), sien: !!cours && c.coursId === cours }));
        });
        const gardees = window.obtenirTousLesAlignementsBibliothequeSync().filter((i) => i && i.donnees && (i.donnees.noeuds || []).length)
            .map((i) => ({ id: `b|${i.id}`, nom: i.nom, ou: MOTS.bibliotheque, lecons: nbLecons(i.donnees), sien: false }));
        return desTrimestres.filter((r) => r.sien).concat(desTrimestres.filter((r) => !r.sien), gardees);
    }

    function reprendreHTML() {
        const blocs = reprises().map((r) => bloc(r.nom || MOTS.sansTitreDeCarte, `${note(`${r.ou} · ${MOTS.lecons(r.lecons)}`)}${bouton('copier', MOTS.copier, { param: r.id, aria: `${MOTS.copier} : ${r.nom}` })}`)).join('');
        return `${titreHTML(MOTS.reprendreTitre)}<p class="vs-intro">${esc(blocs ? MOTS.reprendreTexte : MOTS.aucune)}</p><div id="dk-retour"></div>${blocs}${changerHTML()}`;
    }

    function ligneHTML(l, i) {
        const champ = (nom, mot, valeur, reste) => `<div class="groupe-form"><label for="dk-${nom}-${i}">${esc(mot)}</label><input type="text" id="dk-${nom}-${i}" class="controle-form" autocomplete="off" value="${esc(valeur)}" data-param="${esc(l.id)}|${nom}" data-on-change="DemarcheCarte.noter" ${reste}></div>`;
        return `<div class="dk-ligne" role="group" aria-label="${esc(MOTS.rang(i + 1))}">${champ('semaine', MOTS.semaine, l.semaine === null ? '' : l.semaine, 'inputmode="numeric" maxlength="3"')}${champ('titre', MOTS.titreDeLecon, l.titre, 'maxlength="300"')}
            ${l.libre === false ? '<span></span>' : bouton('retirer', MOTS.retirer, { param: l.id, aria: MOTS.retirerLecon(i + 1) })}</div>`;
    }

    function leconsHTML(x) {
        const lignes = x.lue.lecons.concat(x.repere.attente);
        return `${titreHTML(MOTS.tesLecons)}${recuHTML()}<div class="vs-bloc"><h3 class="vs-sous-titre">${esc(MOTS.ligne)}</h3>${note(MOTS.ligneAide)}${lignes.map(ligneHTML).join('')}
            <div id="dk-retour"></div>${x.lue.lecons.some((l) => !l.libre) ? note(MOTS.garnie) : ''}${gestes(`${bouton('ajouter', MOTS.ajouter)}${x.carte ? bouton('voirLaCarte', MOTS.complete, { param: 'depart' }) : ''}`)}</div>${gestes(versEtape(1))}`;
    }

    function etapeDepartHTML() {
        const x = chantier();
        if (x.carte || x.repere.depart === 'monter') return leconsHTML(x) + (x.carte ? '' : changerHTML());
        return x.repere.depart === 'ia' ? iaHTML() : x.repere.depart === 'reprendre' ? reprendreHTML() : departsHTML();
    }

    /* ============================ Étape 2 : relire ============================ */

    const pasEncoreHTML = (titre) => `${titreHTML(titre)}<p class="vs-intro">${esc(MOTS.dAbord)}</p>${gestes(bouton('aller', MOTS.voirDepart, { param: 'depart', plein: true }))}`;

    function ouvertsHTML(points) {
        if (!points.length) return '';
        const liste = (a) => `<ul class="dk-ouverts">${a.map((p) => `<li><span><strong>${esc(p.texte)}</strong><br><span class="vs-note">${esc(`${p.lecon.semaine ? MOTS.semaineN(p.lecon.semaine) : MOTS.sansSemaine} · ${MOTS.manque[p.quoi]}`)}</span></span>${bouton('voirLaLecon', MOTS.ouvrir, { param: p.lecon.id, aria: MOTS.ouvrirAria(p.texte), petit: true })}</li>`).join('')}</ul>`;
        const reste = points.slice(OUVERTS_MONTRES);
        return bloc(MOTS.ouverts(points.length), `${liste(points.slice(0, OUVERTS_MONTRES))}${reste.length ? `<details class="dk-reste"><summary>${esc(MOTS.autresOuverts(reste.length))}</summary>${liste(reste)}</details>` : ''}`);
    }

    const evaluationsHTML = (evaluations) => evaluations.map((e) => `<p class="vs-note">${esc(MOTS.evaluation(e))}</p>`).join('');

    function semainesHTML(lue) {
        const leconHTML = (l) => `<p><strong>${esc(l.titre || MOTS.sansTitre)}</strong>${l.vide ? ` <span class="dk-detail">${esc(MOTS.aDetailler)}</span>` : ''}</p>${l.objectifs.length ? `<ul>${l.objectifs.map((o) => `<li>${esc(o.texte)}</li>`).join('')}</ul>` : ''}${evaluationsHTML(l.evaluations)}`;
        const semaines = [...new Set(lue.lecons.map((l) => l.semaine))];
        const groupes = semaines.map((s) => [s ? MOTS.semaineN(s) : MOTS.sansSemaine, lue.lecons.filter((l) => l.semaine === s).map(leconHTML).join('')]);
        if (lue.ailleurs.length) groupes.push([MOTS.horsLecon, evaluationsHTML(lue.ailleurs)]);
        return `<div class="vs-bloc"><h3 class="u-lecteur-ecran">${esc(MOTS.semaines)}</h3><dl class="dk-semaines">${groupes.map(([titre, html]) => `<dt>${esc(titre)}</dt><dd>${html}</dd>`).join('')}</dl></div>`;
    }

    function etapeRelireHTML() {
        const x = chantier();
        if (!x.placee) return pasEncoreHTML(MOTS.etapes[1].titre);
        return `${titreHTML(MOTS.parSemaine)}<p class="vs-intro">${esc(MOTS.rienNePresse)}</p>${ouvertsHTML(C().pointsOuverts(x.lue))}${semainesHTML(x.lue)}<div id="dk-retour"></div>
            ${x.relue ? `<p class="vs-succes" role="status">${esc(MOTS.relue)}</p>` : ''}${gestes(`${x.relue ? versEtape(2) : bouton('relu', MOTS.jaiRelu, { plein: true })}${bouton('voirLaCarte', MOTS.complete, { param: 'relire' })}`)}`;
    }

    /* ============================ Étape 3 : mettre en service ============================ */

    /** Ce que la nouvelle carte n'a pas, dit avant de remplacer. */
    function manquesHTML(x) {
        const nomDe = (id) => { const p = C().productions().find((y) => y.id === id); return p ? nomDeLaProduction(p) : ''; };
        const lignes = x.autres.flatMap((c) => {
            const m = C().manquesDe(c.id, x.carte.id);
            const reliees = m.productions.map(nomDe).filter(Boolean);
            return [m.memos && MOTS.memos(m.memos, guillemets(c.nom)), reliees.length && MOTS.reliees(reliees), m.seances && MOTS.seances(m.seances), m.criteres && MOTS.criteres(m.criteres)].filter(Boolean);
        });
        return lignes.length ? `<div class="vs-rappel"><strong>${esc(MOTS.nAPas(guillemets(x.nom)))}</strong><ul>${lignes.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></div>` : '';
    }

    function etapeServiceHTML() {
        const x = chantier();
        if (!x.placee) return pasEncoreHTML(MOTS.etapes[2].titre);
        const vieilles = nommer(x.autres);
        if (!x.seule) {
            return `${titreHTML(MOTS.etapes[2].titre)}${bloc(MOTS.remplacer(vieilles, guillemets(x.nom)), `${note(MOTS.plusieurs(x.autres.length + 1))}${manquesHTML(x)}<div id="dk-retour"></div>
                ${gestes(`${bouton('remplacer', MOTS.boutonRemplacer(vieilles), { plein: true })}${bouton('garder', x.autres.length > 1 ? MOTS.garderToutes : MOTS.garder)}`)}`)}`;
        }
        const retour = C().revenables(x.repere.retour).map((r) => r.entree);
        const remplacees = retour.length ? bloc(MOTS.anciennes(retour.length), `${note(MOTS.enBibliotheque(nommer(retour), retour.length))}${bouton('revenir', MOTS.revenir(nommer(retour)))}<div id="dk-retour"></div>`) : '';
        const sert = [[MOTS.accueilTitre, MOTS.accueilTexte], [MOTS.productionsTitre, MOTS.productionsTexte]].map(([t, d]) => `<dt><strong>${esc(t)}</strong></dt><dd>${esc(d)}</dd>`).join('');
        return `${titreHTML(MOTS.enService)}${bloc(MOTS.ouSert, `<dl class="dc-lu">${sert}</dl>`)}${remplacees}${gestes(bouton('accueil', window.DemarcheCadre.MOTS.accueil, { plein: true }))}`;
    }

    /* ============================ Gestes de l'étape 1 ============================ */

    const lignesVides = (n, depuis, semaine) => Array.from({ length: n }, (_, i) => ({ id: `planif-noeud_${depuis + i}`, titre: '', semaine: semaine + i }));

    async function partir(depart) {
        await _file;
        await ecrire({ depart, attente: depart === 'monter' ? lignesVides(3, 1, 1) : [] });
        rendre();
        window.scrollTo(0, 0);
        if (depart === 'monter') focus('#dk-titre-0');
    }

    /** Une carte vient d'arriver : elle devient la carte en chantier. Rien n'est arrivé : l'écran le dit et reste. */
    async function recevoir(id, messages) {
        if (!id) { dire('dk-retour', MOTS.echec, true); return; }
        await ecrire({ carteId: id, relue: '', attente: [], retour: [] });
        _recu = messages(C().lireLaCarte(pd().chargerCarte(id)).lecons.length);
        rendre();
        _recu = [];
        window.scrollTo(0, 0);
    }

    async function garderCelleCi() {
        const actuelle = C().carteActuelle(coursId(), '');
        if (actuelle) await recevoir(actuelle.id, () => [MOTS.gardee]);
    }

    const choisirFichier = () => document.getElementById('dk-fichier').click();

    async function importer(el) {
        const fichier = el.files && el.files[0];
        if (!fichier) return;
        let lue = null;
        try { if (fichier.size <= TAILLE_MAX) lue = C().carteDuFichier(JSON.parse((await fichier.text()).replace(/^\uFEFF/, '')), Object.keys(window.planificationCarte.TYPES)); } catch (e) { lue = null; }
        if (!lue) { dire('dk-retour', MOTS.fichierRefuse, true); return; }
        const actuelle = C().carteActuelle(coursId(), '');
        await recevoir(C().creer(lue.nom || fichier.name.replace(/\.json$/i, ''), lue.donnees, coursId()), (n) => [MOTS.lu(n)]
            .concat(lue.ecartes ? [MOTS.ecartes(lue.ecartes)] : [], actuelle ? [MOTS.pasChangee(guillemets(actuelle.nom))] : []));
    }

    async function copier(ref) {
        const [ou, a, b] = String(ref).split('|');
        const item = ou === 'b' && window.obtenirTousLesAlignementsBibliothequeSync().find((i) => i && i.id === a);
        const id = item ? C().creer(item.nom, item.donnees, coursId(), item.id) : ou === 't' ? C().copierDuTrimestre(a, b, coursId()) : null;
        await recevoir(id, () => [MOTS.copiee]);
    }

    /** La carte actuelle en fichier, dans la forme de « Exporter », sans les mémos : elle part vers un outil extérieur. */
    function telecharger() {
        const actuelle = C().carteActuelle(coursId(), '');
        const lu = actuelle && pd().exporterCartePourBibliotheque(actuelle.id);
        if (!lu) return;
        const fichier = { metadata_cc: { type: 'alignement_pedagogique', nom: lu.nom, date_creation: lu.dateCreation, date_modification: new Date().toISOString().split('T')[0] }, donnees: lu.donnees };
        const url = URL.createObjectURL(new Blob([JSON.stringify(fichier, null, 2)], { type: 'application/json' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = `${(lu.nom || 'carte').replace(/[^\p{L}\p{N} _-]/gu, '')}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }

    function nomDeDepart() {
        const trimestre = objet(typeof window.obtenirTrimestreActif === 'function' ? window.obtenirTrimestreActif() : null);
        return MOTS.nomDeDepart(nomDuCours(), trimestre.nom, C().autresCartes('', coursId()).length + 1);
    }

    /** Les lignes titrées deviennent des leçons. Sans carte encore, elle naît avec la première leçon titrée ET placée. Rend faux si rien ne s'écrit. */
    async function verserLesLignes(repere) {
        const titrees = repere.attente.filter((l) => l.titre);
        const carte = repere.carteId && C().entree(repere.carteId);
        if (!titrees.length || (!carte && !titrees.some((l) => l.semaine !== ''))) return ecrire({ attente: repere.attente });
        const verser = (contenu) => titrees.forEach((l) => C().ajouterLecon(contenu, l));
        const reste = repere.attente.filter((l) => !l.titre);
        if (carte) return C().modifier(carte.id, verser) && ecrire({ attente: reste });
        const contenu = { compteur: 0, compteurLiens: 0, noeuds: [], liens: [] };
        verser(contenu);
        const id = C().creer(nomDeDepart(), contenu, coursId());
        return !!id && ecrire({ carteId: id, relue: '', retour: [], attente: reste });
    }

    /** Un champ d'une ligne. L'écran garde ses champs : seuls la chaîne, le nom et le lien vers la carte suivent. */
    function noter(param, el) {
        const rang = String(param).lastIndexOf('|');
        const id = String(param).slice(0, rang), champ = String(param).slice(rang + 1);
        const valeur = champ === 'semaine' ? C().lireSemaine(el.value) : el.value.replace(/\s+/g, ' ').trim();
        el.classList.toggle('champ-refuse', valeur === null);
        dire('dk-retour', valeur === null ? MOTS.semaineRefusee(C().SEMAINE_MAX) : '', true);
        if (valeur === null) return undefined;
        return enFile(async () => {
            const repere = lire();
            const enAttente = repere.attente.find((l) => l.id === id);
            if (enAttente) enAttente[champ] = valeur;
            const garde = enAttente ? await verserLesLignes(repere) : C().modifier(repere.carteId, (contenu) => {
                const n = contenu.noeuds.find((y) => y.id === id);
                if (n && champ === 'titre') n.titre = valeur;
                else if (n) C().placer(contenu, n, valeur);
            });
            await clicFini();
            const neuve = !repere.carteId && !!lire().carteId;
            if (neuve) redessinerSansPerdreLeChamp(); else cadre.suivreLaChaine();
            if (garde === false) dire('dk-retour', MOTS.echec, true);
        });
    }

    /** La carte vient de naître : son nom et son lien paraissent, et le champ où l'on écrit garde le focus et ce qui y est tapé. */
    function redessinerSansPerdreLeChamp() {
        const actif = document.activeElement;
        const param = actif && actif.dataset ? actif.dataset.param : '';
        const tape = actif && 'value' in actif ? actif.value : '';
        rendre();
        const champ = param && [...cadre.hote().querySelectorAll('input[data-param]')].find((n) => n.dataset.param === param);
        if (!champ) return;
        champ.focus();
        if (champ.value !== tape) champ.value = tape;
    }

    async function ajouter() {
        await enFile(() => {
            const { repere, carte, lue } = chantier();
            const lignes = lue.lecons.concat(repere.attente);
            const numeros = lignes.map((l) => Number((/_(\d+)$/.exec(l.id) || [])[1]) || 0);
            const depuis = Math.max(0, ...numeros, carte ? Number(pd().chargerCarte(carte.id).compteur) || 0 : 0) + 1;
            const semaine = Math.min(C().SEMAINE_MAX, Math.max(0, ...lignes.map((l) => Number(l.semaine) || 0)) + 1);
            return ecrire({ attente: repere.attente.concat(lignesVides(1, depuis, semaine)) });
        });
        rendre();
        const champs = cadre.hote().querySelectorAll('.dk-ligne input[id^="dk-titre-"]');
        if (champs.length) champs[champs.length - 1].focus();
    }

    async function retirer(id) {
        await enFile(() => {
            const { repere, carte, lue } = chantier();
            if (repere.attente.some((l) => l.id === id)) return ecrire({ attente: repere.attente.filter((l) => l.id !== id) });
            if (!carte || !lue.lecons.some((l) => l.id === id && l.libre)) return false;
            return C().modifier(carte.id, (contenu) => {
                contenu.noeuds = contenu.noeuds.filter((n) => n.id !== id);
                contenu.noeuds.forEach((n) => { if (Array.isArray(n.enfants)) n.enfants = n.enfants.filter((e) => e !== id); });
                contenu.liens = (contenu.liens || []).filter((l) => l && l.source !== id && l.cible !== id);
            });
        });
        rendre();
        focus('[data-action="DemarcheCarte.ajouter"]');
    }

    /* ============================ La carte complète ============================ */

    async function voirLaCarte(etape) {
        await _file;
        const { carte } = chantier();
        if (!carte) return;
        C().ouvrir(carte.id);
        ouvrirComplet('conception', 'carte', etape);
    }

    async function voirLaLecon(id) {
        await voirLaCarte('relire');
        setTimeout(() => { if (cadre.passeParLa()) window.planificationCarte.ouvrirBlocDuConstat(id); }, 150);   // après l'arrivée, qui recentre la carte
    }

    /* ============================ Gestes des étapes 2 et 3 ============================ */

    async function relu() {
        await ecrire({ relue: C().empreinte(chantier().lue) });
        rendre();
        focus('[data-action="DemarcheCarte.aller"].btn-principal');
    }

    async function remplacer() {
        const x = chantier();
        if (!x.placee || !x.autres.length) return;
        const fait = await C().remplacer(x.autres, x.carte.id, (retour) => ecrire({ retour }));
        rendre();
        window.scrollTo(0, 0);
        if (fait) notifications.succes(MOTS.rangee(nommer(x.autres), x.autres.length));
        else dire('dk-retour', MOTS.pasRemplacee, true);
    }

    async function revenir() {
        const retour = C().revenables(lire().retour);
        const fait = C().revenir(retour);
        if (fait) await ecrire({ retour: [] });
        rendre();
        window.scrollTo(0, 0);
        if (fait) notifications.succes(MOTS.revenue(nommer(retour.map((r) => r.entree)), retour.length));
        else dire('dk-retour', MOTS.pasRevenue, true);
    }

    function garder() {
        notifications.info(MOTS.rienChange);
        cadre.accueil();
    }

    /* ============================ Pour l'accueil ============================ */

    /** Une nouvelle version : la carte d'avant reste dans le trimestre, jusqu'à la troisième étape. */
    async function recommencer() {
        await _file;
        if (!aUnTrimestre()) return;
        const { carte } = chantier();
        await ecrire({ carteId: '', depart: '', relue: '', attente: [], retour: [] });
        if (carte) notifications.info(MOTS.laissee(guillemets(carte.nom)));
    }

    window.DemarcheCarte = {
        CLE, MOTS, aller, etapes: lesEtapes, recommencer, nomEnChantier, accueil: cadre.accueil, nommerLeCours: cadre.nommerLeCours,
        partir: unALaFois(partir), garderCelleCi: unALaFois(garderCelleCi), choisirFichier, importer: unALaFois(importer), copier: unALaFois(copier), telecharger,
        noter, ajouter: unALaFois(ajouter), retirer: unALaFois(retirer), voirLaCarte, voirLaLecon, relu: unALaFois(relu), remplacer: unALaFois(remplacer), revenir: unALaFois(revenir), garder,
        pur: { nettoyer }
    };
})();
