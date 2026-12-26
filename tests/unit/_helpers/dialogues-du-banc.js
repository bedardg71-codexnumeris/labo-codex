/**
 * #678, lot A de la 1.301 (24 déc. 2026) — LE PONT DES BANCS ÉCRITS POUR `confirm()` ET `prompt()`.
 *
 * Les questions de cartouches.js, grilles.js, echelles.js, travaux-ui.js et productions-import-export.js
 * passent par les fenêtres de l'application (`uiDialogues`). Les bancs qui tenaient ces gestes donnaient
 * un faux `confirm` et un faux `prompt` au harnais : ils gardent leur journal et leurs réponses, et ce pont
 * rend le faux `uiDialogues` qui les interroge.
 *
 *   · `confirmerAction({ message })`            → `confirm(message, options)`, rendu en booléen ;
 *   · `demanderSaisie({ message, valeurInitiale })` → `prompt(message, valeurInitiale, options)` ;
 *   · `demanderChoix({ message, choix })`       → `prompt(question suivie de la liste numérotée, undefined, options)` :
 *     le banc répond par le NUMÉRO, comme avant ; les valeurs offertes par le code sont '1', '2', …
 *
 * Le troisième argument (les options entières) laisse un banc vérifier le bouton (`texteConfirmer`, `variante`).
 * Les vraies fenêtres sont éprouvées par `ui-dialogues` (jsdom) et par les essais Playwright du lot.
 */
export function dialoguesDuBanc(natifs = {}, autres = {}) {
    const sansFaux = (nom) => () => { throw new Error(`le banc ne donne pas de faux ${nom}() : question inattendue`); };
    const enListe = (o) => String(o.message || '') + '\n\n' + (o.choix || []).map((c, i) => `${i + 1}. ${c.libelle}`).join('\n') + '\n';
    return Object.assign({
        confirmerAction: async (o = {}) => !!(natifs.confirm || sansFaux('confirm'))(o.message, o),
        demanderSaisie: async (o = {}) => (natifs.prompt || sansFaux('prompt'))(o.message, o.valeurInitiale, o),
        demanderChoix: async (o = {}) => {
            const reponse = (natifs.prompt || sansFaux('prompt'))(enListe(o), undefined, o);
            return reponse == null ? null : String(reponse);
        }
    }, autres || {});
}

/** Pose le pont sur les globaux d'un `chargerScript` ; un `uiDialogues` déjà fourni garde ses méthodes. */
export function avecDialogues(globaux) {
    globaux.uiDialogues = dialoguesDuBanc({
        confirm: (...a) => globaux.confirm(...a),
        prompt: (...a) => globaux.prompt(...a)
    }, globaux.uiDialogues);
    return globaux;
}
