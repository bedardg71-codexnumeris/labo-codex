// Le dessin partagé d'Annoter et du tableau blanc (js/annotation-dessin.js, lot B2, 28 déc. 2026).
// L'image elle-même est jugée au navigateur : le 28 déc., l'empreinte du canevas d'Annoter (20 formes, deux textes, un
// jeton) était identique avant et après le déplacement du code, et différente dès qu'un angle de pointe changeait.
// Ici : ce qui se juge sans canevas. Le contexte est un témoin qui note les appels.
import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

function contexte() {
    const appels = [];
    const ctx = { appels, lineWidth: 1, strokeStyle: '', fillStyle: '', font: '' };
    ['save', 'restore', 'beginPath', 'moveTo', 'lineTo', 'stroke', 'fill', 'closePath', 'quadraticCurveTo', 'setLineDash', 'arc', 'fillText', 'strokeText']
        .forEach((m) => { ctx[m] = (...a) => { appels.push([m, ...a]); }; });
    ctx.measureText = (t) => ({ width: t.length * 10 });
    return ctx;
}
const noms = (ctx) => ctx.appels.map((a) => a[0]);

const formesFermees = { tracerFormeFermee: (ctx) => { ctx.appels.push(['fermee']); } };
const win = chargerScript('js/annotation-dessin.js', {});
win.annotationFormes = formesFermees;
const D = win.annotationDessin;
const OUTILS = { crochet: { icone: '✔' }, 'sym-etoile': { icone: '★' } };
const outils = { estFormeFermee: (t) => t === 'rectangle' || t === 'cercle', OUTILS };
const reperes = D.reperesDe(outils, null);

describe('dessin partagé · les pointes', () => {
    it('une ligne et une vague n\'ont pas de pointe, une flèche en a une à la fin, `double` en a deux ; `pointes` l\'emporte', () => {
        expect(D.normaliserPointes({ type: 'ligne' })).toBe('aucune');
        expect(D.normaliserPointes({ type: 'ondule' })).toBe('aucune');
        expect(D.normaliserPointes({ type: 'fleche' })).toBe('fin');
        expect(D.normaliserPointes({ type: 'fleche', double: true })).toBe('double');
        expect(D.normaliserPointes({ type: 'ligne', pointes: 'debut' })).toBe('debut');
    });

    it('⭐ une flèche dessine une tige et autant de triangles pleins que de pointes', () => {
        const pointes = (forme) => { const c = contexte(); D.fleche(c, 0, 0, 100, 0, forme, 1, 1); return noms(c).filter((n) => n === 'fill').length; };
        expect(pointes({ type: 'ligne' })).toBe(0);
        expect(pointes({ type: 'fleche' })).toBe(1);
        expect(pointes({ type: 'fleche', pointes: 'double' })).toBe(2);
        const courbe = contexte();
        D.fleche(courbe, 0, 0, 100, 0, { type: 'fleche', cx: 50, cy: 40 }, 1, 1);
        expect(noms(courbe)).toContain('quadraticCurveTo');
    });

    it('⭐ le point de contrôle d\'une courbe se multiplie par la page reçue (w, h), pas par une page lue ailleurs', () => {
        const c = contexte();
        D.fleche(c, 0, 0, 100, 0, { type: 'ligne', cx: 0.5, cy: 0.25 }, 200, 400);
        expect(c.appels.find((a) => a[0] === 'quadraticCurveTo').slice(1, 3)).toEqual([100, 100]);
    });
});

