// Le nom « Luciole » (8 déc. 2026). Les consignes de `plans de travail/` sont des traces datées : elles gardent
// « Labo Codex ». Les bancs qui les confrontent au code lisent leurs mots au nouveau nom, accordé au féminin.
export function auNomLuciole(texte) {
    return texte
        .replace("Labo Codex, lui, les garde dans le navigateur de cet appareil, le logiciel qui t'affiche cette page : il ne les envoie",
            "Luciole, elle, les garde dans le navigateur de cet appareil, le logiciel qui t'affiche cette page : elle ne les envoie")
        .replace(/Labo Codex/g, 'Luciole');
}
