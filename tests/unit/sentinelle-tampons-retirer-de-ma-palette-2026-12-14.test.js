import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

// 14 déc. 2026 (Grégoire, sur l'iPad) — la colonne « Dans ta palette » de la bibliothèque de tampons montrait
// les tampons intégrés retirés de la palette, et son ⋮ n'offrait qu'« Exporter » : aucun moyen d'en retirer un.

function monter({ integres, personnels = [], bibliotheque = [], masques = null, catsMasquees = null }) {
    const store = { tamponsPersonnalises: personnels, elementsMasques: masques, categoriesMasquees: catsMasquees, bibliothequeTampons: bibliotheque };
    const succes = [];
    const win = chargerScript('js/tampons-bibliotheque.js', {
        document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {} },
        db: {
            getSync: (k, d) => (store[k] === undefined || store[k] === null ? d : store[k]),
            setSync: (k, v) => { store[k] = v; },
            get: async (k) => store[k],
            set: async (k, v) => { store[k] = v; }
        },
        notifications: { succes: (t) => succes.push(t), erreur() {} },
        BibliothequeUI: { obtenirAuteurActif: () => '', sourceImageApercu: () => false, auteurAffiche: (a) => a },
        obtenirIdentiteCCUtilisateur: () => 'Prof Fictif',
        travauxOutils: {
            obtenirAutocollants: () => integres.concat(personnels.map((p) => Object.assign({ custom: true }, p))),
            obtenirImageAutocollant: () => null,
            imageVersBase64: () => '',
            rechargerTamponsPersonnalises() {}
        }
    });
    return { win, store, succes };
}

const a = { id: 'action-interpretation', nom: 'Interprétation', fichier: 'x.svg', categorie: 'action' };
const b = { id: 'obs-relation', nom: 'Interprétation', fichier: 'y.svg', categorie: 'observations' };

describe('Bibliothèque de tampons · retirer un tampon intégré de la palette', () => {
    it('la colonne « Dans ta palette » ne montre plus un tampon masqué, ni ceux d\'une catégorie masquée', () => {
        const c = { id: 'comp-uni', nom: 'Uni', fichier: 'z.svg', categorie: 'comprehension' };
        const m = monter({ integres: [a, b, c], masques: ['obs-relation'], catsMasquees: ['comprehension'] });
        const ids = m.win.tamponsBibliotheque.preparerDonnees().rangeesPalette.map((r) => r.id);
        expect(ids).toEqual(['action-interpretation']);
    });

    it('le ⋮ d\'un tampon intégré offre « Retirer de ma palette » ; celui d\'un tampon à soi, non', () => {
        const m = monter({ integres: [a], personnels: [{ id: 'perso-1', nom: 'Mien', categorie: 'observations' }] });
        const rangees = m.win.tamponsBibliotheque.preparerDonnees().rangeesPalette;
        const labels = (id) => rangees.find((r) => r.id === id).menu.map((x) => x.label);
        expect(labels('action-interpretation')).toContain('Retirer de ma palette');
        expect(labels('perso-1')).not.toContain('Retirer de ma palette');
    });

    it('« Retirer de ma palette » masque le tampon et le garde dans la bibliothèque', async () => {
        const m = monter({ integres: [a, b] });
        await m.win.tamponsBibliotheque.retirerDeLaPalette('obs-relation');
        expect(m.store.elementsMasques).toEqual(['obs-relation']);
        expect(m.store.bibliothequeTampons.map((t) => t.id)).toEqual(['obs-relation']);
        expect(m.store.tamponsPersonnalises).toEqual([]);
    });

    it('« Utiliser dans ma palette » le remet en levant son masque, sans doublon dans les tampons personnels', async () => {
        const m = monter({ integres: [a, b], masques: ['obs-relation', 'crochet'], bibliotheque: [{ id: 'obs-relation', nom: 'Interprétation', categorie: 'observations' }] });
        expect(m.win.tamponsBibliotheque.preparerDonnees().rangeesBibliotheque[0].passage).toBeTruthy();
        await m.win.tamponsBibliotheque.ajouterDepuisBibliotheque('obs-relation');
        expect(m.store.elementsMasques).toEqual(['crochet']);
        expect(m.store.tamponsPersonnalises).toEqual([]);
    });
});
