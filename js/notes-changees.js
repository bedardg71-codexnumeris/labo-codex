/* ===============================
   MODULE : LES NOTES CHANGÉES PAR UNE CORRECTION DE LUCIOLE
   (consigne du 25 déc. 2026, « plans de travail/CONSIGNE-2026-12-25-notes-changees.md » ; engagement 3 de la 2.0)

   Quand une version de Luciole corrige un calcul, la note du cours de quelques élèves peut bouger. Les Nouvelles le
   disent ; ce module NOMME les élèves touchés, avec l'ancienne note et la nouvelle, et offre « Garder l'ancienne note »
   élève par élève (par la Note retenue, `js/note-retenue.js`). Décisions de Grégoire, 25 déc. 2026, 13 h 14 à 13 h 34.

   Le montage :
     1. DÉCLARER — `CORRECTIONS`, tenue à la main : une entrée par version qui change un calcul. Une version ordinaire
        n'y ajoute rien, et rien ne s'affiche.
     2. MARQUER — chaque entrée d'`indicesCP` porte `correction`, le numéro de la DERNIÈRE correction déclarée au moment
        du calcul (pas celui de l'application). Sans marque : l'entrée date d'avant toutes les corrections déclarées.
        Tant que la liste est vide, aucune marque ne s'écrit : `indicesCP` reste ce qu'il était.
     3. COMPARER AVANT D'ÉCRASER — `_calculerEtStockerIndicesCPInterne` (js/portfolio.js), seul écrivain d'`indicesCP`,
        passe ici l'ancienne entrée et la nouvelle de chaque élève. Même pratique, marque plus ancienne, écart d'au moins
        un dixième : l'ancienne et la nouvelle sont rangées dans `<trim>_notesChangees`, AVANT que l'indice soit écrit.
     4. MONTRER — une fois l'application prête, et quand un groupe-cours devient actif ; jamais pendant un parcours
        assisté, jamais dans la démo.
     5. GARDER L'ANCIENNE — `NoteRetenue.fixer(da, ancienne, nouvelle)`.

   Ce que ce module ne fait pas (consigne, « Ce qui est refusé ») : il ne rejoue aucun ancien calcul, il ne montre rien
   après une version sans correction déclarée, il n'écrit rien dans les évaluations.

   Limites connues (au rapport du lot) : la note rangée d'un groupe qui n'était pas actif peut être en retard sur les
   données, et son écart n'a alors pas de lien avec la correction (la fenêtre le dit) ; un même DA dans deux cours n'a
   qu'une entrée dans `indicesCP`, donc qu'une ligne ici ; seule la note du COURS est suivie.

   Propriétaire unique de `<trim>_notesChangees` (docs/DATA-OWNERSHIP.md) : { [da]: { avant, maintenant, pratique,
   correction, date, vu, gardee } }. `avant` ou `maintenant` à null : la note n'était pas constructible de ce côté.
   =============================== */

