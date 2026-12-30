/**
 * pack-demo-trois-groupes.js — TROIS GROUPES, UNE MÊME CLASSE (dépistage, lot 6, 30 déc. 2026, #1425)
 * Consigne : plans de travail/CONSIGNE-2026-12-30-lot-6-trois-groupes-de-demo.md. Données fictives.
 *
 * Six portraits, les mêmes dans trois groupes de la démo, un par famille de pratique. Chargé au geste seulement (`ajouterLesTroisGroupes`,
 * js/demo-namespace.js) ; rien ici ne lit ni n'écrit le stockage.
 *
 * UN SEUL TABLEAU, `PORTRAITS` : un résultat sur 100 par apprentissage et par travail. Les trois groupes en sont TIRÉS par la même
 * conversion : la moyenne des quatre résultats, ramenée en points (cumulative) ; le niveau de chaque résultat dans l'échelle, par critère
 * (hybride) ou par cible (« Par standards »). Pour changer un parcours, changer le tableau, jamais un groupe.
 */
(function () {
    'use strict';

    const APPRENTISSAGES = Object.freeze([
        { cle: 'idee', nom: 'Dégager une idée', description: 'Dégager une idée d\'un texte et la formuler.' },
        { cle: 'preuves', nom: 'Appuyer par des preuves', description: 'Appuyer une idée par des preuves tirées du texte.', essentielle: true },
        { cle: 'organiser', nom: 'Organiser son texte', description: 'Organiser son texte en paragraphes liés.' },
        { cle: 'langue', nom: 'Soigner la langue', description: 'Écrire dans une langue correcte.' }
    ]);

    /** Huit travaux courts, aux mêmes dates partout. */
    const TRAVAUX = Object.freeze([
        ['Résumer un récit', '2025-09-12'], ['Présenter un personnage', '2025-09-26'], ['Expliquer un titre', '2025-10-07'], ['Commenter un extrait', '2025-10-24'],
        ['Comparer deux scènes', '2025-11-04'], ['Défendre une lecture', '2025-11-14'], ['Répondre à une critique', '2025-11-25'], ['Écrire une chronique', '2025-12-05']
    ]);

    /** Les séances du mardi et du vendredi, telles que le calendrier de la démo les donne (congés et semaine de planification exclus). */
    const SEANCES = Object.freeze(['2025-08-22', '2025-08-26', '2025-08-29', '2025-09-02', '2025-09-05', '2025-09-09', '2025-09-12', '2025-09-16', '2025-09-19',
        '2025-09-23', '2025-09-26', '2025-09-30', '2025-10-03', '2025-10-07', '2025-10-10', '2025-10-21', '2025-10-24', '2025-10-28', '2025-10-31', '2025-11-04',
        '2025-11-07', '2025-11-11', '2025-11-14', '2025-11-18', '2025-11-21', '2025-11-25', '2025-11-28', '2025-12-02', '2025-12-05', '2025-12-09', '2025-12-12']);

    /** `resultats` : une ligne par travail, dans l'ordre d'APPRENTISSAGES ; null, non remis. `absences` : le rang des séances manquées. */
    const PORTRAITS = Object.freeze([
        { prenom: 'Pinson', nom: 'Rêveur', portrait: 'Travaux non remis', absences: [8, 17, 29],
            resultats: [[76, 71, 78, 74], null, [79, 73, 74, 77], [74, 76, 80, 72], null, [77, 70, 76, 78], null, [80, 74, 73, 76]] },
        { prenom: 'Héron', nom: 'Tranquille', portrait: 'Difficulté qui revient', absences: [11, 28],
            resultats: [[76, 45, 74, 77], [73, 48, 76, 78], [77, 44, 75, 74], [74, 50, 78, 72], [78, 47, 73, 76], [75, 46, 77, 74], [76, 49, 74, 77], [74, 48, 76, 75]] },
        { prenom: 'Blaireau', nom: 'Généreux', portrait: 'Baisse soudaine', absences: [5, 28],
            resultats: [[80, 78, 82, 79], [82, 79, 80, 83], [79, 81, 78, 80], [83, 80, 82, 81], [81, 78, 80, 82], [80, 82, 79, 81], [82, 80, 81, 79], [56, 52, 55, 57]] },
        { prenom: 'Lynx', nom: 'Attentif', portrait: 'Progression lente', absences: [14, 27],
            resultats: [[43, 38, 42, 45], [45, 41, 44, 47], [48, 43, 46, 50], [50, 45, 49, 52], [53, 47, 51, 54], [55, 50, 53, 57], [58, 53, 56, 60], [61, 56, 60, 63]] },
        { prenom: 'Dauphin', nom: 'Rieur', portrait: 'Réussite solide', absences: [],
            resultats: [[86, 83, 85, 86], [87, 84, 86, 87], [86, 86, 88, 87], [89, 87, 88, 88], [90, 87, 89, 90], [91, 88, 90, 91], [92, 90, 91, 91], [93, 91, 92, 92]] },
        { prenom: 'Cerf', nom: 'Paisible', portrait: 'Présence sans trace', absences: [],
            resultats: [[72, 68, 70, 73], [70, 67, 72, 71], null, null, null, null, null, null] }
    ]);

    const DATE = '2025-08-20';
    const AUTEUR = 'Demo Luciole';
    const TITRE_DU_COURS = 'Lecture et écriture';
    const POINTS = 12.5;            // huit travaux de même poids : 100 points au trimestre
    const id = (...morceaux) => 'TROIS_' + morceaux.join('_');
    const ECHELLE = Object.freeze({
        id: id('ECH'), nom: 'Quatre niveaux, deux seuils', seuilSuffisance: 'D', seuilMaitrise: 'M', estDemo: true, dansBibliotheque: false,
        niveaux: [
            { code: 'I', nom: 'Incomplet ou insuffisant', description: '', min: 0, max: 59.99, valeurCalcul: 50, couleur: '#e67e22' },
            { code: 'D', nom: 'En développement', description: '', min: 60, max: 74.99, valeurCalcul: 65, couleur: '#f1c40f' },
            { code: 'M', nom: 'Maîtrisé', description: '', min: 75, max: 84.99, valeurCalcul: 80, couleur: '#27ae60' },
            { code: 'E', nom: 'Étendu', description: '', min: 85, max: 100, valeurCalcul: 95, couleur: '#3498db' }],
        config: { typeEchelle: 'lettres', seuilReussite: 60, notePassage: '', codesPersonnalises: '' }, dateCreation: DATE
    });
    const niveauDe = (resultat) => ECHELLE.niveaux.filter((n) => resultat >= n.min).pop();
    const moyenne = (nombres) => nombres.reduce((t, n) => t + n, 0) / nombres.length;

    const SANS_JETON = Object.freeze({ actif: false });
    const GROUPES = Object.freeze([
        { cle: 'CUM', dit: 'Cumulative', sigle: '601-991-DM', numero: '00011', heures: ['08:00', '09:40'], da: 9810000,
            pratique: { type: 'sommative', calcul_note: { methode: 'moyenne_ponderee' }, configuration: { type: 'sommative', echelleId: ECHELLE.id } } },
        { cle: 'HYB', dit: 'Hybride', sigle: '601-992-DM', numero: '00012', heures: ['10:00', '11:40'], da: 9820000,
            // Tous les travaux remis comptent, comme dans les deux autres groupes : l'écart entre les trois vient de la notation seule.
            pratique: { type: 'standards', calcul_note: { methode: 'conversion_niveaux' },
                echelle: { type: 'niveaux', niveaux: ECHELLE.niveaux.map((n, i) => ({ code: n.code, label: n.nom, valeur_pourcentage: n.valeurCalcul, ordre: i + 1 })) }, configuration: { type: 'standards',
                portfolio: { nombreARetenir: 8, minimumCompletion: 1, methodeSelection: 'meilleurs', reglesConformite: { actif: false } } } } },
        { cle: 'STD', dit: 'Par standards', sigle: '601-993-DM', numero: '00013', heures: ['13:00', '14:40'], da: 9830000,
            pratique: { type: 'cibles', calcul_note: { methode: 'niveaux_par_cible' }, configuration: { type: 'cibles', ensembleCiblesId: id('CIBLES'), echelleId: ECHELLE.id,
                niveauSansDonnee: null } } }
    ]);

    const coursDe = (g) => id('COURS', g.cle);
    const travailDe = (g, i) => id('PROD', g.cle, i + 1);
    const critereDe = (a) => id('CRITERE', a.cle);
    const cibleDe = (a) => id('CIBLE', a.cle);

    const GRILLE = Object.freeze({ id: id('GRILLE'), nom: 'Quatre apprentissages', coursId: id('COURS_HYB'), dansBibliotheque: false, dateCreation: DATE,
        criteres: APPRENTISSAGES.map((a) => ({ id: critereDe(a), nom: a.nom, description: a.description, ponderation: 25, type: 'holistique', formule: '', verrouille: false })) });

    /** Ce que la notation du groupe garde des quatre résultats d'un travail : la seule différence entre les trois. */
    const NOTATIONS = {
        CUM(resultats) {
            const points = Math.round(moyenne(resultats) * POINTS / 10) / 10;
            return { grilleId: null, grilleNom: '', sansGrille: true, criteres: [], niveauFinal: '', noteFinale: points / POINTS * 100, echelleId: null, pointsInscrits: points, pointsSur: POINTS };
        },
        HYB(resultats) {
            const niveaux = resultats.map(niveauDe);
            const note = moyenne(niveaux.map((n) => n.valeurCalcul));
            return { grilleId: GRILLE.id, grilleNom: GRILLE.nom, echelleId: ECHELLE.id, noteFinale: Math.round(note * 10) / 10, niveauFinal: niveauDe(note).code,
                criteres: APPRENTISSAGES.map((a, i) => ({ critereId: critereDe(a), critereNom: a.nom, niveauSelectionne: niveaux[i].code, retroaction: '', ponderation: 25 })) };
        }
    };

    /** Chaque travail remis d'un groupe : `lire(eleve, travail, resultats)`. */
    function parTravailRemis(g, lire) {
        return PORTRAITS.flatMap((p, e) => TRAVAUX.flatMap((t, i) => (p.resultats[i] ? lire({ da: String(g.da + e + 1), nom: `${p.prenom} ${p.nom}` }, i, p.resultats[i]) : [])));
    }

    function evaluationsDe(g) {
        if (!NOTATIONS[g.cle]) return [];
        return parTravailRemis(g, (eleve, i, resultats) => [Object.assign({
            id: id('EVAL', eleve.da, i + 1), etudiantDA: eleve.da, etudiantNom: eleve.nom, groupe: g.numero, coursId: coursDe(g), groupeCoursId: id('GC', g.cle),
            productionId: travailDe(g, i), productionNom: TRAVAUX[i][0], cartoucheId: '', dateEvaluation: TRAVAUX[i][1] + 'T17:00:00.000Z',
            statutRemise: 'evalue', statutIntegrite: 'recevable', retroactionFinale: '', verrouillee: true
        }, NOTATIONS[g.cle](resultats))]);
    }

    function inscriptionsDe(g) {
        return parTravailRemis(g, (eleve, i, resultats) => APPRENTISSAGES.map((a, k) => ({
            id: id('INSC', eleve.da, i + 1, a.cle), type: 'inscription', da: eleve.da, ensembleId: id('CIBLES'), cibleId: cibleDe(a), niveau: niveauDe(resultats[k]).code,
            echelleId: ECHELLE.id, date: TRAVAUX[i][1], horodatage: TRAVAUX[i][1] + 'T17:00:00.000Z', productionId: travailDe(g, i), noteBreve: '', criteres: []
        })));
    }

    const seanceDe = (g, jour, lettre) => ({ id: id('SEANCE', g.cle, lettre), lettre, jour, heureDebut: g.heures[0], heureFin: g.heures[1], nombrePeriodes: 2, duree: 2, local: '2309' });

    /** Les collections à ajouter à `demo_*`, dans leur forme de stockage. */
    function construire() {
        const [, hybride, parStandards] = GROUPES;
        return {
            listeCours: GROUPES.map((g) => ({ id: coursDe(g), sigle: g.sigle, titre: TITRE_DU_COURS, session: 'A', annee: '2025', trimestreId: 'demo', groupe: g.numero,
                enseignant: 'Primo Primavera', actif: true })),
            horaires: GROUPES.map((g) => ({ id: id('HOR', g.cle), nom: 'Mar / Ven', groupeAssocie: g.numero, periodesParSeance: 2,
                seances: [seanceDe(g, 'Mardi', 'A'), seanceDe(g, 'Vendredi', 'B')], auteur: AUTEUR, dateCreation: DATE })),
            // `libelleDemo` : ce que dit le menu de l'en-tête (`peuplerDropdownGroupeCoursActif`, js/trimestre-v2-orchestre.js).
            groupesCours: GROUPES.map((g) => ({ id: id('GC', g.cle), nom: `${TITRE_DU_COURS} · ${g.dit}`, libelleDemo: `${TITRE_DU_COURS} · ${g.dit}`, trimestreId: 'demo', coursId: coursDe(g),
                groupeNum: g.numero, horaireId: id('HOR', g.cle), enseignantId: 'ENS_DEMO', pratiqueId: id('PRATIQUE', g.cle), actif: false, auteur: AUTEUR, dateCreation: DATE })),
            groupeEtudiants: GROUPES.flatMap((g) => PORTRAITS.map((p, e) => ({ id: g.da + e + 1, da: String(g.da + e + 1), groupe: g.numero, nom: p.nom, prenom: p.prenom,
                programme: '300.M0', sa: '', caf: '', coursId: coursDe(g) }))),
            productions: GROUPES.flatMap((g) => TRAVAUX.map(([titre, date], i) => Object.assign({ id: travailDe(g, i), titre, description: titre, type: 'travail', numero: i + 1,
                ponderation: POINTS, grilleId: g === hybride ? GRILLE.id : '', verrouille: false, dansBibliotheque: false, coursId: coursDe(g), dateEcheance: date },
                g === parStandards ? { ciblesRenseignees: APPRENTISSAGES.map(cibleDe) } : {}))),
            echellesTemplates: [ECHELLE],
            grillesTemplates: [GRILLE],
            pratiquesConfigurables: GROUPES.map((g) => Object.assign({ id: id('PRATIQUE', g.cle), nom: `${g.dit} (${TITRE_DU_COURS})`, auteur: AUTEUR, description: '', dansBibliotheque: false,
                jetons: SANS_JETON, dateCreation: DATE }, g.pratique)),
            ensemblesCibles: [{ id: id('CIBLES'), coursId: coursDe(parStandards), dateCreation: DATE, dateModification: DATE, cibles: APPRENTISSAGES.map((a) => Object.assign(
                { id: cibleDe(a), etiquette: a.nom, enonce: a.description, poids: 25, terminale: false, criteres: [] }, a.essentielle ? { essentielle: true } : {})) }],
            evaluationsSauvegardees: GROUPES.flatMap(evaluationsDe),
            inscriptionsCibles: inscriptionsDe(parStandards),
            presences: GROUPES.flatMap((g) => SEANCES.flatMap((date, s) => PORTRAITS.map((p, e) => {
                const absent = p.absences.includes(s);
                return { date, da: String(g.da + e + 1), periodesPresentes: absent ? 0 : 2, notes: '', coursId: coursDe(g) };
            })))
        };
    }

    window.PACK_TROIS_GROUPES = { APPRENTISSAGES, TRAVAUX, SEANCES, PORTRAITS, GROUPES, ECHELLE, GRILLE, niveauDe, construire };
})();
