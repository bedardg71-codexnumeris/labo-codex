// Session 9 de la nuit du 9 déc. 2026 : #1335, recalcul des évaluations du pack démo par les vrais modules,
// sans rien écrire dans le pack (la démo est activée dans un navigateur jetable). Fichier jamais poussé.
import { test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
test('1335', async ({ page }) => {
  test.setTimeout(180000);
  await page.goto(indexHtml);
  await page.waitForFunction(() => window.dbReady === true && typeof window.activerModeDemo === 'function', null, { timeout: 60000 });
  await page.evaluate(() => window.activerModeDemo());
  await page.waitForFunction(() => window.trimestreActif === 'demo', null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  const r = await page.evaluate(() => {
    const T = window.trimestreActif;
    const k = (n) => (typeof window.cle === 'function' ? window.cle(n) : T + '_' + n);
    const evals = window.db.getSync(k('evaluationsSauvegardees'), []) || [];
    const grilles = window.db.getSync(k('grillesTemplates'), []) || [];
    const prods = window.db.getSync(k('productions'), []) || [];
    const lignes = [];
    for (const e of evals) {
      const g = grilles.find((x) => x.id === e.grilleId);
      const ech = (typeof resoudreEchelleEvaluation === 'function') ? resoudreEchelleEvaluation(e.echelleId) : null;
      const niv = (ech && ech.niveaux) || [];
      let note = null, niveau = null, motif = '';
      if (!g) motif = 'grille introuvable';
      else if (!niv.length) motif = 'échelle introuvable';
      else {
        const p = porteeDepuisEvaluation(e, g, niv);
        let tot = 0, pt = 0;
        p.criteresComptes.forEach(({ critere, valeur }) => { const w = (Number(critere.ponderation) || 0) / 100; tot += valeur * w; pt += w; });
        if (pt > 0) {
          note = tot / pt;
          if (e.plafondNoteCiblee) { const np = niv.find((n) => n.code === e.plafondNoteCiblee); if (np && note > np.max) note = np.max; }
          niveau = niveauDuPourcentage(note, niv) || null;
        } else motif = 'aucun critère compté';
      }
      const ecartsPond = (e.criteres || []).filter((c) => { const gc = g && g.criteres.find((x) => x.id === c.critereId || x.nom === c.critereNom); return gc && c.ponderation != null && Number(c.ponderation) !== Number(gc.ponderation); })
        .map((c) => { const gc = g.criteres.find((x) => x.id === c.critereId || x.nom === c.critereNom); return c.critereNom + ' ' + c.ponderation + '→' + gc.ponderation; });
      lignes.push({ id: e.id, da: e.etudiantDA, nom: e.etudiantNom, groupe: e.groupe, prod: e.productionNom, grille: e.grilleNom || (g && g.nom), echelle: e.echelleId,
        niveaux: (e.criteres || []).map((c) => c.niveauSelectionne + (c.ponderation != null ? '@' + c.ponderation : '')).join(' '),
        algo: !!(e.donneesAlgorithmiques && Object.keys(e.donneesAlgorithmiques).length),
        noteEnr: e.noteFinale, niveauEnr: e.niveauFinal, noteMot: note == null ? null : Math.round(note * 100) / 100, niveauMot: niveau, motif,
        verrou: e.verrouillee === true, ecartsPond });
    }
    // Portrait du groupe : la note du cours par élève, avec la pratique de chaque groupe, avant (pack) et après (notes du moteur, en mémoire seulement).
    const pratiques = window.db.getSync(k('pratiquesConfigurables'), []) || [];
    const groupes = window.db.getSync(k('groupesCours'), []) || window.db.getSync('groupesCours', []) || [];
    const etu = window.db.getSync(k('groupeEtudiants'), []) || [];
    const apres = evals.map((e) => { const l = lignes.find((x) => x.id === e.id); return (l && l.noteMot != null) ? Object.assign({}, e, { noteFinale: Math.round(l.noteMot * 10) / 10, niveauFinal: l.niveauMot }) : e; });
    const portrait = [];
    const pratiqueActiveId = (typeof obtenirConfigPratiqueActive === 'function' && obtenirConfigPratiqueActive()) ? (obtenirConfigPratiqueActive().id || null) : null;
    for (const s of etu) {
      const da = s.da || s.DA; if (!da) continue;
      const res = [];
      for (const p of pratiques) {
        let av = null, ap = null;
        try { const a = simulerIndices(da, p.id); av = a && a.noteFinale != null ? a.noteFinale : (a && a.P != null ? a.P : null); } catch (err) { av = 'erreur ' + err.message; }
        try { const b = simulerIndices(da, p.id, { evaluationsSauvegardees: apres, productions: prods }); ap = b && b.noteFinale != null ? b.noteFinale : (b && b.P != null ? b.P : null); } catch (err) { ap = 'erreur ' + err.message; }
        res.push({ pratique: p.nom, id: p.id, avant: av, apres: ap });
      }
      portrait.push({ da, nom: (s.prenom || '') + ' ' + (s.nom || ''), groupe: s.groupe || s.groupeId || '', res });
    }
    return { T, n: evals.length, pratiqueActiveId, nbPratiques: pratiques.length, nbEtu: etu.length, lignes, portrait, groupes: groupes.length };
  });
  fs.writeFileSync('/tmp/n9/recalcul-1335.json', JSON.stringify(r, null, 1));
});
