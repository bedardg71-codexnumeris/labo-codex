/**
 * LE RELEVÉ PAR CIBLE REMIS À L'ÉLÈVE — la pratique « Par standards » (22 déc. 2026, relevé par cible, lot C)
 *
 * Cadrage approuvé par Grégoire le 22 déc. 2026, 13 h 29 (repris au rapport : plans de travail/RAPPORT-2026-12-22-releve-par-cible.md).
 * Requête : pendant le trimestre, l'élève ne reçoit aucune note chiffrée ; son repère est un relevé qui dit où il en est
 * pour chaque cible.
 *
 * CE QUE LE RELEVÉ CONTIENT, pour chaque cible : son numéro et son nom ; le niveau retenu à ce jour, ou « Pas encore
 * évaluée », ou « À confirmer » ; les occasions passées (quoi, date, niveau) ; les occasions à venir ; un commentaire
 * facultatif. Deux cibles jumelées (trimestre et finale, `NoteCibles` règle 18) tiennent sur UNE ligne, avec leurs deux
 * niveaux : l'élève voit les cibles du plan de cours, pas leur dédoublement dans l'application.
 *
 * CE QU'IL NE CONTIENT JAMAIS : une note, un pourcentage, un poids, une valeur, une donnée d'un·e autre élève ou du
 * groupe. Ce module ne lit donc ni `calculerNote`, ni la valeur ponctuelle d'un niveau, ni le poids d'une cible ; il ne
 * reçoit que les lignes d'UN·E élève (`NoteCibles.retenirParCible`). La sentinelle du banc le vérifie sur le texte rendu.
 *
 * IL S'ADRESSE À L'ÉLÈVE : phrases au « tu », sans vocabulaire de l'application. Mots PROPOSÉS, sauf la phrase d'exemple
 * du « deuxième meilleur niveau », qui est de Grégoire (22 déc., 12 h 53) : elle est écrite ici avec les codes de
 * l'échelle de la pratique (les deux niveaux du milieu), ce qui rend sa phrase mot pour mot avec l'échelle 0-IDME.
 *
 * TROIS PARTIES : le MODÈLE (`construire`, pure) ; ses deux rendeurs, qui lisent le même modèle (`versHTML` pour
 * l'aperçu, `versPDF` pour le document remis) ; les deux gestes (`ouvrir` au profil, `ouvrirGroupe` au tableau).
 * LECTURE SEULE : rien n'est écrit. Le commentaire s'écrit au moment de produire le relevé et part avec le PDF ; il
 * n'est pas gardé. Les rétroactions déjà inscrites n'y vont pas : elles n'ont pas forcément été écrites pour l'élève.
 */
