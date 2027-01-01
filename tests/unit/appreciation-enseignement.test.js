import { describe, it, expect, beforeAll } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';
import { OUVERTE, texteDuFichier, enWindows1252 } from '../fixtures/appreciation-fictive.js';

// Portrait de fin de trimestre, lot 1 (24 déc. 2026) — l'import de l'appréciation de l'enseignement.
//
// Le fichier d'essai est FICTIF (cadrage, § 6 : le dépôt est public) : tests/fixtures/appreciation-fictive.js.

function creerDb(store) {
    return {
        store,
        getSync: (c, d) => (c in store ? store[c] : (d !== undefined ? d : null)),
        setSync: (c, v) => { store[c] = JSON.parse(JSON.stringify(v)); },
        removeSync: (c) => { delete store[c]; },
        keysSync: () => Object.keys(store)
    };
}

let A;
let csv;
let db;
let clos = false;

beforeAll(() => {
    const winData = chargerScript('js/bilan-reflexif-data.js');
    const winCore = chargerScript('js/bilan-reflexif-core.js');
    const winCSV = chargerScript('js/bilan-reflexif-csv.js', {
        BILAN_REFLEXIF_DATA: winData.BILAN_REFLEXIF_DATA,
        BilanReflexifCore: winCore.BilanReflexifCore
    });
    csv = winCSV.BilanReflexifCSV;
    db = creerDb({});
    const win = chargerScript('js/appreciation-enseignement.js', { BilanReflexifCSV: csv, db });
    // Le module les lit sur `window`, à l'appel.
    win.cle = (n) => 'h2027_' + n;
    win.refuserSiTrimestreClos = () => clos;
    A = win.AppreciationEnseignement;
    expect(A).toBeDefined();
});

function lireLeFichier(memoire) {
    const decode = A.decoderOctets(enWindows1252(texteDuFichier()));
    const tableau = A.lireTableau(decode.texte);
    return { decode, tableau, lecture: A.analyser(tableau.entetes, tableau.lignes, memoire || null) };
}

