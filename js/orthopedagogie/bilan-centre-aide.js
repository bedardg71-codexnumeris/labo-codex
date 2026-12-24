/**
 * « Bilan du trimestre » du centre d'aide (lot G, 11 déc. 2026).
 *
 * Décisions de Grégoire (11 déc. 2026, 9 h 21 et 9 h 22) : six chiffres, sans aucun nom d'élève ; la sortie est un
 * TABLEAU À COPIER-COLLER. La lecture (constats, pistes) reste à l'accompagnatrice, dans son propre document.
 * Plan : plans de travail/PLAN-2026-12-10-centre-d-aide.md, lot G. Mots : validés par Grégoire le 11 déc. 2026, numérotés B1 à B26 dans
 * plans de travail/TEXTES-2026-12-11-centre-d-aide-bilan-collectif.md.
 *
 * LECTURE SEULE : rien n'y écrit. Les données viennent du service rangé (`DossiersService.lireService`), que la vue passe.
 *
 * CE QUE LE BILAN COMPTE (suppositions de la session, dites au rapport) :
 *   · le trimestre est celui de l'épisode (`episode.trimestreId`) : une séance compte dans le trimestre de son épisode ;
 *   · un·e élève « rencontré·e » a au moins une séance ce trimestre. Les six chiffres portent sur ces élèves seulement :
 *     un dossier ouvert sans séance n'entre dans aucun ;
 *   · le cours de l'élève est celui de son épisode du trimestre ; sans cours choisi : « Cours non précisé » ;
 *   · un besoin compte pour un·e élève dès qu'une de ses interventions du trimestre y est rattachée (`besoinsIds`) ;
 *     une intervention sans besoin rattaché se compte à part (« Sans besoin rattaché ») plutôt que de disparaître ;
 *   · une intervention se reconnaît à son nom, sans égard à la casse (comme la banque d'interventions).
 *   · LES RENCONTRES PONCTUELLES (14 déc. 2026, sans dossier : `DossiersService.rencontresDuTrimestre`) sont des séances.
 *     Nommées, elles comptent leur étudiant·e : le dossier qui porte le même nom, sinon le nom lui-même (deux rencontres
 *     au même nom, sans égard à la casse ni aux espaces : une personne). Sans nom, elles ont leur ligne, « Rencontres sans
 *     nom » (décision de Grégoire, 11 déc., 12 h 13), et n'entrent dans aucune colonne « Étudiant·es » ni dans le tableau
 *     des cours ; elles comptent dans les séances, et leur besoin et leur intervention dans « Interventions » et « Fois ».
 *
 * `calculer(range, trimestreId)` rend les chiffres (pur) ; `enTexte(bilan, o)` le tableau à coller (pur : des lignes,
 * des tabulations) ; `construire(service, range, o)` le HTML de l'écran. Tout texte de l'accompagnatrice passe par `esc`.
 */