(function () {
    'use strict';

    /* ------------------------------------------------------------------ Les mots (ceux que lit l'élève : validés par Grégoire, 22 déc. 2026, 15 h 11, Toronto ; TEXTES-2026-12-22-releve-par-cible.md) */
    const MOTS = Object.freeze({
        // Ce que l'élève lit
        titre: 'Relevé de tes cibles',
        pour: (nom, date) => `${nom} · ${date}`,
        intro: 'Voici où tu en es pour chaque cible du cours. Ce relevé ne donne pas de note : il dit le niveau que je retiens pour chaque cible à ce jour.',
        niveauRetenu: 'Niveau retenu',
        pasEncore: 'Pas encore évaluée',
        aucunNiveau: 'aucun pour l’instant (cible pas encore évaluée)',   // après « Niveau retenu : »
        aConfirmer: (niveau) => `À confirmer. Tu as un seul résultat (${niveau}) : il m’en faut un deuxième pour retenir un niveau.`,
        confirme: 'Tu as un seul résultat pour cette cible : j’ai décidé de le retenir.',
        trimestre: 'Pendant le trimestre',
        finale: 'À l’évaluation finale',
        finaleRemplace: 'Ton niveau à l’évaluation finale est plus haut : c’est lui que je retiens.',
        regleMeilleur: 'Je retiens ton meilleur niveau.',
        regleRecent: 'Je retiens ton niveau le plus récent.',
        regleDeuxieme: 'Je retiens le plus haut niveau que tu as atteint ou dépassé au moins deux fois.',
        // La phrase de Grégoire (22 déc. 2026, 12 h 53), avec les codes de l'échelle : « Par exemple, si tu obtiens D, puis M,
        // je retiens D. Si tu obtiens M une deuxième fois, je retiens M. »
        exempleDeuxieme: (bas, haut) => `Par exemple, si tu obtiens ${bas}, puis ${haut}, je retiens ${bas}. Si tu obtiens ${haut} une deuxième fois, je retiens ${haut}.`,
        regleJumelles: 'Si ton niveau à l’évaluation finale est plus haut que celui du trimestre, il le remplace. L’inverse n’arrive jamais.',
        passees: 'Occasions passées',
        aucunePassee: 'Aucune pour l’instant.',
        aVenir: 'Occasions à venir',
        aucuneAVenir: 'Aucune n’est prévue pour l’instant.',
        dateAVenir: 'date à venir',
        observation: 'Observation en classe',
        conversation: 'Conversation',
        productionSansTitre: 'Production',
        partieFinale: 'évaluation finale',
        commentaire: 'Commentaire',
        motGeneral: 'Un mot de ton enseignant·e',
        aucuneCible: 'Ce cours n’a pas encore de cible.',
        // Ce que l'enseignant·e lit (jamais dans le PDF)
        gesteEleve: 'Relevé de l’élève',
        gesteGroupe: 'Relevés du groupe',
        fenetreEleve: (nom) => `Relevé de ${nom}`,
        fenetreAide: 'Voici ce que l’élève lira. Le relevé ne contient ni note, ni pourcentage, ni donnée du groupe.',
        champGeneral: 'Un mot pour l’élève (facultatif)',
        champCible: (nom) => `Commentaire sur « ${nom} » (facultatif)`,
        commentairesAide: 'Tes commentaires partent avec le PDF : ils ne sont pas gardés dans Luciole.',
        telecharger: 'Télécharger le PDF',
        fermer: 'Fermer',
        sansCible: (titres) => `${titres.length > 1 ? 'Ces productions ne visent' : 'Cette production ne vise'} aucune cible : `
            + `${titres.length > 1 ? 'elles n’apparaissent' : 'elle n’apparaît'} dans aucun relevé (${titres.join(', ')}). `
            + 'Coche les cibles visées dans la fiche de la production.',
        fenetreGroupe: 'Relevés du groupe',
        groupeAide: (n) => `Un PDF par élève (${n}), réunis dans un fichier .zip. Chaque relevé ne contient que les données de son élève.`,
        groupeCommentaires: 'Pour écrire un commentaire propre à un·e élève, ouvre son relevé depuis son profil.',
        champGeneralGroupe: 'Un mot pour tout le groupe (facultatif)',
        telechargerGroupe: 'Télécharger les relevés (.zip)',
        aucunEleve: 'Ce groupe n’a aucun·e élève.',
        enCours: 'Préparation des relevés…',
        pret: (n) => `${n} ${n > 1 ? 'relevés téléchargés' : 'relevé téléchargé'}.`,
        indisponible: 'Le relevé ne peut pas être produit : la pratique de ce groupe n’est pas « Par standards », ou ses cibles sont introuvables.',
        avisAnonyme: 'Le mode anonymisé est actif : les PDF porteront les noms d’emprunt, pas les vrais noms.',
        pdfIndisponible: 'Le PDF ne peut pas être produit sur cet appareil pour l’instant. Recharge la page et réessaie.'
    });

    const ETATS = Object.freeze({ RETENU: 'retenu', PAS_ENCORE: 'pas-encore', A_CONFIRMER: 'a-confirmer' });

    const esc = (t) => ((typeof window.echapperHtml === 'function') ? window.echapperHtml(t == null ? '' : String(t)) : String(t == null ? '' : t)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'));
    const norme = (code) => ((code === undefined || code === null) ? '' : String(code).trim().toUpperCase());

    /* ================================================================== LE MODÈLE (pur) */

    /** Un niveau tel que l'élève le lit : son code et son nom (« D · En développement »), ou le code seul. */
    function nomDuNiveau(niveau, code) {
        const c = niveau ? String(niveau.code) : String(code == null ? '' : code);
        const nom = niveau ? String(niveau.nom || '').trim() : '';
        return (nom && nom !== c) ? `${c} · ${nom}` : c;
    }

    /** Le nom d'une cible au relevé : son numéro d'ordre devant, sauf si l'étiquette porte déjà un numéro. */
    function nomDeLaCible(etiquette, numero) {
        const texte = String(etiquette || '').trim();
        return /^(cible\s*)?\d/i.test(texte) ? texte : `${numero}. ${texte}`;
    }

    /** Les deux codes de l'exemple du « deuxième meilleur niveau » : les deux niveaux du milieu, hors « sans donnée ». */
    function codesDeLExemple(echelle, codeSansDonnee) {
        const NC = window.NoteCibles;
        const ordre = NC ? NC.ordreDeLEchelle(echelle) : { ok: false };
        if (!ordre.ok) return null;
        const codes = Array.from(ordre.parCode.entries()).filter(([code]) => code !== norme(codeSansDonnee))
            .sort((a, b) => a[1].rang - b[1].rang).map(([, v]) => String(v.niveau.code));
        if (codes.length < 2) return null;
        const i = Math.floor((codes.length - 1) / 2);
        return { bas: codes[i], haut: codes[i + 1] };
    }

    /** Ce qu'une ligne du moteur dit à l'élève : un niveau retenu, « à confirmer » et son seul résultat, ou rien encore. */
    function _etatDe(p, ligne, ordre) {
        if (p && p.aConfirmer && p.provisoire) return { etat: ETATS.A_CONFIRMER, niveau: nomDuNiveau(p.provisoireNiveau, p.provisoire.niveau), confirme: false };
        if (p && p.retenu) return { etat: ETATS.RETENU, niveau: nomDuNiveau(p.niveau, p.retenu.niveau), confirme: !!p.confirme };
        // Sous « le deuxième meilleur », le moteur ne retient rien d'une cible qui n'a que le niveau « sans donnée » inscrit.
        // Le relevé, lui, dit ce niveau, comme sous les autres règles : il le liste déjà aux occasions passées.
        const inscrit = _niveauInscritSeul(ligne, ordre);
        if (inscrit) return { etat: ETATS.RETENU, niveau: inscrit, confirme: false };
        return { etat: ETATS.PAS_ENCORE, niveau: null, confirme: false };
    }

    /** Le nom du niveau le plus récemment inscrit d'une ligne que le moteur laisse sans niveau retenu ; sinon `null`. */
    function _niveauInscritSeul(ligne, ordre) {
        if (!ligne) return null;
        const lues = _passeesDe(ligne, ordre, new Map(), '');
        if (!lues.length) return null;
        return lues.slice().sort((a, b) => (a.date + a.horodatage < b.date + b.horodatage ? 1 : -1))[0].niveau;
    }

    /** Les phrases qui disent la règle d'une cible à l'élève. */
    function _phrasesDeLaRegle(ligne, exemple, jumelee) {
        const phrases = [];
        if (ligne.regle === 'deuxieme') {
            phrases.push(MOTS.regleDeuxieme);
            if (exemple) phrases.push(MOTS.exempleDeuxieme(exemple.bas, exemple.haut));
        } else phrases.push(ligne.regle === 'recent' ? MOTS.regleRecent : MOTS.regleMeilleur);
        if (jumelee) phrases.push(MOTS.regleJumelles);
        return phrases;
    }

    /** Les occasions passées d'une ligne du moteur : ses inscriptions non annulées qui portent un niveau de l'échelle. */
    function _passeesDe(ligne, ordre, titres, partie) {
        return (Array.isArray(ligne.historique) ? ligne.historique : []).filter(h => h && h.inscription && !h.annulation).map(h => h.inscription)
            .map(i => ({ i, n: (ordre && ordre.ok && norme(i.niveau)) ? ordre.parCode.get(norme(i.niveau)) : null })).filter(x => !!x.n)
            .map(x => ({ quoi: _quoi(x.i, titres), date: String(x.i.date || ''), horodatage: String(x.i.horodatage || ''),
                niveau: nomDuNiveau(x.n.niveau, x.i.niveau), partie: partie || '', productionId: x.i.productionId || null }));
    }

    function _quoi(inscription, titres) {
        if (inscription.productionId) return titres.get(String(inscription.productionId)) || MOTS.productionSansTitre;
        return inscription.origine === 'conversation' ? MOTS.conversation : MOTS.observation;
    }

    /**
     * Les occasions à venir d'une cible : les productions où elle est cochée, dont l'échéance n'est pas passée, et pour
     * lesquelles aucun niveau n'est inscrit à cet·te élève. Sans date : « date à venir ».
     */
    function _aVenirDe(cibleIds, productions, dejaFaites, aujourdHui, partieDe) {
        return productions.filter(p => p.cibles.some(id => cibleIds.indexOf(id) !== -1))
            .filter(p => !p.cibles.some(id => cibleIds.indexOf(id) !== -1 && dejaFaites.has(id + '|' + p.id)))
            .filter(p => !p.date || p.date >= aujourdHui)
            .map(p => ({ quoi: p.titre || MOTS.productionSansTitre, date: p.date || '', partie: partieDe(p) }));
    }

    const _parDate = (a, b) => String(a.date).localeCompare(String(b.date)) || String(a.horodatage || '').localeCompare(String(b.horodatage || ''));
    const _aVenirParDate = (a, b) => (a.date ? 0 : 1) - (b.date ? 0 : 1) || String(a.date).localeCompare(String(b.date)) || a.quoi.localeCompare(b.quoi, 'fr');

    /**
     * LE RELEVÉ D'UN·E ÉLÈVE. Pure : ne lit aucun stockage.
     * @param {Object} p
     * @param {{prenom?:string, nom?:string}} p.etudiant
     * @param {{ordre:Object, lignes:Array}} p.retenue - `NoteCibles.retenirParCible` pour CET·TE élève
     * @param {Object} p.echelle - l'échelle de la pratique
     * @param {string} p.codeSansDonnee
     * @param {Array<{id, titre, date:(string|null), cibles:Array<string>}>} p.productions - celles du groupe
     * @param {string} p.aujourdHui - 'AAAA-MM-JJ'
     * @param {{general?:string, parCible?:Object}} [p.commentaires]
     * @returns {{eleve:string, date:string, general:string, lignes:Array, sansCible:Array<string>}}
     */
    function construire(p) {
        const q = p || {};
        const retenue = q.retenue || { ordre: { ok: false }, lignes: [] };
        const lignes = Array.isArray(retenue.lignes) ? retenue.lignes : [];
        const productions = (Array.isArray(q.productions) ? q.productions : []).filter(x => x && x.id)
            .map(x => ({ id: String(x.id), titre: String(x.titre || '').trim(), date: x.date ? String(x.date) : '', cibles: (Array.isArray(x.cibles) ? x.cibles : []).map(String) }));
        const titres = new Map(productions.map(x => [x.id, x.titre]));
        const aujourdHui = String(q.aujourdHui || '');
        const commentaires = q.commentaires || {};
        const exemple = codesDeLExemple(q.echelle, q.codeSansDonnee);
        const parId = new Map(lignes.map(l => [l.cible.id, l]));
        const etudiant = q.etudiant || {};
        const affichees = lignes.filter(l => !(l.jumelle && l.jumelle.role === 'finale'));
        return {
            eleve: `${etudiant.prenom || ''} ${etudiant.nom || ''}`.trim(),
            date: aujourdHui,
            general: String(commentaires.general || '').trim(),
            lignes: affichees.map((l, k) => _ligneDuReleve(l, k + 1, { parId, ordre: retenue.ordre, titres, productions, aujourdHui, exemple,
                commentaire: String((commentaires.parCible || {})[l.cible.id] || '').trim() })),
            // Pour l'enseignant·e seulement (l'aperçu) : les productions du groupe où aucune cible n'est cochée.
            sansCible: productions.filter(x => !x.cibles.some(id => parId.has(id))).map(x => x.titre || MOTS.productionSansTitre)
        };
    }

    /** Une ligne du relevé : une cible, ou deux cibles jumelées réunies (la cible du trimestre porte la ligne). */
    function _ligneDuReleve(l, numero, c) {
        const finale = (l.jumelle && l.jumelle.role === 'trimestre') ? (c.parId.get(l.jumelle.cibleId) || null) : null;
        const ids = [l.cible.id].concat(finale ? [finale.cible.id] : []);
        const passees = _passeesDe(l, c.ordre, c.titres, '').concat(finale ? _passeesDe(finale, c.ordre, c.titres, MOTS.partieFinale) : []).sort(_parDate);
        const dejaFaites = new Set();
        [l].concat(finale ? [finale] : []).forEach(x => _passeesDe(x, c.ordre, c.titres, '').forEach(o => { if (o.productionId) dejaFaites.add(x.cible.id + '|' + o.productionId); }));
        const partieDe = (prod) => ((finale && prod.cibles.indexOf(finale.cible.id) !== -1 && prod.cibles.indexOf(l.cible.id) === -1) ? MOTS.partieFinale : '');
        const base = {
            id: l.cible.id,
            numero,
            nom: nomDeLaCible(l.cible.etiquette, numero),
            enonce: String(l.cible.enonce || ''),
            regle: _phrasesDeLaRegle(l, c.exemple, !!finale),
            passees: passees.map(o => ({ quoi: o.quoi, date: o.date, niveau: o.niveau, partie: o.partie })),
            aVenir: _aVenirDe(ids, c.productions, dejaFaites, c.aujourdHui, partieDe).sort(_aVenirParDate),
            commentaire: c.commentaire
        };
        if (!finale) return Object.assign(base, { jumelee: false }, _etatDe(l, l, c.ordre));
        // Jumelées : le niveau que le trimestre retenait SEUL (`propre`) et celui de la finale ; et si la finale remplace.
        const seul = Object.assign({}, l.propre || {}, { provisoire: l.provisoire, provisoireNiveau: l.provisoireNiveau });
        return Object.assign(base, { jumelee: true, trimestre: _etatDe(seul, l, c.ordre), finale: _etatDe(finale, finale, c.ordre), finaleRemplace: l.remplaceParFinale === true });
    }

    /* ================================================================== LE TEXTE D'UNE LIGNE (lu par les deux rendeurs) */

    function _dateLisible(iso) {
        if (!iso) return '';
        if (window.TableauCibles && typeof window.TableauCibles.dateLisible === 'function') return window.TableauCibles.dateLisible(iso);
        return String(iso);
    }

    /** La phrase du niveau d'une partie : « D · En développement », « Pas encore évaluée », ou « À confirmer… ». */
    function _phraseDeLEtat(e) {
        if (e.etat === ETATS.RETENU) return e.niveau;
        if (e.etat === ETATS.A_CONFIRMER) return MOTS.aConfirmer(e.niveau);
        return MOTS.pasEncore;
    }

    /**
     * Ce qu'une ligne dit, en textes simples : le même contenu pour l'aperçu et pour le PDF.
     * @returns {{titre:string, enonce:string, niveaux:Array<{libelle:string, texte:string}>, notes:Array<string>, regle:Array<string>,
     *            passees:Array<string>, aVenir:Array<string>, commentaire:string}}
     */
    function texteDeLaLigne(ligne) {
        const occasion = (o) => `${o.quoi}${o.partie ? ` (${o.partie})` : ''}`;
        const niveaux = ligne.jumelee
            ? [{ libelle: MOTS.trimestre, texte: _phraseDeLEtat(ligne.trimestre) }, { libelle: MOTS.finale, texte: _phraseDeLEtat(ligne.finale) }]
            : [{ libelle: MOTS.niveauRetenu, texte: ligne.etat === ETATS.PAS_ENCORE ? MOTS.aucunNiveau : _phraseDeLEtat(ligne) }];
        const notes = [];
        if (ligne.jumelee && ligne.finaleRemplace) notes.push(MOTS.finaleRemplace);
        if ((ligne.jumelee ? ligne.trimestre : ligne).confirme) notes.push(MOTS.confirme);
        return {
            titre: ligne.nom,
            enonce: ligne.enonce,
            niveaux,
            notes,
            regle: ligne.regle,
            passees: ligne.passees.map(o => `${occasion(o)}, ${_dateLisible(o.date)} : ${o.niveau}`),
            aVenir: ligne.aVenir.map(o => `${occasion(o)}, ${o.date ? _dateLisible(o.date) : MOTS.dateAVenir}`),
            commentaire: ligne.commentaire
        };
    }

    /* ================================================================== L'APERÇU (HTML) */

    /**
     * Le relevé en HTML : ce que le PDF dira, dans le même ordre. `options.champs` (la fenêtre de l'enseignant·e) : sous
     * chaque cible, la zone de son commentaire, à la place du commentaire écrit.
     */
    function versHTML(releve, options) {
        const champs = !!(options && options.champs);
        const liste = (titre, items, vide) => `<p class="rc-sous-titre">${esc(titre)}</p>`
            + (items.length ? `<ul class="rc-liste">${items.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : `<p class="rc-vide">${esc(vide)}</p>`);
        const blocs = releve.lignes.map(ligne => {
            const t = texteDeLaLigne(ligne);
            const commentaire = champs
                ? `<label class="rc-champ"><span class="rc-champ-nom">${esc(MOTS.champCible(ligne.nom))}</span>`
                    + `<textarea class="controle-form rc-commentaire" rows="2" data-cible="${esc(ligne.id)}">${esc(t.commentaire)}</textarea></label>`
                : (t.commentaire ? `<p class="rc-commentaire-lu"><strong>${esc(MOTS.commentaire)} :</strong> ${esc(t.commentaire)}</p>` : '');
            return `<section class="rc-cible" data-cible="${esc(ligne.id)}">
                <h4 class="rc-cible-titre">${esc(t.titre)}</h4>
                ${t.enonce ? `<p class="rc-enonce">${esc(t.enonce)}</p>` : ''}
                ${t.niveaux.map(n => `<p class="rc-niveau"><strong>${esc(n.libelle)} :</strong> ${esc(n.texte)}</p>`).join('')}
                ${t.notes.map(n => `<p class="rc-note">${esc(n)}</p>`).join('')}
                <p class="rc-regle">${esc(t.regle.join(' '))}</p>
                ${liste(MOTS.passees, t.passees, MOTS.aucunePassee)}
                ${liste(MOTS.aVenir, t.aVenir, MOTS.aucuneAVenir)}
                ${commentaire}
            </section>`;
        }).join('');
        const general = (!champs && releve.general) ? `<p class="rc-general"><strong>${esc(MOTS.motGeneral)} :</strong> ${esc(releve.general)}</p>` : '';
        return `<div class="rc-releve">
            <h3 class="rc-titre">${esc(MOTS.titre)}</h3>
            <p class="rc-pour">${esc(MOTS.pour(releve.eleve, _dateLisible(releve.date)))}</p>
            <p class="rc-intro">${esc(MOTS.intro)}</p>${general}
            ${releve.lignes.length ? blocs : `<p class="rc-vide">${esc(MOTS.aucuneCible)}</p>`}
        </div>`;
    }

    /* ================================================================== LE PDF */

    /**
     * Le relevé en PDF, par l'outil des consignes (js/export-pdf.js, par `window.ExportPDF` : `creerDocument`,
     * `ajouterEntete`, `finaliser`). Le pied de page porte le nom de l'enseignant·e ; la licence, qui est une option, reste éteinte :
     * ce document est celui d'un·e élève, pas un matériel partagé.
     * @param {Object} releve - `construire(...)`
     * @param {{doc?:Object}} [options] - `doc` : un document déjà créé (les bancs)
     * @returns {Object} le document jsPDF
     */
    function versPDF(releve, options) {
        const E = window.ExportPDF;
        const C = E.config;
        const doc = (options && options.doc) || E.creerDocument();
        const largeur = doc.internal.pageSize.getWidth() - C.marges.gauche - C.marges.droite;
        const bas = doc.internal.pageSize.getHeight() - C.marges.bas - 8;
        let y = E.ajouterEntete(doc, MOTS.titre);
        const INTERLIGNE = 0.42;   // mm par point de corps
        const styles = {
            titre: { taille: 12, gras: true, couleur: C.couleurs.titreSection, apres: 1.5 },
            fort: { taille: 10, gras: true, couleur: C.couleurs.textePrincipal, apres: 1 },
            texte: { taille: 10, gras: false, couleur: C.couleurs.textePrincipal, apres: 1 },
            petit: { taille: 9, gras: false, couleur: C.couleurs.texteSecondaire, apres: 1 }
        };
        /** Les lignes d'un paragraphe, coupées à la largeur ; `prefixe` en gras devant (« Niveau retenu : »). */
        const preparer = (texte, style, retrait) => {
            doc.setFontSize(style.taille);
            doc.setFont('helvetica', style.gras ? 'bold' : 'normal');
            return { lignes: doc.splitTextToSize(String(texte), largeur - (retrait || 0)), style, retrait: retrait || 0 };
        };
        const hauteur = (bloc) => bloc.lignes.length * bloc.style.taille * INTERLIGNE + bloc.style.apres;
        const ecrire = (bloc) => {
            doc.setFontSize(bloc.style.taille);
            doc.setFont('helvetica', bloc.style.gras ? 'bold' : 'normal');
            doc.setTextColor(...bloc.style.couleur);
            bloc.lignes.forEach(ligne => {
                if (y > bas) { doc.addPage(); y = C.marges.haut + 6; }
                doc.text(ligne, C.marges.gauche + bloc.retrait, y);
                y += bloc.style.taille * INTERLIGNE;
            });
            y += bloc.style.apres;
        };
        /** Écrit des blocs ; `ensemble` : s'ils tiennent sur une page mais pas dans ce qui reste, ils commencent la suivante. */
        const poser = (blocs, ensemble) => {
            const total = blocs.reduce((s, b) => s + hauteur(b), 0);
            if (ensemble && y + total > bas && total < bas - C.marges.haut) { doc.addPage(); y = C.marges.haut + 6; }
            blocs.forEach(ecrire);
        };

        poser([preparer(MOTS.pour(releve.eleve, _dateLisible(releve.date)), styles.fort), preparer(MOTS.intro, styles.texte)]);
        if (releve.general) poser([preparer(`${MOTS.motGeneral} : ${releve.general}`, styles.texte)]);
        y += 2;
        if (!releve.lignes.length) poser([preparer(MOTS.aucuneCible, styles.texte)]);
        releve.lignes.forEach(ligne => {
            const t = texteDeLaLigne(ligne);
            const blocs = [preparer(t.titre, styles.titre)];
            if (t.enonce) blocs.push(preparer(t.enonce, styles.petit));
            t.niveaux.forEach(n => blocs.push(preparer(`${n.libelle} : ${n.texte}`, styles.fort)));
            t.notes.forEach(n => blocs.push(preparer(n, styles.texte)));
            blocs.push(preparer(t.regle.join(' '), styles.petit));
            blocs.push(preparer(MOTS.passees, styles.fort));
            (t.passees.length ? t.passees : [MOTS.aucunePassee]).forEach(x => blocs.push(preparer((t.passees.length ? '• ' : '') + x, t.passees.length ? styles.texte : styles.petit, 3)));
            blocs.push(preparer(MOTS.aVenir, styles.fort));
            (t.aVenir.length ? t.aVenir : [MOTS.aucuneAVenir]).forEach(x => blocs.push(preparer((t.aVenir.length ? '• ' : '') + x, t.aVenir.length ? styles.texte : styles.petit, 3)));
            if (t.commentaire) blocs.push(preparer(`${MOTS.commentaire} : ${t.commentaire}`, styles.texte));
            poser(blocs, true);
            // Un filet entre deux cibles.
            doc.setDrawColor(...C.couleurs.bordure);
            doc.setLineWidth(0.2);
            if (y < bas) doc.line(C.marges.gauche, y, C.marges.gauche + largeur, y);
            y += 5;
        });
        E.finaliser(doc, { inclureEnseignant: true, enseignant: E.nomEnseignant(), inclureLicence: false });
        return doc;
    }

    /* ================================================================== LIRE (le stockage, en lecture seule) */

    function _aujourdHui() {
        const IC = window.InscriptionsCibles;
        return IC ? IC.dateDuJour(new Date()) : new Date().toISOString().slice(0, 10);
    }

    /** Les productions du groupe-cours actif, hors diagnostiques, avec leur échéance pour ce groupe et leurs cibles cochées. */
    function _productionsDuGroupe() {
        const gcId = (typeof db !== 'undefined' ? (db.getSync('groupeCoursActif', null) || {}) : {}).id || null;   // eslint-disable-line no-undef
        const toutes = (typeof obtenirDonneesSelonMode === 'function') ? (obtenirDonneesSelonMode('productions') || []) : [];   // eslint-disable-line no-undef
        const echeance = (prod) => ((typeof obtenirEcheanceEffective === 'function') ? obtenirEcheanceEffective(prod, gcId) : { date: prod.dateEcheance || null, assignee: true });   // eslint-disable-line no-undef
        const duGroupe = toutes.filter(x => x && x.id && echeance(x).assignee && x.type !== 'portfolio');
        const sansDiagnostiques = window.ProductionDiagnostique ? window.ProductionDiagnostique.filtrerProductions(duGroupe) : duGroupe;
        return sansDiagnostiques.map(x => ({ id: x.id, titre: x.titre || x.nom || '', date: echeance(x).date || null,
            cibles: Array.isArray(x.ciblesRenseignees) ? x.ciblesRenseignees.map(String) : [] }));
    }

    /** Le contexte du tableau des cibles pour le groupe-cours actif, ou null (la pratique n'est pas « Par standards »). */
    function _contexte() {
        const d = (typeof window.designerPratiqueActive === 'function') ? window.designerPratiqueActive() : null;
        const conf = d && d.etat === 'ok' && d.donnees ? (d.donnees.configuration || {}) : null;
        if (!conf || conf.type !== 'cibles' || !window.TableauCibles || !window.NoteCibles) return null;
        const etudiants = (typeof obtenirDonneesSelonMode === 'function') ? (obtenirDonneesSelonMode('groupeEtudiants') || []) : [];   // eslint-disable-line no-undef
        const ctx = window.TableauCibles.completerContexte({ etat: 'cibles', donnees: d.donnees, pratiqueId: d.id, pratiqueNom: d.donnees.nom || '', etudiants });
        return ctx.ensemble ? ctx : null;
    }

    /** Le relevé d'un·e élève du groupe-cours actif, lu dans le trimestre ; ou null. */
    function lire(da, commentaires, pieces) {
        const ctx = (pieces && pieces.ctx) || _contexte();
        if (!ctx) return null;
        const etudiant = (ctx.etudiants || []).find(e => e && String(e.da) === String(da)) || { da };
        return construire({ etudiant, retenue: window.TableauCibles.eleveDuContexte(ctx, da).retenue, echelle: ctx.echelle,
            codeSansDonnee: ctx.codeSansDonnee, productions: (pieces && pieces.productions) || _productionsDuGroupe(),
            aujourdHui: _aujourdHui(), commentaires });
    }

    /* ================================================================== LES GESTES */

    let _ouverte = null;   // { overlay, da }

    function _fermer() {
        if (!_ouverte) return;
        document.removeEventListener('keydown', _surTouche, true);
        _ouverte.overlay.remove();
        const retour = _ouverte.retour;
        _ouverte = null;
        if (retour && typeof retour.focus === 'function' && document.contains(retour)) retour.focus();
    }

    function _surTouche(e) {
        if (e.key === 'Escape' && _ouverte) { e.stopPropagation(); _fermer(); }
    }

    function _ouvrirFenetre(html, etat) {
        _fermer();
        window.MesureUsage?.fenetreOuverte('releve-par-cible');
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay actif rc-overlay';
        overlay.setAttribute('role', 'presentation');
        // security-ok : tout texte des données et de l'enseignant·e est échappé par `esc` (echapperHtml) dans les gabarits.
        overlay.innerHTML = `<div class="modal-contenu rc-fenetre" role="dialog" aria-modal="true" aria-labelledby="rc-fenetre-titre">${html}</div>`;
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) { _fermer(); return; }
            const geste = e.target.closest('[data-rc]');
            if (!geste) return;
            if (geste.dataset.rc === 'fermer') _fermer();
            else if (geste.dataset.rc === 'telecharger') _telechargerUn(overlay);
            else if (geste.dataset.rc === 'telecharger-groupe') _telechargerGroupe(overlay);
            // Le bilan d'une page (#333, 23 déc. 2026) ouvre la même fenêtre avec ses propres gestes (`etat.gestes`).
            else if (_ouverte && _ouverte.gestes && typeof _ouverte.gestes[geste.dataset.rc] === 'function') _ouverte.gestes[geste.dataset.rc](overlay);
        });
        document.body.appendChild(overlay);
        document.addEventListener('keydown', _surTouche, true);
        _ouverte = Object.assign({ overlay, retour: document.activeElement }, etat);
        const premier = overlay.querySelector('textarea, select, button');
        if (premier) premier.focus();
        return overlay;
    }

    function _dire(overlay, texte) {
        const zone = overlay.querySelector('.rc-annonce');
        if (zone) zone.textContent = texte || '';
    }

    function _avisSansCibleHTML(releve) {
        return releve.sansCible.length ? `<p class="tn-avis rc-avis" role="status">${esc(MOTS.sansCible(releve.sansCible))}</p>` : '';
    }

    function _nomDeFichier(texte) {
        return String(texte || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'eleve';
    }

    function _nomDuPDF(releve) {
        return `releve-cibles-${_nomDeFichier(releve.eleve)}-${releve.date}.pdf`;
    }

    function _pdfDisponible() {
        return !!(window.jspdf && window.jspdf.jsPDF && window.ExportPDF && typeof window.ExportPDF.creerDocument === 'function');
    }

    /** « Relevé de l'élève » (le profil) : l'aperçu de ce que l'élève lira, les commentaires, puis le PDF. */
    function ouvrir(da) {
        const releve = lire(da);
        if (!releve) { if (window.notifications) window.notifications.erreur(MOTS.gesteEleve, MOTS.indisponible); return null; }
        return _ouvrirFenetre(`
            <h3 id="rc-fenetre-titre" class="rc-fenetre-titre">${esc(MOTS.fenetreEleve(releve.eleve))}</h3>
            <p class="tc-aide">${esc(MOTS.fenetreAide)}</p>
            ${_avisAnonymeHTML()}${_avisSansCibleHTML(releve)}
            <label class="rc-champ"><span class="rc-champ-nom">${esc(MOTS.champGeneral)}</span>
                <textarea class="controle-form rc-general-champ" rows="2"></textarea></label>
            <p class="tc-aide">${esc(MOTS.commentairesAide)}</p>
            <div class="rc-apercu">${versHTML(releve, { champs: true })}</div>
            <p class="rc-annonce" role="status" aria-live="polite"></p>
            <div class="rc-gestes"><button type="button" class="btn btn-secondaire" data-rc="fermer">${esc(MOTS.fermer)}</button>
                <button type="button" class="btn btn-principal" data-rc="telecharger">${esc(MOTS.telecharger)}</button></div>`, { da: String(da) });
    }

    /** L'avis du mode anonymisé, pour l'enseignant·e seulement : le relevé et son fichier portent alors les noms d'emprunt. */
    function _avisAnonymeHTML() {
        const actif = typeof estModeAnonymisation === 'function' && estModeAnonymisation();
        return actif ? `<p class="tc-aide rc-avis-anonyme">${esc(MOTS.avisAnonyme)}</p>` : '';
    }

    function _commentairesDeLaFenetre(overlay) {
        const parCible = {};
        overlay.querySelectorAll('.rc-commentaire').forEach(z => { if (z.value.trim()) parCible[z.dataset.cible] = z.value; });
        const general = overlay.querySelector('.rc-general-champ');
        return { general: general ? general.value : '', parCible };
    }

    function _telechargerUn(overlay) {
        if (!_ouverte || !_pdfDisponible()) { _dire(overlay, MOTS.pdfIndisponible); return; }
        const releve = lire(_ouverte.da, _commentairesDeLaFenetre(overlay));
        if (!releve) { _dire(overlay, MOTS.indisponible); return; }
        versPDF(releve).save(_nomDuPDF(releve));
        _dire(overlay, MOTS.pret(1));
    }

    /** « Relevés du groupe » (le tableau) : un PDF par élève, réunis dans un .zip, pour ne jamais mêler deux élèves. */
    function ouvrirGroupe() {
        const ctx = _contexte();
        if (!ctx) { if (window.notifications) window.notifications.erreur(MOTS.gesteGroupe, MOTS.indisponible); return null; }
        const n = (ctx.etudiants || []).length;
        const temoin = n ? lire(ctx.etudiants[0].da, null, { ctx }) : { sansCible: [] };
        return _ouvrirFenetre(`
            <h3 id="rc-fenetre-titre" class="rc-fenetre-titre">${esc(MOTS.fenetreGroupe)}</h3>
            <p class="tc-aide">${esc(n ? MOTS.groupeAide(n) : MOTS.aucunEleve)}</p>
            ${_avisAnonymeHTML()}${_avisSansCibleHTML(temoin)}
            <label class="rc-champ"><span class="rc-champ-nom">${esc(MOTS.champGeneralGroupe)}</span>
                <textarea class="controle-form rc-general-champ" rows="2"></textarea></label>
            <p class="tc-aide">${esc(MOTS.commentairesAide)} ${esc(MOTS.groupeCommentaires)}</p>
            <p class="rc-annonce" role="status" aria-live="polite"></p>
            <div class="rc-gestes"><button type="button" class="btn btn-secondaire" data-rc="fermer">${esc(MOTS.fermer)}</button>
                ${n ? `<button type="button" class="btn btn-principal" data-rc="telecharger-groupe">${esc(MOTS.telechargerGroupe)}</button>` : ''}</div>`, { groupe: true });
    }

    /** Les relevés de tout le groupe : `[{ nom, releve }]`, un par élève, dans l'ordre de la liste. */
    function relevesDuGroupe(commentaires) {
        const ctx = _contexte();
        if (!ctx) return [];
        const productions = _productionsDuGroupe();
        const vus = new Map();
        return (ctx.etudiants || []).map(e => {
            const releve = lire(e.da, commentaires, { ctx, productions });
            // Deux élèves du même nom : le fichier du second porte un rang, jamais le DA.
            const base = _nomDuPDF(releve);
            const rang = (vus.get(base) || 0) + 1;
            vus.set(base, rang);
            return { nom: rang > 1 ? base.replace(/\.pdf$/, `-${rang}.pdf`) : base, releve };
        });
    }

    async function _telechargerGroupe(overlay) {
        if (!_pdfDisponible() || typeof window.JSZip !== 'function') { _dire(overlay, MOTS.pdfIndisponible); return; }
        const releves = relevesDuGroupe(_commentairesDeLaFenetre(overlay));
        if (!releves.length) { _dire(overlay, MOTS.indisponible); return; }
        _dire(overlay, MOTS.enCours);
        const zip = new window.JSZip();
        releves.forEach(r => zip.file(r.nom, versPDF(r.releve).output('arraybuffer')));
        const blob = await zip.generateAsync({ type: 'blob' });
        // Par le téléchargement commun : il garde l'URL le temps que Safari lise le fichier (js/fichier-sortant.js).
        if (!window.FichierSortant || typeof window.FichierSortant.telecharger !== 'function') { _dire(overlay, MOTS.pdfIndisponible); return; }
        window.FichierSortant.telecharger(blob, `releves-cibles-${_aujourdHui()}.zip`);
        _dire(overlay, MOTS.pret(releves.length));
    }

    window.ReleveCibles = { MOTS, ETATS, nomDuNiveau, nomDeLaCible, codesDeLExemple, construire, texteDeLaLigne, versHTML, versPDF,
        lire, relevesDuGroupe, ouvrir, ouvrirGroupe, fermer: _fermer,
        // #333 (23 déc. 2026) : le bilan d'une page passe par le même chemin (fenêtre, avis du mode anonymisé, nom de fichier).
        ouvrirFenetre: _ouvrirFenetre, dire: _dire, avisAnonymeHTML: _avisAnonymeHTML, nomDeFichier: _nomDeFichier, pdfDisponible: _pdfDisponible };
})();
