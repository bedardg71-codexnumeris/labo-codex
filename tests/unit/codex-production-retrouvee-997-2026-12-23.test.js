import { describe, it, expect } from 'vitest';
import JSZip from 'jszip';
import { creerDb, creerMagasin, monterCodex, production } from './_helpers/bac-codex-ouverture.js';

// =====================================================================
// #997 — UNE PRODUCTION RETROUVÉE N'EST PLUS « MANQUANTE » (1.295, lot B)
// =====================================================================
//
// Mesuré le 30 sept. 2026 sur un codex réel : une fiche porte `blobStatut: 'manquant'` alors
// que son fichier est dans le codex. Lu au code : l'ouverture marquait « manquant » ce qui
// manque, mais ne remettait jamais « present » ce qui est revenu.
//
// LES RÈGLES JUGÉES ICI, par le vrai `chargerCodex` :
//   1. une fiche « manquant » dont le fichier est validé ET rangé devient « present » ;
//   2. une fiche « manquant » dont le fichier manque, est refusé (contenu déguisé) ou n'a pas pu
//      être rangé reste « manquant » ;
//   3. « exporte » n'est pas touché, même si son fichier est dans le codex ; ni une production
//      aux archives ; ni une fiche déjà « present » ou sans statut ;
//   4. une seule réécriture par liste, avec celle des manquants ; aucune quand rien ne change ;
//   5. #1011 : la réécriture refusée faute d'espace n'emporte pas l'ouverture.
// TÉMOIN : la ligne qui note les productions revenues retirée, la règle 1 rougit.
// Tarir n'est pas réparer : rien n'est écrit d'office dans un espace existant, la correction
// agit à la prochaine ouverture d'un codex.
// Noms fictifs.

const fiche = (id, statut) => Object.assign(
    { id, nomFichier: id + '.pdf', etudiantDA: '0000001', productionId: 'P1' },
    statut === undefined ? {} : { blobStatut: statut }
);

/** Un codex fabriqué : `fiches` par liste, `fichiers` (id → Blob) rangés sous travaux/. */
async function codexFabrique({ listes, fichiers, enPlus = {} }) {
    const donnees = Object.assign({ h2026_productions: [{ id: 'P1', titre: 'Production fictive' }] }, listes, enPlus);
    const zip = new JSZip();
    zip.file('donnees.json', JSON.stringify(donnees), { compression: 'DEFLATE' });
    for (const [id, blob] of Object.entries(fichiers)) {
        zip.file('travaux/' + id + '.pdf', new Uint8Array(await blob.arrayBuffer()), { compression: 'STORE' });
    }
    zip.file('codex-manifeste.json', JSON.stringify({
        formatVersion: '1.0', appVersion: '1.295.0', nom: 'Codex fictif', dateCreation: '2026-12-01T00:00:00.000Z',
        contenu: { cles: Object.keys(donnees), nombreFichiersTravaux: Object.keys(fichiers).length, listesDeFichiers: ['fichiersTravaux'] }
    }), { compression: 'DEFLATE' });
    const blob = new Blob([await zip.generateAsync({ type: 'uint8array' })]);
    blob.name = 'codex-fabrique.zip';
    return blob;
}

/** Ouvre et rend la base, le magasin, les stats et le journal des écritures par clé. */
/** La marque des archives, lue comme le fait `ReserveCopies.idsDansDonnees` (reserve-copies.js). */
const RESERVE_COPIES = {
    CLE: '_copiesAuxArchives',
    idsDansDonnees: (d) => {
        const ids = {};
        Object.values((d && d._copiesAuxArchives) || {}).forEach((t) => Object.keys((t && t.ids) || {}).forEach((id) => { ids[id] = true; }));
        return ids;
    }
};

async function ouvrir(fichier, { muter, refuserLEcritureDe = null, magasin = creerMagasin() } = {}) {
    const base = creerDb({});
    const ecritures = {};
    let ouverte = false;
    const poser = base.set;
    base.set = async (k, v) => {
        ecritures[k] = (ecritures[k] || 0) + 1;
        // La première écriture d'une liste est celle des données ; la suivante, celle des statuts.
        if (refuserLEcritureDe === k && ecritures[k] > 1 && !ouverte) {
            const e = new Error('quota'); e.name = 'QuotaExceededError'; throw e;
        }
        return poser(k, structuredClone(v));
    };
    const { codex } = monterCodex(base, magasin, { muter, surWin: (win) => { win.ReserveCopies = RESERVE_COPIES; } });
    const { stats } = await codex.charger(fichier);
    ouverte = true;
    return { base, magasin, stats, ecritures };
}
const statuts = (base, cle = 'h2026_fichiersTravaux') => Object.fromEntries(base._map.get(cle).map((f) => [f.id, f.blobStatut]));

const DEGUISE = new Blob([new Uint8Array([0x3c, 0x68, 0x74, 0x6d, 0x6c, 0x3e, 1, 2, 3])]);