describe('dessin partagé · une forme', () => {
    const dessiner = (forme, w = 1, h = 1, ratio = 1) => { const c = contexte(); D.forme(c, Object.assign({ color: '#111', x1: 10, y1: 10, x2: 40, y2: 40 }, forme), w, h, ratio, reperes); return c; };

    it('une forme fermée passe à `annotationFormes`, et le contexte est rendu', () => {
        const c = dessiner({ type: 'rectangle' });
        expect(noms(c)).toEqual(['save', 'fermee', 'restore']);
    });

    it('⭐ l\'épaisseur se multiplie par le ratio ; les coordonnées par w et h', () => {
        const c = contexte();
        let largeurAuTrait = 0;
        c.stroke = () => { largeurAuTrait = c.lineWidth; c.appels.push(['stroke']); };
        D.forme(c, { type: 'ligne', color: '#111', lineWidth: 4, x1: 0.1, y1: 0.2, x2: 0.5, y2: 0.2 }, 1000, 500, 2, reperes);
        expect(largeurAuTrait).toBe(8);
        expect(c.appels.find((a) => a[0] === 'moveTo').slice(1)).toEqual([100, 100]);
        expect(c.appels.find((a) => a[0] === 'lineTo').slice(1)).toEqual([500, 100]);
    });

    it('un pointillé pose puis retire son tireté ; un surlignage droit est un seul trait à bouts carrés', () => {
        const p = dessiner({ type: 'pointille', lineWidth: 2 });
        expect(p.appels.filter((a) => a[0] === 'setLineDash').map((a) => a[1])).toEqual([[6, 4], []]);
        const s = dessiner({ type: 'surligneur' });
        expect(s.lineCap).toBe('butt');
        expect(s.globalAlpha).toBe(0.5);
    });

    it('⭐ un code porte le numéro que les repères donnent ; un symbole porte son icône, celle de la forme d\'abord', () => {
        const code = dessiner({ type: 'errfr_7' });
        expect(code.appels.find((a) => a[0] === 'fillText')[1]).toBe('7');
        const avecGrille = D.reperesDe(Object.assign({ grilleCourante: () => 'G' }, outils), { code: (g, t) => ({ numero: g + ':' + t }) });
        expect(avecGrille.numero('errfr_7')).toBe('G:errfr_7');
        expect(dessiner({ type: 'crochet' }).appels.find((a) => a[0] === 'fillText')[1]).toBe('✔');
        expect(dessiner({ type: 'crochet', icone: '✓' }).appels.find((a) => a[0] === 'fillText')[1]).toBe('✓');
        expect(dessiner({ type: 'sym-etoile' }).appels.find((a) => a[0] === 'fillText')[1]).toBe('★');
    });

    it('un symbole que la barre ne connaît plus n\'est pas dessiné, et rien ne casse', () => {
        expect(noms(dessiner({ type: 'sym-parti', icone: '★' }))).toEqual(['save', 'restore']);
        expect(noms(dessiner({ type: 'inconnu' }))).toEqual(['save', 'restore']);
    });
});

describe('dessin partagé · le texte', () => {
    it('une ligne se coupe aux espaces quand elle dépasse la largeur ; un mot trop long reste entier', () => {
        const c = contexte();
        expect(D.couperLigne(c, 'un deux trois', 70)).toEqual(['un deux', 'trois']);
        expect(D.couperLigne(c, 'anticonstitutionnellement', 50)).toEqual(['anticonstitutionnellement']);
        expect(D.couperLigne(c, '', 50)).toEqual(['']);
    });

    it('⭐ un texte sans largeur garde ses lignes ; avec une largeur, il se coupe ; la taille suit l\'échelle', () => {
        const libre = contexte();
        D.texte(libre, { x: 5, y: 10, text: 'a\nb', fontSize: 20 }, 1, 1, 2);
        expect(libre.font).toBe('40px sans-serif');
        expect(libre.appels.filter((a) => a[0] === 'fillText').map((a) => a.slice(1))).toEqual([['a', 5, 10], ['b', 5, 62]]);
        const coupe = contexte();
        D.texte(coupe, { x: 0, y: 0, width: 70, text: 'un deux trois' }, 1, 1, 1);
        expect(coupe.appels.filter((a) => a[0] === 'fillText').map((a) => a[1])).toEqual(['un deux', 'trois']);
    });

    it('le jeton en mots : rouge, contour blanc dessous, à sa place', () => {
        const c = contexte();
        D.tamponTexte(c, { texteTampon: 'JETON', x: 0.5, y: 0.1 }, 200, 100, 1);
        expect(noms(c)).toEqual(['save', 'strokeText', 'fillText', 'restore']);
        expect(c.appels[2].slice(1)).toEqual(['JETON', 100, 10]);
        expect(c.fillStyle).toBe('#d32f2f');
    });
});
