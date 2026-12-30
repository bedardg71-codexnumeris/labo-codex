// Tableau blanc, lot B2 (28 déc. 2026) — les objets autres que le trait : forme, texte, tampon (js/tableau-blanc-contenu.js).
// Leur boîte, les toucher, les déplacer, les agrandir, et défaire. Le trait, l'historique de base et la liste des
// tableaux sont jugés dans tableau-blanc-tableaux.test.js. Module pur : aucun canevas ici.
// BREAK-TESTS (28 déc. 2026) : `decale` qui change l'objet reçu au lieu d'une copie → « déplacer rend une copie » ;
// `echanger` qui pousse au bout de la liste → « garde son rang » ; la courbe ignorée de `touche` → « une flèche
// courbe se touche sur sa courbe » ; la marge du texte retirée de `boiteDe` → « la boîte d'un texte monte ».
import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

const C = chargerScript('js/tableau-blanc-contenu.js', {}).TableauBlancContenu;

const trait = (id, p = [0, 0, 0, 100, 0, 0]) => ({ id, k: 'trait', o: 'stylo', c: '#111111', e: 2, p });
const forme = (id, type, plus = {}) => Object.assign({ id, k: 'forme', type, color: '#111111', lineWidth: 2, x1: 0, y1: 0, x2: 100, y2: 50 }, plus);
const texte = (id, plus = {}) => Object.assign({ id, k: 'texte', x: 10, y: 100, text: 'Bonjour', fontSize: 20, color: '#111111' }, plus);
const tampon = (id, plus = {}) => Object.assign({ id, k: 'tampon', autocollantId: 'A1', x: 200, y: 200, width: 40, height: 30 }, plus);

describe('tableau blanc · reconnaître un objet', () => {
    it('forme, texte et tampon sont connus ; un objet abîmé ou d\'un type à venir ne l\'est pas, et reste dans le contenu', () => {
        expect(C.estConnu(forme('f', 'rectangle'))).toBe(true);
        expect(C.estConnu(texte('t'))).toBe(true);
        expect(C.estConnu(tampon('s'))).toBe(true);
        expect(C.estConnu({ id: 'x', k: 'forme', type: 'ligne', x1: 0, y1: 0, x2: 'dix', y2: 0 })).toBe(false);
        expect(C.estConnu({ id: 'v', k: 'video', src: 'film' })).toBe(false);
        const coins = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 50 }];
        expect(C.estConnu(forme('p', 'polygone', { sommets: coins }))).toBe(true);
        for (const sommets of [undefined, coins.slice(1), [coins[0], coins[1], { x: 5 }], [coins[0], coins[1], null]]) {
            expect(C.estConnu(forme('p', 'polygone', { sommets }))).toBe(false);
        }
        const lu = C.normaliser({ version: 1, objets: [forme('f', 'ligne'), { id: 'v', k: 'video' }] });
        expect(lu.objets.map((o) => o.id)).toEqual(['f', 'v']);
    });

    it('ligne, flèche, vague, pointillé et surlignage droit sont des lignes ; un rectangle ou un code ne l\'est pas', () => {
        ['ligne', 'fleche', 'ondule', 'pointille', 'surligneur'].forEach((t) => expect(C.estLigne(forme('f', t)), t).toBe(true));
        ['rectangle', 'cercle', 'polygone', 'errfr_3', 'crochet'].forEach((t) => expect(C.estLigne(forme('f', t)), t).toBe(false));
    });
});

