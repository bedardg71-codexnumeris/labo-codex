# Consignes dans la fiche d'une production, rapport du 31 décembre 2026

Branche `lot/consignes-dans-la-fiche`, posée sur le contenu de la 1.317 (`966dfd3fc`). Brouillon : ni fusion, ni version, ni mise en ligne.

## Ce qui change

1. **Une production dupliquée repart sans échéance.** Sa date et « Consignes transmises » suivaient la copie : elle comptait parmi les productions dues, sans remise possible. Corrigé dans les trois chemins « Dupliquer » (`retirerEcheancesDeLaCopie`, js/productions.js). La source garde les siennes.
2. **D'un trimestre à l'autre** : rien à corriger. « Utiliser dans ce trimestre » vide déjà les dates (#452). L'exemplaire de la bibliothèque les garde, sans effet sur les notes.
3. **« Copier mes consignes » et « Coller mes consignes »** dans la fiche (js/consignes-fiche.js), avec `repartir` de « Préparer une production » et son inverse, `composer`.
4. **Le chemin direct** : la zone « Préparer tes consignes avec une IA » dans l'accueil de Conception › Productions, et un bouton dans la fiche. Tous deux restent cachés tant qu'aucun skill n'est offert pour les consignes : le skill vient dans une PR à part, retenue jusqu'à son texte final.

## Choix faits

- Copie : objectif, tâche et détails seulement. Les champs ajoutés ne partent pas ; le message les nomme.
- Une partie écrite et différente se montre avant et après, puis se remplace ou non, en bloc. Une partie absente du texte laisse son champ.
- Le collage emprunte l'enregistrement habituel : tout de suite pour une production existante, avec « Créer la production » pour une neuve.
- Une ligne du texte qui ressemble à un titre (« Consignes : … ») part précédée d'un caractère invisible (U+2060), retiré au retour. Une IA peut le perdre : la ligne serait alors lue comme un titre, et l'aperçu le montrerait si un champ écrit change.
- Les copies faites avant ce lot gardent leur date : à décocher dans leur fiche. Aucune donnée existante n'est touchée.

## Vérifié

- Sans le correctif, les deux essais de duplication rougissent ; avec lui, ils passent.
- Banc `consignes-dans-la-fiche-2026-12-31.spec.js` (Chromium, 1180 et 390 px) et essais unitaires du même nom.
- Safari et iPad : non éprouvés.

## Le skill

Il n'est pas dans cette branche. Grégoire l'a demandé le 31 décembre : les skills de Luciole prennent les noms « skill-luciole-… » (validés à 7 h 39), et leur texte change encore. Ils viendront ensemble, dans une PR à part, une fois les textes finaux.
