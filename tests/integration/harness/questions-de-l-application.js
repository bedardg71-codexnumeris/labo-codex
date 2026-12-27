/**
 * #678, lot A de la 1.301 (24 déc. 2026) — LES QUESTIONS DE LA CONCEPTION ET DE L'IMPORT, ENTENDUES PAR LES SPECS
 * COMME L'ÉTAIENT LES FENÊTRES DU NAVIGATEUR.
 *
 * Les `confirm()` et `prompt()` de cartouches.js, grilles.js, echelles.js, travaux-ui.js et
 * productions-import-export.js passent par les fenêtres de l'application (`#overlay-ui-dialogue`). Une spec qui
 * écrivait
 *
 *     page.on('dialog', (d) => { questions.push(d.message()); d.accept(); });
 *
 * écrit maintenant
 *
 *     await ecouterDialoguesEtQuestions(page, (d) => { questions.push(d.message()); d.accept(); });
 *
 * Le même gestionnaire reçoit les fenêtres du navigateur qui restent (les autres fichiers en ont encore) ET les
 * questions de ce lot, celles-ci sous la forme d'un objet qui parle comme un `Dialog` de Playwright :
 * `message()`, `type()` ('confirm' ou 'prompt'), `defaultValue()`, `accept(texte)`, `dismiss()`.
 *
 * CE QUE LA RÉPONSE FAIT, DANS LA PAGE : un CLIC sur le vrai bouton de la vraie fenêtre.
 *   · `dismiss()`      → « Annuler » ;
 *   · `accept()`       → le bouton du geste (« Supprimer », « Importer », …). ⚠ Pour un nom à donner ou une liste,
 *                        `accept()` SANS TEXTE vaut ce qu'il valait pour un `prompt` : une réponse vide. La saisie
 *                        est vidée (le code n'écrit rien), la liste est refermée par « Annuler » ;
 *   · `accept('texte')`→ une saisie reçoit ce texte ; une liste reçoit l'option de ce NUMÉRO (aucune si ce n'en est pas un).
 *   · aucun gestionnaire ne répond → acceptée, comme le faisait le gestionnaire commun `d.accept()` de ces specs.
 *     Un gestionnaire qui répond l'emporte ; un refus l'emporte sur un accord.
 *
 * ⚠ SEULES LES QUESTIONS DE CE LOT SONT ENTENDUES (`QUESTIONS_DU_LOT_678`, reconnues par leurs premiers mots).
 * Une autre fenêtre de l'application (la proposition du codex, une question de sortie) reste à l'écran : la spec
 * y répond elle-même, comme avant.
 *
 * Le branchement survit aux rechargements. Plusieurs gestionnaires par page : chacun est appelé, dans l'ordre.
 */
export const QUESTIONS_DU_LOT_678 = [
    '^Supprimer la cartouche «', 'grille\\(s\\) de critères manquante\\(s\\)', '^Changer de grille ', '^Veux-tu importer les ',
    '^Supprimer définitivement ', '^Retirer «[^»]*» de la Bibliothèque', '^Es-tu sûr de vouloir supprimer ce critère',
    '^Nom de la nouvelle (grille|échelle)', 'Veux-tu les déplacer vers une autre grille', '^Sélectionne la grille d\'accueil',
    '^Supprimer la grille «', '^Veux-tu ajouter tes ', '^Supprimer la collection «', '^Es-tu sûr de vouloir retirer cette tranche',
    '^Supprimer ce sous-critère', '^Supprimer ce niveau', '^Supprimer cette échelle', 'c\'est la remplacer',
    '^Retirer « [^»]* » de la liste', 'Confirmer l.importation \\?', '^Ce fichier a une évaluation associée',
    '^Supprimer ce fichier importé', '^Un fichier existe déjà pour ', 'n.aura plus de fichier lié'
];

const gestionnairesParPage = new WeakMap();

/** Dans la page : reconnaître une question du lot, la confier à Node, cliquer la réponse rendue. */
function brancherDansLaPage(motifs) {
    if (window.__ecoute678) return;
    window.__ecoute678 = true;
    const reconnus = motifs.map((m) => new RegExp(m));
    const traitees = new WeakSet();
    const regarder = async () => {
        const fond = document.getElementById('overlay-ui-dialogue');
        if (!fond || traitees.has(fond)) return;
        const porteur = fond.querySelector('.modal-section p, .modal-section label');
        const message = porteur ? porteur.textContent : '';
        if (!reconnus.some((r) => r.test(message))) return;
        traitees.add(fond);
        const champ = fond.querySelector('#ui-dialogue-saisie');
        const radios = fond.querySelectorAll('input[type="radio"]');
        const reponse = await window.__question678({ message, saisie: !!champ || radios.length > 0, defaut: champ ? champ.value : '' });
        if (!fond.isConnected) return;
        const boutons = Array.from(fond.querySelectorAll('.modal-actions button'));
        const annuler = () => boutons.find((b) => b.classList.contains('btn-neutre')).click();
        if (!reponse.accepter) { annuler(); return; }
        if (radios.length) {
            const numero = parseInt(reponse.texte, 10);
            if (!(numero >= 1 && numero <= radios.length)) { annuler(); return; }
            radios[numero - 1].click();
        }
        if (champ) champ.value = typeof reponse.texte === 'string' ? reponse.texte : '';
        boutons.find((b) => !b.classList.contains('btn-neutre')).click();
    };
    const observer = () => new MutationObserver(regarder).observe(document.body, { childList: true });
    if (document.body) observer(); else document.addEventListener('DOMContentLoaded', observer);
}

export async function ecouterDialoguesEtQuestions(page, gestionnaire, { motifs = QUESTIONS_DU_LOT_678 } = {}) {
    page.on('dialog', gestionnaire);
    if (gestionnairesParPage.has(page)) { gestionnairesParPage.get(page).push(gestionnaire); return; }
    const gestionnaires = [gestionnaire];
    gestionnairesParPage.set(page, gestionnaires);
    await page.exposeFunction('__question678', async ({ message, saisie, defaut }) => {
        const reponses = [];
        const question = {
            message: () => message,
            type: () => (saisie ? 'prompt' : 'confirm'),
            defaultValue: () => defaut,
            accept: async (texte) => { reponses.push({ accepter: true, texte }); },
            dismiss: async () => { reponses.push({ accepter: false }); },
            page: () => page
        };
        for (const g of gestionnaires) await g(question);
        const refus = reponses.find((r) => !r.accepter);
        if (refus) return refus;
        return reponses.find((r) => typeof r.texte === 'string') || { accepter: true };
    });
    await page.addInitScript(brancherDansLaPage, motifs);
    await page.evaluate(brancherDansLaPage, motifs).catch(() => {});   // la page déjà ouverte, s'il y en a une
}
