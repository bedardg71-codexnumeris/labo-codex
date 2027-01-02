import { expect } from '@playwright/test';

// Audit des fichiers reçus (2 janv. 2027) — depuis ce lot, ouvrir un codex par-dessus un espace qui a un trimestre réel
// et qui n'est dans aucun codex pose une question (« Ouvrir ce codex », bouton « Remplacer »). Les bancs qui peuplent un
// espace puis y ouvrent un codex y répondent ici ; le banc de la question elle-même est
// codex-question-avant-de-remplacer-2027-01-02.spec.js.

const laQuestion = (page) => page.locator('#overlay-ui-dialogue').filter({ hasText: 'Ouvrir ce codex met son contenu à la place de tout ce qui est ici.' });
const remplacer = (page) => laQuestion(page).getByRole('button', { name: 'Remplacer', exact: true });

/** La question DOIT venir : « Remplacer ». */
export async function repondreRemplacer(page) {
    await expect(remplacer(page), 'la question d\'avant le remplacement').toBeVisible({ timeout: 30000 });
    await remplacer(page).click();
}

/**
 * La question vient OU l'ouverture va au bout (`fin`, un locator) : pour un banc dont l'espace de départ n'est pas le
 * même d'un moteur à l'autre. Mesuré le 2 janv. 2027 dans Chromium : `ouvrirEspaceVide` rappelé sur un espace peuplé
 * ne le vide pas (`deleteDatabase` bloqué par la page ouverte), le trimestre d'avant y reste.
 */
export async function repondreRemplacerSiDemande(page, fin, delai = 60000) {
    await expect(remplacer(page).or(fin).first()).toBeVisible({ timeout: delai });
    if (await remplacer(page).isVisible()) await remplacer(page).click();
}
