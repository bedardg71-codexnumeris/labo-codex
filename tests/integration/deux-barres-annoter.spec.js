import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// LA DEUXIÈME BARRE D'ANNOTER (1.276, lot A ; consigne du 14 déc. 2026, maquette `MAQUETTE-deux-barres`).
//
// Sous la barre des copies : le bouton de mode, Verrouiller, puis les outils de la palette Annotation en une rangée.
// Formes et Lignes tiennent chacune dans un bouton (un toucher reprend la dernière choisie, un second ouvre le menu) ;
// Couleur et Épaisseur ouvrent leur choix ; « Détacher » rend la palette flottante, « Rattacher à la barre » la reprend.
// ⚠ AU DOIGT (`hasTouch`), à 1180 × 820 : c'est l'iPad Air en paysage, et la règle des 44 pt.
//
// Aucun `page.click` ni `waitForTimeout` (règle du 4 septembre). Noms fictifs (règle 6).

test.use({ hasTouch: true, viewport: { width: 1180, height: 820 } });

const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

async function ouvrirAnnoter(page) {
    await page.goto(indexHtml); await page.waitForFunction(() => window.demarrageTermine === true);
    await page.waitForFunction(() => typeof window.db !== 'undefined' && window.db.ready && window.travauxUI && window.travauxStockage
        && typeof window.executerActionEval === 'function', null, { timeout: 30000 });
    await page.evaluate(() => {
        // security-ok: fixtures littérales du banc, aucune source externe.
        const T = 'tdeux', coursId = 'cours-deux';
        const criteres = [{ id: 'c0', nom: 'Contenu', ponderation: 100, type: 'holistique', description: 'x' }];
        const niveaux = [{ code: 'I', nom: 'Insuffisant', min: 0, max: 54, valeurCalcul: 40 }, { code: 'M', nom: 'Maîtrisé', min: 75, max: 100, valeurCalcul: 80 }];
        const noms = [['Attentive', 'Chouette'], ['Patiente', 'Loutre'], ['Courageux', 'Condor']];
        const eleves = noms.map(([nom, prenom], i) => ({ da: 'TD' + i, nom, prenom, groupe: '01', coursId, groupeCoursId: 'GCD' }));
        window.db.setSync('trimestres', [{ id: T, nom: 'Trimestre témoin', annee: 2026, session: 'A', actif: true }]);
        window.db.setSync('cours', [{ id: coursId, codeCours: 'FRA101', titre: 'Écriture et littérature' }]);
        window.db.setSync(T + '_groupesCours', [{ id: 'GCD', trimestreId: T, coursId, groupeNum: '01', pratiqueId: 'sommative', actif: true }]);
        window.db.setSync(T + '_groupeEtudiants', eleves);
        window.db.setSync(T + '_productions', [{ id: 'pD', titre: 'Rédaction', type: 'travail', ponderation: 60, grilleId: 'GD', echelleId: 'ED', groupeCoursId: 'GCD' }]);
        window.db.setSync(T + '_grillesTemplates', [{ id: 'GD', nom: 'Grille témoin', type: 'holistique', criteres }]);
        window.db.setSync(T + '_echellesTemplates', [{ id: 'ED', nom: 'IDME', niveaux }]);
        // La copie 0 est évaluée (le verrou paraît dans la barre) ; les autres, importées.
        window.db.setSync(T + '_evaluationsSauvegardees', [{
            id: 'EVD0', etudiantDA: 'TD0', productionId: 'pD', groupeCoursId: 'GCD', coursId, fichierId: 'FD0', grilleId: 'GD', echelleId: 'ED',
            statutRemise: 'evalue', statutIntegrite: 'recevable', dateEvaluation: '2026-10-15T08:00:00.000Z', noteFinale: 80, niveauFinal: 'M', verrouillee: false,
            criteres: [{ critereId: 'c0', critereNom: 'Contenu', niveauSelectionne: 'M', ponderation: 100, retroaction: '' }],
            retroactionFinale: '', retroactionReecrite: false, pointsAnalytiques: {},
            optionsAffichage: { description: true, objectif: false, tache: false, adresse: false, contexte: false, affichageNote: 'complet' }
        }]);
        window.db.setSync(T + '_fichiersTravaux', eleves.map((e, i) => ({
            id: 'FD' + i, etudiantDA: e.da, productionId: 'pD', coursId, groupeCoursId: 'GCD', nomFichier: 'FICTIF_' + i + '.png', typeMIME: 'image/png', tailleFichier: 70, nombrePages: 1,
            stockage: 'indexeddb', thumbnailDataUrl: '', dateImport: '2026-10-01T12:00:00.000Z', dateModification: '2026-10-01T12:00:00.000Z', source: 'import-local', importePar: 'single', statut: 'present'
        })));
        window.trimestreActif = T;
        window.db.setSync('trimestreActif', T);
        window.db.setSync('infoCours', { id: coursId, codeCours: 'FRA101', groupe: '01', _groupeCoursId: 'GCD' });
        window.db.setSync('groupeCoursActif', { id: 'GCD', trimestreId: T });
        window.definirPreference('accompagnementActif', false); // ses bulles de découverte se posent sur la barre, sans prévenir
        window.definirPreference('barreAnnotationDetachee', false);
    });
    await page.evaluate((png) => {
        const octets = Uint8Array.from(atob(png), (c) => c.charCodeAt(0));
        const copie = new Blob([octets], { type: 'image/png' });
        window.travauxStockage.recupererBlob = async function () { return copie; };
    }, PNG);
    await page.evaluate(() => { if (window.backupReminder) window.backupReminder.reporterApresMiseAJourDuCodex(); });
    await page.evaluate(() => window.afficherSection('evaluations'));
    await page.waitForFunction(() => !!document.querySelector('#section-evaluations.active') && window.travauxUI.getModeCourant() === 'annoter', null, { timeout: 10000 });
    // pause-gardee : l'initialisation du module, lancée à +100 ms (#761), ne laisse aucune trace dans le DOM (mesuré sur 560 ms).
    await page.evaluate(() => new Promise((r) => setTimeout(r, 400)));
    await ouvrirCopie(page, 'FD0');
    // Le rappel « Mets ton codex à jour », reporté : il ne s'ouvre pas entre deux gestes du banc.
    await page.evaluate(() => {
        if (window.backupReminder) window.backupReminder.reporterApresMiseAJourDuCodex();
        const o = document.getElementById('overlay-backup-reminder');
        if (o) o.remove();
    });
}

