// Session 9 de la nuit du 9 déc. 2026 : #1146, captures avant / après (maquettes posées dans la page au moment de la
// capture, aucun fichier de l'application modifié). Fichier jetable.
import { test } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const OUT = process.env.OUT || '/tmp/n9/shots';
async function demo(page) {
  await page.setViewportSize({ width: 1180, height: 820 });
  await page.goto(indexHtml);
  await page.waitForFunction(() => window.dbReady === true && typeof window.activerModeDemo === 'function', null, { timeout: 60000 });
  await page.evaluate(() => window.activerModeDemo());
  await page.waitForFunction(() => window.trimestreActif === 'demo', null, { timeout: 60000 });
  await page.waitForTimeout(1200);
}
async function aller(page, s, ss) { await page.evaluate(([s, ss]) => window.naviguerVers(s, ss), [s, ss]); await page.waitForTimeout(900); }
test('1146', async ({ page }) => {
  test.setTimeout(240000);
  await demo(page);
  // Référence : la barre du Trimestre
  await aller(page, 'calendrier', 'trimestre');
  await page.screenshot({ path: `${OUT}/1146-0-reference-barre-trimestre.png` });
  // Déjà sur le composant : Conception › Grilles
  await aller(page, 'conception', 'grille-criteres');
  await page.screenshot({ path: `${OUT}/1146-1-deja-grilles.png` });
  // Évaluation › Préparer, avant
  await aller(page, 'evaluations', 'importer');
  await page.screenshot({ path: `${OUT}/1146-2-avant-preparer.png`, fullPage: false });
  // Après : la chaîne commune au-dessus du pipeline, les pastilles numérotées masquées
  await page.evaluate(() => {
    const page_ = document.querySelector('#evaluations-contenu-import .pipeline-page');
    if (!page_) return;
    const nav = document.createElement('nav');
    nav.className = 'barre-convergence'; nav.setAttribute('aria-label', 'Étapes de la préparation');
    nav.style.margin = '8px 0 16px';
    const ent = page_.querySelector('.travaux-import-header');
    (ent ? ent.after(nav) : page_.prepend(nav));
    window.ChaineEtapes.dessiner(nav, [
      { id: 'fichiers', libelle: 'Fichiers', reglee: false, info: '0 en file' },
      { id: 'traitement', libelle: 'Traitement', reglee: false, info: '' },
      { id: 'association', libelle: 'Association', reglee: false, info: '' },
      { id: 'import', libelle: 'Prêtes à annoter', reglee: false, info: '', arrivee: true }
    ], { surClic: () => {} });
    document.querySelectorAll('#evaluations-contenu-import .zero-state-etapes, #evaluations-contenu-import .pipeline-etape-numero').forEach((e) => { e.style.display = 'none'; });
  });
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/1146-2-apres-preparer.png` });
  // L'assistant de pratique, avant
  await page.evaluate(() => window.ouvrirWizardV2());
  await page.waitForSelector('#wizard-v2-titre'); await page.waitForTimeout(500);
  await page.locator('#modalWizardPratiqueV2 .wizard-v2-radio-card:has(input[value="decrire"])').click();
  await page.locator('#wizard-v2-btn-suivant').click(); await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/1146-3-avant-assistant.png` });
  await page.evaluate(() => {
    const dots = document.getElementById('wizard-v2-dots'); if (!dots) return;
    const nav = document.createElement('nav'); nav.className = 'barre-convergence'; nav.setAttribute('aria-label', "Étapes de l'assistant");
    nav.style.margin = '6px 0 10px';
    dots.after(nav); dots.style.display = 'none';
    window.ChaineEtapes.dessiner(nav, [
      { id: 'entree', libelle: 'Départ', reglee: true, info: 'Décrire' },
      { id: 'note', libelle: 'La note', reglee: false, info: 'en cours' },
      { id: 'famille', libelle: 'Famille', reglee: false, info: '' },
      { id: 'reglages', libelle: 'Réglages', reglee: false, info: '' },
      { id: 'recap', libelle: 'Récapitulatif', reglee: false, info: '', arrivee: true }
    ], { surClic: () => {}, ouverte: 'note' });
  });
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/1146-3-apres-assistant.png` });
  await page.keyboard.press('Escape');
  await page.evaluate(() => { const m = document.getElementById('modalWizardPratiqueV2'); if (m) { m.style.display = 'none'; m.classList.remove('active','visible','ouvert'); } document.querySelectorAll('.modal-backdrop, .modal-overlay').forEach((e) => { e.style.display = 'none'; }); });
  await page.waitForTimeout(300);
  // Conception › Mon matériel, tel quel
  await aller(page, 'conception', 'materiel');
  await page.screenshot({ path: `${OUT}/1146-4-mon-materiel.png` });
});
