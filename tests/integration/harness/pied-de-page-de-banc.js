// =======================================================================
// LE PIED DE PAGE DE L'ACCUEIL (29 DÉCEMBRE 2026, #1354 et #1284)
// =======================================================================
// Ce que les essais garantissent : ce que le pied montre depuis le 13 déc. 2026 (1.273.3), sans mesure au point près.
//   · « Luciole, bêta publique », la version et le build du code chargé ;
//   · « Nouveautés », qui ouvre les nouveautés ;
//   · le logo de Codex Numeris, lien vers le blogue, et sa devise ;
//   · le tout centré, dans l'ordre, sans débordement ni recouvrement.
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
    const blogue = pied.getByRole('link', { name: 'Codex Numeris, le blogue (s’ouvre dans un nouvel onglet)' });
    await expect(blogue).toBeVisible();
    await expect(blogue).toHaveAttribute('href', 'https://codexnumeris.org');
    await expect(blogue).toHaveAttribute('rel', /noopener/);
    await expect.poll(() => blogue.locator('img').evaluate((i) => i.complete && i.naturalWidth > 0), { message: contexte + ' : le logo est chargé' }).toBe(true);
    await expect(pied.locator('.accueil-pied-tagline')).toHaveText('Réfléchir, expérimenter, partager.');

    // La mise en page : chaque bloc centré dans le pied, l'un sous l'autre, rien ne déborde.
    const g = await page.evaluate(() => {
        const boite = (s) => { const r = document.querySelector('.accueil-pied ' + s).getBoundingClientRect(); return { haut: r.top, bas: r.bottom, gauche: r.left, droite: r.right }; };
        const p = document.querySelector('.accueil-pied').getBoundingClientRect();
        // La ligne : du premier au dernier de ses morceaux, qu'ils tiennent côte à côte ou l'un sous l'autre.
        const v = boite('.accueil-pied-version'), n = boite('.accueil-pied-lien');
        const ligne = { haut: Math.min(v.haut, n.haut), bas: Math.max(v.bas, n.bas), gauche: Math.min(v.gauche, n.gauche), droite: Math.max(v.droite, n.droite) };
        return {
            pied: { gauche: p.left, droite: p.right },
            blocs: { ligne, logo: boite('.accueil-pied-logo-link'), devise: boite('.accueil-pied-tagline') },
            versionEtLienSeCouvrent: v.gauche < n.droite && n.gauche < v.droite && v.haut < n.bas - 1 && n.haut < v.bas - 1,
            pageDeborde: document.documentElement.scrollWidth > window.innerWidth
        };
    });
    const milieu = (b) => (b.gauche + b.droite) / 2;
    for (const [nom, b] of Object.entries(g.blocs)) {
        expect(Math.abs(milieu(b) - milieu(g.pied)), `${contexte} : ${nom}, centré`).toBeLessThanOrEqual(2);
        expect(b.gauche >= g.pied.gauche - 1 && b.droite <= g.pied.droite + 1, `${contexte} : ${nom}, dans le pied`).toBe(true);
    }
    expect(g.blocs.logo.haut, `${contexte} : le logo sous la version`).toBeGreaterThanOrEqual(g.blocs.ligne.bas - 1);
    expect(g.blocs.devise.haut, `${contexte} : la devise sous le logo`).toBeGreaterThanOrEqual(g.blocs.logo.bas - 1);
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
