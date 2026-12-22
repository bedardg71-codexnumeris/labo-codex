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
       estimé de « Rythme de travail » (Labo), lu tel quel, et leur total (14 déc. 2026) ;
     - « Ce qui ressort » : absent·es aux deux dernières dates de présences saisies, travaux
       non remis après l'échéance ;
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
    function leconDeLaSeance(gc, seance) {
        const pd = window.planificationDonnees;
        if (!pd || !gc || !seance) return null;
        const index = pd.getIndex && pd.getIndex();
        if (!index || !Array.isArray(index.cartes)) return null;
        const carte = index.cartes.find((c) => c && c.coursId === gc.coursId);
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
    function genererAgenda(gc, seancesParDate, aujourdhui) {
        const lundi = new Date(aujourdhui);
        lundi.setDate(lundi.getDate() - ((lundi.getDay() + 6) % 7) + 7 * decalageSemaines);
        const jours = [];
        for (let i = 0; i < 5; i++) { const d = new Date(lundi); d.setDate(lundi.getDate() + i); jours.push(d); }
        const isoAuj = iso(aujourdhui);
        const maintenant = pad(aujourdhui.getHours()) + ':' + pad(aujourdhui.getMinutes());

        let numeroSemaine = null;
        jours.forEach((d) => (seancesParDate[iso(d)] || []).forEach((s) => { if (numeroSemaine === null && s.numeroSemaine) numeroSemaine = s.numeroSemaine; }));
        const prevues = (gc && typeof window.seancesPrevuesDuGroupeCours === 'function') ? window.seancesPrevuesDuGroupeCours(gc) : null;
        const total = prevues && prevues.semaines ? prevues.semaines : null;
        const titre = numeroSemaine
            ? `<strong>Semaine ${esc(numeroSemaine)}</strong>${total ? ` <span class="auj-attenue">sur ${esc(total)}</span>` : ''}`
            : `<strong>Semaine du ${esc(jourDuMois(lundi))} ${esc(MOIS[lundi.getMonth()])}</strong>`;

        const prochaine = listeSeances(seancesParDate).find((s) => s.date > isoAuj || (s.date === isoAuj && (s.fin || s.debut || '') >= maintenant));
        const cols = jours.map((d) => {
            const di = iso(d);
            const estAuj = di === isoAuj;
            const pills = (seancesParDate[di] || []).map((s) => {
                const passe = di < isoAuj || (estAuj && (s.fin || '') < maintenant);
                const proch = prochaine && prochaine.date === di && prochaine.debut === s.debut;
                const cls = proch ? 'auj-pill auj-pill--prochaine' : (passe ? 'auj-pill auj-pill--passee' : 'auj-pill');
                return `<div class="${cls}">${esc(heure(s.debut))} · ${esc(etiquetteGroupe(gc))}</div>`;
            }).join('') || '<div class="auj-pill auj-pill--vide" aria-hidden="true">—</div>';
            return `<div class="auj-jour${estAuj ? ' auj-jour--aujourdhui' : ''}"${estAuj ? ' aria-current="date"' : ''}>
                <div class="auj-jour-nom">${esc(majuscule(JOURS[d.getDay()]).slice(0, 3))}. ${esc(jourDuMois(d))}${estAuj ? ' · aujourd’hui' : ''}</div>${pills}</div>`;
        }).join('');

        return `<section class="auj-agenda" aria-labelledby="auj-semaine">
            <h2 id="auj-semaine" class="auj-semaine">${titre}</h2>
            <div class="auj-agenda-rangee">
                <button type="button" class="auj-fleche" data-action="AccueilAujourdhui.semaine" data-param="-1" aria-label="Semaine précédente">‹</button>
                <div class="auj-agenda-jours">${cols}</div>
                <button type="button" class="auj-fleche" data-action="AccueilAujourdhui.semaine" data-param="1" aria-label="Semaine suivante">›</button>
            </div>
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
     * « Rythme de travail » (Labo), LUE telle quelle par `Rythme.estimationsDeLaCharge` :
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

    function genererEnAttente(donnees, gc) {
        const tete = '<h3 class="auj-bloc-titre" id="auj-b2">En attente</h3>';
        if (!donnees) return tete + '<p class="auj-attenue">Rien à afficher.</p>';
        const parProduction = new Map();
        donnees.lignes.forEach((l) => {
            if (!['importe', 'annote', 'recu'].includes(l._workflow)) return;
            parProduction.set(l.productionId, (parProduction.get(l.productionId) || 0) + 1);
        });
        const temps = parProduction.size ? tempsParProduction(gc) : null;
        const items = [...parProduction.entries()].map(([id, n]) => {
            const p = donnees.productions.find((x) => x.id === id) || {};
            return { n, titre: p.titre || p.nom || 'Production', ms: temps ? (temps.get(id) || 0) : 0 };
        }).sort((a, b) => b.n - a.n);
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

    function echeance(p, gc) {
        const parGroupe = gc && p.echeancesParGroupe ? p.echeancesParGroupe[gc.id] : null;
        return parGroupe || p.dateEcheance || p.echeance || null;
    }

    function genererCeQuiRessort(gc, donnees, aujourdhui) {
        const tete = '<h3 class="auj-bloc-titre" id="auj-b3">Ce qui ressort cette semaine</h3>';
        const etudiants = donnees ? donnees.etudiants : (typeof obtenirEtudiantsCoursActif === 'function' ? obtenirEtudiantsCoursActif() : []);
        const parDA = new Map(etudiants.map((e) => [e.da, e]));
        const isoAuj = iso(aujourdhui);
        const items = [];

        // Absent·es aux deux dernières dates saisies pour ce groupe.
        const presences = lire('presences', []).filter((p) => p && parDA.has(p.da) && p.date <= isoAuj
            && (!p.coursId || !gc || p.coursId === gc.coursId) && p.facultatif !== true);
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
                if (!ech || String(ech).slice(0, 10) >= isoAuj) return;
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

    // 21 déc. 2026 (Grégoire, 15 h 21) : la captation n'est pas dans le menu de l'en-tête, elle est ici, à la place de la
    // carte « Listes ». Elle ne s'offre que s'il y a un groupe à avoir devant soi (js/vue-captation.js) : sans groupe, la
    // carte « Listes » reste, c'est par elle qu'on inscrit le premier. Les listes restent sous Cadre › Trimestre.
    const OUTIL_CAPTATION = { action: 'VueCaptation.ouvrir', icone: 'ico-acc-image', titre: 'Captation', desc: 'Photographier une production ou observer, en classe.', bouton: 'Ouvrir la captation' };

    function outilsOfferts() {
        const captation = !!(window.VueCaptation && window.VueCaptation.estOfferte());
        return OUTILS.map((t) => (captation && t.titre === 'Listes') ? OUTIL_CAPTATION : t);
    }

    function genererOutils() {
        const outils = outilsOfferts();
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
            <ol class="auj-outils">${outils.slice(0, 4).map(outil).join('')}</ol>
            <ol class="auj-outils auj-outils--suite">${outils.slice(4).map(outil).join('')}</ol>`;
    }

    /* ---------------------------- Assemblage ---------------------------- */
    function genererAujourdhui() {
        const aujourdhui = new Date();
        const gc = groupeActif();
        const seancesParDate = seancesDuGroupe(gc);
        const donnees = lignesEvaluations();
        return `<div id="auj-racine" class="auj">
            ${genererAgenda(gc, seancesParDate, aujourdhui)}
            <section class="auj-blocs" aria-label="Où tu en es">
                <section class="auj-bloc" aria-labelledby="auj-b1">${genererBlocAujourdhui(gc, seancesParDate, aujourdhui)}</section>
                <section class="auj-bloc" aria-labelledby="auj-b2">${genererEnAttente(donnees, gc)}</section>
                <section class="auj-bloc" aria-labelledby="auj-b3">${genererCeQuiRessort(gc, donnees, aujourdhui)}</section>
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

    window.AccueilAujourdhui = { generer: genererAujourdhui, semaine: semaine, _leconDeLaSeance: leconDeLaSeance, _formuleSelonHeure: formuleSelonHeure, _salutation: salutation, _genererEnAttente: genererEnAttente };
})();
