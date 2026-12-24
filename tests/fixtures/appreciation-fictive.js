// Portrait de fin de trimestre, lot 1 (24 déc. 2026) — UN FICHIER D'APPRÉCIATION FICTIF.
//
// Le dépôt est public (cadrage, § 6) : aucune vraie réponse d'élève n'entre ici. Ce fichier a la
// forme de celui d'un établissement : point-virgule, Windows-1252, un numéro de bulletin, deux
// colonnes par question (« Choix » puis « Valeur », Choix 1-2-3-4 = Valeur 4-3-2-1, Choix 5 =
// Valeur 0), une question ouverte dont le texte est précédé d'une apostrophe. Les questions, les
// réponses et le nom de personne sont inventés.

export const QUESTIONS = [
    ['1.1', 'J\u2019ai assisté aux séances du cours'],
    ['1.2', 'J\u2019ai remis mes travaux à temps'],
    ['2.1', 'Les consignes des travaux sont claires'],
    ['2.2', 'Les rétroactions m\u2019aident à progresser']
];
export const OUVERTE = 'Question 3: Avez-vous des commentaires sur ce cours?';

// Une ligne par bulletin : les quatre « Choix », puis la réponse ouverte.
export const BULLETINS = [
    [1, 1, 1, 2, '\'Le cours de Mme Tremblay-Fictive était bien structuré.'],
    [1, 2, 2, 2, ''],
    [2, 1, 3, 1, '\'...'],
    [5, 5, 5, 5, ''],
    [1, 1, 4, 5, '\'Plus de temps en classe pour les travaux.'],
    [2, 2, 1, 2, '\'---']
];
const VALEUR_DU_CHOIX = { 1: 4, 2: 3, 3: 2, 4: 1, 5: 0 };

export function texteDuFichier() {
    const entetes = ['Numéro de bulletin'];
    QUESTIONS.forEach(([n, t]) => {
        entetes.push('Question ' + n + '- Choix: ' + t);
        entetes.push('Question ' + n + '- Valeur: ' + t);
    });
    entetes.push(OUVERTE);
    const lignes = BULLETINS.map((b, i) => {
        const champs = [String(1001 + i)];
        for (let q = 0; q < 4; q++) { champs.push(String(b[q])); champs.push(String(VALEUR_DU_CHOIX[b[q]])); }
        champs.push(b[4]);
        return champs.join(';');
    });
    return [entetes.join(';')].concat(lignes).join('\r\n') + '\r\n';
}

/** Le texte → ses octets Windows-1252 (l'apostrophe courbe y vaut 0x92, ce qui n'est pas de l'UTF-8). */
export function enWindows1252(texte) {
    return Uint8Array.from(Array.from(texte).map((c) => (c === '\u2019' ? 0x92 : c.charCodeAt(0))));
}
