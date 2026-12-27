/* ===================================
   ACCUEIL « AUJOURD'HUI » (8 déc. 2026, en ligne à la 1.269 pour être éprouvé)

   La maquette « Aujourd'hui, l'agenda de la semaine » (page de design), dans l'application.

   Ce module LIT seulement : aucune écriture, aucune génération de cache. Le groupe-cours
   actif seul (essai en un groupe, décision de Grégoire du 8 déc., 6 h 10).

     - l'agenda de la semaine (lundi-vendredi), en lecture : obtenirSeancesCompletesDuGroupe
       (lecture stricte, jamais de génération) ; « Semaine N sur M » : numeroSemaine des
       séances et seancesPrevuesDuGroupeCours ;
     - « Aujourd'hui » : la salutation (« Bon matin Grégoire ! », 10 déc. 2026), la date, la séance du jour (ou la prochaine), son local, la leçon de
       la carte du cours dont la semaine et le rang correspondent ; les boutons ;
     - « En attente » : les travaux reçus et pas encore évalués, par production, avec le temps
       estimé de « Rythme de travail » (Évaluation › Rythme), lu tel quel, et leur total (14 déc. 2026) ;
     - « Ce qui ressort » : absent·es aux deux dernières dates de présences saisies, travaux
       non remis après l'échéance (celle du groupe, lue comme le calendrier la lit : 25 déc. 2026) ;
     - le moment du trimestre (25 déc. 2026, lot A des cartes de l'accueil) : `AccueilMoment`
       (accueil-moment.js, pur) reçoit le cadre, le calendrier et les trimestres LUS ici ; l'agenda
       nomme les congés et les journées particulières, dit « Semaine sans cours », montre les
       échéances de la semaine ; samedi et dimanche, il montre la semaine qui vient ;
     - les trois cartes selon le moment (25 déc. 2026, lot B) : en semaine de cours, en congé ou en semaine sans
       cours, et de la fin des cours à la remise des notes, ce module LIT et `AccueilCartesEnseignement`
       (accueil-cartes-enseignement.js) écrit les cartes ; sans dates, sans groupe actif ou sans horaire, les trois
       cartes d'avant restent ;
     - entre deux trimestres (27 déc. 2026, lot D) : « Pour terminer l'automne » et « Pour préparer l'hiver » ; ce
       module lit ce qui prouve qu'un geste est fait (auto-réflexion du bilan, appréciation rangée) dans le trimestre
       terminé, actif ou non ;
     - la leçon d'une séance vient de la carte d'alignement OUVERTE de ce cours, sinon de la plus récente (#1393) ;
     - « Tes outils » : huit outils, dans l'ordre du trimestre.
   =================================== */