async function ouvrirCopie(page, id) {
    await page.evaluate((id) => window.travauxUI.ouvrirFichier(id), id);
    await page.waitForFunction((id) => window.travauxVisionneuse.getFichierActuel()?.id === id
        && window.travauxAnnotation.estActif() && document.getElementById('travaux-barre2-outils')?.firstElementChild, id, { timeout: 15000 });
}

const outilActif = (page) => page.evaluate(() => window.travauxOutils.getOutilActif().id);

const pointes = (page) => page.evaluate(() => window.travauxOutils.getFlechePointes());
const menuOuvert = (page, nom) => page.evaluate((nom) => document.getElementById('travaux-barre2-pop-' + nom).classList.contains('ouvert'), nom);
/** L'icône que montre un bouton de famille : le nom de son fichier ; pour une ligne à pointes, dessinée, le compte de ses tracés. */
const iconeDe = (page, famille) => page.evaluate((f) => {
    const icone = document.querySelector('#travaux-barre2-' + f + ' .barre2-famille-icone');
    const img = icone.querySelector('img');
    return img ? img.getAttribute('src').split('/').pop() : 'dessin à ' + icone.querySelectorAll('svg > path').length + ' tracés';
}, famille);

// Les ids que `rafraichirPalette` et `travauxAnnotation` retrouvent : un seul de chacun dans le document, où qu'il soit.
const IDS_UNIQUES = ['travaux-btn-undo', 'travaux-btn-redo', 'travaux-btn-supprimer', 'travaux-btn-dupliquer', 'travaux-slider-epaisseur',
    'travaux-epaisseur-px', 'travaux-apercu-trait', 'travaux-options-fleche', 'travaux-annot-btn-verrou', 'travaux-btn-actions', 'travaux-btn-reglages-annotation'];
const doublons = (page) => page.evaluate((ids) => {
    const outils = ['position', 'selection', 'stylo', 'surligneur', 'texte', 'cercle', 'rectangle', 'polygone', 'fleche', 'pointille', 'ondule'];
    return ids.filter((id) => document.querySelectorAll('#' + id).length !== 1)
        .concat(outils.filter((o) => document.querySelectorAll('.travaux-btn-outil[data-outil="' + o + '"]').length !== 1))
        .concat(document.querySelectorAll('.travaux-btn-couleur').length === 12 ? [] : ['couleurs'])
        .concat(document.querySelectorAll('[data-pointes]').length === 4 ? [] : ['pointes']);
}, IDS_UNIQUES);