describe('appréciation de l\'enseignement — lecture du fichier', () => {
    it('un fichier Windows-1252 est lu avec ses accents et son apostrophe courbe', () => {
        const { decode, tableau } = lireLeFichier();
        expect(decode.encodage).toBe('windows-1252');
        expect(tableau.entetes[0]).toBe('Numéro de bulletin');
        expect(tableau.entetes[1]).toBe('Question 1.1- Choix: J\u2019ai assisté aux séances du cours');
        expect(tableau.lignes).toHaveLength(6);
    });

    it('un fichier UTF-8 reste lu en UTF-8, sans sa marque d\'ordre', () => {
        const octets = new TextEncoder().encode('\ufeffQuestion 1: Été;x\r\n4;y\r\n');
        const decode = A.decoderOctets(octets);
        expect(decode.encodage).toBe('utf-8');
        expect(decode.texte.indexOf('Question 1: Été')).toBe(0);
    });

    it('un fichier qui n\'est pas du texte est refusé', () => {
        expect(A.decoderOctets(Uint8Array.from([0x25, 0x50, 0x44, 0x46, 0x00, 0x01]))).toBeNull();
        expect(A.lireTableau('une seule ligne;sans réponse')).toBeNull();
    });

    it('le titre d\'une colonne donne son numéro, son étiquette et son texte', () => {
        expect(A.lireEntete('Question 2.1- Choix: Les consignes sont claires'))
            .toMatchObject({ numero: '2.1', etiquette: 'Choix', texte: 'Les consignes sont claires' });
        expect(A.lireEntete(OUVERTE)).toMatchObject({ numero: '3', etiquette: '', texte: 'Avez-vous des commentaires sur ce cours?' });
        expect(A.lireEntete('Numéro de bulletin')).toMatchObject({ numero: '', etiquette: '' });
    });

    it('deux colonnes par question : une seule question, et la colonne « Valeur » est retenue', () => {
        const { lecture } = lireLeFichier();
        expect(lecture.nbBulletins).toBe(6);
        expect(lecture.etiquettes).toEqual(['Choix', 'Valeur']);
        expect(lecture.etiquetteRetenue).toBe('Valeur');
        expect(lecture.items.map((i) => i.role)).toEqual(['ignoree', 'question', 'question', 'question', 'question', 'commentaires']);
        expect(lecture.items[1]).toMatchObject({ numero: '1.1', section: '1', texte: 'J\u2019ai assisté aux séances du cours' });
        expect(lecture.items[1].colonnes).toEqual({ Choix: 1, Valeur: 2 });
        expect(lecture.sections.map((s) => s.id)).toEqual(['', '1', '2']);
    });

    it('le sens proposé de chaque valeur : 4 et 3 en accord, 2 et 1 en désaccord, 0 « ne s\'applique pas »', () => {
        const { lecture } = lireLeFichier();
        expect(lecture.echelle.map((e) => [e.valeur, e.sens])).toEqual(
            [['4', 'accord'], ['3', 'accord'], ['2', 'desaccord'], ['1', 'desaccord'], ['0', 'na']]);
        expect(lecture.echelle[0].libelle).toBe('Tout à fait d\u2019accord');
        expect(lecture.echelle[4].libelle).toBe('Ne s\u2019applique pas');
    });

    it('la colonne « Choix » retenue : le sens suit, lu à travers la colonne « Valeur » (1 = le plus d\'accord)', () => {
        const { lecture, tableau } = lireLeFichier();
        lecture.etiquetteRetenue = 'Choix';
        const echelle = A.proposerEchelle(lecture, tableau.lignes, null);
        expect(echelle.map((e) => [e.valeur, e.sens])).toEqual(
            [['1', 'accord'], ['2', 'accord'], ['3', 'desaccord'], ['4', 'desaccord'], ['5', 'na']]);
        // BREAK-TEST du cadrage : lue telle quelle, la colonne « Choix » retournerait l'échelle (4 = accord).
        expect(echelle.filter((e) => e.valeur === '4')[0].sens).toBe('desaccord');
    });

    it('des réponses en mots sont lues par leur sens, apostrophe droite comprise', () => {
        const entetes = ['Question 1: Le cours est clair'];
        const lignes = [['Tout à fait d\'accord'], ['Plutôt d\'accord'], ['Plutôt en désaccord'], ['Ne s\'applique pas'], ['Plutôt d\'accord']];
        const lecture = A.analyser(entetes, lignes, null);
        expect(lecture.items[0].role).toBe('question');
        expect(lecture.echelle.map((e) => [e.valeur, e.sens, e.nb])).toEqual([
            ['Tout à fait d\'accord', 'accord', 1], ['Plutôt d\'accord', 'accord', 2],
            ['Plutôt en désaccord', 'desaccord', 1], ['Ne s\'applique pas', 'na', 1]]);
    });
});