describe('#997 · une production retrouvée redevient « present »', () => {
    it('règle 1 : la fiche « manquant » dont le fichier est validé et rangé devient « present »', async () => {
        const { base, magasin, stats, ecritures } = await ouvrir(await codexFabrique({
            listes: { h2026_fichiersTravaux: [fiche('FT_revenue', 'manquant'), fiche('FT_la', 'present')] },
            fichiers: { FT_revenue: production(1), FT_la: production(2) }
        }));
        expect(stats.incomplet).toBe(false);
        expect(magasin._blobs.has('FT_revenue')).toBe(true);
        expect(statuts(base)).toEqual({ FT_revenue: 'present', FT_la: 'present' });
        expect(ecritures.h2026_fichiersTravaux).toBe(2);   // les données, puis les statuts : une seule réécriture
    });

    it('témoin : sans la ligne qui note les productions revenues, la fiche reste « manquant »', async () => {
        const { base } = await ouvrir(await codexFabrique({
            listes: { h2026_fichiersTravaux: [fiche('FT_revenue', 'manquant')] },
            fichiers: { FT_revenue: production(1) }
        }), { muter: (s) => s.replace("if (f.blobStatut === 'manquant' && !auxArchives[f.id]) idsRevenus[f.id] = true;", '') });
        expect(statuts(base)).toEqual({ FT_revenue: 'manquant' });
    });

    it('règle 2 : fichier absent, contenu déguisé ou rangement refusé : la fiche reste « manquant »', async () => {
        const magasin = creerMagasin();
        const ranger = magasin.stockerBlob;
        magasin.stockerBlob = async (id, blob) => {
            if (id === 'FT_refusee_au_rangement') { const e = new Error('quota'); e.name = 'QuotaExceededError'; throw e; }
            return ranger(id, blob);
        };
        const { base, stats } = await ouvrir(await codexFabrique({
            listes: { h2026_fichiersTravaux: [
                fiche('FT_absente', 'manquant'), fiche('FT_deguisee', 'manquant'),
                fiche('FT_refusee_au_rangement', 'manquant'), fiche('FT_revenue', 'manquant')
            ] },
            fichiers: { FT_deguisee: DEGUISE, FT_refusee_au_rangement: production(3), FT_revenue: production(4) }
        }), { magasin });
        expect(stats.incomplet).toBe(true);
        expect(statuts(base)).toEqual({
            FT_absente: 'manquant', FT_deguisee: 'manquant', FT_refusee_au_rangement: 'manquant', FT_revenue: 'present'
        });
    });

    it('règle 3 : « exporte », une production aux archives, « present » et sans statut ne bougent pas', async () => {
        const { base, ecritures } = await ouvrir(await codexFabrique({
            listes: { h2026_fichiersTravaux: [
                fiche('FT_exportee', 'exporte'), fiche('FT_aux_archives', 'manquant'),
                fiche('FT_la', 'present'), fiche('FT_sans_statut')
            ] },
            fichiers: { FT_exportee: production(1), FT_aux_archives: production(2), FT_la: production(3), FT_sans_statut: production(4) },
            enPlus: { _copiesAuxArchives: { h2026: { ids: { FT_aux_archives: true } } } }
        }));
        expect(statuts(base)).toEqual({ FT_exportee: 'exporte', FT_aux_archives: 'manquant', FT_la: 'present', FT_sans_statut: undefined });
        expect(ecritures.h2026_fichiersTravaux).toBe(1);   // règle 4 : rien ne change, aucune réécriture
    });

    it('règle 4 : manquants et revenus d\'une même liste partent dans UNE réécriture ; une liste inchangée n\'est pas réécrite', async () => {
        const { base, ecritures } = await ouvrir(await codexFabrique({
            listes: {
                h2026_fichiersTravaux: [fiche('FT_revenue', 'manquant'), fiche('FT_perdue', 'present')],
                a2026_fichiersTravaux: [fiche('FT_autre', 'present')]
            },
            fichiers: { FT_revenue: production(1), FT_autre: production(2) }
        }));
        expect(statuts(base)).toEqual({ FT_revenue: 'present', FT_perdue: 'manquant' });
        expect(ecritures.h2026_fichiersTravaux).toBe(2);
        expect(ecritures.a2026_fichiersTravaux).toBe(1);
    });

    it('règle 5 (#1011) : la réécriture refusée faute d\'espace n\'emporte pas l\'ouverture', async () => {
        const { base, magasin, stats } = await ouvrir(await codexFabrique({
            listes: { h2026_fichiersTravaux: [fiche('FT_revenue', 'manquant')] },
            fichiers: { FT_revenue: production(1) }
        }), { refuserLEcritureDe: 'h2026_fichiersTravaux' });
        expect(stats.incomplet).toBe(false);
        expect(magasin._blobs.has('FT_revenue')).toBe(true);
        expect(statuts(base)).toEqual({ FT_revenue: 'manquant' });   // ce qui est écrit reste ce qui a pu l'être
    });
});
