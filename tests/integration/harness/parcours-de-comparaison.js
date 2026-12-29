/**
 * Le parcours « Préparer la comparaison » (Labo › Comparaison › « Des groupes »), joué dans la démo (données fictives).
 * Écrit le 29 déc. 2026 ; `preparerLesEchelles` vient du premier codage du parcours (branche claude/project-thread-z234a5).
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect } from '@playwright/test';
import { attendreApplication } from './attendre-application.js';
import { explorerSeul } from './entree-demo-de-banc.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..', '..'), 'index.html');

export const CLE = 'comparaisonTrimestresAjouts';
export const HYBRIDE = 'trimestre:demo#GC_DEMO';
export const STANDARDS = 'trimestre:demo#GC_DEMO_STD';

export async function entrerDansLaDemo(page, largeur) {
    await page.setViewportSize({ width: largeur || 1180, height: 820 });
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.click('#entete-menu-bouton');
    await page.click('#menu-demo-explorer');
    await expect(page.locator('body')).toHaveClass(/mode-demo/, { timeout: 30000 });
    await explorerSeul(page);
}

/** Attend que toute colonne soit lue (prête, vide ou en échec), et la première prête. */
export async function attendreLesColonnes(page) {
    await page.waitForFunction(() => {
        const c = window.ComparateurTrimestres._etat().calculs;
        return c.length > 0 && c[0].etat === 'pret' && c.every((x) => x.etat !== 'lecture');
    }, null, { timeout: 30000 });
}

/** Ouvre le mode « Des groupes » : le parcours, à sa première étape, le trimestre ouvert dans la première colonne. */
export async function ouvrirLeParcours(page) {
    await page.evaluate(() => { window.afficherSection('labo'); window.afficherSousSection('labo-comparateur'); });
    await page.click('#labo-comparateur [data-comparaison-mode="trimestres"]');
    await attendreLesColonnes(page);
}

export const continuer = (page) => page.click('[data-ct-action="parcours-continuer"]');
export const etat = (page) => page.evaluate(() => window.ComparateurTrimestres._etat());
export const gardes = (page) => page.evaluate(() => window.ComparaisonAjouts.lire());
export const lots = (page) => page.locator('[data-ct-bloc-de-seuils]');

/** Du mode ouvert jusqu'au tableau, sans rien poser : toute échelle sans seuils est laissée sans repère. */
export async function ouvrirLeTableau(page) {
    await ouvrirLeParcours(page);
    await continuer(page);
    const laisser = page.locator('[data-ct-action="parcours-laisser"]');
    while (await laisser.count() > 0) await laisser.first().click();
    await page.locator('[data-ct-action="parcours-voir"]').click();
    await page.waitForSelector('.comptri-ligne-mediane .comparateur-note', { timeout: 30000 });
}

export async function poser(page, lot, suffisance, maitrise) {
    const bloc = page.locator('[data-ct-bloc-de-seuils="' + lot + '"]');
    await bloc.locator('[data-ct-seuil="suffisance"][data-ct-code="' + suffisance + '"]').click();
    await bloc.locator('[data-ct-seuil="maitrise"][data-ct-code="' + maitrise + '"]').click();
}

/** Tout ce que l'appareil garde, clé par clé. */
export async function photoDuStockage(page) {
    return page.evaluate(async () => {
        const photo = {};
        (await db.keys()).forEach((k) => { photo[k] = JSON.stringify(db.getSync(k, null)); });
        return photo;
    });
}
export const clesChangees = (a, b) => Object.keys(Object.assign({}, a, b)).filter((k) => a[k] !== b[k]).sort();

/**
 * Règle les évaluations de la démo sur des échelles fictives, copiées de celle qu'elles emploient, sans seuils :
 * « Fictive un » et « Fictive deux » citées à tour de rôle, « Fictive trois » que rien ne cite.
 * `plage` : la deuxième a d'autres plages. `absente` : l'échelle de la seconde moitié n'existe pas. `partielle` : la
 * première n'a que son seuil minimal de réussite. Rend les codes des niveaux, du plus faible au plus fort.
 */
export async function preparerLesEchelles(page, o) {
    return page.evaluate((o) => {
        const echelles = db.getSync('demo_echellesTemplates', []);
        const evaluations = db.getSync('demo_evaluationsSauvegardees', []);
        const citee = evaluations.map((e) => e.echelleId).filter(Boolean)[0];
        const modele = echelles.find((e) => e.id === citee || e.idOriginal === citee);
        const copie = (id, nom) => {
            const c = JSON.parse(JSON.stringify(modele));
            delete c.idOriginal; delete c.seuilSuffisance; delete c.seuilMaitrise;
            return Object.assign(c, { id, nom });
        };
        const un = copie('FICTIVE_1', 'Fictive un');
        const deux = copie('FICTIVE_2', 'Fictive deux');
        const codes = window.ordonnerNiveauxParPlage(un.niveaux).map((n) => n.code);
        if (o.partielle) un.seuilSuffisance = codes[1];
        if (o.plage) {
            const n = deux.niveaux.slice().sort((a, b) => Number(b.min) - Number(a.min));
            n[0].min = Number(n[0].min) + 1;
            n[1].max = Number(n[1].max) + 1;
        }
        db.setSync('demo_echellesTemplates', echelles.concat([un, deux, copie('FICTIVE_3', 'Fictive trois')]));
        db.setSync('demo_evaluationsSauvegardees', evaluations.map((e, i) => Object.assign({}, e, { echelleId: i % 2 ? (o.absente ? 'NULLE_PART' : 'FICTIVE_2') : 'FICTIVE_1' })));
        return codes;
    }, o || {});
}