describe('appréciation de l\'enseignement — commentaires', () => {
    it('une réponse faite seulement de ponctuation n\'est pas un commentaire', () => {
        expect(A.estCommentaire('\'...')).toBe(false);
        expect(A.estCommentaire('---')).toBe(false);
        expect(A.estCommentaire('\u2026 !')).toBe(false);
        expect(A.estCommentaire('\'Oui.')).toBe(true);
        expect(A.estCommentaire('10/10')).toBe(true);
    });

    it('les commentaires sont gardés mot pour mot, sans l\'apostrophe du tableur', () => {
        const { lecture, tableau } = lireLeFichier();
        const extrait = A.extraireCommentaires(lecture, tableau.lignes);
        expect(extrait.commentaires.map((c) => c.texte)).toEqual([
            'Le cours de Mme Tremblay-Fictive était bien structuré.',
            'Plus de temps en classe pour les travaux.']);
        expect(extrait.nbSansMot).toBe(2);
    });

    it('masquer des mots : une suite de mots masqués devient une seule marque', () => {
        const morceaux = A.decouperEnMots('Le cours de Mme Tremblay-Fictive était bien structuré.');
        expect(morceaux.join('')).toBe('Le cours de Mme Tremblay-Fictive était bien structuré.');
        const iMme = morceaux.indexOf('Mme');
        const iNom = morceaux.indexOf('Tremblay-Fictive');
        expect(A.appliquerMasques(morceaux, { [iMme]: true, [iNom]: true })).toBe('Le cours de [\u2026] était bien structuré.');
        expect(A.appliquerMasques(morceaux, { [iNom]: true })).toBe('Le cours de Mme [\u2026] était bien structuré.');
        expect(A.appliquerMasques(morceaux, {})).toBe('Le cours de Mme Tremblay-Fictive était bien structuré.');
        const dernier = morceaux.length - 1;
        expect(A.appliquerMasques(morceaux, { 0: true, [dernier]: true })).toBe('[\u2026] cours de Mme Tremblay-Fictive était bien [\u2026]');
    });
});