describe('tableau blanc · la boîte d\'un objet', () => {
    it('une forme tracée de droite à gauche a une boîte à l\'endroit ; la courbe et les sommets comptent', () => {
        expect(C.boiteDe(forme('f', 'ligne', { x1: 100, y1: 50, x2: 0, y2: 0 }))).toEqual([0, 0, 100, 50]);
        expect(C.boiteDe(forme('f', 'fleche', { y2: 0, cx: 50, cy: -40 }))).toEqual([0, -40, 100, 0]);
        expect(C.boiteDe(forme('f', 'polygone', { sommets: [{ x: -10, y: 0 }, { x: 50, y: 80 }, { x: 100, y: 0 }] }))).toEqual([-10, 0, 100, 80]);
    });

    it('⭐ la boîte d\'un texte monte d\'une hauteur de lettre au-dessus de sa ligne de base, et suit la mesure reçue', () => {
        expect(C.boiteDe(texte('t'), () => ({ largeur: 70, hauteur: 26 }))).toEqual([10, 80, 80, 106]);
        const estimee = C.boiteDe(texte('t', { text: 'ab\ncd' }));
        expect(estimee[1]).toBe(80);
        expect(estimee[3] - estimee[1]).toBeCloseTo(52);
        expect(C.boiteDe(texte('t', { width: 300 }))[2]).toBe(310);
    });

    it('l\'étendue compte tous les objets connus, épaisseur comprise, et ignore les inconnus', () => {
        const e = C.etendue([trait('a'), tampon('s'), { id: 'v', k: 'video', x: 9000, y: 9000 }]);
        expect(e).toEqual([-2, -2, 240, 230]);
        expect(C.etendue([{ id: 'v', k: 'video' }])).toBeNull();
    });
});

describe('tableau blanc · la marge d\'une vidéo (lot D-b)', () => {
    const video = (id, plus = {}) => Object.assign({ id, k: 'video', nom: 'film.mp4', taille: 1, duree: 9, x: 100, y: 50, l: 200, r: 0.5 }, plus);
    const enMarge = (id, plus = {}) => Object.assign(trait(id, [220, 40, 0, 260, 40, 0]), { sur: 'v', sl: 200, t: 2, enMarge: true }, plus);
    const image = (id) => ({ id, k: 'image', img: 'I', x: 250, y: 0, l: 300, r: 1 });

    it('elle est à droite de la vidéo, large de 0,6 fois elle, et n\'est ouverte que si l\'objet le dit', () => {
        expect(C.boiteDeLaMarge(video('v'))).toEqual([300, 50, 420, 150]);
        expect([undefined, false, 'oui', true].map((marge) => C.margeOuverte(video('v', { marge })))).toEqual([false, false, false, true]);
        expect(C.margeOuverte(Object.assign(image('i'), { marge: true }))).toBe(false);
    });

    it('ce qui commence dedans va à sa vidéo ; fermée, au tableau ou à l\'image dessous ; une autre vidéo passe devant', () => {
        const ou = (liste, x, y) => { const a = C.attacheAuPoint(liste, x, y); return a && [a.support.id, a.enMarge]; };
        const ouverte = video('v', { marge: true });
        expect(ou([ouverte], 350, 100)).toEqual(['v', true]);
        expect(ou([ouverte], 200, 100)).toEqual(['v', false]);
        expect(ou([ouverte], 421, 100)).toBeNull();
        expect(ou([ouverte], 350, 151)).toBeNull();
        expect(ou([video('v')], 350, 100)).toBeNull();
        expect(ou([ouverte, image('i')], 350, 100)).toEqual(['v', true]);
        expect(ou([video('v'), image('i')], 350, 100)).toEqual(['i', false]);
        expect(ou([video('w', { x: 320 }), ouverte], 350, 100)).toEqual(['w', false]);
    });

    it('l\'étendue compte une marge ouverte en entier, et rien de ce qui est dans une marge fermée ; le marqueur demeure', () => {
        expect(C.etendue([video('v', { marge: true })])).toEqual([100, 50, 420, 150]);
        const liste = [video('v'), enMarge('a')];
        expect(C.etendue(liste)).toEqual([100, 50, 300, 150]);
        expect(C.estEnMargeFermee(liste[1], liste)).toBe(true);
        expect(C.marqueursDe(liste, 'v')).toEqual([2]);
        const ouverte = [video('v', { marge: true }), enMarge('a')];
        expect(C.estEnMargeFermee(ouverte[1], ouverte)).toBe(false);
    });

    it('déplacé, un objet attaché suit son milieu : dans la marge, sur l\'image ; ailleurs ou marge fermée, il ne change pas', () => {
        const passe = (o, marge = true) => C.accorderALaMarge(o, [video('v', { marge }), o]).enMarge;
        const a = (x, plus) => enMarge('a', Object.assign({ p: [x, 40, 0, x + 40, 40, 0] }, plus));
        expect(passe(a(50))).toBe(undefined);
        expect(passe(a(230, { enMarge: undefined }))).toBe(true);
        expect(passe(a(400))).toBe(true);
        expect(passe(a(400, { enMarge: undefined }))).toBe(undefined);
        expect(passe(a(50), false)).toBe(true);
        expect(C.accorderALaMarge(trait('libre', [320, 100, 0, 340, 100, 0]), [video('v', { marge: true })]).enMarge).toBe(undefined);
    });
});