test.describe('La deuxième barre d’Annoter', () => {
    test('chaque bouton qui ouvre un choix porte un triangle qui se voit : 10 pt de large, dessiné', async ({ page }) => {
        await ouvrirAnnoter(page);
        // Grégoire, 15 déc., sur l'iPad : « le triangle […] est à peine visible ». À 9 px, le caractère « ▾ » en couvrait 5.
        const triangles = await page.evaluate(() => ['travaux-btn-actions', 'travaux-barre2-formes', 'travaux-barre2-lignes', 'travaux-barre2-couleur', 'travaux-barre2-epaisseur'].map((id) => {
            const bouton = document.getElementById(id);
            const t = bouton.querySelector('.barre2-coin, .barre2-fleche');
            if (!t) return { id, absent: true };
            const r = t.getBoundingClientRect(), rb = bouton.getBoundingClientRect(), s = getComputedStyle(t);
            return { id, largeur: r.width, hauteur: r.height, opacite: s.opacity, peint: s.borderTopColor === getComputedStyle(bouton).color,
                dedans: r.left >= rb.left && r.right <= rb.right && r.top >= rb.top && r.bottom <= rb.bottom };
        }));
        for (const t of triangles) expect(t, t.id).toEqual({ id: t.id, largeur: 10, hauteur: 6, opacite: '1', peint: true, dedans: true });
        // Le libellé du mode se lit toujours avec son triangle : les parcours et les bancs le citent ainsi.
        await expect(page.locator('#travaux-btn-actions')).toHaveText('Annoter ▾');
    });

    test('les boutons semblables sont soudés en bandes arrondies, comme dans la barre du haut ; les menus n’y sont pas rognés', async ({ page }) => {
        await ouvrirAnnoter(page);
        // Grégoire, 15 déc. : « mettre les séries de boutons semblables dans des bandes arrondies comme dans la barre du haut ».
        const bandes = await page.evaluate(() => [...document.querySelectorAll('#travaux-barre2-annoter > .barre2-bande')].map((b) => {
            const boutons = [...b.querySelectorAll('.barre2-btn')].filter((x) => !x.closest('.barre2-pop'));
            const s = getComputedStyle(b), haut = getComputedStyle(document.querySelector('.annot-bande-soudee'));
            return { boutons: boutons.map((x) => x.id || x.dataset.outil).join(' '), rayon: s.borderTopLeftRadius === haut.borderTopLeftRadius, lisere: s.boxShadow !== 'none',
                soudes: boutons.every((x, i) => i === 0 || Math.round(x.getBoundingClientRect().left - boutons[i - 1].getBoundingClientRect().right) === 1) };
        }));
        // L'ordre du 27 déc. 2026 (Grégoire, 13 h 01) : Supprimer et la Gomme rejoignent la Sélection, Annuler et Rétablir les suivent.
        expect(bandes.map((b) => b.boutons)).toEqual(['position selection travaux-btn-dupliquer travaux-btn-supprimer travaux-barre2-gomme', 'travaux-btn-undo travaux-btn-redo',
            'stylo surligneur texte', 'travaux-barre2-formes travaux-barre2-lignes', 'travaux-barre2-couleur travaux-barre2-epaisseur', 'travaux-btn-reglages-annotation travaux-btn-detacher-barre']);
        for (const b of bandes) expect(b, b.boutons).toMatchObject({ rayon: true, lisere: true, soudes: true });
        expect(await page.locator('#travaux-barre2 .barre2-sep').count()).toBe(0);
        // Un menu s'ouvre depuis sa bande, entier : la tuile du bout se touche.
        await page.locator('#travaux-barre2-lignes').tap();
        await page.locator('#travaux-barre2-lignes').tap();
        await page.locator('#travaux-barre2-pop-lignes [data-outil="ondule"]').tap();
        expect(await outilActif(page)).toBe('ondule');
    });

    test('les quatre extrémités sont dessinées de la même main : aucun caractère, donc aucun emoji à la place de « Double »', async ({ page }) => {
        await ouvrirAnnoter(page);
        // Grégoire, 15 déc., sur l'iPad : « ↔ » sortait en emoji, « une apparence différente des deux autres flèches ».
        const lire = () => page.evaluate(() => [...document.querySelectorAll('[data-pointes]')].map((b) => {
            const svg = b.querySelector('svg'), nom = b.querySelector('.annot-tuile-nom');
            return { val: b.dataset.pointes, trait: svg && svg.getAttribute('stroke-width'), couleur: svg && svg.getAttribute('stroke'), traces: svg ? svg.querySelectorAll('path').length : -1,
                hors: b.textContent.replace(nom ? nom.textContent : '', '').trim(), titre: b.title };
        }));
        const attendu = [['debut', 2, 'Pointe au début'], ['double', 3, 'Double pointe'], ['fin', 2, 'Pointe à la fin'], ['aucune', 1, 'Aucune pointe']]
            .map(([val, traces, titre]) => ({ val, trait: '1.5', couleur: 'currentColor', traces, hors: '', titre }));
        expect(await lire(), 'dans le menu Lignes de la barre').toEqual(attendu);
        // Détachée, la palette porte les mêmes dessins.
        await page.evaluate(() => window.travauxOutils.detacherBarreAnnotation());
        await expect(page.locator('#travaux-palette-flottante [data-pointes]')).toHaveCount(4);
        expect(await lire(), 'dans la palette détachée').toEqual(attendu);
    });

    test('attachée à 1180 pt : une rangée sous la barre des copies, le mode en tête, aucun bouton coupé, 44 pt au doigt', async ({ page }) => {
        await ouvrirAnnoter(page);
        const m = await page.evaluate(() => {
            const barre = document.getElementById('travaux-barre2');
            const haut = document.querySelector('.annot-toolbar');
            const rb = barre.getBoundingClientRect();
            const visibles = [...barre.querySelectorAll('button')].filter((b) => b.offsetParent && !b.closest('.actions-dropdown') && !b.closest('.barre2-pop'));
            const r = (el) => el.getBoundingClientRect();
            return {
                coarse: matchMedia('(pointer: coarse)').matches,
                sousLaBarreDesCopies: Math.round(rb.top - r(haut).bottom),
                hauteurBarre: Math.round(rb.height),
                ordre: visibles.map((b) => b.id || b.dataset.outil || b.className.split(' ')[0]),
                coupes: visibles.filter((b) => r(b).left < rb.left - 0.5 || r(b).right > Math.min(rb.right, innerWidth) + 0.5 || r(b).top < rb.top - 0.5 || r(b).bottom > rb.bottom + 0.5).map((b) => b.id || b.dataset.outil),
                rangees: [...new Set(visibles.map((b) => Math.round(r(b).top + r(b).height / 2)))].length,
                sous44: visibles.filter((b) => r(b).height < 40 || r(b).width < 44).map((b) => (b.id || b.dataset.outil) + ' ' + Math.round(r(b).width) + '×' + Math.round(r(b).height)),
                sansNom: visibles.filter((b) => !b.textContent.trim() && !(b.title && b.getAttribute('aria-label') || b.title && b.dataset.outil)).map((b) => b.id || b.dataset.outil),
                modeDansLaBarreDuHaut: !!haut.querySelector('#travaux-btn-actions'),
                mode: document.getElementById('travaux-btn-actions').textContent,
                paletteFlottante: !!document.getElementById('travaux-palette-flottante'),
                libre: window.travauxOutils.mesurerPlaceLibreBarre(),
                effacerDansLeMenuDeLaGomme: !!barre.querySelector('#travaux-barre2-pop-gomme .annot-effacer'),
                effacerAilleurs: barre.querySelectorAll('.annot-effacer').length - 1
            };
        });
        expect(m.coarse).toBe(true); // témoin : sans lui, les cibles font 36 px et ce test ne dit rien de l'iPad
        expect(m.sousLaBarreDesCopies).toBe(0);
        expect(m.ordre).toEqual(['travaux-btn-actions', 'travaux-annot-btn-verrou', 'position', 'selection', 'travaux-btn-dupliquer', 'travaux-btn-supprimer', 'travaux-barre2-gomme',
            'travaux-btn-undo', 'travaux-btn-redo', 'stylo', 'surligneur', 'texte',
            'travaux-barre2-formes', 'travaux-barre2-lignes', 'travaux-barre2-couleur', 'travaux-barre2-epaisseur', 'travaux-btn-reglages-annotation', 'travaux-btn-detacher-barre']);
        // « Effacer la page » n'est plus dans la rangée : il loge dans le menu de la Gomme, et nulle part ailleurs.
        expect(m.effacerDansLeMenuDeLaGomme).toBe(true);
        expect(m.effacerAilleurs).toBe(0);
        expect(m.coupes).toEqual([]);
        expect(m.rangees).toBe(1);
        expect(m.sous44).toEqual([]);
        expect(m.sansNom).toEqual([]);
        expect(m.hauteurBarre).toBeLessThanOrEqual(54);
        expect(m.modeDansLaBarreDuHaut).toBe(false);
        expect(m.mode).toBe('Annoter ▾');
        expect(m.paletteFlottante).toBe(false);
        // Mesuré au cadrage du 27 déc. : 110 px libres avec cet ordre (30 avant). Le plancher laisse une marge aux polices.
        expect(m.libre).toBeGreaterThan(80);
        expect(await doublons(page)).toEqual([]);
        if (process.env.CAPTURES === '1') await page.screenshot({ path: process.env.DOSSIER_CAPTURES + '/deux-barres-annoter-1180.png' });
    });

    test('Gomme : un toucher la prend, un second ouvre « Effacer la page », qui referme le menu et demande avant d’effacer', async ({ page }) => {
        await ouvrirAnnoter(page);
        const gomme = page.locator('#travaux-barre2-gomme');
        await expect(gomme).toHaveAttribute('title', 'Gomme [e]');
        await gomme.tap();
        expect(await outilActif(page)).toBe('gomme');
        expect(await menuOuvert(page, 'gomme')).toBe(false);
        await expect(gomme).toHaveClass(/actif/);
        await gomme.tap();
        expect(await menuOuvert(page, 'gomme')).toBe(true);
        await expect(gomme).toHaveAttribute('aria-expanded', 'true');
        const effacer = page.locator('#travaux-barre2-pop-gomme .annot-effacer');
        await expect(effacer).toHaveText('Effacer la page');
        const cible = await effacer.boundingBox();
        expect(cible.height, 'une cible entière au doigt').toBeGreaterThanOrEqual(44);
        // Une annotation sur la page, pour que le geste ait quelque chose à demander.
        await page.evaluate(() => { window.travauxAnnotation.getAnnotationCourante().pages[0] = { strokes: [{ id: 'S_1', tool: 'stylo', color: '#000', lineWidth: 2, points: [{ x: 0.2, y: 0.2 }, { x: 0.3, y: 0.3 }] }], textAnnotations: [], shapes: [], stickers: [] }; });
        await effacer.tap();
        expect(await menuOuvert(page, 'gomme'), 'le choix referme le menu').toBe(false);
        await expect(page.locator('#ui-dialogue-titre')).toHaveText("Effacer l'annotation de cette page ?");
        expect(await outilActif(page), 'la gomme reste en main').toBe('gomme');
        // Un autre outil la pose ; la touche E la reprend.
        await page.locator('#overlay-ui-dialogue button', { hasText: 'Annuler' }).tap();
        await page.locator('#travaux-barre2-annoter [data-outil="stylo"]').tap();
        expect(await outilActif(page)).toBe('stylo');
        await page.keyboard.press('e');
        expect(await outilActif(page)).toBe('gomme');
    });

    test('Formes : un toucher reprend la dernière choisie, un second ouvre trois tuiles nommées ; le choix referme et se retient', async ({ page }) => {
        await ouvrirAnnoter(page);
        const formes = page.locator('#travaux-barre2-formes');
        await formes.tap();
        expect(await outilActif(page)).toBe('cercle');
        expect(await menuOuvert(page, 'formes')).toBe(false);
        await expect(formes).toHaveClass(/actif/);
        await formes.tap();
        expect(await menuOuvert(page, 'formes')).toBe(true);
        await expect(formes).toHaveAttribute('aria-expanded', 'true');
        expect(await page.evaluate(() => [...document.querySelectorAll('#travaux-barre2-pop-formes .annot-tuile')].map((t) => {
            const r = t.getBoundingClientRect();
            return t.querySelector('.annot-tuile-nom').textContent + (r.width >= 44 && r.height >= 44 ? '' : ' (petite)');
        }))).toEqual(['Cercle', 'Rectangle', 'Polygone']);
        await page.locator('#travaux-barre2-pop-formes [data-outil="rectangle"]').tap();
        expect(await outilActif(page)).toBe('rectangle');
        expect(await menuOuvert(page, 'formes')).toBe(false);
        expect(await iconeDe(page, 'formes')).toBe('rectangle.svg');
        await expect(formes).toHaveAttribute('title', /^Formes : Rectangle/);
        // Un autre outil, puis Formes : le rectangle revient d'un seul toucher, sans menu.
        await page.locator('#travaux-barre2-annoter [data-outil="stylo"]').tap();
        expect(await outilActif(page)).toBe('stylo');
        await expect(formes).not.toHaveClass(/actif/);
        await formes.tap();
        expect(await outilActif(page)).toBe('rectangle');
        expect(await menuOuvert(page, 'formes')).toBe(false);
    });

    test('Lignes : même principe ; son menu porte les Extrémités, qui se règlent menu ouvert ; un toucher sur la copie le referme', async ({ page }) => {
        await ouvrirAnnoter(page);
        const lignes = page.locator('#travaux-barre2-lignes');
        await lignes.tap();
        expect(await outilActif(page)).toBe('fleche');
        expect(await menuOuvert(page, 'lignes')).toBe(false);
        await lignes.tap();
        expect(await menuOuvert(page, 'lignes')).toBe(true);
        expect(await page.evaluate(() => [...document.querySelectorAll('#travaux-barre2-pop-lignes .annot-tuile-nom')].map((n) => n.textContent)))
            .toEqual(['Droite', 'Pointillée', 'Ondulée', 'Début', 'Double', 'Fin', 'Aucune']);
        await page.locator('#travaux-barre2-pop-lignes [data-pointes="double"]').tap();
        expect(await pointes(page)).toBe('double');
        expect(await menuOuvert(page, 'lignes')).toBe(true);
        await expect(page.locator('#travaux-barre2-pop-lignes [data-pointes="double"]')).toHaveClass(/actif/);
        await page.locator('#travaux-barre2-pop-lignes [data-outil="pointille"]').tap();
        expect(await outilActif(page)).toBe('pointille');
        expect(await menuOuvert(page, 'lignes')).toBe(false);
        expect(await iconeDe(page, 'lignes')).toBe('dessin à 3 tracés'); // la pointillée et ses deux pointes (1.278)
        // Rouvert, puis un toucher hors du menu, sur la zone de la copie.
        await lignes.tap();
        expect(await menuOuvert(page, 'lignes')).toBe(true);
        const zone = await page.evaluate(() => { const r = document.getElementById('travaux-zone-canvas').getBoundingClientRect(); return { x: r.left + 40, y: r.bottom - 40 }; });
        await page.touchscreen.tap(zone.x, zone.y);
        expect(await menuOuvert(page, 'lignes')).toBe(false);
        expect(await pointes(page)).toBe('double');
    });

    test('Lignes montre l’extrémité choisie : la flèche se voit sur le bouton, dans la teinte des autres icônes, et se dit dans sa bulle', async ({ page }) => {
        await ouvrirAnnoter(page);
        // Grégoire, 16 déc. : « on affiche les outils formes et lignes de la dernière façon dont ils ont été utilisés (ex. : flèche) ».
        const lignes = page.locator('#travaux-barre2-lignes');
        expect(await iconeDe(page, 'lignes'), 'témoin : sans pointe, l’icône du fichier').toBe('ligne.svg');
        await lignes.tap();
        await lignes.tap();
        const attendus = { fin: ['dessin à 2 tracés', 'pointe à la fin'], double: ['dessin à 3 tracés', 'double pointe'], debut: ['dessin à 2 tracés', 'pointe au début'] };
        const dessins = {};
        for (const val of Object.keys(attendus)) {
            await page.locator('#travaux-barre2-pop-lignes [data-pointes="' + val + '"]').tap();
            expect(await iconeDe(page, 'lignes'), val).toBe(attendus[val][0]);
            expect(await lignes.getAttribute('title'), val).toContain('Droite, ' + attendus[val][1]);
            dessins[val] = await page.evaluate(() => [...document.querySelectorAll('#travaux-barre2-lignes svg > path')].map((t) => t.getAttribute('d')).join(' | '));
        }
        expect(dessins.debut, 'la pointe du début n’est pas celle de la fin').not.toBe(dessins.fin);
        // Le dessin a la taille et la teinte des icônes voisines (même classe, même filtre), bouton actif ou non.
        const mesure = () => page.evaluate(() => {
            const d = document.querySelector('#travaux-barre2-lignes svg'), v = document.querySelector('#travaux-barre2-formes img');
            const r = d.getBoundingClientRect(), rv = v.getBoundingClientRect();
            return { taille: r.width === rv.width && r.height === rv.height && r.width > 0, filtre: getComputedStyle(d).filter };
        });
        const actif = await mesure();
        expect(actif.taille).toBe(true);
        await page.locator('#travaux-barre2-pop-lignes [data-outil="ondule"]').tap();
        expect(await iconeDe(page, 'lignes'), 'l’ondulée garde la pointe').toBe('dessin à 2 tracés');
        await page.locator('#travaux-barre2-annoter [data-outil="stylo"]').tap();
        const repos = await mesure();
        expect(repos.taille).toBe(true);
        expect(repos.filtre).toBe(await page.evaluate(() => getComputedStyle(document.querySelector('#travaux-barre2-formes img')).filter));
        // « Aucune » rend l'icône du fichier.
        await lignes.tap();
        await lignes.tap();
        await page.locator('#travaux-barre2-pop-lignes [data-pointes="aucune"]').tap();
        expect(await iconeDe(page, 'lignes')).toBe('vague.svg');
    });

    test('le dernier trait revient : forme, ligne, extrémité, couleur et épaisseur, d’un outil à l’autre et après un rechargement', async ({ page }) => {
        await ouvrirAnnoter(page);
        // Grégoire, 16 déc. : « Je voudrais que la couleur et l’épaisseur du trait suivent la même règle. »
        const epaisseur = () => page.evaluate(() => window.travauxOutils.getEpaisseurActive());
        const regler = async (n) => { await page.evaluate((n) => window.travauxOutils.setEpaisseurActive(n), n); };
        const stylo = page.locator('#travaux-barre2-annoter [data-outil="stylo"]');
        const formes = page.locator('#travaux-barre2-formes'), lignes = page.locator('#travaux-barre2-lignes');
        await stylo.tap();
        const departStylo = await epaisseur();
        await regler(departStylo + 3);
        // Formes : le rectangle, à 6. Lignes : l'ondulée à double pointe, à 4. Couleur : le vert.
        await formes.tap();
        const departFormes = await epaisseur();
        expect(departFormes, 'témoin : le stylo n’a pas donné son épaisseur aux formes').not.toBe(departStylo + 3);
        await formes.tap();
        await page.locator('#travaux-barre2-pop-formes [data-outil="rectangle"]').tap();
        await regler(6);
        await lignes.tap();
        expect(await epaisseur(), 'les lignes ont leur épaisseur à elles').toBe(departFormes);
        await lignes.tap();
        await page.locator('#travaux-barre2-pop-lignes [data-pointes="double"]').tap();
        await page.locator('#travaux-barre2-pop-lignes [data-outil="ondule"]').tap();
        await regler(4);
        await page.locator('#travaux-barre2-couleur').tap();
        await page.locator('#travaux-barre2-pop-couleur [data-couleur="#22c55e"]').tap();
        // D'un outil à l'autre : chacun retrouve la sienne (avant le lot, l'épaisseur de départ revenait à chaque outil).
        await stylo.tap();
        expect(await epaisseur()).toBe(departStylo + 3);
        await formes.tap();
        expect(await epaisseur()).toBe(6);
        await page.locator('#travaux-barre2-annoter [data-outil="selection"]').tap();

        // Rechargée : la page repart de l'outil de départ, et les boutons montrent ce qu'on a laissé.
        await ouvrirAnnoter(page);
        expect(await outilActif(page), 'témoin : aucun outil de dessin n’est repris d’office').not.toBe('rectangle');
        expect(await iconeDe(page, 'formes')).toBe('rectangle.svg');
        expect(await iconeDe(page, 'lignes')).toBe('dessin à 3 tracés');
        expect(await pointes(page)).toBe('double');
        expect(await page.evaluate(() => window.travauxOutils.getCouleurActive())).toBe('#22c55e');
        expect(await page.evaluate(() => getComputedStyle(document.getElementById('travaux-barre2-pastille')).backgroundColor)).toBe('rgb(34, 197, 94)');
        await expect(page.locator('#travaux-barre2-pop-lignes [data-pointes="double"]')).toHaveClass(/actif/);
        await page.locator('#travaux-barre2-annoter [data-outil="stylo"]').tap();
        expect(await epaisseur()).toBe(departStylo + 3);
        await page.locator('#travaux-barre2-lignes').tap();
        expect(await outilActif(page)).toBe('ondule');
        expect(await epaisseur()).toBe(4);
        expect(await page.evaluate(() => +document.getElementById('travaux-slider-epaisseur').value)).toBe(4);
        // La ligne gardée donne de nouveau son trait à la forme fermée : ce que le bouton montre est ce qui se trace.
        await page.locator('#travaux-barre2-formes').tap();
        expect(await outilActif(page)).toBe('rectangle');
        expect(await epaisseur()).toBe(6);
        expect(await page.evaluate(() => window.travauxOutils.traitPourFormeFermee(window.travauxOutils.getOutilActif()))).toBe('ondule');
    });

    test('un dernier trait abîmé ne pose ni outil, ni couleur, ni épaisseur inconnus : le départ reste', async ({ page }) => {
        await ouvrirAnnoter(page);
        await page.evaluate(() => window.definirPreference('traitAnnotation', { formes: 'stylo', lignes: '<img>', pointes: 'partout', couleur: 'red;x', epaisseurs: { stylo: 900, lignes: 'gros', formes: -4 } }));
        await ouvrirAnnoter(page);
        expect(await iconeDe(page, 'formes')).toBe('cercle.svg');
        expect(await iconeDe(page, 'lignes')).toBe('ligne.svg');
        expect(await pointes(page)).toBe('aucune');
        expect(await page.evaluate(() => window.travauxOutils.getCouleurActive())).toBe('#3b82f6');
        await page.locator('#travaux-barre2-annoter [data-outil="stylo"]').tap();
        expect(await page.evaluate(() => window.travauxOutils.getEpaisseurActive()), 'ramenée dans l’étendue du stylo').toBe(8);
        await page.locator('#travaux-barre2-formes').tap();
        expect(await page.evaluate(() => window.travauxOutils.getEpaisseurActive())).toBe(1);
        await page.locator('#travaux-barre2-lignes').tap();
        expect(await page.evaluate(() => window.travauxOutils.getEpaisseurActive())).toBe(2);
    });

    test('Couleur : la pastille ouvre douze couleurs en deux rangées de six ; Épaisseur : −, la glissière et +, la valeur suit', async ({ page }) => {
        await ouvrirAnnoter(page);
        await page.locator('#travaux-barre2-annoter [data-outil="stylo"]').tap();
        await page.locator('#travaux-barre2-couleur').tap();
        expect(await menuOuvert(page, 'couleur')).toBe(true);
        const grille = await page.evaluate(() => {
            const c = [...document.querySelectorAll('#travaux-barre2-pop-couleur .travaux-btn-couleur')];
            const hauts = [...new Set(c.map((b) => Math.round(b.getBoundingClientRect().top)))];
            return { nb: c.length, rangees: hauts.length, parRangee: c.filter((b) => Math.round(b.getBoundingClientRect().top) === hauts[0]).length,
                petit: c.filter((b) => b.getBoundingClientRect().width < 44 || b.getBoundingClientRect().height < 44).length };
        });
        expect(grille).toEqual({ nb: 12, rangees: 2, parRangee: 6, petit: 0 });
        await page.locator('#travaux-barre2-pop-couleur [data-couleur="#22c55e"]').tap();
        expect(await page.evaluate(() => window.travauxOutils.getCouleurActive())).toBe('#22c55e');
        expect(await menuOuvert(page, 'couleur')).toBe(false);
        expect(await page.evaluate(() => getComputedStyle(document.getElementById('travaux-barre2-pastille')).backgroundColor)).toBe('rgb(34, 197, 94)');

        await page.locator('#travaux-barre2-epaisseur').tap();
        expect(await menuOuvert(page, 'epaisseur')).toBe(true);
        const avant = await page.evaluate(() => window.travauxOutils.getEpaisseurActive());
        await page.locator('#travaux-barre2-pop-epaisseur [aria-label="Plus épais"]').tap();
        await page.locator('#travaux-barre2-pop-epaisseur [aria-label="Plus épais"]').tap();
        await page.locator('#travaux-barre2-pop-epaisseur [aria-label="Plus fin"]').tap();
        const apres = await page.evaluate(() => ({ e: window.travauxOutils.getEpaisseurActive(), glissiere: +document.getElementById('travaux-slider-epaisseur').value,
            px: document.getElementById('travaux-epaisseur-px').textContent, attendu: window.travauxOutils.getEpaisseurReellePixels() + ' px',
            dansLeBouton: !!document.querySelector('#travaux-barre2-epaisseur #travaux-epaisseur-px') }));
        expect(apres.e).toBe(avant + 1);
        expect(apres.glissiere).toBe(avant + 1);
        expect(apres.px).toBe(apres.attendu);
        expect(apres.dansLeBouton).toBe(true);
        expect(await menuOuvert(page, 'epaisseur')).toBe(true); // elle se règle menu ouvert
    });

    test('Détacher : la palette flottante revient, la barre garde le mode et Verrouiller ; Rattacher à la barre : l’inverse ; le choix reste', async ({ page }) => {
        await ouvrirAnnoter(page);
        await page.locator('#travaux-barre2-annoter [data-outil="surligneur"]').tap();
        await page.locator('#travaux-btn-detacher-barre').tap();
        const detachee = await page.evaluate(() => {
            const barre = document.getElementById('travaux-barre2');
            const p = document.getElementById('travaux-palette-flottante');
            return {
                pref: window.obtenirPreference('barreAnnotationDetachee'),
                barre: [...barre.querySelectorAll('button')].filter((b) => b.offsetParent && !b.closest('.actions-dropdown')).map((b) => b.id),
                note: (document.getElementById('travaux-barre2-note') || {}).textContent,
                palette: !!p && p.offsetParent !== null,
                premierBouton: p ? p.querySelector('.palette-flottante-contenu button').textContent : null,
                version: p ? !!p.querySelector('.palette-bouton-version') : null,
                actif: p ? [...p.querySelectorAll('.travaux-btn-outil.actif')].map((b) => b.dataset.outil) : null
            };
        });
        expect(detachee).toEqual({ pref: true, barre: ['travaux-btn-actions', 'travaux-annot-btn-verrou'], note: 'Outils dans la palette détachée',
            palette: true, premierBouton: 'Rattacher à la barre', version: true, actif: ['surligneur'] });
        expect(await doublons(page)).toEqual([]);
        // La palette détachée a ses deux versions, comme avant.
        await page.locator('#travaux-palette-flottante .palette-bouton-version').tap();
        expect(await page.evaluate(() => document.getElementById('travaux-palette-flottante').classList.contains('annotation-compacte'))).toBe(true);
        expect(await page.evaluate(() => document.querySelector('#travaux-palette-flottante .palette-flottante-contenu button').textContent)).toBe('Rattacher à la barre');
        expect(await doublons(page)).toEqual([]);
        await page.locator('#travaux-palette-flottante .palette-bouton-version').tap();
        // Le choix reste à la copie suivante.
        await ouvrirCopie(page, 'FD1');
        expect(await page.evaluate(() => ({ palette: !!document.getElementById('travaux-palette-flottante'), barre: !!document.getElementById('travaux-barre2-annoter') })))
            .toEqual({ palette: true, barre: false });
        expect(await doublons(page).then((d) => d.filter((x) => x !== 'travaux-annot-btn-verrou'))).toEqual([]);

        await page.locator('#travaux-btn-rattacher-barre').tap();
        expect(await page.evaluate(() => ({
            pref: window.obtenirPreference('barreAnnotationDetachee'), palette: !!document.getElementById('travaux-palette-flottante'),
            barre: !!document.getElementById('travaux-barre2-annoter'), note: !!document.getElementById('travaux-barre2-note'),
            actif: [...document.querySelectorAll('#travaux-barre2 .travaux-btn-outil.actif')].map((b) => b.dataset.outil)
        }))).toEqual({ pref: false, palette: false, barre: true, note: false, actif: ['surligneur'] });
        expect(await doublons(page)).toEqual([]);
    });

    test('les raccourcis ne dépendent pas de l’endroit : Déplacer, Sélection et Ondulée par leur touche, la barre suit', async ({ page }) => {
        await ouvrirAnnoter(page);
        const touches = await page.evaluate(() => ['position', 'selection', 'ondule'].map((id) => window.travauxOutils.obtenirRaccourciPourItem(id)));
        expect(touches.every((t) => typeof t === 'string' && t.length === 1), 'témoin : les trois outils ont une touche').toBe(true);
        await page.locator('#travaux-barre2-annoter [data-outil="stylo"]').tap();
        await page.keyboard.press(touches[1]);
        expect(await outilActif(page)).toBe('selection');
        await expect(page.locator('#travaux-barre2-annoter [data-outil="selection"]')).toHaveClass(/actif/);
        await page.keyboard.press(touches[2]);
        expect(await outilActif(page)).toBe('ondule');
        await expect(page.locator('#travaux-barre2-lignes')).toHaveClass(/actif/);
        expect(await iconeDe(page, 'lignes')).toBe('vague.svg');
        await page.keyboard.press(touches[0]);
        expect(await outilActif(page)).toBe('position');
        await expect(page.locator('#travaux-barre2-annoter [data-outil="position"]')).toHaveClass(/actif/);
        await expect(page.locator('#travaux-barre2-lignes')).not.toHaveClass(/actif/);
        // La lettre est écrite au coin du bouton, comme dans la palette.
        expect(await page.evaluate(() => document.querySelector('#travaux-barre2-annoter [data-outil="selection"] .raccourci-badge').textContent.toLowerCase())).toBe(touches[1].toLowerCase());
    });

    test('en Évaluer, la barre garde le bouton de mode, son menu entier, et cache les outils d’Annoter ; ils reviennent', async ({ page }) => {
        await ouvrirAnnoter(page);
        await page.locator('#travaux-btn-actions').tap();
        expect(await page.evaluate(() => [...document.querySelectorAll('#travaux-barre2 #travaux-actions-dropdown .actions-item')].map((b) => b.textContent.trim())))
            .toEqual(['Annoter', 'Évaluer', 'Production de référence', 'Exporter cette production…', 'Modifier']);
        expect(await page.evaluate(() => document.querySelectorAll('#travaux-barre2 #travaux-fond-swatches .travaux-fond-swatch').length)).toBe(12);
        await page.locator('#travaux-btn-evaluer').tap();
        await page.waitForFunction(() => window.travauxUI.getModeCourant() === 'evaluer' && window.travauxBarreEvaluer.estMontee(), null, { timeout: 10000 });
        const enEvaluer = await page.evaluate(() => {
            const vis = (el) => !!el && el.offsetParent !== null;
            return { mode: document.getElementById('travaux-btn-actions').textContent, bouton: vis(document.getElementById('travaux-btn-actions')),
                outils: vis(document.getElementById('travaux-barre2-annoter')) };
        });
        expect(enEvaluer).toEqual({ mode: 'Évaluer ▾', bouton: true, outils: false });
        await page.locator('#travaux-btn-actions').tap();
        await page.locator('#travaux-btn-annoter').tap();
        await page.waitForFunction(() => window.travauxUI.getModeCourant() === 'annoter' && document.getElementById('travaux-barre2-annoter')?.offsetParent != null, null, { timeout: 10000 });
        expect(await page.evaluate(() => document.getElementById('travaux-btn-actions').textContent)).toBe('Annoter ▾');
        expect(await doublons(page)).toEqual([]);
    });

    // ↻ 23 déc. 2026 (1.289) : la Modélisation a maintenant la deuxième barre, montée par le même code ; la palette
    // flottante « d'avant, verrou compris » n'existe plus. Voir `modelisation-jumelle-d-annoter.spec.js`.

    test('à 820 pt (portrait) : la barre passe sur deux rangées, aucun bouton coupé (le choix du portrait reste ouvert)', async ({ page }) => {
        await page.setViewportSize({ width: 820, height: 1180 });
        await ouvrirAnnoter(page);
        const m = await page.evaluate(() => {
            const barre = document.getElementById('travaux-barre2');
            const rb = barre.getBoundingClientRect();
            const visibles = [...barre.querySelectorAll('button')].filter((b) => b.offsetParent && !b.closest('.actions-dropdown') && !b.closest('.barre2-pop'));
            const r = (el) => el.getBoundingClientRect();
            return { coupes: visibles.filter((b) => r(b).left < -0.5 || r(b).right > innerWidth + 0.5 || r(b).bottom > rb.bottom + 0.5).length,
                // Le mode et Verrouiller restent à gauche, au milieu ; les outils passent sur deux rangées à leur droite.
                rangees: [...new Set(visibles.filter((b) => b.closest('#travaux-barre2-annoter')).map((b) => Math.round(r(b).top + r(b).height / 2)))].length, nb: visibles.length };
        });
        if (process.env.CAPTURES === '1') await page.screenshot({ path: process.env.DOSSIER_CAPTURES + '/deux-barres-annoter-820.png' });
        expect(m.nb).toBe(18);
        expect(m.coupes).toBe(0);
        expect(m.rangees).toBe(2);
        // Un menu ouvert au bout de la rangée ne sort pas de l'écran.
        await page.locator('#travaux-barre2-epaisseur').tap();
        expect(await page.evaluate(() => { const r = document.getElementById('travaux-barre2-pop-epaisseur').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })).toBe(true);
    });
});