describe('appréciation de l\'enseignement — comptes et rangement', () => {
    it('les comptes d\'une question, « ne s\'applique pas » à part et hors des pourcentages', () => {
        const { lecture, tableau } = lireLeFichier();
        const enr = A.construireEnregistrement(lecture, tableau.lignes, { groupeCoursId: 'GC1', source: 'fictif.csv', commentairesGardes: ['Un.'], nbCommentairesRecus: 2 });
        expect(enr.version).toBe(1);
        expect(enr.nbBulletins).toBe(6);
        expect(enr.sections.map((s) => [s.id, s.questions.length])).toEqual([['1', 2], ['2', 2]]);
        // Question 2.2 : Choix 2, 2, 1, 5, 5, 2 → Valeur 3, 3, 4, 0, 0, 3.
        const q22 = enr.sections[1].questions[1];
        expect(q22.comptes).toEqual({ 4: 1, 3: 3, 2: 0, 1: 0, 0: 2 });
        const c = A.chiffresDeLaQuestion(q22, enr.echelle);
        expect(c).toMatchObject({ exprimes: 4, na: 2, pourcentAccord: 100 });
        expect(c.parValeur.map((v) => [v.valeur, v.nb, v.pourcent])).toEqual([['4', 1, 25], ['3', 3, 75], ['2', 0, 0], ['1', 0, 0]]);
        // Question 2.1 : Choix 1, 2, 3, 5, 4, 1 → deux désaccords sur cinq réponses exprimées.
        const c21 = A.chiffresDeLaQuestion(enr.sections[1].questions[0], enr.echelle);
        expect(c21).toMatchObject({ exprimes: 5, na: 1, pourcentAccord: 60 });
        expect(enr.commentaires).toMatchObject({ textes: ['Un.'], nbRecus: 2, nbEcartes: 1 });
        expect(enr.commentaires.question).toBe('Avez-vous des commentaires sur ce cours?');
    });

    // Le classement des questions (1er janv. 2027), sur des échelles que les établissements n'ont pas toutes en commun.
    const ech = (...l) => l.map(([valeur, libelle, sens]) => ({ valeur, libelle, sens }));
    const nuances = (e) => A.reponsesOrdonnees(e).map((r) => r.valeur + ':' + r.sens + '-' + r.nuance);

    it('les réponses vont de la plus favorable à la moins favorable, même quand 1 vaut « tout à fait d\'accord »', () => {
        const quatre = ['accord-fort', 'accord-doux', 'desaccord-doux', 'desaccord-fort'];
        expect(nuances(ech(['4', 'a', 'accord'], ['3', 'b', 'accord'], ['2', 'c', 'desaccord'], ['1', 'd', 'desaccord'], ['0', 'n', 'na'])))
            .toEqual(['4', '3', '2', '1'].map((v, i) => v + ':' + quatre[i]));
        expect(nuances(ech(['2', 'b', 'accord'], ['1', 'a', 'accord'], ['4', 'd', 'desaccord'], ['3', 'c', 'desaccord'])))
            .toEqual(['1', '2', '3', '4'].map((v, i) => v + ':' + quatre[i]));
        expect(nuances(ech(['5', '5', 'accord'], ['4', '4', 'accord'], ['3', '3', 'neutre'], ['2', '2', 'desaccord'], ['1', '1', 'desaccord']))[2]).toBe('3:neutre-neutre');
        expect(nuances(ech(['Satisfait', 'Satisfait', 'accord'], ['Très satisfait', 'Très satisfait', 'accord'], ['Insatisfait', 'Insatisfait', 'desaccord'])))
            .toEqual(['Très satisfait:accord-fort', 'Satisfait:accord-doux', 'Insatisfait:desaccord-fort']);
        expect(A.reponsesOrdonnees(ech(['x', 'x', 'aucune']))).toEqual([]);
    });

    it('les questions se classent par part d\'accord, sans arrondi ; sans réponse, à la fin ; section exclue, à part', () => {
        const echelle = ech(['2', 'Oui', 'accord'], ['1', 'Non', 'desaccord'], ['0', 'n', 'na']);
        const q = (numero, oui, non, na) => ({ numero, texte: numero, comptes: { 2: oui, 1: non, 0: na || 0 }, nbSansReponse: 0 });
        const enr = { echelle, sections: [
            { id: 'a', titre: '', questions: [q('a1', 0, 0, 3), q('a2', 667, 333), q('a3', 669, 331)] },
            { id: 'b', titre: '', questions: [q('b1', 1, 3), q('b2', 3, 1)] }] };
        const n = (l) => l.map((x) => x.question.numero);
        expect(n(A.classerQuestions(enr, 'moins').classees)).toEqual(['b1', 'a2', 'a3', 'b2', 'a1']);
        expect(n(A.classerQuestions(enr, 'mieux').classees)).toEqual(['b2', 'a3', 'a2', 'b1', 'a1']);
        const sans = A.classerQuestions(enr, 'mieux', ['a']);
        expect([n(sans.classees), n(sans.hors)]).toEqual([['b2', 'b1'], ['a1', 'a2', 'a3']]);
    });

    it('une section exclue ne le reste que si le nouveau fichier pose les mêmes questions', () => {
        const forme = (texte) => ({ colonnes: { a: { role: 'question', section: '1', texte }, b: { role: 'question', section: '2', texte: 'B' } } });
        const memoire = Object.assign(forme('A'), { horsClassement: ['1'] });
        expect(A.reprendreHorsClassement(forme('A'), memoire)).toEqual(['1']);
        expect(A.reprendreHorsClassement(forme('Une autre question'), memoire)).toEqual([]);
        expect(A.reprendreHorsClassement(forme('A'), null)).toEqual([]);
    });

    it('un bulletin entièrement « ne s\'applique pas » est signalé', () => {
        const { lecture, tableau } = lireLeFichier();
        expect(A.compterBulletinsSansAvis(lecture, tableau.lignes)).toBe(1);
        expect(A.construireEnregistrement(lecture, tableau.lignes, {}).nbBulletinsSansAvis).toBe(1);
    });

    it('rien du fichier n\'est gardé ligne par ligne : ni numéro de bulletin, ni réponse ouverte écartée', () => {
        const { lecture, tableau } = lireLeFichier();
        const enr = A.construireEnregistrement(lecture, tableau.lignes, { groupeCoursId: 'GC1', commentairesGardes: [], nbCommentairesRecus: 2 });
        const json = JSON.stringify(enr);
        ['1001', '1006', 'Tremblay-Fictive', 'Plus de temps'].forEach((mot) => expect(json).not.toContain(mot));
    });

    it('une clé par groupe-cours : un second groupe ne remplace pas le premier', () => {
        const { lecture, tableau } = lireLeFichier();
        const un = A.construireEnregistrement(lecture, tableau.lignes, { groupeCoursId: 'GC1', date: '2027-05-20T12:00:00.000Z' });
        const deux = A.construireEnregistrement(lecture, tableau.lignes.slice(0, 3), { groupeCoursId: 'GC2', date: '2027-05-21T12:00:00.000Z' });
        expect(A.ecrire('GC1', un)).toBe(true);
        expect(A.ecrire('GC2', deux)).toBe(true);
        expect(Object.keys(db.store).sort()).toEqual(['h2027_appreciationEnseignement_gc_GC1', 'h2027_appreciationEnseignement_gc_GC2']);
        expect(A.lire('GC1').nbBulletins).toBe(6);
        expect(A.lire('GC2').nbBulletins).toBe(3);
        expect(A.lire('GC3')).toBeNull();
        expect(A.ecrire('', un)).toBe(false);
    });

    it('un trimestre clos refuse l\'écriture et le retrait', () => {
        const { lecture, tableau } = lireLeFichier();
        clos = true;
        try {
            expect(A.ecrire('GC9', A.construireEnregistrement(lecture, tableau.lignes, { groupeCoursId: 'GC9' }))).toBeNull();
            expect(A.lire('GC9')).toBeNull();
            expect(A.retirer('GC1')).toBeNull();
            expect(A.lire('GC1')).not.toBeNull();
        } finally { clos = false; }
    });

    it('les choix confirmés sont repris pour un fichier de même forme', () => {
        const { lecture, tableau } = lireLeFichier();
        lecture.items[2].texte = 'J\u2019ai remis mes travaux à la date prévue';
        lecture.sections.filter((s) => s.id === '2')[0].titre = 'Le cours';
        lecture.items[5].role = 'ignoree';
        lecture.echelle.filter((e) => e.valeur === '4')[0].libelle = 'Total accord';
        A.ecrire('GC1', A.construireEnregistrement(lecture, tableau.lignes, { groupeCoursId: 'GC1', date: '2027-06-01T12:00:00.000Z' }));

        const reprise = lireLeFichier(A.derniereForme()).lecture;
        expect(reprise.items[2]).toMatchObject({ texte: 'J\u2019ai remis mes travaux à la date prévue', repris: true });
        expect(reprise.items[2].texteDuFichier).toBe('J\u2019ai remis mes travaux à temps');
        expect(reprise.sections.filter((s) => s.id === '2')[0].titre).toBe('Le cours');
        expect(reprise.items[5].role).toBe('ignoree');
        expect(reprise.echelle.filter((e) => e.valeur === '4')[0]).toMatchObject({ libelle: 'Total accord', sens: 'accord', repris: true });
    });

    it('retirer l\'appréciation d\'un groupe-cours laisse celle des autres', () => {
        expect(A.retirer('GC2')).toBe(true);
        expect(A.lire('GC2')).toBeNull();
        expect(A.lire('GC1')).not.toBeNull();
    });
});

describe('réponses à ton questionnaire — le défaut de l\'apostrophe', () => {
    it('« Tout à fait d\'accord » et « Plutôt d\'accord » comptent, que l\'apostrophe soit droite ou courbe', () => {
        expect(csv.convertirLikert('Tout à fait d\'accord')).toBe(4);
        expect(csv.convertirLikert('Plutôt d\'accord')).toBe(3);
        expect(csv.convertirLikert('Pas du tout d\'accord')).toBe(1);
        expect(csv.convertirLikert('Tout à fait d\u2019accord')).toBe(4);
        expect(csv.convertirLikert('tout a fait d\u2019accord')).toBe(4);
        expect(csv.convertirLikert('Plutôt en désaccord')).toBe(2);
        expect(csv.convertirLikert('Sans opinion')).toBe(0);
    });
});
