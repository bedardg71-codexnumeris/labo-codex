// LE MENU D'UNE CASE DU TABLEAU DE NOTATION (28 déc. 2026). Un toucher n'inscrit plus rien : il ouvre le menu des valeurs
// de la colonne. Une case vide s'inscrit au choix ; remplacer ou retirer un résultat qui existe se confirme.
// `valeur` : le code du niveau (« M », « A », « N »), ou '' pour retirer le résultat. Le geste va jusqu'au bout,
// confirmation comprise, comme l'enseignant·e qui veut vraiment ce changement.
export async function choisirAuMenu(page, kase, valeur) {
    await kase.click();
    const panneau = page.locator('.tn-panneau');
    await panneau.waitFor();
    await panneau.locator(valeur === '' ? '[data-tn-geste="vider"]' : `[data-tn-geste="niveau"][data-valeur="${valeur}"]`).click();
    const confirmer = page.locator('.tn-panneau [data-tn-geste="confirmer"]');
    if (await confirmer.count()) await confirmer.click();
    await panneau.waitFor({ state: 'detached' });
}