(function () {
    'use strict';

    const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
    const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août',
        'septembre', 'octobre', 'novembre', 'décembre'];
    const MAX_LIGNES = 3;

    let decalageSemaines = 0;   // les flèches de l'agenda ; mémoire de la page seulement

    const esc = (s) => (typeof echapperHtml === 'function' ? echapperHtml(String(s == null ? '' : s)) : String(s == null ? '' : s));
    const pad = (n) => String(n).padStart(2, '0');
    const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    const dateDe = (s) => { const [a, m, j] = s.split('-').map(Number); return new Date(a, m - 1, j); };
    const majuscule = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    // Le premier du mois s'écrit « 1er » : la seule façon passe par dateEnLettres (23 nov.).
    const jourDuMois = (d) => (window.dateEnLettres ? window.dateEnLettres.jourEnLettres(d.getDate()) : String(d.getDate()));
    const dateLongue = (d) => majuscule(JOURS[d.getDay()]) + ' ' + jourDuMois(d) + ' ' + MOIS[d.getMonth()];
    const heure = (h) => { if (!h) return ''; const [hh, mm] = String(h).split(':'); return parseInt(hh, 10) + ' h' + (mm && mm !== '00' ? ' ' + mm : ''); };

    function lire(nom, defaut) {
        try {
            if (typeof obtenirDonneesSelonMode === 'function') {
                const v = obtenirDonneesSelonMode(nom);
                return v == null ? defaut : v;
            }
            return db.getSync(cle(nom), defaut);
        } catch (e) { return defaut; }
    }

    function groupeActif() {
        try {
            const liste = db.getSync(cle('groupesCours'), []);
            return Array.isArray(liste) ? (liste.find((g) => g && g.actif) || null) : null;
        } catch (e) { return null; }
    }

    /** En mode anonymisé, le nom d'insecte du groupe (comme l'en-tête), jamais son numéro (9 déc. 2026). */
    function etiquetteGroupe(gc) {
        if (!gc) return '';
        if (typeof window.estModeAnonymisation === 'function' && window.estModeAnonymisation()
            && typeof window.nomAnonymeDuGroupe === 'function') {
            return window.nomAnonymeDuGroupe(gc.groupeNum);
        }
        return 'Gr. ' + (gc.groupeNum || '?');
    }

    /* La salutation (Grégoire, 10 déc. 2026, 10 h 13-10 h 21) : « Bon matin Grégoire ! » juste avant
       « Aujourd'hui ». La formule suit l'heure de l'appareil ; le prénom vient du profil désigné dans
       Cadre › Trimestre › Enseignant·e (choisi, sinon marqué actif ; jamais le profil de démonstration,
       jamais le premier de la liste : même règle que la licence CC, #342). Sans profil : la formule seule.
       En mode anonymisé : « Luciole brillante ». Calculée au dessin de l'accueil : une page restée
       ouverte garde sa formule jusqu'au prochain dessin (subtilités à ajouter à l'usage). */
    const NOM_ANONYME_UTILISATEUR = 'Luciole brillante';

    function formuleSelonHeure(h) {
        if (h >= 5 && h < 12) return 'Bon matin';
        if (h >= 12 && h < 18) return 'Bon après-midi';
        if (h >= 18 && h < 21) return 'Bonsoir';
        return 'Bonne soirée';
    }

    function prenomUtilisateur() {
        try {
            const reels = (db.getSync('enseignants', []) || []).filter((e) => e && !e.isDemo);
            const choix = document.getElementById('v2-selectEnseignant');
            const ens = (choix && choix.value && reels.find((e) => e.id === choix.value)) || reels.find((e) => e.actif)
                // 13 déc. 2026 : aucune interface ne marque un profil « actif », et au chargement le menu du Cadre n'est pas
                // encore rempli ; le Cadre choisira alors le premier profil. La salutation prend le même, dès le départ.
                || reels[0];
            return ens && ens.prenom ? String(ens.prenom).trim() : '';
        } catch (e) { return ''; }
    }

    function salutation(maintenant) {
        const anonyme = typeof window.estModeAnonymisation === 'function' && window.estModeAnonymisation();
        const nom = anonyme ? NOM_ANONYME_UTILISATEUR : prenomUtilisateur();
        return formuleSelonHeure(maintenant.getHours()) + (nom ? ' ' + nom : '') + '\u202f!';
    }

    /* ---------- Le moment du trimestre (25 déc. 2026) : ce module LIT, `AccueilMoment` calcule ---------- */
    /**
     * Le cadre, le calendrier et les trimestres, lus sans rien générer (jamais `genererCalendrierComplet`, qui écrit).
     * Le cadre d'un trimestre non actif se lit à sa clé. La démo ne voisine pas les vrais trimestres : dans la démo,
     * elle seule ; hors de la démo, sans elle.
     */
    function contexteCalendrier(type) {
        const cadre = lire('cadreCalendrier', {}) || {};
        const jours = lire('calendrierComplet', {}) || {};
        let trimestres = [];
        let notesLivrees = false;
        try {
            const estDemo = (t) => !!t && (t.id === 'demo' || t.isDemo === true);
            const liste = (db.getSync('trimestres', []) || []).filter((t) => t && t.id);
            const actif = liste.find((t) => t.actif) || null;
            trimestres = liste.filter((t) => (actif && estDemo(actif)) ? t === actif : !estDemo(t))
                .map((t) => ({ id: t.id, nom: t.nom || '', actif: !!t.actif, archive: !!t.archive,
                    cadre: t.actif ? cadre : (db.getSync(t.id + '_cadreCalendrier', {}) || {}) }));
            const livrees = db.getSync(cle('notesLivrees'), null);
            notesLivrees = !!livrees && typeof livrees === 'object' && Object.keys(livrees).length > 0;
        } catch (e) { console.warn('[Aujourd’hui] trimestres illisibles', e); }
        return { type: type || 'enseignement', cadre, jours, trimestres, notesLivrees };
    }

    /** Le moment du trimestre à cette date (voir accueil-moment.js) ; null si le module manque. */
    function momentDuTrimestre(aujourdhui, contexte) {
        if (!window.AccueilMoment) return null;
        return window.AccueilMoment.calculer(Object.assign({ aujourdhui }, contexte || contexteCalendrier()));
    }

    /** Les échéances du groupe actif, par date : { 'AAAA-MM-JJ': [titre…] }. Lecture stricte (`echeanceStricte`). */
    function echeancesParDate(gc) {
        const parDate = {};
        if (!gc || !window.AccueilMoment) return parDate;
        const productions = lire('productions', []);
        (Array.isArray(productions) ? productions : []).forEach((p) => {
            const date = window.AccueilMoment.echeanceStricte(p, gc.id);
            if (!date) return;
            (parDate[date] = parDate[date] || []).push(p.titre || p.nom || 'Production');
        });
        return parDate;
    }

    function seancesDuGroupe(gc) {
        if (!gc || typeof window.obtenirSeancesCompletesDuGroupe !== 'function') return {};
        return window.obtenirSeancesCompletesDuGroupe(gc.id) || {};
    }

    /** Toutes les séances du groupe, triées, aplaties : [{date, debut, fin, local, nom, numeroSemaine}] */
    function listeSeances(seancesParDate) {
        const toutes = [];
        Object.keys(seancesParDate).forEach((d) => {
            (seancesParDate[d] || []).forEach((s) => toutes.push(Object.assign({ date: d }, s)));
        });
        toutes.sort((a, b) => (a.date + (a.debut || '')).localeCompare(b.date + (b.debut || '')));
        return toutes;
    }

    /* ---------- La leçon d'une séance : la carte du cours, même semaine, même rang ---------- */
    /**
     * La carte d'alignement que l'accueil lit pour ce cours (25 déc. 2026, #1393). Avant : la première de l'index ;
     * avec deux cartes du même cours dans le trimestre, l'accueil montrait les leçons de l'ancienne version, même si
     * la nouvelle était ouverte. Règle : la carte `index.active` si elle est de ce cours ; sinon la plus récente de
     * ce cours (`dateCreation`, à défaut la dernière de l'index). `index.active` est la dernière carte ouverte, tous
     * cours confondus : elle peut être celle d'un autre cours, d'où la seconde règle.
     */
    function carteDuCours(index, coursId) {
        const duCours = index.cartes.filter((c) => c && c.coursId === coursId);
        if (!duCours.length) return null;
        return duCours.find((c) => c.id === index.active)
            || duCours.reduce((choisie, c) => ((c.dateCreation || '') >= (choisie.dateCreation || '') ? c : choisie));
    }

    function leconDeLaSeance(gc, seance) {
        const pd = window.planificationDonnees;
        if (!pd || !gc || !seance) return null;
        const index = pd.getIndex && pd.getIndex();
        if (!index || !Array.isArray(index.cartes)) return null;
        const carte = carteDuCours(index, gc.coursId);
        if (!carte) return null;
        const contenu = pd.chargerCarte(carte.id);
        if (!contenu || !Array.isArray(contenu.noeuds)) return null;
        const semaine = parseInt(seance.numeroSemaine, 10);
        const rang = seance.nom ? (seance.nom.charCodeAt(0) - 64) : null;   // A = 1, B = 2…
        const lecons = contenu.noeuds.filter((n) => n && n.type === 'lecon' && n.metadata
            && parseInt(n.metadata.semaine, 10) === semaine);
        return lecons.find((n) => parseInt(n.metadata.rangSeance, 10) === rang)
            || (lecons.length === 1 ? lecons[0] : null);
    }

    /* ---------------------------- L'agenda ---------------------------- */
    /** Une semaine avec des séances garde « Semaine N sur M » ; sinon le calendrier dit ce qu'elle est. */
    function titreAgenda(numeroSemaine, total, semaine, moment, lundi) {
        if (numeroSemaine) return `<strong>Semaine ${esc(numeroSemaine)}</strong>${total ? ` <span class="auj-attenue">sur ${esc(total)}</span>` : ''}`;
        const autre = semaine ? window.AccueilMoment.titreDeSemaine(semaine, moment) : null;
        if (autre) return `<strong>${esc(autre.fort)}</strong>${esc(autre.suite)}`;
        return `<strong>Semaine du ${esc(jourDuMois(lundi))} ${esc(MOIS[lundi.getMonth()])}</strong>`;
    }

    const notesHTML = (jourLu, contexte) => window.AccueilMoment.notesDuJour(jourLu, contexte)
        .map((n) => `<div class="auj-pill auj-pill--note">${esc(n)}</div>`).join('');
    const remisesHTML = (titres) => (titres || [])
        .map((t) => `<div class="auj-pill auj-pill--echeance">${esc(window.AccueilMoment.MOTS.aRemettre(t))}</div>`).join('');

    function genererAgenda(gc, seancesParDate, aujourdhui) {
        const AM = window.AccueilMoment;
        const contexte = contexteCalendrier();
        // Samedi et dimanche, la semaine qui vient (`lundiRegarde`) ; les flèches décalent à partir d'elle.
        const lundi = AM ? dateDe(AM.lundiRegarde(iso(aujourdhui))) : new Date(aujourdhui);
        if (!AM) lundi.setDate(lundi.getDate() - ((lundi.getDay() + 6) % 7));
        lundi.setDate(lundi.getDate() + 7 * decalageSemaines);
        const moment = momentDuTrimestre(aujourdhui, contexte);
        const semaine = AM ? AM.decrireSemaine(iso(lundi), contexte) : null;
        const echeances = echeancesParDate(gc);
        const jours = [];
        for (let i = 0; i < 5; i++) { const d = new Date(lundi); d.setDate(lundi.getDate() + i); jours.push(d); }
        const isoAuj = iso(aujourdhui);
        const maintenant = pad(aujourdhui.getHours()) + ':' + pad(aujourdhui.getMinutes());

        let numeroSemaine = null;
        jours.forEach((d) => (seancesParDate[iso(d)] || []).forEach((s) => { if (numeroSemaine === null && s.numeroSemaine) numeroSemaine = s.numeroSemaine; }));
        const prevues = (gc && typeof window.seancesPrevuesDuGroupeCours === 'function') ? window.seancesPrevuesDuGroupeCours(gc) : null;
        const total = prevues && prevues.semaines ? prevues.semaines : null;
        const titre = titreAgenda(numeroSemaine, total, semaine, moment, lundi);

        const prochaine = listeSeances(seancesParDate).find((s) => s.date > isoAuj || (s.date === isoAuj && (s.fin || s.debut || '') >= maintenant));
        const cols = jours.map((d, i) => {
            const di = iso(d);
            const estAuj = di === isoAuj;
            const pills = (seancesParDate[di] || []).map((s) => {
                const passe = di < isoAuj || (estAuj && (s.fin || '') < maintenant);
                const proch = prochaine && prochaine.date === di && prochaine.debut === s.debut;
                const cls = proch ? 'auj-pill auj-pill--prochaine' : (passe ? 'auj-pill auj-pill--passee' : 'auj-pill');
                return `<div class="${cls}">${esc(heure(s.debut))} · ${esc(etiquetteGroupe(gc))}</div>`;
            }).join('');
            // Les congés et les journées particulières, nommés ; puis les séances ; puis les échéances du groupe ce jour-là.
            const notes = semaine ? notesHTML(semaine.jours[i], contexte) : '';
            const contenu = (notes + pills + remisesHTML(echeances[di])) || '<div class="auj-pill auj-pill--vide" aria-hidden="true">—</div>';
            return `<div class="auj-jour${estAuj ? ' auj-jour--aujourdhui' : ''}"${estAuj ? ' aria-current="date"' : ''}>
                <div class="auj-jour-nom">${esc(majuscule(JOURS[d.getDay()]).slice(0, 3))}. ${esc(jourDuMois(d))}${estAuj ? ' · aujourd’hui' : ''}</div>${contenu}</div>`;
        }).join('');
        // Sans dates de trimestre, les cartes restent celles d'avant, et une ligne invite à les poser.
        const invite = (moment && moment.moment === 'inconnu') ? `<p class="auj-attenue auj-agenda-invite">${esc(AM.MOTS.poserLesDates)}</p>` : '';

        return `<section class="auj-agenda" aria-labelledby="auj-semaine">
            <h2 id="auj-semaine" class="auj-semaine">${titre}</h2>
            <div class="auj-agenda-rangee">
                <button type="button" class="auj-fleche" data-action="AccueilAujourdhui.semaine" data-param="-1" aria-label="Semaine précédente">‹</button>
                <div class="auj-agenda-jours">${cols}</div>
                <button type="button" class="auj-fleche" data-action="AccueilAujourdhui.semaine" data-param="1" aria-label="Semaine suivante">›</button>
            </div>${invite}
        </section>`;
    }

    /* ---------------------------- Aujourd'hui ---------------------------- */
    function genererBlocAujourdhui(gc, seancesParDate, aujourdhui) {
        const isoAuj = iso(aujourdhui);
        const toutes = listeSeances(seancesParDate);
        const duJour = seancesParDate[isoAuj] || [];
        const tete = `<p class="auj-salutation">${esc(salutation(new Date()))}</p><h3 class="auj-bloc-titre" id="auj-b1">Aujourd’hui</h3><div class="auj-date">${esc(dateLongue(aujourdhui))}</div>`;
        if (!gc) {
            return tete + '<p class="auj-attenue">Aucun groupe-cours actif. Choisis-en un dans l’en-tête.</p>';
        }
        if (!toutes.length) {
            return tete + '<p class="auj-attenue">L’horaire de ce groupe n’est pas encore calculé. Ouvre Cadre › Trimestre, puis reviens.</p>';
        }
        if (!duJour.length) {
            const proch = toutes.find((s) => s.date > isoAuj);
            return tete + `<p class="auj-attenue">Pas de cours aujourd’hui.</p>`
                + (proch ? `<p class="auj-texte">Prochain cours : ${esc(dateLongue(dateDe(proch.date)).toLowerCase())}, ${esc(heure(proch.debut))}.</p>` : '');
        }
        const s = Object.assign({ date: isoAuj }, duJour[0]);
        const rang = toutes.findIndex((x) => x.date === s.date && x.debut === s.debut) + 1;
        const lecon = leconDeLaSeance(gc, s);
        const details = [s.local ? 'Local ' + s.local : '', rang ? `séance ${rang} sur ${toutes.length}` : ''].filter(Boolean).join(' · ');
        return tete + `
            <div class="auj-heure">${esc(heure(s.debut))}</div>
            <div class="auj-texte"><span class="auj-gr">${esc(etiquetteGroupe(gc))}</span>${esc(gc.nom || '')}</div>
            ${details ? `<p class="auj-attenue">${esc(details)}${lecon ? '. Au programme : ' + esc(lecon.titre || 'leçon sans titre') + '.' : ''}</p>` : ''}
            <div class="auj-boutons">
                <button type="button" class="btn btn-principal" data-action="naviguerAccueilCarte" data-param="suivi|suivi-saisie">Saisir les présences</button>
                ${lecon ? '<button type="button" class="btn btn-neutre" data-action="naviguerAccueilCarte" data-param="conception|conception-carte">Voir la leçon</button>' : ''}
            </div>`;
    }

    /* ---------------------------- En attente ---------------------------- */
    function lignesEvaluations() {
        if (typeof window._construireLignesEvaluations !== 'function') return null;
        const etudiants = typeof obtenirEtudiantsCoursActif === 'function' ? obtenirEtudiantsCoursActif() : [];
        const evaluations = lire('evaluationsSauvegardees', []);
        const productions = lire('productions', []);
        try {
            const lignes = window._construireLignesEvaluations(evaluations, productions, etudiants) || [];
            lignes.forEach((l) => { l._workflow = typeof window._calculerStatutWorkflow === 'function' ? window._calculerStatutWorkflow(l) : null; });
            return { lignes, productions, etudiants };
        } catch (e) {
            console.warn('[Aujourd’hui] lignes d’évaluation illisibles', e);
            return null;
        }
    }

    function ligneHTML(titre, sous, bouton, param) {
        return `<li class="auj-ligne"><div class="auj-ligne-texte"><div class="auj-ligne-titre">${titre}</div><div class="auj-attenue">${sous}</div></div>
            <button type="button" class="btn btn-neutre auj-ligne-bouton" data-action="naviguerAccueilCarte" data-param="${param}">${bouton}</button></li>`;
    }

    /**
     * Temps estimé (14 déc. 2026, demande de Grégoire) : la colonne « Temps estimé » de
     * « Rythme de travail » (Évaluation › Rythme), LUE telle quelle par `Rythme.estimationsDeLaCharge` :
     * copies restantes × moyenne de l'activité × marge des préférences. Rien n'est recalculé
     * ici. Les lots du groupe-cours actif (ou sans groupe, legacy) ; sans groupe actif, tous.
     * Une production dont l'activité n'a jamais été chronométrée n'a pas de temps : la ligne
     * reste muette et le total ne la compte pas.
     */
    const MOTS_TEMPS = {
        ligne: (duree) => ' · environ ' + duree,
        total: (duree) => 'Environ ' + duree + ' en tout, d’après ton rythme de travail'
    };

    function tempsParProduction(gc) {
        const R = window.Rythme;
        if (!R || typeof R.estimationsDeLaCharge !== 'function') return null;
        try {
            const parProduction = new Map();
            (R.estimationsDeLaCharge() || []).forEach((est) => {
                if (!est || !(est.copiesRestantes > 0) || !(est.tempsEstimeMs > 0)) return;
                if (gc && est.gcId && est.gcId !== gc.id) return;
                parProduction.set(est.productionId, (parProduction.get(est.productionId) || 0) + est.tempsEstimeMs);
            });
            return parProduction;
        } catch (e) {
            console.warn('[Aujourd’hui] temps estimé illisible', e);
            return null;
        }
    }

    /** Les travaux reçus et pas encore évalués, par production : [{ n, titre, ms }], les plus nombreux d'abord. */
    function travauxEnAttente(donnees, gc) {
        const parProduction = new Map();
        donnees.lignes.forEach((l) => {
            if (!['importe', 'annote', 'recu'].includes(l._workflow)) return;
            parProduction.set(l.productionId, (parProduction.get(l.productionId) || 0) + 1);
        });
        const temps = parProduction.size ? tempsParProduction(gc) : null;
        return [...parProduction.entries()].map(([id, n]) => {
            const p = donnees.productions.find((x) => x.id === id) || {};
            return { n, titre: p.titre || p.nom || 'Production', ms: temps ? (temps.get(id) || 0) : 0 };
        }).sort((a, b) => b.n - a.n);
    }

    function genererEnAttente(donnees, gc) {
        const tete = '<h3 class="auj-bloc-titre" id="auj-b2">En attente</h3>';
        if (!donnees) return tete + '<p class="auj-attenue">Rien à afficher.</p>';
        const items = travauxEnAttente(donnees, gc);
        if (!items.length) return tete + '<p class="auj-attenue">Aucun travail reçu n’attend d’évaluation.</p>';
        const duree = (ms) => esc(window.Rythme.formaterDureeTexte(ms));
        const html = items.slice(0, MAX_LIGNES).map((it) =>
            ligneHTML(`${esc(it.n)} ${it.n > 1 ? 'travaux' : 'travail'} · ${esc(it.titre)}`,
                'Reçus, pas encore évalués' + (it.ms > 0 ? MOTS_TEMPS.ligne(duree(it.ms)) : ''),
                'Évaluer', 'evaluations|evaluations-liste')).join('');
        // Le total couvre TOUT ce qui attend, lignes au-delà des trois affichées comprises.
        const totalMs = items.reduce((s, it) => s + it.ms, 0);
        return tete + `<ul class="auj-liste">${html}</ul>`
            + (totalMs > 0 ? `<p class="auj-attenue auj-total">${MOTS_TEMPS.total(duree(totalMs))}</p>` : '')
            + (items.length > MAX_LIGNES ? `<p class="auj-voir"><button type="button" class="auj-lien" data-action="naviguerAccueilCarte" data-param="evaluations|evaluations-liste">Voir tout (${esc(items.length)})</button></p>` : '');
    }

    /* ---------------------------- Ce qui ressort ---------------------------- */
    function nomCourt(e) {
        return (e.prenom || '') + (e.nom ? ' ' + e.nom.charAt(0) + '.' : '');
    }

    /* L'échéance du groupe actif (25 déc. 2026). Avant, l'entrée du groupe ({ date, assignee }) était rendue telle
       quelle au lieu de sa date : la comparaison échouait, et un travail non remis n'était jamais signalé quand
       l'échéance était posée par groupe. Lecture stricte, celle du calendrier (`AccueilMoment.echeanceStricte`). */
    function echeance(p, gc) {
        return window.AccueilMoment ? window.AccueilMoment.echeanceStricte(p, gc ? gc.id : null) : null;
    }

    /** Les présences saisies pour les élèves de ce groupe, jusqu'à aujourd'hui, sans les séances facultatives. */
    function presencesDuGroupe(gc, parDA, isoAuj) {
        return lire('presences', []).filter((p) => p && parDA.has(p.da) && p.date <= isoAuj
            && (!p.coursId || !gc || p.coursId === gc.coursId) && p.facultatif !== true);
    }

    function genererCeQuiRessort(gc, donnees, aujourdhui) {
        const tete = '<h3 class="auj-bloc-titre" id="auj-b3">Ce qui ressort cette semaine</h3>';
        const etudiants = donnees ? donnees.etudiants : (typeof obtenirEtudiantsCoursActif === 'function' ? obtenirEtudiantsCoursActif() : []);
        const parDA = new Map(etudiants.map((e) => [e.da, e]));
        const isoAuj = iso(aujourdhui);
        const items = [];

        // Absent·es aux deux dernières dates saisies pour ce groupe.
        const presences = presencesDuGroupe(gc, parDA, isoAuj);
        const dates = [...new Set(presences.map((p) => p.date))].sort().slice(-2);
        if (dates.length === 2) {
            const absents = [];
            parDA.forEach((e, da) => {
                const deux = dates.map((d) => presences.find((p) => p.da === da && p.date === d));
                if (deux.every((p) => p && Number(p.periodesPresentes) === 0)) absents.push(e);
            });
            if (absents.length) {
                const noms = absents.slice(0, 3).map(nomCourt).join(', ') + (absents.length > 3 ? ` et ${absents.length - 3} autres` : '');
                items.push(ligneHTML(esc(noms), 'Absent·es aux deux derniers cours saisis', 'Voir', 'suivi|suivi-profil'));
            }
        }

        // Travaux non remis après l'échéance.
        if (donnees) {
            const nonRemis = new Map();
            donnees.lignes.forEach((l) => {
                if (l._workflow !== 'non-recu') return;
                const p = donnees.productions.find((x) => x.id === l.productionId);
                if (!p) return;
                const ech = echeance(p, gc);
                if (!ech || ech >= isoAuj) return;
                const da = l.da || l.etudiantDA;
                if (!nonRemis.has(da)) nonRemis.set(da, []);
                nonRemis.get(da).push(p.titre || p.nom || 'un travail');
            });
            [...nonRemis.entries()].slice(0, MAX_LIGNES).forEach(([da, titres]) => {
                const e = parDA.get(da);
                if (!e) return;
                items.push(ligneHTML(esc(nomCourt(e)), esc(titres.length > 1 ? `${titres.length} productions non remises` : `Non remis : ${titres[0]}`), 'Voir', 'suivi|suivi-profil'));
            });
        }

        if (!items.length) return tete + '<p class="auj-attenue">Rien de particulier pour l’instant.</p>';
        return tete + `<ul class="auj-liste">${items.slice(0, MAX_LIGNES).join('')}</ul>`
            + (items.length > MAX_LIGNES ? `<p class="auj-voir"><button type="button" class="auj-lien" data-action="naviguerAccueilCarte" data-param="suivi|suivi-groupe">Voir tout (${esc(items.length)})</button></p>` : '');
    }

    /* ---------------------------- Tes outils ---------------------------- */
    const OUTILS = [
        { param: 'conception|conception-carte', icone: 'ico-acc-planifier', titre: 'Préparation', desc: 'Alignement constructif des objectifs, leçons et évaluations.', bouton: 'Préparer mon cours' },
        { param: 'calendrier|calendrier-trimestre', icone: 'ico-acc-groupe', titre: 'Listes', desc: 'Inscrire tes groupes et tenir les listes à jour en cours de session.', bouton: 'Voir mes listes' },
        { action: 'ouvrirWizardPratique', icone: 'ico-acc-pratique', titre: 'Pratique de notation', desc: 'Construction de la note du cours, cumulative ou alternative.', bouton: 'Régler ma pratique' },
        { param: 'evaluations|evaluations-importer', icone: 'ico-acc-importer', titre: 'Travaux', desc: 'Fichiers PDF ou images des travaux d’étudiant·es.', bouton: 'Importer des travaux' },
        { param: 'evaluations|evaluations-annoter', icone: 'ico-acc-annoter', titre: 'Évaluations', desc: 'Annotation, niveaux ou note par critère, rétroaction automatisée.', bouton: 'Annoter et évaluer' },
        { param: 'suivi|suivi-groupe', icone: 'ico-acc-observer', titre: 'Suivi du groupe', desc: 'Assiduité, complétion, performance et dépistage des difficultés.', bouton: 'Observer mon groupe' },
        { param: 'suivi|suivi-profil', icone: 'ico-acc-profil', titre: 'Suivi individuel', desc: 'Engagement, travaux, progression et accompagnement.', bouton: 'Consulter un profil' },
        { param: 'evaluations|evaluations-tableau', icone: 'ico-acc-resultats', titre: 'Résultats', desc: 'Le tableau des résultats et la note finale, prête pour ton relevé.', bouton: 'Voir mes résultats' }
    ];

    function genererOutils() {
        const outil = (t) => {
            const action = t.action ? `data-action="${t.action}"` : `data-action="naviguerAccueilCarte" data-param="${t.param}"`;
            return `<li class="auj-outil">
                <div class="accueil-action-icone"><span class="accueil-icone-mask ${t.icone}"></span></div>
                <div class="auj-outil-titre">${t.titre}</div>
                <div class="auj-outil-desc">${t.desc}</div>
                <button type="button" class="btn btn-neutre auj-outil-bouton" ${action}>${t.bouton}</button>
            </li>`;
        };
        return `<h2 class="auj-section-titre">Tes outils</h2>
            <ol class="auj-outils">${OUTILS.slice(0, 4).map(outil).join('')}</ol>
            <ol class="auj-outils auj-outils--suite">${OUTILS.slice(4).map(outil).join('')}</ol>`;
    }

    /* ---------------------------- Assemblage ---------------------------- */
    /* ---------- Les cartes selon le moment (25 déc. 2026, lot B) : ce module LIT, `AccueilCartesEnseignement` écrit ---------- */
    /**
     * La note du cours d'un·e élève telle qu'elle se montre ailleurs : la note retenue si l'enseignant·e en a fixé une ;
     * sinon la note affichée (`noteDuCoursAffichee`), null quand elle ne s'affiche pas. Rien n'est recalculé ici.
     */
    function noteDuCours(da) {
        try {
            const retenue = window.NoteRetenue ? window.NoteRetenue.pour(da, null) : null;
            if (retenue && retenue.retenue && typeof retenue.note === 'number') return retenue.note;
            if (typeof window.calculerTousLesIndices !== 'function' || typeof window.noteDuCoursAffichee !== 'function') return null;
            return window.noteDuCoursAffichee(da, window.calculerTousLesIndices(da));
        } catch (e) { console.warn('[Aujourd’hui] note du cours illisible', e); return null; }
    }

    /** Le seuil minimal de réussite que l'enseignant·e a posé (`ligneDeReussite`) ; null s'il ne se lit pas. */
    function seuilDeReussite() {
        try { return typeof window.ligneDeReussite === 'function' ? window.ligneDeReussite() : null; }
        catch (e) { return null; }
    }

    /** La note de passage du cours, sur 100 (`reperesPerformance().passage`) ; null si elle ne se lit pas. */
    function noteDePassage() {
        try { return typeof window.reperesPerformance === 'function' ? window.reperesPerformance().passage : null; }
        catch (e) { return null; }
    }

    /** Tout ce que les cartes du moment demandent, LU ici (lecture seule) ; voir accueil-cartes-enseignement.js. */
    function lireLeMoment(gc, seancesParDate, donnees, aujourdhui, moment) {
        const isoAuj = iso(aujourdhui);
        const etudiants = donnees.etudiants || [];
        return {
            moment, isoAuj, lundi: moment.lundi, gcId: gc.id, groupe: etiquetteGroupe(gc),
            seances: listeSeances(seancesParDate), lecon: (seance) => leconDeLaSeance(gc, seance),
            productions: donnees.productions, lignes: donnees.lignes, etudiants,
            attente: travauxEnAttente(donnees, gc),
            presences: presencesDuGroupe(gc, new Map(etudiants.map((e) => [e.da, e])), isoAuj),
            evaluations: lire('evaluationsSauvegardees', []),
            seuil: seuilDeReussite(), notePassage: noteDePassage(), noteDuCours
        };
    }

    /* ---------- Entre deux trimestres (27 déc. 2026, lot D) : ce qui prouve qu'un geste est fait, LU ici ---------- */
    /** Une donnée du trimestre terminé : par le chemin habituel s'il est l'actif, sinon à sa clé (`<id>_…`). */
    function lireDuTrimestre(t, nom, defaut) {
        if (t.actif) return lire(nom, defaut);
        try { const v = db.getSync(t.id + '_' + nom, defaut); return v == null ? defaut : v; }
        catch (e) { return defaut; }
    }

    const rempli = (v) => v != null && (typeof v === 'object' ? Object.values(v).some(rempli) : String(v).trim() !== '');

    /** L'auto-réflexion du bilan (`autoreflexionBilan`) porte-t-elle au moins une réponse ou un commentaire ? */
    function reflexionRemplie(r) {
        if (!r || typeof r !== 'object') return false;
        const questions = (bloc) => ((bloc && Array.isArray(bloc.questions)) ? bloc.questions : []).filter(Boolean);
        return questions(r.blocA).some((q) => rempli(q.reponses) || rempli(q.commentaire))
            || rempli(r.blocB && r.blocB.reponses)
            || questions(r.blocC).some((q) => rempli(q.reponses));
    }

    /** Les groupes-cours du trimestre terminé, et combien ont leur appréciation rangée (`AppreciationEnseignement.lire`). */
    function appreciationsDuTrimestre(t) {
        const A = window.AppreciationEnseignement;
        const groupes = lireDuTrimestre(t, 'groupesCours', []);
        const liste = (Array.isArray(groupes) ? groupes : []).filter((g) => g && g.id);
        const faites = (A && typeof A.lire === 'function') ? liste.filter((g) => !!(t.actif ? A.lire(g.id) : A.lire(g.id, t.id))).length : 0;
        return { faites, groupes: liste.length };
    }

    /** Ce que les cartes d'entre deux trimestres demandent ; sans trimestre terminé, `entre` est null (cartes d'avant). */
    function lireEntre(aujourdhui, moment) {
        const t = moment.termine;
        return { moment, isoAuj: iso(aujourdhui),
            entre: t ? { bilanFait: reflexionRemplie(lireDuTrimestre(t, 'autoreflexionBilan', null)), appreciation: appreciationsDuTrimestre(t) } : null };
    }

    /**
     * Les trois cartes selon le moment du trimestre : [aujourd'hui, deuxième, troisième], ou null pour garder les cartes
     * d'avant (aucun groupe actif, horaire pas encore calculé, données illisibles ; `inconnu` : S8). Entre deux
     * trimestres (lot D), ni groupe ni horaire ne sont demandés : le trimestre qui vient peut n'en avoir aucun.
     */
    function cartesDuMoment(gc, seancesParDate, donnees, aujourdhui) {
        const C = window.AccueilCartesEnseignement;
        const moment = C ? momentDuTrimestre(aujourdhui) : null;
        if (!moment || !C.couvre(moment.moment)) return null;
        const pret = !!gc && !!donnees && Object.keys(seancesParDate).length > 0;
        const lu = moment.moment === 'entre' ? lireEntre(aujourdhui, moment) : (pret ? lireLeMoment(gc, seancesParDate, donnees, aujourdhui, moment) : null);
        const cartes = lu ? C.construire(lu) : null;
        if (!cartes) return null;
        const tete = `<p class="auj-salutation">${esc(salutation(new Date()))}</p><h3 class="auj-bloc-titre" id="auj-b1">Aujourd’hui</h3><div class="auj-date">${esc(dateLongue(aujourdhui))}</div>`;
        return [tete + cartes[0], cartes[1], cartes[2]];
    }

    function genererAujourdhui() {
        const aujourdhui = new Date();
        const gc = groupeActif();
        const seancesParDate = seancesDuGroupe(gc);
        const donnees = lignesEvaluations();
        const cartes = cartesDuMoment(gc, seancesParDate, donnees, aujourdhui)
            || [genererBlocAujourdhui(gc, seancesParDate, aujourdhui), genererEnAttente(donnees, gc), genererCeQuiRessort(gc, donnees, aujourdhui)];
        return `<div id="auj-racine" class="auj">
            ${genererAgenda(gc, seancesParDate, aujourdhui)}
            <section class="auj-blocs" aria-label="Où tu en es">
                <section class="auj-bloc" aria-labelledby="auj-b1">${cartes[0]}</section>
                <section class="auj-bloc" aria-labelledby="auj-b2">${cartes[1]}</section>
                <section class="auj-bloc" aria-labelledby="auj-b3">${cartes[2]}</section>
            </section>
            ${genererOutils()}
        </div>`;
    }

    function semaine(delta) {
        decalageSemaines += Number(delta) || 0;
        const racine = document.querySelector('#auj-racine .auj-agenda');
        if (!racine) return;
        const gc = groupeActif();
        racine.outerHTML = genererAgenda(gc, seancesDuGroupe(gc), new Date());
    }

    window.AccueilAujourdhui = { generer: genererAujourdhui, semaine: semaine, _leconDeLaSeance: leconDeLaSeance, _formuleSelonHeure: formuleSelonHeure, _salutation: salutation, _genererEnAttente: genererEnAttente,
        _genererAgenda: genererAgenda, _genererCeQuiRessort: genererCeQuiRessort, _momentDuTrimestre: momentDuTrimestre, _cartesDuMoment: cartesDuMoment, _carteDuCours: carteDuCours, _reflexionRemplie: reflexionRemplie,
        contexteCalendrier: contexteCalendrier };   // lu aussi par la vue des services, pour son propre accueil
})();