describe('tableau blanc · toucher', () => {
    it('une ligne se touche près de son tracé, pas dans le vide de sa boîte', () => {
        const l = forme('l', 'ligne', { x2: 100, y2: 100 });
        expect(C.touche(l, 50, 52, 4)).toBe(true);
        expect(C.touche(l, 90, 10, 4)).toBe(false);
    });

    it('⭐ une flèche courbe se touche sur sa courbe, pas sur la droite entre ses bouts', () => {
        const f = forme('f', 'fleche', { y2: 0, cx: 50, cy: 80 });
        expect(C.touche(f, 50, 40, 4), 'le sommet de la courbe').toBe(true);
        expect(C.touche(f, 50, 0, 4), 'le milieu de la droite').toBe(false);
    });

    it('une forme fermée, un code, un texte et un tampon se touchent dans leur boîte ; un trait, sur son tracé', () => {
        expect(C.touche(forme('r', 'rectangle'), 50, 25, 4)).toBe(true);
        expect(C.touche(forme('c', 'errfr_2', { x2: 30, y2: 30 }), 15, 15, 4)).toBe(true);
        expect(C.touche(tampon('s'), 220, 215, 4)).toBe(true);
        expect(C.touche(tampon('s'), 260, 215, 4)).toBe(false);
        expect(C.touche(trait('a'), 50, 3, 4)).toBe(true);
        expect(C.touche(trait('a'), 50, 12, 4)).toBe(false);
        expect(C.touche(trait('p', [5, 5, 0]), 6, 6, 4), 'un point seul').toBe(true);
    });

    it('⭐ le point prend l\'objet du DESSUS ; le rectangle prend tout ce qu\'il croise', () => {
        const liste = [forme('dessous', 'rectangle'), forme('dessus', 'rectangle', { x1: 40, x2: 140 }), { id: 'v', k: 'video' }];
        expect(C.objetAuPoint(liste, 60, 25, 4).id).toBe('dessus');
        expect(C.objetAuPoint(liste, 10, 25, 4).id).toBe('dessous');
        expect(C.objetAuPoint(liste, 500, 500, 4)).toBeNull();
        expect(C.objetsDansLeRectangle(liste, [120, 60, 90, -10]).map((o) => o.id)).toEqual(['dessous', 'dessus']);
        expect(C.objetsDansLeRectangle(liste, [130, 0, 200, 50]).map((o) => o.id)).toEqual(['dessus']);
    });
});

