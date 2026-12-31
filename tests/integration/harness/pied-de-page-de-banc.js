// =======================================================================
// LE PIED DE PAGE DE L'ACCUEIL (29 DÉCEMBRE 2026, #1354 et #1284)
// =======================================================================
// Ce que les essais garantissent : ce que le pied montre depuis le 13 déc. 2026 (1.273.3), sans mesure au point près.
//   · « Luciole, bêta publique », la version et le build du code chargé ;
//   · « Nouveautés », qui ouvre les nouveautés ;
//   · ↻ 30 déc. 2026 : plus de lien vers le blogue ; son logo et sa devise sont dans « Soutenir » (modal-soutien.spec.js) ;
//   · ↻ 30 déc. 2026 (Grégoire) : le point lumineux à gauche du texte ; l'ensemble centré, sans débordement ni recouvrement.
import { expect } from '@playwright/test';

export async function jugerLePied(page, contexte) {
    const pied = page.locator('.accueil-pied');
    await expect(pied, contexte).toBeVisible();

    // Le contenu. La version et le build se lisent de version.js : ceux du code chargé.
    const attendu = await page.evaluate(() => `Luciole, bêta publique ${window.__VERSION__.beta} · build ${window.__VERSION__.build}`);
    expect(attendu).toMatch(/^Luciole, bêta publique \d+\.\d+\.\d+ · build \d{4}-\d{4}$/);   // « build », lu au lecteur d'écran
    await expect(pied.locator('.accueil-pied-version')).toHaveText(attendu);
    // Sans la pastille, dont le banc est `pages-sans-doublons-2026-11-07`.
    const nouveautes = pied.getByRole('button', { name: /^Nouveautés( \(disponibles\))?$/ });
    await expect(nouveautes).toBeVisible();
    await expect(pied.getByRole('link')).toHaveCount(0);
    await expect(pied).not.toContainText('Réfléchir');
    const point = pied.locator('.accueil-pied-logo:visible');
    await expect(point).toHaveCount(1);
    await expect.poll(() => point.evaluate((i) => i.complete && i.naturalWidth > 0), { message: contexte + ' : le point lumineux est chargé' }).toBe(true);

    // La mise en page : le point, puis le texte à sa droite, l'ensemble centré dans le pied, rien ne déborde.
    const g = await page.evaluate(() => {
        const boite = (s) => { const r = document.querySelector('.accueil-pied ' + s).getBoundingClientRect(); return { haut: r.top, bas: r.bottom, gauche: r.left, droite: r.right }; };
        const point = () => { const r = [...document.querySelectorAll('.accueil-pied .accueil-pied-logo')].find((i) => i.offsetWidth).getBoundingClientRect(); return { haut: r.top, bas: r.bottom, gauche: r.left, droite: r.right }; };
        const p = document.querySelector('.accueil-pied').getBoundingClientRect();
        // La ligne : du premier au dernier de ses morceaux, qu'ils tiennent côte à côte ou l'un sous l'autre.
        const v = boite('.accueil-pied-version'), n = boite('.accueil-pied-lien');
        const ligne = { haut: Math.min(v.haut, n.haut), bas: Math.max(v.bas, n.bas), gauche: Math.min(v.gauche, n.gauche), droite: Math.max(v.droite, n.droite) };
        return {
            pied: { gauche: p.left, droite: p.right },
            ligne, point: point(), ensemble: boite('.accueil-pied-luciole'),
            versionEtLienSeCouvrent: v.gauche < n.droite && n.gauche < v.droite && v.haut < n.bas - 1 && n.haut < v.bas - 1,
            pageDeborde: document.documentElement.scrollWidth > window.innerWidth
        };
    });
    const milieu = (b) => (b.gauche + b.droite) / 2;
    const hauteurDuMilieu = (b) => (b.haut + b.bas) / 2;
    expect(Math.abs(milieu(g.ensemble) - milieu(g.pied)), `${contexte} : l'ensemble, centré`).toBeLessThanOrEqual(2);
    expect(g.point.gauche >= g.pied.gauche - 1 && g.ligne.droite <= g.pied.droite + 1, `${contexte} : dans le pied`).toBe(true);
    expect(g.ligne.gauche, `${contexte} : le texte à droite du point lumineux`).toBeGreaterThanOrEqual(g.point.droite);
    expect(Math.abs(hauteurDuMilieu(g.point) - hauteurDuMilieu(g.ligne)), `${contexte} : le point à mi-hauteur du texte`).toBeLessThanOrEqual(5);
    expect(g.versionEtLienSeCouvrent, `${contexte} : la version et « Nouveautés » ne se couvrent pas`).toBe(false);
    expect(g.pageDeborde, `${contexte} : aucun débordement horizontal`).toBe(false);

    // Le geste.
    const fenetre = page.locator('#modalNouveautes');
    await expect(fenetre).toBeHidden();
    await nouveautes.click();
    await expect(fenetre, `${contexte} : « Nouveautés » ouvre les nouveautés`).toBeVisible();
    await fenetre.locator('[data-action="fermerModalNouveautes"]').first().click();
    await expect(fenetre).toBeHidden();
}
