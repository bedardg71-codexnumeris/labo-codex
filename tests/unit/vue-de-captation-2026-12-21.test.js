/**
 * VUE DE CAPTATION, PREMIER TEMPS (consigne du 20 déc. 2026, approuvée par Grégoire ; décisions D11 à D19).
 *
 * A. La bascule entre trois vues : la règle du démarrage (jamais la vue de départ d'un codex qui n'a rien, jamais la
 *    marque d'un fichier), et les deux autres vues inchangées.
 * B. Le menu du groupe : les groupes-cours de l'enseignant·e (ni service, ni groupe retiré de l'en-tête) ; le choix
 *    passe par le chemin de l'en-tête (`changerGroupeCoursActifV2`), et la vue n'écrit rien elle-même.
 * C. La porte d'« Observer » suit la pratique : « Par standards » → `TableauCibles.observer` ; sinon
 *    `ObserverCriteres.ouvrir`. Sans groupe choisi : rien ne s'ouvre.
 * D. L'écran : le titre, le menu, les deux gestes ; les noms échappés ; sans groupe, les gestes inertes.
 * E. Les mots C1 à C6 de la consigne, mot pour mot ; index.html porte la ligne du menu, la section, la ligne de retour ;
 *    `js/config.js` et `js/navigation.js` ne connaissent pas la vue (zones protégées, non touchées).
 *
 * Noms manifestement fictifs (règle 6). Break-tests (21 déc. 2026) : rapport, § « Vérification adverse ».
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';
import { tranche } from './_helpers/tranche.js';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');
const D = chargerScript('js/vue-simple-donnees.js', {}).VueSimpleDonnees;

const COURS = [
    { id: 'c-fra', codeCours: 'FRA-101', nomCours: 'Écriture fictive' },
    { id: 'c-chi', codeCours: 'CHI-201', nomCours: 'Chimie fictive' },
    { id: 'c-ortho', nomCours: 'Orthopédagogie fictive', nature: 'service' }
];
const GROUPES = [
    { id: 'GC_A', coursId: 'c-fra', groupeNum: '00001', pratiqueId: 'p-niveaux' },
    { id: 'GC_B', coursId: 'c-chi', groupeNum: '00002', pratiqueId: 'p-cibles' },
    { id: 'GC_S', coursId: 'c-ortho', groupeNum: '00001' },
    { id: 'GC_RETIRE', coursId: 'c-fra', groupeNum: '00009', dansSidebar: false }
];

let base, ecritures, appels, hote, parStandards;
function monter({ actif = { id: 'GC_A' }, trimestres = [{ id: 'T', actif: true }], photo = true } = {}) {
    base = { trimestres, cours: COURS, T_groupesCours: GROUPES, groupeCoursActif: actif };
    ecritures = []; appels = []; hote = { innerHTML: '' }; parStandards = false;
    const classes = new Set(['vue-captation']);
    const document = {
        readyState: 'complete', addEventListener() {}, querySelectorAll: () => [],
        getElementById: (id) => (id === 'captation-contenu' ? hote : null),
        body: { classList: { contains: (c) => classes.has(c) } }
    };
    const win = { scrollTo() {} };
    if (photo) win.PhotoCopie = { ouvrir: (...a) => appels.push(['PhotoCopie.ouvrir', a]) };
    win.ObserverCriteres = { estParStandards: () => parStandards, ouvrir: (g) => { appels.push(['ObserverCriteres.ouvrir', g]); return 'criteres'; } };
    win.TableauCibles = { observer: (g) => { appels.push(['TableauCibles.observer', g]); return 'cibles'; } };
    chargerScript('js/vue-captation.js', {
        document,
        echapperHtml: (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
        db: { getSync: (k, d) => (k in base ? base[k] : d), setSync: (k, v) => { ecritures.push(k); base[k] = v; } },
        cle: (k) => 'T_' + k,
        afficherSection: (s) => appels.push(['afficherSection', s]),
        changerGroupeCoursActifV2: async (id) => { appels.push(['changerGroupeCoursActifV2', id]); base.groupeCoursActif = { id }; }
    }, win);
    return { V: win.VueCaptation, classes };
}

describe('A. La bascule entre trois vues', () => {
    it('la troisième valeur existe, à côté des deux autres', () => {
        expect(D.VUES).toEqual({ SIMPLE: 'simple', ETENDUE: 'etendue', CAPTATION: 'captation' });
    });
    it('choisie et offerte, la vue de captation se retrouve au démarrage', () => {
        expect(D.vueAuDemarrage({ choix: 'captation', vide: false, demoOuverte: false, captationOfferte: true })).toBe('captation');
        expect(D.vueAuDemarrage({ choix: 'captation', vide: true, demoOuverte: true, pilote: true, captationOfferte: true })).toBe('captation');
    });
    it('jamais la vue de départ d\'un codex qui n\'a rien : le choix ne compte plus, la règle d\'avant s\'applique', () => {
        expect(D.vueAuDemarrage({ choix: 'captation', vide: true, demoOuverte: false, captationOfferte: false })).toBe('simple');
        expect(D.vueAuDemarrage({ choix: 'captation', vide: false, demoOuverte: false, captationOfferte: false })).toBe('etendue');
        expect(D.vueAuDemarrage({ choix: 'captation', vide: false, demoOuverte: false, marque: 'simple', captationOfferte: false })).toBe('simple');
    });
    it('sans ce choix, rien ne mène à la vue de captation : ni un groupe offert, ni la marque d\'un fichier', () => {
        expect(D.vueAuDemarrage({ choix: null, vide: false, demoOuverte: false, captationOfferte: true })).toBe('etendue');
        expect(D.vueAuDemarrage({ choix: null, vide: false, demoOuverte: false, marque: 'captation', captationOfferte: true })).toBe('etendue');
        expect(D.vueAuDemarrage({ choix: 'simple', vide: false, demoOuverte: false, captationOfferte: true })).toBe('simple');
        expect(D.vueAuDemarrage({ choix: 'etendue', vide: true, demoOuverte: false, captationOfferte: true })).toBe('etendue');
    });
    it('la vue est posée par le module des deux autres : une classe du body, le choix dans localStorage, rien dans db', () => {
        const source = lire('js/vue-simple.js');
        expect(source).toContain("document.body.classList.toggle('vue-captation', _estCaptation());");
        // La marque du fichier reste « simple » ou « étendue » : la vue de captation ne voyage pas avec le fichier.
        expect(source).toContain('function vueCourante() { return estSimple() ? D().VUES.SIMPLE : D().VUES.ETENDUE; }');
        // Le module de la vue n'écrit dans aucun stockage.
        const vue = lire('js/vue-captation.js');
        expect(vue).not.toMatch(/setSync|\.modifier\(|modifierEtAnnoncer|localStorage|sessionStorage|indexedDB/);
    });
});

describe('B. Le menu du groupe', () => {
    beforeEach(() => { monter(); });
    it('les groupes offerts : ceux de l\'enseignant·e, sans le service ni le groupe retiré de l\'en-tête', () => {
        const { V } = monter();
        expect(V.groupesOfferts(GROUPES, COURS).map((g) => g.id)).toEqual(['GC_A', 'GC_B']);
        expect(V.groupesOfferts(null, null)).toEqual([]);
        expect(V.estOfferte()).toBe(true);
    });
    it('aucun trimestre actif, ou seulement un service : la vue ne s\'offre pas', () => {
        expect(monter({ trimestres: [] }).V.estOfferte()).toBe(false);
        const { V } = monter();
        base.T_groupesCours = [GROUPES[2]];
        expect(V.estOfferte()).toBe(false);
    });
    it('choisir un groupe passe par le chemin de l\'en-tête ; la vue n\'écrit rien elle-même', async () => {
        const { V } = monter();
        await V.changerGroupe({ value: 'GC_B' });
        expect(appels.filter((a) => a[0] === 'changerGroupeCoursActifV2')).toEqual([['changerGroupeCoursActifV2', 'GC_B']]);
        expect(ecritures).toEqual([]);
        expect(hote.innerHTML).toContain('<option value="GC_B" selected>');
        await V.changerGroupe({ value: '' });
        expect(appels.filter((a) => a[0] === 'changerGroupeCoursActifV2')).toHaveLength(1);
    });
    it('afficher, photographier, observer, revenir : aucune écriture', () => {
        const { V } = monter();
        V.afficher(); V.photographier(); V.observer(null); V.revenir(); V.apresImport();
        expect(ecritures).toEqual([]);
        expect(appels.filter((a) => a[0] === 'afficherSection').every((a) => a[1] === 'captation')).toBe(true);
    });
    it('un service actif : aucun groupe n\'est choisi, le menu attend, les gestes ne font rien', () => {
        const { V } = monter({ actif: { id: 'GC_S' } });
        V.afficher();
        expect(hote.innerHTML).toContain('<option value="" selected>— Choisir —</option>');
        V.photographier();
        expect(V.observer(null)).toBe(null);
        expect(appels.filter((a) => a[0] !== 'afficherSection')).toEqual([]);
    });
});

describe('C. La porte d\'« Observer » suit la pratique', () => {
    it('la règle, pure', () => {
        const { V } = monter();
        expect(V.porteObserver({ parStandards: true })).toBe('cibles');
        expect(V.porteObserver({ parStandards: false })).toBe('criteres');
        expect(V.porteObserver(null)).toBe('criteres');
    });
    it('« Par standards » : l\'écran du tableau des cibles ; toute autre pratique : les critères', () => {
        const { V } = monter();
        const bouton = { focus() {} };
        parStandards = true;
        expect(V.observer(bouton)).toBe('cibles');
        parStandards = false;
        expect(V.observer(bouton)).toBe('criteres');
        expect(appels).toEqual([['TableauCibles.observer', bouton], ['ObserverCriteres.ouvrir', bouton]]);
    });
    it('« Photographier une production » ouvre la fenêtre sans argument : elle demande l\'étudiant·e et la production', () => {
        const { V } = monter();
        V.photographier();
        expect(appels).toEqual([['PhotoCopie.ouvrir', []]]);
    });
    it('`TableauCibles.observer` : la porte du tableau, son contexte, et le mot du tableau quand il serait vide', () => {
        const dits = [], ouverts = [];
        let contexte = { etat: 'cibles', donnees: { configuration: { ensembleCiblesId: 'ens-1', echelleId: 'ech-1' } }, etudiants: [{ da: '9000001' }] };
        const win = {
            TableauNotation: { construireContexte: () => contexte, MOTS: { aucunEleve: 'Aucun·e étudiant·e dans ce groupe.' } },
            ObservationCibles: { ouvrir: (ctx, retour) => { ouverts.push([ctx, retour]); return 'fenetre'; } },
            uiDialogues: { informer: (o) => dits.push(o) }
        };
        const source = lire('js/tableau-cibles.js');
        const debut = source.indexOf('    function observer(retour) {');
        const corps = source.slice(debut, source.indexOf('\n    }\n', debut) + 6);
        expect(debut).toBeGreaterThan(0);
        let vide;
        const observer = new Function('window', 'completerContexte', 'MOTS', `${corps}\nreturn observer;`)(
            win, (b) => Object.assign({}, b, { vide, cibles: [{ id: 'c1' }], ensemble: { id: 'ens-1' } }), { observer: 'Observer' });
        const bouton = { focus() {} };
        expect(observer(bouton)).toBe('fenetre');
        expect(ouverts).toHaveLength(1);
        expect(ouverts[0][0].etat).toBe('cibles');
        expect(ouverts[0][1]).toBe(bouton);
        vide = 'Aucune cible pour l\'instant.';
        expect(observer(bouton)).toBe(null);
        expect(dits).toEqual([{ titre: 'Observer', message: 'Aucune cible pour l\'instant.' }]);
        expect(ouverts).toHaveLength(1);
        contexte = { etat: 'ok' };
        expect(observer(bouton)).toBe(null);
        expect(ouverts).toHaveLength(1);
    });
});

describe('D. L\'écran', () => {
    it('le titre, le menu du groupe, les deux gestes : rien d\'autre', () => {
        const { V } = monter();
        const html = V.construireHTML({ groupes: [{ id: 'GC_A', nom: 'FRA-101 · gr. 00001' }, { id: 'GC_B', nom: 'CHI-201 · gr. 00002' }], actifId: 'GC_B', photo: true });
        expect(html.match(/<h2[^>]*>([^<]*)<\/h2>/)[1]).toBe('Captation');
        expect(html.match(/<label[^>]*>([^<]*)<\/label>/)[1]).toBe('Groupe');
        expect([...html.matchAll(/<button[^>]*>([^<]*)<\/button>/g)].map((m) => m[1])).toEqual(['Photographier une production', 'Observer']);
        expect([...html.matchAll(/<option value="([^"]*)"( selected)?>/g)].map((m) => [m[1], !!m[2]])).toEqual([['GC_A', false], ['GC_B', true]]);
        expect(html).not.toMatch(/disabled|<table|onclick=/);
        expect(html).toContain('data-on-change="VueCaptation.changerGroupe"');
    });
    it('sans groupe choisi : « — Choisir — », les deux gestes inertes', () => {
        const { V } = monter();
        const html = V.construireHTML({ groupes: [{ id: 'GC_A', nom: 'A' }], actifId: null, photo: true });
        expect(html).toContain('<option value="" selected>— Choisir —</option>');
        expect(html.match(/<button[^>]* disabled>/g)).toHaveLength(2);
    });
    it('le nom d\'un groupe est échappé ; sans le module de la photo, son bouton n\'est pas dessiné', () => {
        const { V } = monter();
        const html = V.construireHTML({ groupes: [{ id: 'GC"A', nom: '<img src=x onerror=1>' }], actifId: 'GC"A', photo: false });
        expect(html).not.toContain('<img');
        expect(html).toContain('&lt;img src=x onerror=1&gt;');
        expect(html).toContain('value="GC&quot;A"');
        expect([...html.matchAll(/<button[^>]*>([^<]*)<\/button>/g)].map((m) => m[1])).toEqual(['Observer']);
    });
    it('le nom par défaut d\'un groupe (menu de l\'en-tête pas encore peuplé) : le code du cours et le groupe', () => {
        const { V } = monter();
        expect(V.nomParDefaut(GROUPES[0], COURS)).toBe('FRA-101 · gr. 00001');
        V.afficher();
        expect(hote.innerHTML).toContain('>FRA-101 · gr. 00001</option>');
        expect(hote.innerHTML).not.toContain('Orthopédagogie fictive');
    });
    it('après une importation : retour à la vue si elle est prise, rien sinon', () => {
        const { V, classes } = monter();
        V.apresImport();
        expect(appels).toEqual([['afficherSection', 'captation']]);
        classes.delete('vue-captation');
        V.apresImport();
        expect(appels).toHaveLength(1);
    });
});

describe('E. Les mots, la page, les zones protégées', () => {
    it('les mots approuvés, mot pour mot ; jamais les noms de travail', () => {
        const { V } = monter();
        // 21 déc. 2026 (Grégoire) : la fonction s'appelle « Captation » ; plus de ligne au menu, donc plus de mots de menu.
        expect(V.MOTS.ligneMenu).toBeUndefined();
        expect(V.MOTS.sousLigneMenu).toBeUndefined();
        expect(V.MOTS.titre).toBe('Captation');
        expect(V.MOTS.revenir).toBe('Revenir à la captation');
        expect(V.MOTS.groupe).toBe('Groupe');
        expect(V.MOTS.photographier).toBe('Photographier une production');
        expect(V.MOTS.observer).toBe('Observer');
        expect(Object.values(V.MOTS).join(' ')).not.toMatch(/satellite|Luciole entière/i);
    });
    it('les mots repris sont ceux de leur module', () => {
        const { V } = monter();
        expect(lire('js/photo-copie.js')).toContain(`titrePhoto: '${V.MOTS.photographier}'`);
        expect(lire('js/photo-copie.js')).toContain(`choisirEleve: '${V.MOTS.choisir}'`);
        expect(lire('js/observation-criteres.js')).toContain(`observer: '${V.MOTS.observer}'`);
        expect(lire('js/tableau-cibles.js')).toContain(`observer: '${V.MOTS.observer}'`);
    });
    it('index.html : aucune ligne au menu de l\'en-tête (21 déc.), la section, la ligne de retour, le module avant vue-simple.js', () => {
        const page = lire('index.html');
        expect(page).not.toContain('menu-vue-captation');
        expect(page).not.toContain('data-param="captation"');
        expect(page).toContain('<span data-captation-mot="revenir">Revenir à la captation</span>');
        expect(page).toContain('<section id="section-captation" class="section section-vue-captation"><div id="captation-contenu" class="vc-page"></div></section>');
        expect(page).toContain('data-action="VueCaptation.revenir"');
        expect(page.indexOf('js/vue-captation.js?v=')).toBeGreaterThan(0);
        expect(page.indexOf('js/vue-captation.js?v=')).toBeLessThan(page.indexOf('js/vue-simple.js?v='));
        expect(page.indexOf('css/vue-captation.css?v=')).toBeGreaterThan(page.indexOf('css/orthopedagogie.css?v='));
    });
    it('l\'accueil : la carte « Captation » prend la place de « Listes » dès que la vue s\'offre ; sans groupe, « Listes » reste', () => {
        const source = lire('js/accueil-aujourdhui.js');
        expect(source).toContain("{ action: 'VueCaptation.ouvrir', icone: 'ico-acc-image', titre: 'Captation', desc: 'Photographier une production ou observer, en classe.', bouton: 'Ouvrir la captation' }");
        const corps = tranche(source, 'function outilsOfferts()', 'function genererOutils()');
        const OUTILS = [{ titre: 'Préparation' }, { titre: 'Listes' }, { titre: 'Travaux' }];
        const OUTIL_CAPTATION = { titre: 'Captation' };
        const offerts = (offerte) => new Function('OUTILS', 'OUTIL_CAPTATION', 'window', corps + '; return outilsOfferts();')(
            OUTILS, OUTIL_CAPTATION, { VueCaptation: { carteOfferte: () => offerte } }).map((t) => t.titre);
        expect(offerts(true)).toEqual(['Préparation', 'Captation', 'Travaux']);
        expect(offerts(false)).toEqual(['Préparation', 'Listes', 'Travaux']);
        expect(new Function('OUTILS', 'OUTIL_CAPTATION', 'window', corps + '; return outilsOfferts();')(OUTILS, OUTIL_CAPTATION, {}).map((t) => t.titre))
            .toEqual(['Préparation', 'Listes', 'Travaux']);
    });
    it('la carte ouvre la vue par la bascule des vues, qui ne la pose que si elle s\'offre', () => {
        const { V } = monter();
        expect(typeof V.ouvrir).toBe('function');
        expect(lire('js/vue-captation.js')).toContain("window.VueSimple.basculer('captation')");
    });
    it('22 déc. : la carte attend la première production du trimestre ; la vue garde sa règle', () => {
        const { V } = monter();
        expect(V.estOfferte()).toBe(true);
        expect(V.carteOfferte(), 'un groupe, aucune production : « Listes » reste').toBe(false);
        base.T_productions = [];
        expect(V.carteOfferte()).toBe(false);
        base.T_productions = [{ id: 'P1', titre: 'Analyse 1' }];
        expect(V.carteOfferte()).toBe(true);
        const sans = monter({ trimestres: [] });
        base.T_productions = [{ id: 'P1' }];
        expect(sans.V.carteOfferte(), 'une production sans groupe : la vue ne s\'offre pas, la carte non plus').toBe(false);
    });
    it('22 déc. : l\'écran porte la sortie « Revenir à l\'accueil », qui reprend la vue étendue à l\'accueil', () => {
        const { V } = monter();
        expect(V.MOTS.accueil).toBe('Revenir à l’accueil');
        const html = V.construireHTML({ groupes: [], actifId: null, photo: true });
        expect(html).toContain('data-action="VueCaptation.quitter"');
        expect(html.indexOf('VueCaptation.quitter')).toBeLessThan(html.indexOf('vc-titre'));
        const vues = [];
        const { V: V2 } = monter();
        V2.quitter();   // sans VueSimple : ne jette pas, ramène à l'accueil
        expect(appels).toContainEqual(['afficherSection', 'accueil']);
        expect(lire('js/vue-captation.js')).toContain("window.VueSimple.basculer('etendue')");
        expect(vues).toEqual([]);
    });
    it('zones protégées : js/config.js et js/navigation.js ne connaissent pas la vue', () => {
        expect(lire('js/config.js')).not.toMatch(/captation/i);
        expect(lire('js/navigation.js')).not.toMatch(/captation/i);
    });
});