describe('tableau blanc · déplacer, agrandir', () => {
    it('⭐ déplacer rend une copie : l\'objet d\'avant n\'est pas changé (c\'est lui qu\'Annuler remet)', () => {
        const f = forme('f', 'fleche', { cx: 50, cy: 80 });
        const d = C.decale(f, 10, -5);
        expect([d.x1, d.y1, d.x2, d.y2, d.cx, d.cy]).toEqual([10, -5, 110, 45, 60, 75]);
        expect([f.x1, f.cx]).toEqual([0, 50]);
        expect(d.id).toBe('f');
        const t = trait('a');
        expect(C.decale(t, 1, 2).p).toEqual([1, 2, 0, 101, 2, 0]);
        expect(t.p).toEqual([0, 0, 0, 100, 0, 0]);
        expect(C.decale(texte('t'), 5, 5)).toMatchObject({ x: 15, y: 105, text: 'Bonjour', fontSize: 20 });
        expect(C.decale(tampon('s'), -200, -200)).toMatchObject({ x: 0, y: 0, width: 40, height: 30 });
    });

    it('agrandir suit la boîte : une forme et un tampon doublent ; un trait garde son épaisseur, un texte sa taille de lettres', () => {
        expect(C.agrandi(forme('r', 'rectangle'), [0, 0, 100, 50], [0, 0, 200, 100])).toMatchObject({ x1: 0, y1: 0, x2: 200, y2: 100, lineWidth: 2 });
        expect(C.agrandi(tampon('s'), [200, 200, 240, 230], [200, 200, 280, 260])).toMatchObject({ x: 200, y: 200, width: 80, height: 60 });
        const t = C.agrandi(trait('a', [0, 0, 50, 100, 20, 50]), [0, 0, 100, 20], [10, 10, 60, 50]);
        expect(t.p).toEqual([10, 10, 50, 60, 50, 50]);
        expect(t.e).toBe(2);
        expect(C.agrandi(texte('t', { width: 100 }), [10, 80, 110, 106], [10, 80, 210, 106])).toMatchObject({ width: 200, fontSize: 20 });
        // Une boîte sans hauteur (un trait horizontal) : la hauteur ne divise pas par zéro.
        expect(C.agrandi(trait('a'), [0, 0, 100, 0], [0, 0, 200, 40]).p).toEqual([0, 0, 0, 200, 0, 0]);
    });

    it('le bout d\'une ligne se pose ailleurs sans toucher l\'autre', () => {
        const l = forme('l', 'ligne');
        expect(C.boutDeplace(l, 2, 300, 10)).toMatchObject({ x1: 0, y1: 0, x2: 300, y2: 10 });
        expect(C.boutDeplace(l, 1, -5, -5)).toMatchObject({ x1: -5, y1: -5, x2: 100, y2: 50 });
        expect(l.x2).toBe(100);
    });
});

describe('tableau blanc · défaire un déplacement', () => {
    it('⭐ l\'objet remplacé garde son rang ; Annuler remet l\'ancien, Rétablir le nouveau', () => {
        const a = trait('a'), f = forme('f', 'rectangle'), s = tampon('s');
        const liste = [a, f, s];
        const h = C.creerHistorique();
        const apres = C.decale(f, 50, 0);
        h.noter(C.echanger(liste, [{ avant: f, apres }]));
        expect(liste).toEqual([a, apres, s]);
        h.annuler(liste);
        expect(liste[1]).toBe(f);
        h.retablir(liste);
        expect(liste[1]).toBe(apres);
        expect(liste.length).toBe(3);
    });

    it('échanger un objet qui n\'est plus là ne note rien ; ajouter pose au-dessus et se défait', () => {
        const liste = [trait('a')];
        expect(C.echanger(liste, [{ avant: trait('z'), apres: trait('z2') }])).toBeNull();
        const h = C.creerHistorique();
        const copie = tampon('s2');
        h.noter(C.ajouter(liste, [copie]));
        expect(liste.map((o) => o.id)).toEqual(['a', 's2']);
        h.annuler(liste);
        expect(liste.map((o) => o.id)).toEqual(['a']);
        expect(C.ajouter(liste, [])).toBeNull();
    });
});