(function () {
    'use strict';

    const CLE = 'notesChangees';

    /**
     * LES VERSIONS QUI CHANGENT UN CALCUL, de la plus ancienne à la plus récente. Tenue à la main, à la release.
     *   { version: '1.310.0',                 // le numéro de la version qui corrige
     *     phrase: 'la moyenne … compte maintenant …',   // la correction en une phrase, SANS point final : la même
     *                                                    // que celle des Nouvelles, validée par Grégoire
     *     familles: ['SOM', 'STD'] }          // les codes des familles touchées (`obtenirCode()` de la pratique :
     *                                         // SOM, STD, SPE, DEN, CIB) ; absent : toutes
     *     concerne: (entree) => true|false }  // facultatif : la correction touche-t-elle CETTE pratique (l'entrée brute de
     *                                         // `pratiquesConfigurables`) ? Sans elle, une note qui a bougé pour une autre
     *                                         // raison serait mise au compte de la correction. Absent : toutes
     * ⚠ On AJOUTE à la fin, on ne retire ni ne réordonne : la marque rangée chez les gens est un numéro de cette liste.
     */
    const CORRECTIONS = Object.freeze([
        {
            // #465 (demande 273) : une variante dérivée ou une maquette adoptée, puis retouchée, calculait avec une partie de
            // ses réglages d'origine. Première correction déclarée. Phrase VALIDÉE par Grégoire (26 déc. 2026, 9 h 13).
            version: '1.300.0',
            phrase: 'une variante de pratique modifiée après sa création suit maintenant ses réglages à jour',
            concerne: (entree) => typeof window.retoucheeDepuisSonInstantane === 'function' && window.retoucheeDepuisSonInstantane(entree)
        }
    ]);

    const MOTS = Object.freeze({
        titre: 'Des notes ont changé',
        // Validés par Grégoire (25 déc. 2026, 13 h 34) : le pluriel, les en-têtes, « sous le seuil de réussite », la
        // phrase du bas, « Garder l'ancienne note », « Plus tard », « J'ai vu ». Les autres mots : validés le même jour,
        // 14 h 21 (rapport du lot, M1 à M7), avec le seuil à 60 et le trimestre remplacé jamais comparé (S1, S2).
        intro: (phrases, n) => 'Cette version corrige un calcul : ' + phrases + '. ' + (n === 1
            ? 'La note du cours a changé pour 1 étudiant·e.'   // singulier, validé le 25 déc. 2026, 14 h 21
            : 'La note du cours a changé pour ' + n + ' étudiant·es.'),
        colonnes: ['Étudiant·e', 'Avant', 'Maintenant'],
        sousLeSeuil: 'sous le seuil de réussite',
        auDessusDuSeuil: 'au-dessus du seuil de réussite',   // la note passe au-dessus, validé le 25 déc. 2026, 14 h 21
        sansNote: '—',                                        // note absente d'un côté, validé le 25 déc. 2026, 14 h 21, lu « aucune note »
        sansNoteLu: 'aucune note',                            // pour les lecteurs d'écran, validé le 25 déc. 2026, 14 h 21
        garder: 'Garder l\'ancienne note',
        garderPour: (nom) => 'Garder l\'ancienne note de ' + nom,   // nom du bouton pour les lecteurs d'écran, validé le 25 déc. 2026, 14 h 21
        gardee: 'Ancienne note gardée',                      // état après le geste, validé le 25 déc. 2026, 14 h 21
        refus: 'L\'ancienne note n\'a pas pu être gardée. Réessaie, ou fixe-la dans le profil de l\'étudiant·e.',   // MOT PROPOSÉ
        reserve: 'Une différence peut aussi venir d\'une saisie récente que l\'ancienne note ne comptait pas encore.',
        plusTard: 'Plus tard',
        vu: 'J\'ai vu'
    });

    // ---------------------------------------------------------------- les corrections déclarées

    let _corrections = CORRECTIONS;
    let _demoPermise = false;

    function _rang(version) {
        if (version === undefined || version === null || version === '') return -1;   // sans marque : avant toutes
        const i = _corrections.findIndex((c) => c.version === version);
        return i === -1 ? null : i;   // null : une marque que cette version ne connaît pas (codex d'une version plus récente)
    }

    function _derniere() { return _corrections.length ? _corrections[_corrections.length - 1] : null; }

    /** Les corrections déclarées APRÈS le rang donné qui touchent la famille (`code`) et cette pratique (`entree`). */
    function _correctionsDepuis(rang, code, entree) {
        return _corrections.slice(rang + 1).filter((c) => (!Array.isArray(c.familles) || c.familles.indexOf(code) !== -1)
            && (typeof c.concerne !== 'function' || c.concerne(entree)));
    }

    /** L'entrée brute d'une pratique, telle qu'elle est enregistrée, ou null. */
    function _entreeDePratique(id) {
        const pratiques = id ? db.getSync(cle('pratiquesConfigurables'), []) : [];
        return (Array.isArray(pratiques) ? pratiques : []).find((p) => p && p.id === id) || null;
    }

    /**
     * Une correction déclarée sépare-t-elle un calcul marqué `marque` du calcul d'aujourd'hui, pour cette famille ?
     * Une marque inconnue (rangée par une version plus récente que celle-ci) : on ne conclut pas, donc non.
     */
    function _unCorrectifLesSepare(marque, code, entree) {
        const rangAvant = _rang(marque);
        return rangAvant !== null && rangAvant < _corrections.length - 1 && _correctionsDepuis(rangAvant, code, entree).length > 0;
    }

    function _noteRetenueFixee(da) {
        const NR = window.NoteRetenue;
        return !!(NR && typeof NR.lire === 'function' && NR.lire(da));
    }

    // ---------------------------------------------------------------- où l'on suit, où l'on ne suit pas

    const _RANG_SESSION = { h: 0, e: 1, a: 2 };
    function _rangTrimestre(id) {
        const m = /^([aeh])(\d{4})$/.exec(String(id || ''));
        return m ? Number(m[2]) * 3 + _RANG_SESSION[m[1]] : null;
    }

    /**
     * Le trimestre actif est-il suivi ? Jamais un trimestre archivé (clos), jamais un trimestre qu'un plus récent a
     * remplacé (ses notes ont été remises : on ne les rouvre pas, on ne les signale pas), jamais la démo.
     * @returns {string|null} l'id du trimestre suivi, ou null
     */
    function _trimestreSuivi() {
        if (!_demoPermise && typeof window.estEnModeDemo === 'function' && window.estEnModeDemo()) return null;
        if (typeof window.estTrimestreArchive === 'function' && window.estTrimestreArchive()) return null;
        const id = typeof window.obtenirTrimestreId === 'function' ? window.obtenirTrimestreId() : '';
        if (!id) return null;
        const rang = _rangTrimestre(id);
        if (rang !== null && typeof window.obtenirTrimestres === 'function') {
            const plusRecent = (window.obtenirTrimestres() || []).some((t) => {
                const r = t ? _rangTrimestre(t.id) : null;
                return r !== null && r > rang;
            });
            if (plusRecent) return null;
        }
        return id;
    }

    function _contexteEstService() {
        return typeof window.contexteActifEstService === 'function' && window.contexteActifEstService();
    }

    // ---------------------------------------------------------------- la liste rangée

    function _lire() {
        const v = db.getSync(cle(CLE), {});
        return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    }

    function _noteDe(entree) {
        return entree && entree.noteConstructible !== false && typeof entree.P === 'number' && isFinite(entree.P) ? entree.P : null;
    }

    /** Deux notes diffèrent : l'une existe et pas l'autre, ou elles s'écartent d'au moins un dixième. */
    function differe(a, b) {
        if (a === null || b === null) return a !== b;
        return Math.round(Math.abs(a - b) * 10) >= 1;
    }

    // ---------------------------------------------------------------- comparer avant d'écraser (appelé par portfolio.js)

    /**
     * Ouvre le suivi d'UN calcul des indices (un groupe-cours, une pratique). Rend null quand il n'y a rien à suivre :
     * aucune correction déclarée, démo, trimestre archivé ou remplacé, service d'aide. `portfolio.js` n'écrit alors
     * rien de plus qu'avant.
     * @param {{pratiqueId: (string|null), pratique: (Object|null)}} contexte
     * @returns {{comparer: Function, ranger: Function}|null}
     */
    function ouvrirLeCalcul(contexte) {
        const derniere = _derniere();
        if (!derniere || !_trimestreSuivi() || _contexteEstService()) return null;
        const pratique = contexte && contexte.pratique;
        const code = pratique && typeof pratique.obtenirCode === 'function' ? pratique.obtenirCode() : null;
        const entree = _entreeDePratique(contexte && contexte.pratiqueId);
        const liste = _lire();
        const anciennes = {};   // { [da]: l'entrée d'indicesCP d'avant }, pour la remettre si la liste ne s'écrit pas
        let change = false;
        let neuves = 0;

        function _suivre(da, enAttente, maintenant) {
            // Une ligne en attente suit la note : « Maintenant » reste la note du jour ; revenue à l'ancienne, la ligne part.
            if (!differe(enAttente.avant, maintenant)) { delete liste[da]; change = true; return; }
            if (enAttente.maintenant !== maintenant) { enAttente.maintenant = maintenant; change = true; }
        }

        return {
            /**
             * Marque la nouvelle entrée, puis la compare à l'ancienne. À appeler AVANT `indicesCP[da] = …`.
             * @param {string} da
             * @param {Object|undefined} ancienne - `indicesCP[da].actuel` d'avant ce calcul
             * @param {Object} nouvelle - l'entrée qui va s'écrire (reçoit `correction`)
             */
            comparer(da, ancienne, nouvelle) {
                nouvelle.correction = derniere.version;
                const cleDA = String(da);
                const enAttente = liste[cleDA] && !liste[cleDA].vu ? liste[cleDA] : null;
                if (!ancienne) return;
                if (!nouvelle.pratique || ancienne.pratique !== nouvelle.pratique) {
                    // La pratique a changé (ou a été retirée) : ce n'est pas une correction de Luciole. Une ligne en
                    // attente ne compare plus rien : elle part.
                    if (enAttente) { delete liste[cleDA]; change = true; }
                    return;
                }
                const maintenant = _noteDe(nouvelle);
                if (!_unCorrectifLesSepare(ancienne.correction, code, entree)) {
                    if (enAttente) _suivre(cleDA, enAttente, maintenant);
                    return;
                }
                if (enAttente) {
                    // Deux corrections se suivent sans « J'ai vu » : la PREMIÈRE ancienne note reste.
                    enAttente.correction = derniere.version;
                    change = true;
                    _suivre(cleDA, enAttente, maintenant);
                    return;
                }
                // Une note retenue est déjà fixée : la note de l'élève ne change pas, l'alerte existante suffit.
                if (_noteRetenueFixee(cleDA)) return;
                const avant = _noteDe(ancienne);
                if (!differe(avant, maintenant)) return;
                liste[cleDA] = { avant, maintenant, pratique: nouvelle.pratique, correction: derniere.version, date: nouvelle.date, vu: false };
                anciennes[cleDA] = ancienne;
                change = true;
                neuves++;
            },
            /**
             * Écrit la liste. À appeler AVANT l'écriture d'`indicesCP` : si l'ancienne note n'a pas pu être rangée, elle
             * est REMISE dans `indicesCP` (reçu en argument), sans marque neuve, et le prochain calcul la comparera.
             * @param {Object} indicesCP - l'objet qui va s'écrire
             * @returns {boolean} false si la liste n'a pas pu s'écrire
             */
            ranger(indicesCP) {
                if (!change) return true;
                let ecrit = true;
                try {
                    if (db.setSync(cle(CLE), liste) === false) ecrit = false;
                } catch (e) {
                    ecrit = false;
                }
                if (!ecrit) {
                    console.error('[NotesChangees] la liste des notes changées n\'a pas pu s\'écrire : les anciennes notes restent en place');
                    Object.keys(anciennes).forEach((da) => { if (indicesCP) indicesCP[da] = { actuel: anciennes[da] }; });
                    return false;
                }
                if (neuves > 0) _montrerBientot();
                return true;
            }
        };
    }

    // ---------------------------------------------------------------- ce que la fenêtre montre

    const SEUIL = () => Math.round((typeof window.NOTE_DE_PASSAGE === 'number' ? window.NOTE_DE_PASSAGE : 0.6) * 100);

    function _nomsParDA() {
        const eleves = db.getSync(cle('groupeEtudiants'), []);
        const anonyme = typeof window.estModeAnonymisation === 'function' && window.estModeAnonymisation();
        const noms = {};
        (Array.isArray(eleves) ? eleves : []).forEach((e) => {
            if (!e || e.da === undefined || e.da === null) return;
            const da = String(e.da);
            if (noms[da]) return;
            const pseudo = anonyme && typeof window.anonymiserNom === 'function' ? window.anonymiserNom(da) : null;
            noms[da] = pseudo || [e.prenom, e.nom].filter(Boolean).join(' ') || da;
        });
        return noms;
    }

    /** De quel côté du seuil de réussite la note a passé : 'sous', 'dessus', ou null (pas de passage, ou une note absente). */
    function passage(avant, maintenant) {
        if (avant === null || maintenant === null) return null;
        const seuil = SEUIL();
        if (avant >= seuil && maintenant < seuil) return 'sous';
        if (avant < seuil && maintenant >= seuil) return 'dessus';
        return null;
    }

    /**
     * Les lignes à montrer : les écarts pas encore vus du trimestre actif, d'abord ceux qui changent de côté du seuil
     * de réussite, puis par nom. Rien dans la démo, un trimestre clos ou remplacé, ou sans correction déclarée.
     * @returns {Array<{da, nom, avant, maintenant, passage, gardee, correction}>}
     */
    function aMontrer() {
        if (!_derniere() || !_trimestreSuivi()) return [];
        const liste = _lire();
        const noms = _nomsParDA();
        const lignes = [];
        Object.keys(liste).forEach((da) => {
            const e = liste[da];
            if (!e || e.vu || _rang(e.correction) === null || _rang(e.correction) === -1) return;
            if (!noms[da]) return;   // l'élève n'est plus au trimestre
            // Une note retenue fixée AILLEURS depuis : la note de l'élève ne change plus, la ligne n'a plus lieu d'être.
            if (!e.gardee && _noteRetenueFixee(da)) return;
            const avant = typeof e.avant === 'number' ? e.avant : null;
            const maintenant = typeof e.maintenant === 'number' ? e.maintenant : null;
            lignes.push({ da, nom: noms[da], avant, maintenant, passage: passage(avant, maintenant), gardee: e.gardee === true, correction: e.correction });
        });
        lignes.sort((a, b) => ((a.passage ? 0 : 1) - (b.passage ? 0 : 1)) || a.nom.localeCompare(b.nom, 'fr'));
        return lignes;
    }

    /** Les phrases des corrections des lignes montrées, dans l'ordre de la déclaration. */
    function _phrases(lignes) {
        const vues = {};
        lignes.forEach((l) => { vues[l.correction] = true; });
        return _corrections.filter((c) => vues[c.version]).map((c) => c.phrase).join(' ; ');
    }

    async function _marquerVues(das) {
        const liste = _lire();
        let change = false;
        das.forEach((da) => { if (liste[da] && !liste[da].vu) { liste[da].vu = true; change = true; } });
        if (change) db.setSync(cle(CLE), liste);
    }

    /** « Garder l'ancienne note » d'UN élève : la Note retenue la fixe ; la ligne le retient. */
    async function garderLAncienne(da) {
        const cleDA = String(da);
        const e = _lire()[cleDA];
        if (!e || typeof e.avant !== 'number' || !window.NoteRetenue) return false;
        const ok = await window.NoteRetenue.fixer(cleDA, e.avant, typeof e.maintenant === 'number' ? e.maintenant : null);
        if (!ok) return false;
        const liste = _lire();
        if (liste[cleDA]) { liste[cleDA].gardee = true; db.setSync(cle(CLE), liste); }
        return true;
    }

    // ---------------------------------------------------------------- la fenêtre

    function _el(tag, classe, texte, attrs) {
        const el = document.createElement(tag);
        if (classe) el.className = classe;
        if (texte !== undefined && texte !== null) el.textContent = String(texte);
        Object.keys(attrs || {}).forEach((k) => el.setAttribute(k, attrs[k]));
        return el;
    }

    const _note = (n) => (n === null ? MOTS.sansNote : window.formaterNoteNombre(n));

    function _celluleNote(n, suite) {
        const td = _el('td', 'notes-changees-note');
        if (n === null) {
            td.appendChild(_el('span', null, MOTS.sansNote, { 'aria-hidden': 'true' }));
            td.appendChild(_el('span', 'u-lecteur-ecran', MOTS.sansNoteLu));
        } else {
            td.appendChild(_el('span', null, _note(n)));
        }
        if (suite) td.appendChild(_el('span', 'notes-changees-seuil', ' · ' + suite));
        return td;
    }

    function _ligne(l) {
        const tr = _el('tr', l.passage ? 'notes-changees-ligne notes-changees-ligne--seuil' : 'notes-changees-ligne', null, { 'data-da': l.da });
        tr.appendChild(_el('th', 'notes-changees-nom', l.nom, { scope: 'row' }));
        tr.appendChild(_celluleNote(l.avant, null));
        tr.appendChild(_celluleNote(l.maintenant, l.passage === 'sous' ? MOTS.sousLeSeuil : (l.passage === 'dessus' ? MOTS.auDessusDuSeuil : null)));
        const geste = _el('td', 'notes-changees-geste');
        if (l.gardee) {
            geste.appendChild(_el('span', 'notes-changees-gardee', MOTS.gardee, { role: 'status' }));
        } else if (l.avant !== null) {
            geste.appendChild(_el('button', 'btn btn-neutre btn-compact', MOTS.garder, { type: 'button', 'data-notes-changees': 'garder', 'data-da': l.da, 'aria-label': MOTS.garderPour(l.nom) }));
        }
        tr.appendChild(geste);
        return tr;
    }

    let _ouverte = null;

    /**
     * Ouvre la fenêtre sur les lignes à montrer. Rien à montrer : rien ne s'ouvre.
     * @returns {Promise<'vu'|'plus-tard'|null>} null quand rien ne s'est ouvert
     */
    function ouvrir() {
        if (_ouverte) return _ouverte;
        const lignes = aMontrer();
        if (lignes.length === 0) return Promise.resolve(null);
        _ouverte = new Promise((resolve) => {
            const focusAvant = document.activeElement;
            const overlay = _el('div', 'modal-overlay actif', null, { id: 'overlay-notes-changees', role: 'presentation' });
            const modal = _el('div', 'modal-contenu modal-notes-changees', null, { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'notes-changees-titre' });
            modal.appendChild(_el('h3', 'modal-titre', MOTS.titre, { id: 'notes-changees-titre' }));
            const section = _el('div', 'modal-section');
            section.appendChild(_el('p', 'notes-changees-intro', MOTS.intro(_phrases(lignes), lignes.length)));
            const cadre = _el('div', 'notes-changees-cadre');
            const table = _el('table', 'notes-changees-table');
            const tete = _el('tr');
            MOTS.colonnes.forEach((c) => tete.appendChild(_el('th', null, c, { scope: 'col' })));
            tete.appendChild(_el('td'));
            const thead = _el('thead');
            thead.appendChild(tete);
            table.appendChild(thead);
            const corps = _el('tbody');
            lignes.forEach((l) => corps.appendChild(_ligne(l)));
            table.appendChild(corps);
            cadre.appendChild(table);
            section.appendChild(cadre);
            const avis = _el('p', 'notes-changees-avis', null, { role: 'alert' });
            avis.hidden = true;
            section.appendChild(avis);
            section.appendChild(_el('p', 'notes-changees-reserve', MOTS.reserve));
            modal.appendChild(section);
            const actions = _el('div', 'modal-actions');
            const btnPlusTard = _el('button', 'btn btn-neutre', MOTS.plusTard, { type: 'button', 'data-notes-changees': 'plus-tard' });
            const btnVu = _el('button', 'btn btn-principal', MOTS.vu, { type: 'button', 'data-notes-changees': 'vu' });
            actions.appendChild(btnPlusTard);
            actions.appendChild(btnVu);
            modal.appendChild(actions);
            overlay.appendChild(modal);

            let fini = false;
            function fermer(issue) {
                if (fini) return;
                fini = true;
                document.removeEventListener('keydown', surTouche, true);
                overlay.remove();
                _ouverte = null;
                if (focusAvant && typeof focusAvant.focus === 'function') { try { focusAvant.focus(); } catch (e) { /* élément détaché */ } }
                resolve(issue);
            }
            function surTouche(e) {
                if (e.key === 'Escape') { e.preventDefault(); fermer('plus-tard'); }
            }
            btnPlusTard.addEventListener('click', () => fermer('plus-tard'));
            btnVu.addEventListener('click', async () => {
                await _marquerVues(lignes.map((l) => l.da));
                fermer('vu');
            });
            corps.addEventListener('click', async (e) => {
                const btn = e.target && e.target.closest ? e.target.closest('[data-notes-changees="garder"]') : null;
                if (!btn || btn.disabled) return;
                btn.disabled = true;
                const da = btn.getAttribute('data-da');
                const ok = await garderLAncienne(da);
                if (!ok) {
                    btn.disabled = false;
                    avis.textContent = MOTS.refus;
                    avis.hidden = false;
                    return;
                }
                avis.hidden = true;
                const l = lignes.find((x) => x.da === da);
                if (l) {
                    l.gardee = true;
                    const neuve = _ligne(l);
                    btn.closest('tr').replaceWith(neuve);
                }
                btnVu.focus();
            });
            overlay.addEventListener('click', (e) => { if (e.target === overlay) fermer('plus-tard'); });
            document.addEventListener('keydown', surTouche, true);
            document.body.appendChild(overlay);
            btnVu.focus();
        });
        return _ouverte;
    }

    // ---------------------------------------------------------------- quand montrer

    const DELAI_MS = 1500;                 // comme le rappel de sauvegarde : laisser l'accueil se poser
    const SONDE_MS = 500;
    const SONDE_MAX = 240;                 // deux minutes d'attente du démarrage, puis on renonce pour cette ouverture
    let _minuterie = null;
    let _sonde = null;

    function _parcoursEnCours() {
        const moteur = window.ParcoursMoteur;
        return !!(moteur && typeof moteur.actif === 'function' && moteur.actif());
    }

    function _autreFenetreOuverte() {
        return !!document.querySelector('.modal-overlay.actif:not(#overlay-notes-changees)');
    }

    /** Le groupe-cours actif a-t-il des notes rangées avant la dernière correction déclarée ? */
    function _aRecalculer() {
        if (_contexteEstService() || typeof window.obtenirDonneesSelonMode !== 'function') return false;
        const rangDernier = _corrections.length - 1;
        const indices = db.getSync(cle('indicesCP'), {}) || {};
        const eleves = window.obtenirDonneesSelonMode('groupeEtudiants') || [];
        return eleves.some((e) => {
            const actuel = e && indices[e.da] && indices[e.da].actuel;
            if (!actuel) return false;
            const r = _rang(actuel.correction);
            return r !== null && r < rangDernier;
        });
    }

    /**
     * Le passage complet : recalcule le groupe-cours actif si ses notes datent d'avant la dernière correction (c'est
     * là que l'écart se range), puis ouvre la fenêtre s'il y a des lignes. Pendant un parcours assisté ou sous une
     * autre fenêtre, attend. Rend ce que la fenêtre a répondu, ou null.
     */
    async function verifier() {
        if (!_derniere() || !_trimestreSuivi()) return null;
        if (_parcoursEnCours() || _autreFenetreOuverte()) { _attendre(); return null; }
        if (_aRecalculer() && typeof window.calculerEtStockerIndicesCP === 'function') {
            try { window.calculerEtStockerIndicesCP(); } catch (e) { console.error('[NotesChangees] recalcul refusé :', e); }
        }
        if (_minuterie) { clearTimeout(_minuterie); _minuterie = null; }   // le recalcul vient de demander la fenêtre : on l'ouvre ici
        return ouvrir();
    }

    function _attendre() {
        if (_sonde) return;
        _sonde = setInterval(() => {
            if (_parcoursEnCours() || _autreFenetreOuverte()) return;
            clearInterval(_sonde);
            _sonde = null;
            _montrerBientot();
        }, SONDE_MS);
    }

    /** Demande la fenêtre pour bientôt (un calcul vient de ranger un écart, un groupe-cours vient de devenir actif). */
    function _montrerBientot() {
        if (typeof document === 'undefined' || !_derniere()) return;
        if (_minuterie) clearTimeout(_minuterie);
        _minuterie = setTimeout(() => { _minuterie = null; verifier(); }, DELAI_MS);
    }

    /** Appelé quand un groupe-cours devient actif (trimestre-v2-orchestre.js). Sans correction déclarée : rien. */
    function auChangementDeGroupe() { _montrerBientot(); }

    function _initialiser() {
        if (typeof document === 'undefined' || !_derniere()) return;   // version ordinaire : le module ne fait rien
        let essais = 0;
        const sonde = setInterval(() => {
            essais++;
            if (window.demarrageTermine === true) { clearInterval(sonde); _montrerBientot(); }
            else if (essais >= SONDE_MAX) clearInterval(sonde);
        }, SONDE_MS);
    }

    /**
     * POUR LES BANCS SEULEMENT. Les bancs déclarent une correction fictive,
     * qui ne part jamais dans `CORRECTIONS`. `demo: true` laisse suivre la démo, où vivent les bancs par l'écran.
     */
    function _pourEssai(options) {
        const o = options || {};
        _corrections = Array.isArray(o.corrections) ? o.corrections.slice() : CORRECTIONS;
        _demoPermise = o.demo === true;
    }

    window.NotesChangees = { CLE, CORRECTIONS, MOTS, ouvrirLeCalcul, aMontrer, differe, passage, garderLAncienne, ouvrir, verifier, auChangementDeGroupe, _pourEssai };
    _initialiser();
})();