/**
 * Charge un fichier anonymisé fictif : un groupe de la démo dont les critères et les cibles ont changé d'identifiant en
 * gardant leur nom (le cas mesuré entre deux trimestres réels). Le sceau est tenu pour bon. Rend la clé de la source.
 */
export async function chargerUnFichierFictif(page, sceau, groupe, suffixe) {
    return page.evaluate(async ({ sceau, groupe, suffixe }) => {
        const lue = await window.Reserve.lireGroupeCoursEnBase('demo', groupe, { avecLaDemo: true });
        const session = window.CodexDataAnonyme.construire([{ meta: lue.meta, donnees: lue.donnees, dossier: lue.dossier }], { pseudonyme: '[enseignant·e]' });
        let texte = JSON.stringify(session.document);
        const ids = [];
        (session.document.bibliotheques.grilles || []).forEach((g) => (g.criteres || []).forEach((c) => { if (c && c.id) ids.push(String(c.id)); }));
        ids.sort((a, b) => b.length - a.length).forEach((id) => { texte = texte.split('"' + id + '"').join('"' + id + suffixe + '"'); });
        const document = JSON.parse(texte);
        window.CodexData.chargerDepuisFichier = async () => document;
        window.CodexData.verifierIntegrite = async () => ({ valide: true, hashAttendu: sceau });
        await window.ComparateurTrimestres._recevoirUnFichier({ name: sceau + '.json' });
        return 'fichier:' + sceau;
    }, { sceau, groupe, suffixe });
}

/**
 * Remplace, au sortir du comptage, les objets suivis de chaque colonne par des objets fictifs : `parSuffixe['']` pour le
 * groupe de la démo, `parSuffixe[suffixe]` pour un fichier de `chargerUnFichierFictif`. Un objet s'écrit
 * `[nom, défi, progression, force, sans repère, { raison: compte }, { avecNiveau, deuxTraces }]` ; `eleves` est le nombre
 * d'élèves de la colonne. Sans le dernier morceau, tout élève situé a un niveau et deux traces.
 */
export async function poserDesObjets(page, parSuffixe, genre) {
    await page.evaluate(({ parSuffixe, genre }) => {
        const vrai = window.__vraiResumer || (window.__vraiResumer = window.ResumeCohorte.resumer);
        window.ResumeCohorte.resumer = (relectures, options) => {
            const r = vrai(relectures, options);
            const ids = [];
            ((options && options.grilles) || []).forEach((g) => (g.criteres || []).forEach((c) => { if (c && c.id) ids.push(String(c.id)); }));
            const suffixe = Object.keys(parSuffixe).filter((s) => s && ids.some((id) => id.endsWith(s)))[0] || '';
            const pose = parSuffixe[suffixe];
            if (!pose) return r;
            return Object.assign({}, r, {
                eleves: pose.eleves,
                objets: pose.objets.map(([nom, defi, progression, force, sansRepere, raisons, su]) => Object.assign({
                    avecNiveau: defi + progression + force, deuxTraces: defi + progression + force,
                    id: nom, nom, genre: genre || 'critere', origines: [], ponderations: [], types: [], descriptions: [],
                    comptes: { defi, progression, force, sansRepere }, raisons: raisons || (sansRepere ? { 'aucun-niveau': sansRepere } : {})
                }, su))
            });
        };
    }, { parSuffixe, genre });
}

/** Le tableau ouvert, avec le groupe de la démo et un fichier fictif par suffixe donné ('_b', '_c', '_d'). */
export async function ouvrirLeTableauAvec(page, suffixes) {
    if (await page.locator('[data-ct-action="parcours-ouvrir"]').count() > 0) await page.click('[data-ct-action="parcours-ouvrir"]');
    else await ouvrirLeParcours(page);
    for (let i = 0; i < suffixes.length; i++) {
        const cle = await chargerUnFichierFictif(page, 'sceau' + suffixes[i], 'GC_DEMO', suffixes[i]);
        const menu = page.locator('[data-ct-source="' + (i + 1) + '"]');
        if (await menu.count() === 0) await page.click('[data-ct-action="ajouter"]');
        await menu.selectOption(cle);
        await page.waitForFunction((n) => window.ComparateurTrimestres._etat().calculs[n].etat === 'pret', i + 1, { timeout: 30000 });
    }
    await page.evaluate(() => window.ComparaisonParcours.allerA(4));
    await page.waitForSelector('.comptri-table');
}