(function () {
    'use strict';

    const PALIER = 6;   // « 6 et plus » : le service offre jusqu'à six rencontres (bilan qui a inspiré le lot)

    // B1 à B26, validés par Grégoire le 11 déc. 2026 (« étudiant·e » à la place d'« élève »).
    const MOTS = Object.freeze({
        onglet: 'Bilan',                                                                              // B1
        titre: 'Bilan du trimestre',                                                                  // B2
        intro: 'Les chiffres de ton centre d\'aide pour ce trimestre. Aucun nom d\'étudiant·e n\'y paraît : tu peux les coller tels quels dans ton rapport.',   // B3
        sansTrimestre: 'Aucun trimestre n\'est actif : le bilan se fait pour un trimestre.',          // B4
        vide: 'Aucune séance inscrite ce trimestre : le bilan se remplira avec tes premières séances.',   // B5
        copier: 'Copier le bilan',                                                                    // B6
        copie: 'Bilan copié. Colle-le dans ton document : il s\'y range en tableau.',                 // B7
        echecCopie: 'La copie n\'a pas fonctionné. Sélectionne le texte ci-dessous et copie-le.',     // B8
        texteACopier: 'Le bilan, en texte',                                                           // B9
        titreEnsemble: 'En bref',                                                                     // B10
        eleves: 'Étudiant·es rencontré·es',                                                                  // B11
        seances: 'Séances',                                                                           // B12
        titreParSeances: 'Étudiant·es selon le nombre de séances',                                         // B13
        colSeances: 'Nombre de séances',                                                              // B14
        colEleves: 'Étudiant·es',                                                                          // B15
        etPlus: (n) => `${n} et plus`,                                                                // B16
        titreParCours: 'Étudiant·es par cours',                                                            // B17
        colCours: 'Cours',                                                                            // B18
        coursNonPrecise: 'Cours non précisé',                                                         // B19
        titreBesoins: 'Besoins, du plus fréquent au moins fréquent',                                  // B20
        colBesoin: 'Besoin',                                                                          // B21
        colInterventions: 'Interventions',                                                            // B22
        sansBesoin: 'Sans besoin rattaché',                                                           // B23
        titreInterventions: 'Interventions, de la plus fréquente à la moins fréquente',               // B24
        colIntervention: 'Intervention',                                                              // B25
        colFois: 'Fois',                                                                              // B26
        // 14 déc. 2026 : la ligne des rencontres sans nom (décidée par Grégoire le 11 déc., 12 h 13 : « Rencontres sans nom »)
        sansNom: 'Rencontres sans nom'                                                                // B27
    });

    const DS = () => window.DossiersService;

    /** Les épisodes d'un dossier calés sur un trimestre. */
    function episodesDuTrimestre(dossier, trimestreId) {
        const tid = String(trimestreId || '');
        if (tid === '') return [];
        return ((dossier && Array.isArray(dossier.episodes)) ? dossier.episodes : []).filter((e) => e && String(e.trimestreId || '') === tid);
    }

    const parFrequence = (a, b) => (b.eleves - a.eleves) || ((b.interventions || 0) - (a.interventions || 0)) || a.nom.localeCompare(b.nom, 'fr');

    /** La clé d'un nom écrit à la main : minuscules, espaces resserrées, sans égard aux accents composés ou non. */
    const cleNom = (v) => String(v == null ? '' : v).normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('fr');

    /**
     * L'identité d'un·e étudiant·e d'une rencontre ponctuelle nommée : le dossier du service qui porte ce nom (« Prénom
     * Nom » ou « Nom Prénom », sans égard à la casse), sinon le nom lui-même. SUPPOSITION (14 déc. 2026) : deux rencontres
     * au même nom sont la même personne ; une rencontre au nom d'un dossier est celle de cet·te étudiant·e.
     */
    function identiteDuNom(dossiers, nom) {
        const cle = cleNom(nom);
        const d = dossiers.find((x) => x && x.id && (cleNom([x.prenom, x.nom].join(' ')) === cle || cleNom([x.nom, x.prenom].join(' ')) === cle));
        return d ? 'D:' + d.id : 'N:' + cle;
    }

    /**
     * Les six chiffres d'un trimestre, et les rencontres sans nom. Pure.
     *
     * LES RENCONTRES PONCTUELLES (14 déc. 2026 ; décisions de Grégoire du 11 déc., 12 h 13) comptent comme des séances.
     * Nommées, elles comptent leur étudiant·e (avec son dossier s'il en a un au même nom). Sans nom, elles ne comptent
     * dans aucune colonne « Étudiant·es » : elles ont leur ligne, `sansNom`, et s'ajoutent aux séances, aux besoins et aux
     * interventions par leur nombre (« Interventions », « Fois »). Une rencontre annulée ne compte nulle part.
     * @param {object} range - le service rangé (`DossiersService.lireService`)
     * @param {string} trimestreId
     * @returns {{eleves:number, sansNom:number, seances:number, parSeances:Array<{seances:number, etPlus:boolean, eleves:number}>,
     *   parCours:Array<{nom:string, eleves:number}>, besoins:Array<{nom:string, eleves:number, interventions:number}>,
     *   sansBesoin:number, interventions:Array<{nom:string, eleves:number, interventions:number}>}}
     *   `parCours[].nom` vaut '' pour « cours non précisé » ; `sansBesoin` : les interventions sans besoin rattaché.
     */
    function calculer(range, trimestreId) {
        const service = range || {};
        const dossiers = (service.dossiers || []).filter((d) => d && d.id);
        // Un·e étudiant·e rencontré·e, par son identité : { seances, coursId } ; `coursId` : le dernier cours connu.
        const personnes = new Map();
        const personne = (cle) => { if (!personnes.has(cle)) personnes.set(cle, { seances: 0, coursId: '', coursDuDossier: false }); return personnes.get(cle); };
        // Ce qui se compte comme une intervention : { cle (identité, ou null sans nom), nom, besoinsIds }.
        const actes = [];
        dossiers.forEach((dossier) => {
            const episodes = episodesDuTrimestre(dossier, trimestreId);
            const seances = episodes.reduce((n, e) => n + DS().seancesActivesDeLEpisode(e).length, 0);   // sans les séances retirées (1.290, lot A)
            if (seances === 0) return;
            const p = personne('D:' + dossier.id);
            p.seances += seances;
            const avecCours = episodes.filter((e) => e.coursEleveId);
            if (avecCours.length) { p.coursId = avecCours[avecCours.length - 1].coursEleveId; p.coursDuDossier = true; }
            episodes.forEach((e) => (e.interventions || []).forEach((i) => {
                if (i && i.id) actes.push({ cle: 'D:' + dossier.id, nom: i.nom, besoinsIds: i.besoinsIds, intervention: i });
            }));
        });
        let sansNom = 0;
        // Dans l'ordre d'inscription : le premier nom d'intervention écrit est celui qu'on garde (la règle de la banque).
        const duTrimestre = new Set(DS().rencontresDuTrimestre(service, trimestreId));
        DS().rencontresPonctuellesDe(service).filter((r) => duTrimestre.has(r)).forEach((r) => {
            const cle = cleNom(r.nom) === '' ? null : identiteDuNom(dossiers, r.nom);
            if (cle === null) sansNom += 1;
            else {
                const p = personne(cle);
                p.seances += 1;
                if (r.coursEleveId && !p.coursDuDossier) p.coursId = r.coursEleveId;   // le cours du dossier ce trimestre prime
            }
            if (String(r.intervention || '').trim() !== '' || (r.besoinsIds || []).length) actes.push({ cle, nom: r.intervention, besoinsIds: r.besoinsIds });
        });
        const rencontres = Array.from(personnes.values());

        const parSeances = [];
        for (let n = 1; n <= PALIER; n++) {
            parSeances.push({ seances: n, etPlus: n === PALIER, eleves: rencontres.filter((r) => (n === PALIER ? r.seances >= n : r.seances === n)).length });
        }

        const cours = new Map();
        rencontres.forEach((r) => {
            const nom = r.coursId ? DS().nomDuCoursEleve(service, r.coursId) : '';
            cours.set(nom, (cours.get(nom) || 0) + 1);
        });
        const parCours = Array.from(cours, ([nom, eleves]) => ({ nom, eleves }))
            .sort((a, b) => (a.nom === '') - (b.nom === '') || (b.eleves - a.eleves) || a.nom.localeCompare(b.nom, 'fr'));

        const cibles = DS().processusDe(service);
        const besoins = new Map();         // id du processus → { eleves: Set, interventions }
        const noms = new Map();            // nom d'intervention (minuscules) → { nom, eleves: Set, interventions }
        let sansBesoin = 0;
        actes.forEach((a) => {
            const lies = DS().besoinsDeLIntervention(service, { besoinsIds: a.besoinsIds });
            if (!lies.length) sansBesoin += 1;
            lies.forEach((c) => {
                const b = besoins.get(c.id) || { eleves: new Set(), interventions: 0 };
                if (a.cle) b.eleves.add(a.cle);
                b.interventions += 1;
                besoins.set(c.id, b);
            });
            const nom = String(a.nom || '').trim();
            if (nom === '') return;
            const cle = nom.toLocaleLowerCase('fr');
            const u = noms.get(cle) || { nom, eleves: new Set(), interventions: 0 };
            if (a.cle) u.eleves.add(a.cle);
            u.interventions += 1;
            noms.set(cle, u);
        });

        return {
            eleves: rencontres.length,
            sansNom,
            seances: rencontres.reduce((n, r) => n + r.seances, 0) + sansNom,
            parSeances,
            parCours,
            besoins: cibles.filter((c) => besoins.has(c.id))
                .map((c) => ({ nom: String(c.etiquette || ''), eleves: besoins.get(c.id).eleves.size, interventions: besoins.get(c.id).interventions }))
                .sort(parFrequence),
            sansBesoin,
            interventions: Array.from(noms.values()).map((u) => ({ nom: u.nom, eleves: u.eleves.size, interventions: u.interventions })).sort(parFrequence)
        };
    }

    /**
     * Les tableaux du bilan, dans l'ordre de l'écran : [{ titre, colonnes, lignes }]. Les mêmes pour l'écran et pour le texte.
     * `texte` (1.290, lot A) : un nom d'intervention tel qu'il se montre (filtré en mode anonymisé) ; absent : tel quel.
     */
    function tableaux(bilan, texte) {
        const libre = (t) => (typeof texte === 'function' ? texte(t) : t);
        const besoins = bilan.besoins.map((b) => [b.nom, b.eleves, b.interventions]);
        if (bilan.sansBesoin > 0) besoins.push([MOTS.sansBesoin, '', bilan.sansBesoin]);
        return [
            { cle: 'ensemble', titre: MOTS.titreEnsemble, colonnes: null, lignes: [[MOTS.eleves, bilan.eleves]].concat(bilan.sansNom > 0 ? [[MOTS.sansNom, bilan.sansNom]] : [], [[MOTS.seances, bilan.seances]]) },
            { cle: 'seances', titre: MOTS.titreParSeances, colonnes: [MOTS.colSeances, MOTS.colEleves],
                lignes: bilan.parSeances.map((p) => [p.etPlus ? MOTS.etPlus(p.seances) : String(p.seances), p.eleves]) },
            { cle: 'cours', titre: MOTS.titreParCours, colonnes: [MOTS.colCours, MOTS.colEleves],
                lignes: bilan.parCours.map((c) => [c.nom === '' ? MOTS.coursNonPrecise : c.nom, c.eleves]) },
            { cle: 'besoins', titre: MOTS.titreBesoins, colonnes: [MOTS.colBesoin, MOTS.colEleves, MOTS.colInterventions], lignes: besoins },
            { cle: 'interventions', titre: MOTS.titreInterventions, colonnes: [MOTS.colIntervention, MOTS.colEleves, MOTS.colFois],
                lignes: bilan.interventions.map((i) => [libre(i.nom), i.eleves, i.interventions]) }
        ].filter((t) => t.lignes.length > 0);
    }

    /** Une cellule du texte : sur une ligne, sans tabulation (elles sépareraient les colonnes). */
    const cellule = (v) => String(v == null ? '' : v).replace(/[\t\r\n]+/g, ' ').trim();

    /**
     * Le bilan en texte : une ligne par rangée, une tabulation entre les colonnes. Collé dans un traitement de texte, un
     * diaporama ou un tableur, il se range en tableau. Pure.
     * @param {object} bilan - rendu par `calculer`
     * @param {{nomService?:string, nomTrimestre?:string, texte?:function(string):string}} [o]
     */
    function enTexte(bilan, o) {
        const q = o || {};
        const tete = [MOTS.titre + (q.nomTrimestre ? ' : ' + cellule(q.nomTrimestre) : '')];
        if (q.nomService) tete.push(cellule(q.nomService));
        const blocs = tableaux(bilan, q.texte).map((t) => [t.titre].concat(t.colonnes ? [t.colonnes.map(cellule).join('\t')] : [], t.lignes.map((l) => l.map(cellule).join('\t'))).join('\n'));
        return [tete.join('\n')].concat(blocs).join('\n\n') + '\n';
    }

    function tableauHTML(t, esc) {
        const tete = t.colonnes ? `<thead><tr>${t.colonnes.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead>` : '';
        const corps = t.lignes.map((l) => `<tr><th scope="row">${esc(l[0])}</th>${l.slice(1).map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`).join('');
        return `<section class="ortho-bloc" aria-labelledby="ortho-t-bilan-${t.cle}" data-bilan="${t.cle}"><h3 id="ortho-t-bilan-${t.cle}" class="ortho-sous-titre">${esc(t.titre)}</h3>
                <table class="ortho-table-bilan"><caption class="u-lecteur-ecran">${esc(t.titre)}</caption>${tete}<tbody>${corps}</tbody></table></section>`;
    }

    /**
     * Le HTML de l'écran.
     * @param {{nom:string, trimestreId:?string, nomDuTrimestre?:string}} service - `requetes.service()`
     * @param {object} range - le service rangé
     * @param {{esc:function(string):string, echecCopie?:boolean, texte?:function(string):string}} o - `texte` : un nom d'intervention tel qu'il se montre ; `echecCopie` : la copie a échoué, le texte se montre à sélectionner
     */
    function construire(service, range, o) {
        const esc = o.esc;
        const titre = `<h3 id="ortho-t-bilan" class="ortho-sous-titre" tabindex="-1">${esc(MOTS.titre + (service.nomDuTrimestre ? ' : ' + service.nomDuTrimestre : ''))}</h3>`;
        if (!service.trimestreId) return `<section class="ortho-bloc" aria-labelledby="ortho-t-bilan">${titre}<p class="ortho-vide">${esc(MOTS.sansTrimestre)}</p></section>`;
        const bilan = calculer(range, service.trimestreId);
        if (bilan.eleves === 0 && bilan.sansNom === 0) return `<section class="ortho-bloc" aria-labelledby="ortho-t-bilan">${titre}<p class="ortho-vide">${esc(MOTS.vide)}</p></section>`;
        const texte = o.echecCopie ? `<div class="groupe-form"><label for="ortho-bilan-texte">${esc(MOTS.texteACopier)}</label>
                <textarea id="ortho-bilan-texte" class="controle-form" rows="12" readonly>${esc(enTexte(bilan, { nomService: service.nom, nomTrimestre: service.nomDuTrimestre, texte: o.texte }))}</textarea></div>` : '';
        return `<section class="ortho-bloc" aria-labelledby="ortho-t-bilan">${titre}
                <p class="ortho-intro">${esc(MOTS.intro)}</p>
                <div class="ortho-gestes"><button type="button" class="btn btn-principal" id="ortho-btn-copier-bilan" data-action="VueOrthopedagogie.copierBilan">${esc(MOTS.copier)}</button></div>${texte}</section>
            ${tableaux(bilan, o.texte).map((t) => tableauHTML(t, esc)).join('')}`;
    }

    window.BilanCentreAide = { MOTS, PALIER, calculer, tableaux, enTexte, construire };
})();
