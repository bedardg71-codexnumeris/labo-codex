/**
 * Répondre, par l'écran, aux questions qu'une pratique pose avant de naître (31 déc. 2026, js/questions-pratique.js).
 * Aucune n'a de réponse choisie d'avance : un banc qui ne porte pas sur elles répond ici, avec des réponses qui donnent le
 * calcul d'avant (le meilleur résultat, 0 pour un travail non remis, tout le reste neutre).
 */
const REPONSES = {
    inscription: 'points', repriseCompte: 'meilleur', echelleId: 'depart', sortCopieNonRecevable: 'zero', sortNonRemis: 'zero', evaluationAReussir: 'non',
    niveauRetenuCibles: 'meilleur', poidsEgaux: 'oui', seuilAcceptabilite: '75', seuilReussiteSpe: '60', seuilExcellenceSpe: '80'
};

/** La première question encore sans réponse à l'écran, ou null. */
const premiereSansReponse = (page) => page.evaluate(() => {
    for (const bloc of document.querySelectorAll('.vs-q[data-question]')) {
        if (!bloc.offsetParent || bloc.dataset.question === 'grilleId') continue;
        if (bloc.querySelector('input[type="radio"]')) { if (!bloc.querySelector('input:checked')) return { cle: bloc.dataset.question, genre: 'choix' }; continue; }
        const champ = Array.from(bloc.querySelectorAll('input, select')).find((c) => !c.value);
        if (champ) return { cle: bloc.dataset.question, genre: champ.tagName === 'SELECT' ? 'menu' : 'texte' };
    }
    return null;
});

async function repondreAuxQuestions(page, reponses = {}) {
    const selection = page.locator('input[name="vs-hybride-selection"]');
    if (await selection.count() && !(await page.locator('input[name="vs-hybride-selection"]:checked').count())) await page.locator('input[name="vs-hybride-selection"][value="tous"]').check();
    const toutes = Object.assign({}, REPONSES, reponses);
    for (let tour = 0; tour < 20; tour++) {
        const q = await premiereSansReponse(page);
        if (!q) return;
        if (toutes[q.cle] === undefined) throw new Error(`question sans réponse prévue : ${q.cle}`);
        if (q.genre === 'choix') await page.locator(`input[name="vs-q-${q.cle}"][value="${toutes[q.cle]}"]`).check();
        else if (q.genre === 'menu') await page.locator(`#vs-q-${q.cle}`).selectOption(toutes[q.cle]);
        else await page.locator(`#vs-q-${q.cle}`).fill(toutes[q.cle]);
    }
    throw new Error('les questions ne finissent pas');
}

/** Répondre, puis « Créer ma pratique ». */
async function repondreEtCreer(page, reponses) {
    await repondreAuxQuestions(page, reponses);
    await page.locator('#vs-hybride-creer, #vs-reglages-creer').click();
}

export { repondreAuxQuestions, repondreEtCreer };
