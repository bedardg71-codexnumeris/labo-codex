import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// 1.299, lot B (25 déc. 2026) — CHANGER DE TRIMESTRE PENDANT UNE ÉCRITURE (#340, #545, #1194).
//
// L'écrasement d'un trimestre par un autre n'a JAMAIS été reproduit. Ce banc sépare donc deux choses.
//   ÉTABLI (premier essai) : une écriture passée par `db.modifier(cle(...))`, le chemin de toutes les écritures de ces
//   trois listes, lit et écrit la clé calculée à l'APPEL. Un changement de trimestre fait pendant que le mutateur attend
//   ne la détourne pas : la liste va au trimestre où le geste a commencé, l'autre trimestre n'est pas touché.
//   PROTECTION (deuxième essai) : l'écrivain qu'on n'a pas trouvé est simulé, une liste lue sous un trimestre puis écrite
//   après le changement, la clé relue. La garde la refuse, l'écran le dit (T4), le refus garde sa trace, et la liste du
//   trimestre d'arrivée est intacte.
// Break-test (25 déc. 2026) : la garde rendue toujours cohérente, le deuxième essai rougit (h2031 porte la liste d'a2030).
// Chromium du conteneur ; Safari reste dû au Mac. Données fictives.

const FAMILLES = ['productions', 'grillesTemplates', 'echellesTemplates'];
const el = (id) => ({ id, nom: 'Élément fictif ' + id, titre: 'Élément fictif ' + id, criteres: [], niveaux: [] });

async function deuxTrimestres(page) {
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(async ({ familles }) => {
        const el = (id) => ({ id, nom: 'Élément fictif ' + id, titre: 'Élément fictif ' + id, criteres: [], niveaux: [] });
        await db.set('trimestres', [
            { id: 'a2030', nom: 'Automne 2030', session: 'A', annee: '2030', actif: true },
            { id: 'h2031', nom: 'Hiver 2031', session: 'H', annee: '2031', actif: false }
        ]);
        await db.set('trimestreActif', 'a2030');
        for (const f of familles) {
            await db.set('a2030_' + f, ['A1', 'A2', 'A3'].map((i) => el(f + '_' + i)));
            await db.set('h2031_' + f, ['H1', 'H2'].map((i) => el(f + '_' + i)));
        }
        await db.flush();
    }, { familles: FAMILLES });
    await page.reload();
    await attendreApplication(page);
    expect(await page.evaluate(() => obtenirTrimestreId())).toBe('a2030');
}

const lire = (page) => page.evaluate(async (familles) => {
    const o = {};
    for (const t of ['a2030', 'h2031']) for (const f of familles) o[t + '_' + f] = ((await db.get(t + '_' + f, [])) || []).filter((x) => String(x.id).startsWith(f + '_')).map((x) => x.id.replace(f + '_', ''));   // le matériel de départ semé au démarrage n'est pas l'objet du banc
    return o;
}, FAMILLES);

test.describe('1.299, lot B — changer de trimestre pendant une écriture', () => {
    test('établi : une écriture par la file (`db.modifier(cle(...))`) va au trimestre où le geste a commencé', async ({ page }) => {
        test.setTimeout(120000);
        await deuxTrimestres(page);
        await page.evaluate(async (familles) => {
            const cleDe = (f) => (f === 'productions' ? getCleProductions() : cle(f));
            let lacher;
            const attente = new Promise((r) => { lacher = r; });
            // Le geste commence sous a2030 ; son mutateur attend (comme un mutateur asynchrone de grilles.js ou d'echelles.js).
            const ecritures = familles.map((f) => db.modifier(cleDe(f), async (lues) => {
                await attente;
                return (lues || []).concat([{ id: f + '_NEUF', nom: 'Ajout fictif', titre: 'Ajout fictif' }]);
            }, []));
            window.changerTrimestreActif('h2031');
            lacher();
            await Promise.all(ecritures);
            await db.flush();
        }, FAMILLES);
        expect(await page.evaluate(() => obtenirTrimestreId())).toBe('h2031');
        const apres = await lire(page);
        for (const f of FAMILLES) {
            expect(apres['a2030_' + f], f + ' : l\'ajout est au trimestre du geste').toEqual(['A1', 'A2', 'A3', 'NEUF']);
            expect(apres['h2031_' + f], f + ' : le trimestre d\'arrivée n\'est pas touché').toEqual(['H1', 'H2']);
        }
        expect(await page.evaluate(() => window.GardeTrimestreQuitte.refus().length), 'aucun refus : rien à refuser').toBe(0);
    });

    test('protection : une liste lue avant le changement et écrite après, la clé relue, est refusée et l\'écran le dit', async ({ page }) => {
        test.setTimeout(120000);
        await deuxTrimestres(page);
        const issues = await page.evaluate(async (familles) => {
            const cleDe = (f) => (f === 'productions' ? getCleProductions() : cle(f));
            const perimees = {};
            familles.forEach((f) => { perimees[f] = db.getSync(cleDe(f), []); });   // lues sous a2030
            window.changerTrimestreActif('h2031');
            const o = {};
            // L'écrivain fautif, sous ses deux formes : l'écriture directe, puis la file dont le mutateur ignore ce qu'elle lit.
            o.directe = familles.map((f) => db.setSync(cleDe(f), perimees[f]));
            o.file = [];
            for (const f of familles) o.file.push(await db.modifier(cleDe(f), () => perimees[f].concat([{ id: f + '_RETOUCHE', nom: 'x', titre: 'x' }]), []));
            await db.flush();
            return { directe: o.directe, file: o.file.map((r) => r === undefined) };
        }, FAMILLES);
        expect(issues.directe, 'db.setSync rend false : l\'appelant sait que rien n\'est écrit').toEqual([false, false, false]);
        expect(issues.file, 'db.modifier rend undefined, comme un mutateur qui renonce').toEqual([true, true, true]);
        const apres = await lire(page);
        for (const f of FAMILLES) {
            expect(apres['h2031_' + f], f + ' : la liste du trimestre d\'arrivée est intacte').toEqual(['H1', 'H2']);
            expect(apres['a2030_' + f], f + ' : celle du trimestre quitté aussi').toEqual(['A1', 'A2', 'A3']);
        }
        await expect(page.locator('body')).toContainText('Luciole n\'a pas enregistré ce changement : il aurait remplacé le contenu d\'un autre trimestre. Recharge la page, puis recommence.');
        if (process.env.CAPTURES_LOT_B) await page.screenshot({ path: path.join(process.env.CAPTURES_LOT_B, 'refus-t4-1280.png') });
        const refus = await page.evaluate(() => window.GardeTrimestreQuitte.refus());
        expect(refus.map((r) => r.cle).sort(), 'chaque refus garde sa trace : deux par liste').toEqual(['h2031_echellesTemplates', 'h2031_echellesTemplates', 'h2031_grillesTemplates', 'h2031_grillesTemplates', 'h2031_productions', 'h2031_productions']);
        await expect(page.getByText('Changement non enregistré'), 'dit une seule fois pour le geste').toHaveCount(1);

        // Les gestes ordinaires du trimestre d'arrivée passent toujours.
        await page.evaluate(async () => { await db.modifier(cle('grillesTemplates'), (l) => l.concat([{ id: 'grillesTemplates_H3', nom: 'Ajout fictif', criteres: [] }]), []); await db.flush(); });
        expect((await lire(page)).h2031_grillesTemplates).toEqual(['H1', 'H2', 'H3']);
    });
});
