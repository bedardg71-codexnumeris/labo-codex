/* ===============================
   #976 — CORRIGER LE DA D'UNE FICHE (lot 7 du chantier de l'enregistrement, 8 oct. 2026)

   Le souhait de Grégoire : une coquille de DA corrigée garde ses données. Tout ce qui
   porte l'ancien DA dans le TRIMESTRE ACTIF passe sous le nouveau (portée décidée le
   8 oct.) ; rien n'est copié puis effacé : chaque valeur est réécrite EN PLACE, clé par
   clé. Inventaire des clés : `plans de travail/MESURE-2026-10-08-976-cles-qui-portent-un-DA.md`.

   L'ordre : passe à blanc qui compte → écriture → vérification qui recompte.
   Ni doublon ni perte sur un échec en cours de route :
   - une clé s'écrit d'un bloc (`db.modifier` : une valeur, une écriture) : elle est
     entièrement sous l'ancien DA ou entièrement sous le nouveau, jamais les deux ;
   - la fiche porte d'abord une marque `correctionDA: { vers }`, et change de DA EN
     DERNIER : un échec laisse la fiche sous l'ancien DA, marquée ;
   - refaire le geste sur cette fiche reprend la même correction (le nouveau DA est
     celui de la marque) : les clés déjà passées n'ont plus rien sous l'ancien DA, les
     autres passent. Entre l'échec et la reprise, rien n'est perdu ni doublé, mais les
     données déjà passées ne s'affichent plus sous la fiche.

   Trois familles hors des boucles du registre portent des résultats de l'élève : le registre
   longitudinal, les jetons, les jugements de dénotation. Elles suivent aussi (décision de
   Grégoire, 8 oct., 14 h 50), avec les mêmes garanties : une écriture par clé, un conflit
   refuse sans rien écrire, comptées par la passe à blanc et par le recompte, reprises comme
   les autres. Les autres globales qui portent un DA (états d'animation, validations d'écran) restent.

   #1043 (10 déc. 2026) — les jetons et les jugements ne sont plus globaux : ils vivent dans le
   trimestre, par groupe-cours (`<trim>_<nom>_gc_<id>` ; `<trim>_<nom>_c_<coursId>` pour le stock
   de la 1.272 ; `<trim>_<nom>` sans groupe-cours). Leurs clés du trimestre actif suivent comme
   les autres, en place. L'ANCIENNE clé nue reste lue en repli par leurs propriétaires, et n'est
   jamais réécrite (décision du 15 oct.) : ce que l'élève y portait sous l'ancien DA, ET QUE LE
   TRIMESTRE ACTIF A LE DROIT DE LIRE (règle B : la date de la saisie tombe dans ce trimestre),
   est RECOPIÉ dans la clé du trimestre, sous le nouveau DA (`heriter`). L'ancienne clé garde
   son entrée telle quelle.
   =============================== */

