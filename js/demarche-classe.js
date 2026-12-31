/* ===============================
   MODULE DEMARCHE-CLASSE : « Mettre ta classe en place », une démarche (étape par étape) de l'accueil
   Date : 30 décembre 2026 (lots de la 1.317 ; cadrage `demarche-grille/CADRAGE-2026-12-30-demarches-et-parcours.md`)

   Trois étapes : la classe (liste et dates), l'horaire, les premières présences. L'avancement se LIT dans les données du
   groupe actif ; la démarche ne range rien à elle.

   · « Ta classe » est l'écran de « Construire une note » (js/vue-simple.js, `poserLaClasse`), prêté : la même liste, les mêmes
     dates, les mêmes gestes. Faite dans une démarche, l'étape est faite dans l'autre.
   · « Ton horaire » crée l'horaire du groupe et le lie (`creerHoraireDuGroupeV2`, js/trimestre-v2-horaires.js). Un horaire déjà
     lié n'est jamais réécrit d'ici : il se modifie dans Cadre › Trimestre.
   · « Tes présences » ouvre Suivi › Présences ; l'étape est faite quand une séance du groupe est verrouillée.

   Sécurité : toute valeur interpolée passe par `esc` (`echapperHtml`) ; aucun gestionnaire en ligne.
   =============================== */
(function () {
    'use strict';

    const SECTION = 'demarche-classe';
    const JOURS = Object.freeze(['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']);
    const DATES = ['dateDebut', 'finCours', 'finTrimestre'];

    const pl = (n, un, plusieurs) => `${n} ${n > 1 ? plusieurs : un}`;
    const MOTS = Object.freeze({
        titre: 'Mettre ta classe en place',
        phrase: 'Trois étapes, de ta liste d’étudiant·es à tes premières présences.',
        chaine: 'Étapes de la mise en place',
        etapes: [
            { id: 'classe', titre: 'Ta classe', texte: 'Colle ta liste d’étudiant·es et pose les dates de ton trimestre.', lien: 'Coller ma liste', lienFait: 'Voir ma classe' },
            { id: 'horaire', titre: 'Ton horaire', texte: 'Dis quels jours et à quelles heures tu donnes ce cours.', lien: 'Poser l’horaire', lienFait: 'Voir l’horaire' },
            { id: 'presences', titre: 'Tes premières présences', texte: 'Prends les présences d’une séance, puis verrouille-la.', lien: 'Prendre les présences', lienFait: 'Voir les présences' }
        ],
        sansTrimestre: '',
        etudiants: (n) => pl(n, 'étudiant·e', 'étudiant·es'), datesManquent: 'dates à poser',
        manqueClasse: 'Il manque ta classe.', manqueDates: 'Il manque les dates de ton trimestre.', manqueHoraire: 'Il manque ton horaire.',
        service: 'Le groupe choisi en haut est un service. Choisis un cours pour suivre cette démarche.',
        quand: 'Quand donnes-tu ce cours ?',
        quandAide: 'Une ligne par séance de la semaine.',
        jour: 'Jour', debut: 'Début', fin: 'Fin', periodes: 'Périodes', local: 'Local (facultatif)', seance: (n) => `Séance ${n}`,
        periodesAide: 'Le nombre de périodes sert à calculer l’assiduité. Luciole le propose d’après les heures ; corrige-le au besoin.',
        ajouter: 'Ajouter une séance', retirer: 'Retirer', retirerDe: (n) => `Retirer la séance ${n}`, enregistrer: 'Enregistrer l’horaire',
        incomplete: (n) => `Séance ${n} : il manque le début, la fin ou les périodes.`, ordre: (n) => `Séance ${n} : la fin vient avant le début.`,
        doublon: (n) => `Séance ${n} : une autre séance commence au même moment.`,
        echec: 'L’horaire n’a pas pu être enregistré.',
        parSemaine: (n) => `${pl(n, 'séance', 'séances')} par semaine`, nbPeriodes: (n) => pl(n, 'période', 'périodes'),
        modifier: 'Modifier dans le Cadre', modifierAide: 'Tes présences comptent ces périodes : un horaire en place se modifie dans Cadre › Trimestre.',
        presences: 'Prends les présences d’une séance',
        presencesAide: 'Tout le monde est présent par défaut : note seulement les absences et les retards, puis touche « Verrouiller la saisie ».',
        aucuneSeance: 'Aucune séance entre les dates de ton trimestre. Vérifie tes dates.',
        premierCours: (date) => `Ton premier cours est le ${date}. Reviens ici ce jour-là.`,
        prises: (n) => `${pl(n, 'séance verrouillée', 'séances verrouillées')}`,
        fini: 'Ta classe est en place.', suivi: 'Voir l’assiduité du groupe'
    });

    const esc = (t) => echapperHtml(t == null ? '' : String(t));

    /* ============================ Fonctions pures (éprouvées par Vitest) ============================ */

    /** Ce qui empêche d'enregistrer ces séances : { rang, cause } de la première en défaut, ou null. */
    function defaut(seances) {
        for (let i = 0; i < seances.length; i++) {
            const s = seances[i];
            if (!s.heureDebut || !s.heureFin || !(s.nombrePeriodes > 0)) return { rang: i + 1, cause: 'incomplete' };
            if (s.heureFin <= s.heureDebut) return { rang: i + 1, cause: 'ordre' };
            if (seances.slice(0, i).some((x) => x.jour === s.jour && x.heureDebut === s.heureDebut)) return { rang: i + 1, cause: 'doublon' };
        }
        return null;
    }

    /** Les dates des séances du groupe, dans l'ordre, et celles qui sont verrouillées. */
    function lesSeances(seancesParDate, verrouillees) {
        const dates = Object.keys(seancesParDate || {}).filter((d) => Array.isArray(seancesParDate[d]) && seancesParDate[d].length).sort();
        return { dates, verrouillees: dates.filter((d) => (verrouillees || []).includes(d)) };
    }

    /* ============================ Lecture ============================ */

    const lireListe = (nom) => db.getSync(cle(nom), []) || [];
    const estService = () => typeof contexteActifEstService === 'function' && contexteActifEstService();

    function etat() {
        const actif = db.getSync('groupeCoursActif', null);
        const service = !!actif && estService();
        const groupe = (!service && actif && lireListe('groupesCours').find((g) => g && g.id === actif.id)) || null;
        if (!groupe) return { service, groupe: null, etudiants: 0, datesPosees: false, horaire: null, dates: [], verrouillees: [] };
        const cadreDates = db.getSync(cle('cadreCalendrier'), null) || {};
        const horaire = lireListe('horaires').find((h) => h && h.id === groupe.horaireId && Array.isArray(h.seances) && h.seances.length) || null;
        const seances = horaire ? lesSeances(window.obtenirSeancesCompletesDuGroupe(groupe.id), window.lireDatesVerrouilleesSansSemis()) : { dates: [], verrouillees: [] };
        return { service, groupe, etudiants: (window.obtenirEtudiantsCoursActif() || []).length, datesPosees: DATES.every((d) => cadreDates[d]), horaire, ...seances };
    }

    function lesEtapes() {
        const x = etat();
        const faites = [x.etudiants > 0 && x.datesPosees, !!x.horaire, x.verrouillees.length > 0];
        const infos = [x.etudiants ? MOTS.etudiants(x.etudiants) + (x.datesPosees ? '' : `, ${MOTS.datesManquent}`) : '',
            x.horaire ? MOTS.parSemaine(x.horaire.seances.length) : '', x.verrouillees.length ? MOTS.prises(x.verrouillees.length) : ''];
        return MOTS.etapes.map((m, i) => ({ id: m.id, titre: m.titre, texte: m.texte, lien: faites[i] ? m.lienFait : m.lien, faite: faites[i], etat: infos[i], ton: '' }));
    }

    function nomDuGroupe() {
        const { groupe } = etat();
        const cours = groupe && (db.getSync('cours', []) || []).find((c) => c && c.id === groupe.coursId);
        return cours ? (cours.nomCours || cours.codeCours || '') : '';
    }

    /* ============================ Les écrans (js/demarche-cadre.js) ============================ */

    const cadre = window.DemarcheCadre.creer({
        module: 'DemarcheClasse', section: SECTION, mots: MOTS, cles: /(groupesCours|groupeEtudiants|horaires|cadreCalendrier|cours)$|datesVerrouillees/, suite: true,
        aUnTrimestre: () => true, objet: nomDuGroupe, etapes: lesEtapes,
        rendus: { classe: () => '', horaire: () => etapeHoraireHTML(), presences: () => etapePresencesHTML() }
    });
    const { bouton, rendre, focus, ouvrirComplet } = cadre;

    const titreHTML = (mot) => `<h2 class="vs-titre">${esc(mot)}</h2>`;
    const manqueHTML = (phrase, rang) => `<p class="vs-intro">${esc(phrase)}</p><p class="vs-gestes">${bouton('aller', MOTS.etapes[rang].lien, { param: MOTS.etapes[rang].id, plein: true })}</p>`;

    /** Ce qui manque avant l'étape 2 ou 3 : la phrase et le chemin, ou ''. */
    function avantHTML(x, etape) {
        if (x.service) return `<p class="vs-intro">${esc(MOTS.service)}</p>`;
        if (!x.etudiants) return manqueHTML(MOTS.manqueClasse, 0);
        if (!x.datesPosees) return manqueHTML(MOTS.manqueDates, 0);
        return etape === 2 && !x.horaire ? manqueHTML(MOTS.manqueHoraire, 1) : '';
    }

    /* ---------- Étape 2 : l'horaire ---------- */

    const seanceVide = () => ({ jour: 'Lundi', heureDebut: '', heureFin: '', nombrePeriodes: 0, local: '' });
    let _brouillon = [seanceVide()];

    function rangeeHTML(s, i) {
        const champ = (nom, mot, corps) => `<div class="groupe-form"><label for="dc-${nom}-${i}">${esc(mot)}</label>${corps}</div>`;
        const heure = (nom, mot, valeur) => champ(nom, mot, `<input type="time" id="dc-${nom}-${i}" class="controle-form" value="${esc(valeur)}" data-param="${i}" data-on-change="DemarcheClasse.heureChangee">`);
        const jours = JOURS.map((j) => `<option value="${j}"${j === s.jour ? ' selected' : ''}>${j}</option>`).join('');
        return `<fieldset class="dc-seance"><legend>${esc(MOTS.seance(i + 1))}</legend>
            ${champ('jour', MOTS.jour, `<select id="dc-jour-${i}" class="controle-form vs-select">${jours}</select>`)}
            ${heure('debut', MOTS.debut, s.heureDebut)}${heure('fin', MOTS.fin, s.heureFin)}
            ${champ('periodes', MOTS.periodes, `<input type="number" id="dc-periodes-${i}" class="controle-form" min="1" max="8" step="1" inputmode="numeric" value="${s.nombrePeriodes || ''}">`)}
            ${champ('local', MOTS.local, `<input type="text" id="dc-local-${i}" class="controle-form" maxlength="30" autocomplete="off" value="${esc(s.local)}">`)}
            ${_brouillon.length > 1 ? bouton('retirerSeance', MOTS.retirer, { param: i, aria: MOTS.retirerDe(i + 1), petit: true }) : ''}</fieldset>`;
    }

    function etapeHoraireHTML() {
        const x = etat();
        const avant = avantHTML(x, 1);
        if (avant) return titreHTML(MOTS.etapes[1].titre) + avant;
        if (x.horaire) {
            const lignes = x.horaire.seances.map((s) => `<li class="dr-ligne"><span class="dr-nom">${esc(s.jour)}, ${esc(s.heureDebut || s.debut)} à ${esc(s.heureFin || s.fin)}</span><span class="vs-note">${esc([window.periodesDeLaSeance(s) ? MOTS.nbPeriodes(window.periodesDeLaSeance(s)) : '', s.local].filter(Boolean).join(' · '))}</span></li>`).join('');
            return `${titreHTML(MOTS.etapes[1].titre)}<ul class="vs-bloc dr-liste">${lignes}</ul><p class="vs-note">${esc(MOTS.modifierAide)}</p><p class="vs-gestes">${bouton('voirLeCadre', MOTS.modifier)}</p>`;
        }
        return `${titreHTML(MOTS.quand)}<p class="vs-intro">${esc(MOTS.quandAide)}</p><div class="vs-bloc">${_brouillon.map(rangeeHTML).join('')}
            <p>${bouton('ajouterSeance', MOTS.ajouter)}</p></div><p class="vs-note">${esc(MOTS.periodesAide)}</p><div id="dc-retour"></div>
            <p class="vs-gestes">${bouton('enregistrerHoraire', MOTS.enregistrer, { plein: true })}</p>`;
    }

    const valeur = (nom, i) => (document.getElementById(`dc-${nom}-${i}`) || {}).value || '';
    function lireLeFormulaire() {
        if (!document.getElementById('dc-jour-0')) return;
        _brouillon = _brouillon.map((s, i) => ({ jour: valeur('jour', i), heureDebut: valeur('debut', i), heureFin: valeur('fin', i), nombrePeriodes: parseInt(valeur('periodes', i), 10) || 0, local: valeur('local', i).trim() }));
    }

    /** Les heures dites, les périodes se proposent, sous les yeux ; un nombre déjà écrit reste. */
    function heureChangee(i) {
        const champ = document.getElementById(`dc-periodes-${i}`);
        if (!champ || (champ.value && champ.value !== champ.dataset.propose)) return;
        const n = window.periodesProposees(valeur('debut', i), valeur('fin', i));
        champ.value = champ.dataset.propose = n ? String(n) : '';
    }

    function ajouterSeance() { lireLeFormulaire(); _brouillon.push(seanceVide()); rendre(); focus(`#dc-jour-${_brouillon.length - 1}`); }
    function retirerSeance(i) { lireLeFormulaire(); _brouillon.splice(Number(i), 1); rendre(); focus('#dc-jour-0'); }

    const enregistrerHoraire = cadre.unALaFois(async () => {
        lireLeFormulaire();
        const probleme = defaut(_brouillon);
        if (probleme) { cadre.dire('dc-retour', MOTS[probleme.cause](probleme.rang), true); return; }
        const { groupe } = etat();
        if (!groupe || !(await window.creerHoraireDuGroupeV2(groupe.id, _brouillon))) { cadre.dire('dc-retour', MOTS.echec, true); return; }
        await window.peuplerDropdownGroupeCoursActif();   // l'en-tête dit l'horaire du groupe sans attendre un rechargement
        _brouillon = [seanceVide()];
        rendre();
        window.scrollTo(0, 0);
    });

    /** Cadre › Trimestre, le bloc de l'horaire ouvert. */
    function voirLeCadre() {
        ouvrirComplet('calendrier', 'trimestre', 'horaire', () => {
            const { horaire } = etat();
            naviguerVers('calendrier', 'trimestre');
            if (horaire) { window.changerHoraireSelectionneV2(horaire.id); window.chargerHorairesV2(); }   // l'horaire du groupe, déjà ouvert
            const bloc = document.getElementById('accordeon-horaire');
            if (bloc && bloc.classList.contains('ferme')) toggleAccordeonV2(bloc.querySelector('.accordeon-header'));
        });
    }

    /* ---------- Étape 3 : les premières présences ---------- */

    function etapePresencesHTML() {
        const x = etat();
        const avant = avantHTML(x, 2);
        if (avant) return titreHTML(MOTS.etapes[2].titre) + avant;
        const titre = titreHTML(MOTS.presences);
        if (!x.dates.length) return titre + `<p class="vs-intro">${esc(MOTS.aucuneSeance)}</p><p class="vs-gestes">${bouton('aller', MOTS.etapes[0].lienFait, { param: 'classe' })}</p>`;
        const fini = x.verrouillees.length > 0;
        if (!fini && x.dates[0] > window.dateLocaleYMD()) return `${titre}<p class="vs-intro">${esc(MOTS.premierCours(window.dateEnLettres(x.dates[0] + 'T12:00:00')))}</p>`;
        return `${titre}<p class="vs-intro">${esc(MOTS.presencesAide)}</p>
            ${fini ? `<p class="vs-succes" role="status">${esc(MOTS.fini)}</p>` : ''}
            <p class="vs-gestes">${bouton('voirLesPresences', MOTS.etapes[2].lien, { plein: !fini })}${fini ? bouton('voirLeSuivi', MOTS.suivi) : ''}</p>`;
    }

    /* ============================ Gestes ============================ */

    /** L'étape « Ta classe » porte, sous la chaîne, l'écran prêté par « Construire une note » ; les autres le rendent. */
    function aller(etape) {
        cadre.aller(etape);
        const place = document.getElementById('demarche-classe-liste');
        const laClasse = !MOTS.etapes.slice(1).some((m) => m.id === etape);
        place.classList.toggle('active', laClasse);
        place.hidden = !laClasse;
        if (laClasse) window.VueSimple.poserLaClasse();
        else window.VueSimple.rendreLaClasse();
        window.scrollTo(0, 0);
    }


    window.DemarcheClasse = {
        MOTS, aller, etapes: lesEtapes, suivreLaChaine: cadre.suivreLaChaine, accueil: cadre.accueil, versLaListe: cadre.versLaListe,
        heureChangee, ajouterSeance, retirerSeance, enregistrerHoraire, voirLeCadre,
        voirLesPresences: () => ouvrirComplet('suivi', 'saisie', 'presences'), voirLeSuivi: () => ouvrirComplet('suivi', 'groupe', 'presences'),
        pur: { defaut, lesSeances }
    };
})();