(function () {
    'use strict';

    const MARQUE = 'correctionDA';

    function memeDA(x, da) {
        return x !== undefined && x !== null && String(x).trim() === String(da).trim();
    }

    function cloner(v) {
        return v === undefined || v === null ? v : JSON.parse(JSON.stringify(v));
    }

    /* ---- Les formes du DA (mesure, § A) : chacune rend le nombre de DA déplacés ---- */

    // [{ <champ>: da }]
    function champDeTableau(tab, champ, ancien, nouveau) {
        let n = 0;
        if (!Array.isArray(tab)) return 0;
        tab.forEach((el) => {
            if (el && typeof el === 'object' && memeDA(el[champ], ancien)) { el[champ] = nouveau; n++; }
        });
        return n;
    }

    // ['da', …]
    function elementsDeTableau(tab, ancien, nouveau) {
        let n = 0;
        if (!Array.isArray(tab)) return 0;
        for (let i = 0; i < tab.length; i++) {
            if (memeDA(tab[i], ancien)) { tab[i] = nouveau; n++; }
        }
        return n;
    }

    // { [da]: … } — un conflit (les deux DA présents) ne se fusionne pas : il est compté,
    // et la clé n'est pas réécrite (voir `transformer`).
    // `estVide(entrée)` (facultatif) : une entrée VIDE sous le nouveau DA n'est pas un conflit,
    // elle est remplacée — rien ne s'y perd (les jetons : `initialiserJetonsEtudiant`, retirée le 7 déc. 2026 (#721), posait `{}` ; le stock en garde).
    function cleDObjet(obj, ancien, nouveau, etat, estVide) {
        if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return 0;
        const cles = Object.keys(obj).filter((k) => memeDA(k, ancien));
        if (cles.length === 0) return 0;
        const cible = Object.keys(obj).filter((k) => memeDA(k, nouveau));
        if (cible.length && !(estVide && cible.every((k) => estVide(obj[k])))) { etat.conflit = true; return 0; }
        cible.forEach((k) => { delete obj[k]; });
        // Une seule entrée sous l'ancien DA, en pratique ; s'il y en avait deux (« 1234567 »
        // et « 1234567 » avec espace), deux entrées sous le même nouveau DA serait un doublon.
        if (cles.length > 1) { etat.conflit = true; return 0; }
        obj[nouveau] = obj[cles[0]];
        delete obj[cles[0]];
        return 1;
    }

    function copies(tab, ancien, nouveau) {
        let n = 0;
        if (!Array.isArray(tab)) return 0;
        tab.forEach((f) => {
            if (!f || typeof f !== 'object' || !memeDA(f.etudiantDA, ancien)) return;
            f.etudiantDA = nouveau;
            if (f.leaParsed && typeof f.leaParsed === 'object' && memeDA(f.leaParsed.da, ancien)) f.leaParsed.da = nouveau;
            // `<da>_<production>` ou `<da>_auto` (travaux-import.js) : le préfixe suit l'élève.
            const prefixe = String(ancien).trim() + '_';
            if (typeof f.groupeDocumentId === 'string' && f.groupeDocumentId.startsWith(prefixe)) {
                f.groupeDocumentId = nouveau + '_' + f.groupeDocumentId.slice(prefixe.length);
            }
            // `nomFichier`, `nomFichierLea`, `leaParsed.raw` : le nom du fichier déposé, gardé tel quel.
            n++;
        });
        return n;
    }

    /* ---- Les familles du trimestre actif ---- */
    // `categorie` : ce que la fenêtre compte (évaluations, présences, copies, résultats).
    const FAMILLES = [
        { nom: 'evaluationsSauvegardees', categorie: 'evaluations', deplacer: (v, a, n) => champDeTableau(v, 'etudiantDA', a, n) },
        { nom: 'presences', categorie: 'presences', deplacer: (v, a, n) => champDeTableau(v, 'da', a, n) },
        { nom: 'fichiersTravaux', categorie: 'copies', deplacer: copies },
        { nom: 'corbeilleFichiers', categorie: 'copies', deplacer: copies },
        { nom: 'annotationsTravaux', categorie: 'autres', deplacer: (v, a, n) => champDeTableau(v, 'etudiantDA', a, n) },
        { nom: 'indicesAssiduite', categorie: 'resultats', deplacer: (v, a, n, e) => (v ? cleDObjet(v.sommatif, a, n, e) : 0) },
        { nom: 'indicesCP', categorie: 'resultats', deplacer: cleDObjet },
        { nom: 'indicesPatternsRaI', categorie: 'resultats', deplacer: cleDObjet },
        { nom: 'indicesEvaluation', categorie: 'resultats', deplacer: cleDObjet },
        { nom: 'portfoliosEleves', categorie: 'resultats', deplacer: cleDObjet },
        { nom: 'resultatsUlterieurs', categorie: 'resultats', deplacer: cleDObjet },
        {
            nom: 'interventions', categorie: 'resultats',
            deplacer: (v, a, n, e) => {
                let total = 0;
                (Array.isArray(v) ? v : []).forEach((it) => {
                    if (!it || typeof it !== 'object') return;
                    let ici = elementsDeTableau(it.etudiants, a, n);
                    ici += cleDObjet(it.notesIndividuelles, a, n, e);
                    ici += cleDObjet(it.snapshotAvant, a, n, e);
                    if (ici) total++;
                });
                return total;
            }
        },
        { nom: 'notesRapport', categorie: 'autres', deplacer: cleDObjet },
        { nom: 'notesRetenues', categorie: 'resultats', deplacer: cleDObjet },   // la note retenue (8 déc. 2026)
        { nom: 'confidentielEtudiants', categorie: 'autres', deplacer: cleDObjet },
        { nom: 'chronoEvaluations', categorie: 'autres', deplacer: (v, a, n) => champDeTableau(v, 'etudiantDA', a, n) },
        { nom: 'elevesDesinscrits', categorie: 'autres', deplacer: (v, a, n) => champDeTableau(v, 'da', a, n) },
        // Lot 2 « Par standards » (21 nov. 2026) : les niveaux inscrits. Chaque entrée (inscription ou annulation) porte
        // `da` ; toutes passent, aucune n'est ajoutée ni retirée. La fenêtre compte les inscriptions, pas les annulations.
        {
            nom: 'inscriptionsCibles', categorie: 'inscriptions', deplacer: (v, a, n) => champDeTableau(v, 'da', a, n),
            afficher: (v, da) => (Array.isArray(v) ? v.filter((e) => e && e.type === 'inscription' && memeDA(e.da, da)).length : 0)
        },
        // Clés composées, énumérées (hors des boucles du registre)
        {
            nom: 'snapshots_', compose: true, categorie: 'resultats',
            deplacer: (v, a, n, e) => {
                if (!v || typeof v !== 'object') return 0;
                let total = 0;
                (Array.isArray(v.hebdomadaires) ? v.hebdomadaires : []).forEach((s) => {
                    if (s && champDeTableau(s.etudiants, 'da', a, n)) total++;
                });
                (Array.isArray(v.interventions) ? v.interventions : []).forEach((s) => {
                    if (!s) return;
                    let ici = elementsDeTableau(s.etudiantsDA, a, n);
                    ici += cleDObjet(s.avant, a, n, e);
                    ici += cleDObjet(s.apres, a, n, e);
                    if (ici) total++;
                });
                return total;
            }
        },
        { nom: 'etudiantsSuivis_gc_', compose: true, categorie: 'autres', deplacer: (v, a, n) => champDeTableau(v, 'da', a, n) },
        { nom: 'mapping_anonymisation', brute: true, categorie: 'autres', deplacer: cleDObjet },
        // Les globales (décision du 8 oct., 14 h 50). `cleReelle` : la clé que lit leur
        // propriétaire (registre-longitudinal.js, dossiers-service.js).
        {
            nom: 'registreLongitudinal', globale: true, cleReelle: () => 'registreLongitudinal', categorie: 'longitudinal',
            // `eleves[da]` et son champ `da`. Les copies datées du dossier gardent le DA qu'elles
            // portaient à la capture : ce sont les trimestres d'alors, que la correction ne touche pas.
            deplacer: (v, a, n, e) => {
                if (!v || typeof v !== 'object' || !v.eleves) return 0;
                const k = cleDObjet(v.eleves, a, n, e);
                if (k && v.eleves[n] && memeDA(v.eleves[n].da, a)) v.eleves[n].da = n;
                return k;
            }
        },
        // #1043 (10 déc. 2026) : les jetons et les jugements, par trimestre et par groupe-cours. La clé du trimestre (sans
        // groupe) reçoit aussi ce que l'ancienne clé nue portait sous l'ancien DA et que ce trimestre lit (`heriter`,
        // règle B) ; les clés des groupes-cours (`_gc_`) et des cours (`_c_`, stock de la 1.272) suivent en place.
        // `nommeAuRefus` : le refus garde les mots validés le 8 oct. (« Ce DA porte déjà des jetons… »).
        {
            nom: 'jetonsEtudiants', categorie: 'jetons', nommeAuRefus: true,
            deplacer: deplacerJetons, presentSous: jetonsPresentsSous, afficher: jetonsAffiches,
            heriter: (v, a, n) => heriterParDA(v, ancienStock('jetonsEtudiants'), a, n, jetonsVides)
        },
        { nom: 'jetonsEtudiants_gc_', compose: true, categorie: 'jetons', nommeAuRefus: true,
            deplacer: deplacerJetons, presentSous: jetonsPresentsSous, afficher: jetonsAffiches },
        { nom: 'jetonsEtudiants_c_', compose: true, categorie: 'jetons', nommeAuRefus: true,
            deplacer: deplacerJetons, presentSous: jetonsPresentsSous, afficher: jetonsAffiches },
        {
            nom: 'jugementsDenotation', categorie: 'denotation', nommeAuRefus: true, deplacer: deplacerJugements, unites: pratiquesJugees,
            heriter: (v, a, n) => {
                const ancienne = ancienStock('jugementsDenotation');
                if (!ancienne || typeof ancienne !== 'object' || Array.isArray(ancienne)) return v;
                let vue = v;
                Object.keys(ancienne).forEach((p) => {
                    const part = heriterParDA(vue && vue[p], ancienne[p], a, n);
                    if (part !== (vue && vue[p])) { vue = Object.assign({}, vue); vue[p] = part; }
                });
                return vue;
            }
        },
        { nom: 'jugementsDenotation_gc_', compose: true, categorie: 'denotation', nommeAuRefus: true, deplacer: deplacerJugements, unites: pratiquesJugees },
        { nom: 'jugementsDenotation_c_', compose: true, categorie: 'denotation', nommeAuRefus: true, deplacer: deplacerJugements, unites: pratiquesJugees },
        // Orthopédagogie, lot 1 (2 déc. 2026) : les dossiers d'un service, hors trimestre. Seul l'ATTRIBUT `da` du dossier
        // suit ; son identité, ses séances et ses observations (qui portent l'identité du dossier, jamais un DA) ne
        // bougent pas. La règle vit chez le propriétaire (`DossiersService.corrigerDA`).
        {
            nom: 'dossiersService', globale: true, categorie: 'dossiers',
            cleReelle: () => (window.DossiersService ? window.DossiersService.cleStock() : 'dossiersService'),
            deplacer: (v, a, n) => (window.DossiersService ? window.DossiersService.corrigerDA(v, a, n) : 0)
        }
        // ⚠ Laissés exprès (mesure, § B) : les `_backup_v1` figés d'une migration ; la file
        // d'import en sessionStorage ; le champ `etudiantDA` des blobs du magasin IndexedDB
        // `fichiers` — aucun lecteur (`listerBlobsEtudiant` sans appelant), déjà non tenu par
        // `reassocierFichier`, et le réécrire réécrirait chaque copie entière.
    ];

    /**
     * #1043, règle B — ce que le trimestre actif lit de l'ANCIENNE clé nue, tel que le rend son propriétaire
     * (`denotationJugements.ancienneDuTrimestre`). Sans le propriétaire (un banc qui ne monte que ce module),
     * l'ancienne clé entière : le comportement d'avant la règle B.
     * `jetonsEtudiants` n'a plus de propriétaire ni de lecteur (magasin retiré le 10 déc. 2026, evaluation-jetons.js) :
     * son stock suit le DA comme avant, l'ancienne clé entière.
     */
    function ancienStock(nom) {
        if (nom === 'jugementsDenotation' && window.denotationJugements && window.denotationJugements.ancienneDuTrimestre) {
            return window.denotationJugements.ancienneDuTrimestre();
        }
        return db.getSync(nom, null);
    }

    // { [da]: entrée de jetons }
    function deplacerJetons(v, a, n, e) { return cleDObjet(v, a, n, e, jetonsVides); }
    // Ce qui compte comme « déjà sous le nouveau DA » : une entrée qui n'est pas vide.
    function jetonsPresentsSous(v, da) {
        return v && typeof v === 'object' ? Object.keys(v).filter((k) => memeDA(k, da) && !jetonsVides(v[k])).length : 0;
    }
    // La fenêtre compte les jetons attribués, pas l'entrée.
    function jetonsAffiches(v, da) {
        const k = v && typeof v === 'object' ? Object.keys(v).find((x) => memeDA(x, da)) : null;
        if (!k || !v[k] || typeof v[k] !== 'object') return 0;
        return Object.keys(v[k]).filter((j) => j !== '_historique')
            .reduce((s, j) => s + (typeof v[k][j] === 'number' && v[k][j] > 0 ? v[k][j] : 0), 0);
    }
    // { [pratiqueId]: { [da]: saisie } }
    function deplacerJugements(v, a, n, e) {
        if (!v || typeof v !== 'object') return 0;
        return Object.keys(v).reduce((s, p) => s + cleDObjet(v[p], a, n, e), 0);
    }

    /**
     * #1043 — LA FENÊTRE COMPTE UN JUGEMENT PAR PRATIQUE (décision de Grégoire, 10 déc. 2026, 16 h 54 : « Une fois par
     * pratique »). Le même jugement peut être rangé à plusieurs endroits du trimestre (groupe-cours, cours, trimestre,
     * ce qui est hérité de l'ancienne liste) : la fenêtre dit ce qui a été saisi, pas la façon dont c'est rangé.
     * Rend les pratiques pour lesquelles cette clé porte une saisie de l'élève. Ce qui est DÉPLACÉ ne change pas :
     * chaque entrée de chaque clé suit le DA.
     */
    function pratiquesJugees(v, da) {
        if (!v || typeof v !== 'object' || Array.isArray(v)) return [];
        return Object.keys(v).filter((p) => v[p] && typeof v[p] === 'object'
            && Object.keys(v[p]).some((k) => memeDA(k, da) && v[p][k]));
    }

    /**
     * #1043 — CE QUE LA CLÉ DU TRIMESTRE HÉRITE DE L'ANCIENNE CLÉ NUE, pour les deux DA de la correction. Rend la valeur
     * du trimestre, augmentée (une copie) ou telle quelle ; l'ancienne clé n'est que lue.
     *   · sous l'ANCIEN DA : l'entrée de l'ancienne clé, si le trimestre ne porte rien pour cet élève (ni sous l'ancien
     *     DA, ni sous le nouveau : une correction reprise l'a déjà fait passer). Elle sera déplacée avec le reste ;
     *   · sous le NOUVEAU DA : l'entrée de l'ancienne clé, si le trimestre n'en porte pas. L'élève corrigé la lirait en
     *     repli comme si elle était à lui : la passe à blanc la compte, et le geste est refusé (mots du 8 oct.).
     * `estVide` : une entrée vide (les `{}` que #721 a laissés) n'est ni héritée ni un conflit.
     */
    function heriterParDA(duTrimestre, ancienne, ancien, nouveau, estVide) {
        if (!ancienne || typeof ancienne !== 'object' || Array.isArray(ancienne)) return duTrimestre;
        const ici = (duTrimestre && typeof duTrimestre === 'object' && !Array.isArray(duTrimestre)) ? duTrimestre : {};
        const porte = (obj, da) => Object.keys(obj).filter((k) => memeDA(k, da) && !(estVide && estVide(obj[k])));
        const ajouts = {};
        if (nouveau && porte(ici, nouveau).length === 0) {
            porte(ancienne, nouveau).forEach((k) => { ajouts[k] = ancienne[k]; });
        }
        if (porte(ici, ancien).length === 0 && !(nouveau && porte(ici, nouveau).length > 0)) {
            porte(ancienne, ancien).forEach((k) => { ajouts[k] = ancienne[k]; });
        }
        return Object.keys(ajouts).length ? Object.assign({}, cloner(ici), cloner(ajouts)) : duTrimestre;
    }

    /** #1043 — la valeur d'une clé telle que la correction la voit : avec ce qu'elle hérite de l'ancienne clé nue. */
    function avecHeritage(famille, valeur, ancien, nouveau) {
        return famille.heriter ? famille.heriter(valeur, ancien, nouveau) : valeur;
    }

    // Une entrée de jetons sans jeton ni historique : rien à perdre.
    function jetonsVides(entree) {
        if (!entree || typeof entree !== 'object') return true;
        return Object.keys(entree).every((j) => (j === '_historique'
            ? !Array.isArray(entree[j]) || entree[j].length === 0
            : !(typeof entree[j] === 'number' && entree[j] > 0)));
    }

    /** Applique une famille à une COPIE de la valeur. @returns {{valeur, n, conflit}} */
    function transformer(famille, valeur, ancien, nouveau) {
        const copie = cloner(valeur);
        const etat = { conflit: false };
        const n = copie === undefined || copie === null ? 0 : famille.deplacer(copie, ancien, nouveau, etat);
        return { valeur: copie, n, conflit: etat.conflit };
    }

    // Ce qui porte un DA, sans rien changer : la même fonction, vers un DA impossible.
    function compter(famille, valeur, da) {
        return transformer(famille, valeur, da, '\u0000976').n;
    }

    function prefixeTrimestre() {
        const id = typeof window.obtenirTrimestreId === 'function' ? window.obtenirTrimestreId() : '';
        return id ? id + '_' : '';
    }

    /** Les clés réelles du trimestre actif, famille par famille, puis les trois globales. */
    function clesDuTrimestre() {
        const prefixe = prefixeTrimestre();
        if (!prefixe) return [];
        const toutes = typeof db.keysSync === 'function' ? db.keysSync() : [];
        const liste = [];
        FAMILLES.forEach((f) => {
            if (f.globale) {
                liste.push({ cle: f.cleReelle(), famille: f });
            } else if (f.compose) {
                toutes.filter((k) => k.startsWith(prefixe + f.nom)).sort().forEach((k) => liste.push({ cle: k, famille: f }));
            } else if (f.brute) {
                liste.push({ cle: prefixe + f.nom, famille: f });
            } else {
                const k = cle(f.nom);
                // Une famille que `cle()` rendrait nue serait globale : hors portée.
                if (k.startsWith(prefixe)) liste.push({ cle: k, famille: f });
            }
        });
        return liste;
    }

    function lireBrut(k) {
        return db.getSync(k, null);
    }

    function ficheDe(etudiants, da) {
        return (etudiants || []).find((e) => e && memeDA(e.da, da)) || null;
    }

    /**
     * La passe à blanc : ce que l'ancien DA porte, clé par clé ; ce que le nouveau porte
     * déjà. N'écrit rien.
     */
    function passeABlanc(ancien, nouveau) {
        const cleFiches = cle('groupeEtudiants');
        const etudiants = lireBrut(cleFiches) || [];
        const fiche = ficheDe(etudiants, ancien);
        const reprise = !!(fiche && fiche[MARQUE] && nouveau && memeDA(fiche[MARQUE].vers, nouveau));
        // #1043 : sans nouveau DA donné (la fenêtre qui compte), une correction arrêtée en chemin hérite vers SON DA,
        // celui de la marque : ce qui est déjà passé sous lui n'est pas compté une seconde fois sous l'ancien.
        const versHeritage = nouveau || (fiche && fiche[MARQUE] && fiche[MARQUE].vers) || '';
        const parCle = clesDuTrimestre().map(({ cle: k, famille }) => {
            const v = avecHeritage(famille, lireBrut(k), ancien, versHeritage);   // #1043
            const t = nouveau ? transformer(famille, v, ancien, nouveau) : { conflit: false };
            return {
                cle: k, famille, vue: v,
                ancien: compter(famille, v, ancien),
                nouveau: !nouveau ? 0 : (famille.presentSous ? famille.presentSous(v, nouveau) : compter(famille, v, nouveau)),
                conflit: t.conflit,
                // Ce que la clé portera sous le nouveau DA une fois écrite : la valeur TRANSFORMÉE,
                // comptée comme le recompte compte (relecture de Cowork, 8 oct., 15 h 41 — une entrée
                // de jetons vide sous le nouveau DA faisait « attendu + 1 » à chaque essai).
                apres: nouveau && !t.conflit ? compter(famille, t.valeur, nouveau) : 0
            };
        });
        const comptes = { evaluations: 0, presences: 0, copies: 0, resultats: 0, autres: 0, jetons: 0, denotation: 0, longitudinal: 0, inscriptions: 0, dossiers: 0 };
        // `unites` : la famille se compte en unités distinctes, toutes ses clés confondues (un jugement par pratique).
        const unites = {};
        parCle.forEach((c) => {
            if (c.famille.unites) {
                const vues = unites[c.famille.categorie] || (unites[c.famille.categorie] = new Set());
                c.famille.unites(c.vue, ancien).forEach((u) => vues.add(String(u)));
                return;
            }
            comptes[c.famille.categorie] += c.famille.afficher ? c.famille.afficher(c.vue, ancien) : c.ancien;
        });
        Object.keys(unites).forEach((categorie) => { comptes[categorie] += unites[categorie].size; });
        return { cleFiches, fiche, reprise, parCle, comptes };
    }

    /**
     * Le refus, ou null. Ordre : une reprise vers un autre DA, la forme du DA, une autre fiche,
     * les données déjà sous le nouveau DA (hors reprise de la même correction).
     */
    function refus(ancien, nouveau, mesure) {
        if (!mesure.fiche) return 'Étudiant·e introuvable : la liste a changé depuis l\'ouverture de la fiche.';
        // Une correction arrêtée en chemin ne se finit que vers SON DA : un autre répartirait
        // les données sur trois DA.
        const marque = mesure.fiche[MARQUE];
        if (marque && !memeDA(marque.vers, nouveau)) {
            return 'Une correction vers ' + String(marque.vers) + ' s\'est arrêtée en chemin : termine-la avec ce DA.';
        }
        if (!/^\d{7}$/.test(nouveau || '')) return 'Le nouveau DA doit avoir sept chiffres.';
        if (memeDA(nouveau, ancien)) return 'Le nouveau DA est le même que l\'ancien.';
        const etudiants = lireBrut(mesure.cleFiches) || [];
        if (ficheDe(etudiants, nouveau)) return 'Ce DA est déjà celui d\'un·e autre étudiant·e de ce trimestre.';
        // En reprise, le nouveau DA porte déjà ce qui est passé au premier essai (le premier essai
        // a refusé toute donnée antérieure sous ce DA) : seul un conflit de clés d'objet bloque.
        const deja = mesure.parCle.filter((c) => c.conflit || (c.nouveau > 0 && !mesure.reprise));
        const dejaHors = deja.filter((c) => c.famille.globale || c.famille.nommeAuRefus);
        if (dejaHors.length) {
            return 'Ce DA porte déjà ' + Array.from(new Set(dejaHors.map((c) => LIBELLES_GLOBALES[c.famille.categorie]))).join(', ') +
                ' : rien n\'a été déplacé.';
        }
        if (deja.length) return 'Des données portent déjà ce DA dans ce trimestre : rien n\'a été déplacé.';
        return null;
    }

    // Mots du refus d'un conflit hors trimestre (validés par Grégoire, 8 oct., 15 h 41).
    const LIBELLES_GLOBALES = {
        longitudinal: 'une entrée au suivi longitudinal',
        jetons: 'des jetons',
        denotation: 'un jugement de dénotation',
        dossiers: 'un dossier d\'orthopédagogie'   // 2 déc. 2026, mot PROPOSÉ (TEXTES-2026-12-02-ortho-lot-1.md, T99)
    };

    function totalSous(da) {
        return clesDuTrimestre().reduce((s, { cle: k, famille }) => s + compter(famille, lireBrut(k), da), 0);
    }

    /**
     * Le geste. @returns {Promise<{ok, refus?, raison?, deplaces?}>}
     * `geste` : le nom que dit le témoin. Les écritures passent par `modifierEtAnnoncer`
     * (garde #340, témoin sur un échec), discrètes ; un seul « Enregistré » à la fin.
     */
    async function corriger(ancien, nouveau, options) {
        const geste = (options && options.geste) || 'Corriger le DA';
        nouveau = String(nouveau || '').trim();
        if (typeof window.estTrimestreArchive === 'function' && window.estTrimestreArchive()) {
            return { ok: false, refus: 'Ce trimestre est aux archives : il se lit sans se modifier.' };
        }
        const mesure = passeABlanc(ancien, nouveau);
        const r = refus(ancien, nouveau, mesure);
        if (r) return { ok: false, refus: r };

        const attendu = mesure.parCle.reduce((s, c) => s + c.apres, 0);
        const ecrites = [];
        const ecrire = async (k, mutateur) => {
            let refuseParGarde = true;
            const res = await modifierEtAnnoncer(k, (lus) => {
                const v = mutateur(lus);
                if (v === undefined) { refuseParGarde = false; return undefined; }
                return v;
            }, null, { geste, discret: true });
            if (res === undefined && refuseParGarde) throw new Error('garde');
            if (res !== undefined) ecrites.push(k);
        };
        try {
            // 1. La marque, sur la fiche (sous l'ancien DA).
            await ecrire(mesure.cleFiches, (lus) => {
                const fiches = cloner(lus) || [];
                const f = ficheDe(fiches, ancien);
                if (!f) return undefined;
                f[MARQUE] = { vers: nouveau, depuis: new Date().toISOString() };
                return fiches;
            });
            // 2. Chaque clé, relue DANS sa file (une écriture concurrente n'est pas perdue).
            for (const c of mesure.parCle) {
                if (c.ancien === 0) continue;
                await ecrire(c.cle, (lus) => {
                    const t = transformer(c.famille, avecHeritage(c.famille, lus, ancien, nouveau), ancien, nouveau);   // #1043
                    if (t.conflit) throw new Error('conflit');
                    return t.n ? t.valeur : undefined;
                });
            }
            // 3. La vérification, AVANT la fiche : rien sous l'ancien DA, tout sous le nouveau. Une
            //    écriture concurrente sous l'ancien DA (une saisie arrivée pendant le déplacement)
            //    laisse la fiche marquée : refaire le geste la fait passer à son tour.
            const resteAncien = totalSous(ancien);
            const sousNouveau = totalSous(nouveau);
            if (resteAncien !== 0 || sousNouveau !== attendu) {
                console.error('[CorrectionDA] Vérification :', { resteAncien, sousNouveau, attendu });
                return { ok: false, raison: 'le recompte ne tombe pas juste. Refais « Corriger le DA… » sur cette fiche pour finir.' };
            }
            // 4. La fiche, en dernier : son DA, et la marque retirée.
            await ecrire(mesure.cleFiches, (lus) => {
                const fiches = cloner(lus) || [];
                const f = ficheDe(fiches, ancien);
                if (!f) return undefined;
                f.da = nouveau;
                delete f[MARQUE];
                return fiches;
            });
        } catch (e) {
            console.error('[CorrectionDA] Écriture interrompue :', e);
            return { ok: false, raison: 'l\'écriture s\'est arrêtée en chemin. Rien n\'est perdu : refais « Corriger le DA… » sur cette fiche pour finir.' };
        }

        // 5. La fiche relue : sous le nouveau DA, plus sous l'ancien, sans marque.
        const fiches = lireBrut(mesure.cleFiches) || [];
        const fiche = ficheDe(fiches, nouveau);
        if (!fiche || ficheDe(fiches, ancien) || fiche[MARQUE]) {
            console.error('[CorrectionDA] Vérification de la fiche :', { trouvee: !!fiche });
            return { ok: false, raison: 'la fiche n\'a pas pris son nouveau DA. Refais « Corriger le DA… » sur cette fiche.' };
        }

        // Le codex apprend chaque clé écrite ; le témoin dit l'issue, une fois.
        if (typeof window.signalerEcritureUsager === 'function') ecrites.forEach((k) => window.signalerEcritureUsager(k));
        if (window.temoinEnregistrement) window.temoinEnregistrement.enregistre(mesure.cleFiches);
        return { ok: true, deplaces: mesure.comptes };
    }

    window.CorrectionDA = { FAMILLES, MARQUE, transformer, compter, passeABlanc, refus, corriger, clesDuTrimestre };
})();
