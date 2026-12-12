# Icônes de Luciole : dessins arrêtés

Le code SVG des icônes redessinées et validées par Grégoire, groupe par groupe, et les décisions de retrait. Normes : « Normes des icônes de Luciole (11 déc. 2026) ». C'est la source à remettre à Claude Code pour l'intégration ; rien de ce qui suit n'est encore dans l'application.

## Menu du codex : sans icônes (décidé le 11 déc. 2026, vers 19 h 28)

Grégoire a retenu de retirer toutes les icônes du menu du codex (index.html, vers les lignes 3745 à 3800, les `codex-menu-icone`) : les mots disent déjà chaque geste, plusieurs gestes ne se dessinent pas bien, et trois images y servaient chacune à deux gestes. Les lignes de séparation gardent les quatre blocs. Il demande que l'espace occupé par le menu soit optimisé une fois les icônes retirées. Les mêmes fichiers servent ailleurs (messages, bandeau d'archive, zone de dépôt, bandeau du codex data) : ces usages-là seront revus dans leurs groupes, pas retirés avec le menu.

## Accueil : les tâches (validé le 11 déc. 2026, vers 19 h 25)

Remplacent les masques `ico-acc-*` des cartes de tâches (index.html, `js/accueil.js`, `js/accueil-aujourdhui.js`). Correspondance : planifier ← puzzle ; groupe ← people (« Listes ») ; presences ← people (« Saisir les présences ») ; pratique ← data-sheet (« Pratique de notation », « Adopter ta pratique ») ; resultats ← data-sheet (« Résultats ») ; importer ← downloading (« Travaux », « Importer des copies ») ; annoter ← edit ; observer ← line-chart ; profil ← profile ; interventions ← pause-button ; rencontres ← rencontres (redessinée sur 24 au trait de 2).

### planifier.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Planifier ton cours</title><rect x="2.5" y="3" width="6" height="5" rx="1.5"/><rect x="9" y="9.5" width="6" height="5" rx="1.5"/><rect x="15.5" y="16" width="6" height="5" rx="1.5"/><path d="M5.5 8V12H9M15 12H18.5V16"/></svg>
```

### groupe.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Listes de groupes</title><circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20.5V19A5 5 0 0 1 7.5 14h3A5 5 0 0 1 15.5 19v1.5"/><path d="M15 5.2a3.5 3.5 0 0 1 0 6.6M18 14.2A5 5 0 0 1 21.5 19v1.5"/></svg>
```

### presences.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Saisir les présences</title><rect x="4.5" y="4" width="15" height="17.5" rx="2"/><path d="M9 2.5h6v3H9Z"/><path d="M7.8 11.2l1.4 1.4 2.4-2.6M13.5 11.5h3M7.8 16.2l1.4 1.4 2.4-2.6M13.5 16.5h3"/></svg>
```

### pratique.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Pratique de notation</title><path d="M12 3.5V20.5M7.5 20.5h9M4.5 6.5h15"/><path d="M4.5 6.5L2 13M4.5 6.5L7 13M19.5 6.5L17 13M19.5 6.5L22 13"/><path d="M2 13h5a2.5 2.5 0 0 1-5 0ZM17 13h5a2.5 2.5 0 0 1-5 0Z"/></svg>
```

### resultats.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Résultats</title><rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M3.5 14.5h17M9.5 9.5v10"/></svg>
```

### importer.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Importer des copies</title><path d="M9 11V5A1.5 1.5 0 0 1 10.5 3.5H14.5L19.5 8.5V19.5A1.5 1.5 0 0 1 18 21H10.5A1.5 1.5 0 0 1 9 19.5V16"/><path d="M14.5 3.5V7A1.5 1.5 0 0 0 16 8.5H19.5"/><path d="M4.5 13.5H15.5M12.5 10.5L15.5 13.5L12.5 16.5"/></svg>
```

### annoter.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Annoter et évaluer</title><path d="M12 4H6A2 2 0 0 0 4 6v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6"/><path d="M17.6 3.4a2 2 0 0 1 2.9 2.9L12.5 14.3 9 15l.7-3.5Z"/></svg>
```

### observer.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Observer le groupe</title><path d="M3.5 3.5V20.5H20.5"/><path d="M7.5 15.5L11 11l3 3 5.5-7"/></svg>
```

### profil.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Consulter un profil</title><circle cx="12" cy="8" r="4"/><path d="M4.5 21v-1.5A5.5 5.5 0 0 1 10 14h4a5.5 5.5 0 0 1 5.5 5.5V21"/></svg>
```

### interventions.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Différencier les interventions</title><path d="M12 3.5L21.5 20.5H2.5Z"/><path d="M8.7 9.4H15.3M5.8 14.8H18.2"/></svg>
```

### rencontres.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Organiser tes rencontres</title><path d="M15 8.5V5.5A1.5 1.5 0 0 0 13.5 4H4.5A1.5 1.5 0 0 0 3 5.5v7A1.5 1.5 0 0 0 4.5 14h1V17l3-3"/><path d="M10.5 9.5h9A1.5 1.5 0 0 1 21 11v6a1.5 1.5 0 0 1-1.5 1.5h-1V21l-3-2.5h-5A1.5 1.5 0 0 1 9 17v-6a1.5 1.5 0 0 1 1.5-1.5Z"/></svg>
```


## Partout (validé le 11 déc. 2026, vers 19 h 33)

Correspondance : Fermer ← icon-close-window, **gardée telle quelle** (déjà au trait de 2 sur une grille de 24) ; supprimer ← icons8-trash (27 endroits) ; copier ← icon-copy pour « Copier » (copie indépendante, `planif-btn-cloner`, et « Copier » du rapport de comparaison) ; cloner ← icon-copy pour « Cloner » (copie liée, `planif-btn-cloner-lie`) : les deux gestes avaient la même image ; exporter ← icon-pdf (« Exporter la liste en PDF », « Préparer le PDF », « Exporter en PDF », titre « Aperçu du document ») : Grégoire a retenu la feuille d'où sort une flèche plutôt que les lettres PDF, illisibles à 18 px ; elle fait la paire avec importer.svg ; guide ← icon-book (boutons « Guide » SOLO, ACP, RàI) ; panneaux ← icon-combo-chart (titre d'aide « Mode Évaluer — 3 panneaux »). Le titre voisin « Mode Annoter », qui porte un émoji crayon, prend annoter.svg (groupe Accueil).

### supprimer.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Supprimer</title><path d="M4 6.5h16M9.5 6.5V4.5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2"/><path d="M6 6.5l1 13A1.5 1.5 0 0 0 8.5 21h7a1.5 1.5 0 0 0 1.5-1.5l1-13"/><path d="M10 10.5v6M14 10.5v6"/></svg>
```

### copier.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Copier</title><rect x="8.5" y="7.5" width="12" height="13.5" rx="2"/><path d="M15.5 4.5V4.5A1.5 1.5 0 0 0 14 3H5.5A1.5 1.5 0 0 0 4 4.5v10.5A1.5 1.5 0 0 0 5.5 16.5"/></svg>
```

### cloner.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Cloner</title><rect x="2.5" y="5" width="7" height="14" rx="1.5"/><rect x="14.5" y="5" width="7" height="14" rx="1.5"/><path d="M9.5 12h5"/></svg>
```

### exporter.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Exporter</title><path d="M15 11V8.5L10 3.5H6A1.5 1.5 0 0 0 4.5 5v14.5A1.5 1.5 0 0 0 6 21h7.5A1.5 1.5 0 0 0 15 19.5V16"/><path d="M10 3.5V7A1.5 1.5 0 0 0 11.5 8.5H15"/><path d="M9 13.5H21.5M18.5 10.5L21.5 13.5L18.5 16.5"/></svg>
```

### guide.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Guide pédagogique</title><path d="M12 6.5C10.5 5 8 4.5 3.5 4.5v14c4.5 0 7 .5 8.5 2 1.5-1.5 4-2 8.5-2v-14c-4.5 0-7 .5-8.5 2Z"/><path d="M12 6.5v14"/></svg>
```

### panneaux.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Trois panneaux</title><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8.5 4v16M15.5 4v16"/></svg>
```


## En-tête (validé le 11 déc. 2026, vers 19 h 35)

Remplacent les masques de l'en-tête dans styles.css (vers les lignes 1745 à 1800). Correspondance : signaler ← icon-bug (`.ico-bug`, « Signaler un bug ou donner ton avis ») : un drapeau, l'insecte étant un objet d'informaticien ; soutenir ← icons8-heart (`.ico-coeur`) : le cœur passe au trait, le réglage « dessiné à 19 px dans la case de 22 » qui compensait le cœur plein est peut-être à revoir ; confidentialite ← icons8-anonymous (`.ico-mask-anon`) : un œil barré, le masque rappelant celui du groupe Anonymous ; theme ← icon-black-and-white (`.ico-theme`) : cercle à moitié plein, la moitié pleine est une exception nommée à la règle du trait ; reglages ← icon-tune (`.ico-tune`) ; assistance, aide, demo, menu ← les dessins maison `.ico-assistance`, `.ico-aide-cercle`, `.ico-demo`, `.ico-menu`, repris sur 24 au trait de 2 (ils étaient sur 22 au trait de 1,5 ou 1,6).

### signaler.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Signaler</title><path d="M5.5 21V4"/><path d="M5.5 4.5c2.1-1.2 4.2-1.2 6.3 0s4.2 1.2 6.2 0v8.5c-2 1.2-4.1 1.2-6.2 0s-4.2-1.2-6.3 0"/></svg>
```

### soutenir.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Soutenir</title><path d="M12 20.5S3.5 15.5 3.5 9.5A4.5 4.5 0 0 1 12 7.4a4.5 4.5 0 0 1 8.5 2.1c0 6-8.5 11-8.5 11Z"/></svg>
```

### confidentialite.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Confidentialité</title><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/><path d="M4 3.5l16 17"/></svg>
```

### theme.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Thème clair ou sombre</title><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17Z" fill="currentColor"/></svg>
```

### reglages.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Réglages</title><path d="M4 6.5h9.5M18.5 6.5H20M4 12h2.5M11.5 12H20M4 17.5h7.5M16.5 17.5H20"/><circle cx="16" cy="6.5" r="2.2"/><circle cx="9" cy="12" r="2.2"/><circle cx="14" cy="17.5" r="2.2"/></svg>
```

### assistance.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Assistance</title><path d="M5 4h14a2 2 0 0 1 2 2v9.5a2 2 0 0 1-2 2h-8.5L6 21v-3.5H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/><path d="M12 10.5V14.5M12 7.5h.01"/></svg>
```

### aide.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Aide</title><circle cx="12" cy="12" r="9"/><path d="M9.5 9.4a2.6 2.6 0 0 1 5 1c0 1.7-2.5 2.1-2.5 3.7M12 17h.01"/></svg>
```

### demo.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Démo</title><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5Z"/></svg>
```

### menu.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Menu</title><path d="M4 6.5h16M4 12h16M4 17.5h16"/></svg>
```


## Messages et alertes (validé le 11 déc. 2026, vers 19 h 38)

Correspondance : succes ← icons8-check (notification de succès, `.icone-inline--check`) ; erreur ← icon-cancel (notification d'erreur, `.icone-inline--cancel`) : un point d'exclamation dans un cercle, le X dans un cercle se confondant avec Fermer ; avertissement ← icons8-warning (`.icone-inline--warning`, « Aperçu impossible ») **et** ← icons8-high-priority (« Configuration incomplète », production non recevable dans le profil, fichiers sans production dans les travaux) : une seule image pour la même fonction ; conseil ← icons8-bulb (`.icone-inline--lightbulb`, notifications « Conseil », encadrés `aide-conseil`) ; information ← icons8-info (notification d'information, `.icone-inline--info`, assistant de pratique) ; l'avatar de l'assistant « Pratique de notation » (`.icone-inline--guide`, index.html vers la ligne 12022, source icons8-process) prend pratique.svg (groupe Accueil) ; vide ← icon-unavailable (« Aucun·e étudiant·e trouvé·e », « Sans aperçu »). Risque noté et accepté par Grégoire : à 18 px, erreur et information se ressemblent (point en bas ou en haut) ; le fond rouge des notifications d'erreur les départage.

### succes.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Succès</title><circle cx="12" cy="12" r="9"/><path d="M8 12.3l2.7 2.7L16 9.7"/></svg>
```

### erreur.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Erreur</title><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5h.01"/></svg>
```

### avertissement.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Avertissement</title><path d="M10.3 4.3a2 2 0 0 1 3.4 0l7.6 13.2a2 2 0 0 1-1.7 3H4.4a2 2 0 0 1-1.7-3Z"/><path d="M12 9.5v4M12 17h.01"/></svg>
```

### conseil.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Conseil</title><path d="M9.5 17.5c0-1.4-.5-2.2-1.4-3.1A6 6 0 1 1 15.9 14.4c-.9.9-1.4 1.7-1.4 3.1Z"/><path d="M10 21h4"/></svg>
```

### information.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Information</title><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5h.01"/></svg>
```

### vide.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Rien à montrer</title><circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/></svg>
```


## Annotation, première partie : les outils (validé le 11 déc. 2026, vers 19 h 41)

Palette d'annotation (`js/travaux-outils.js`, `ICONS_DIR`, classe `outil-svg-icon`, 20 px) et carte d'alignement pour annuler et rétablir. Correspondance : selection ← icon-move-right : une flèche de pointeur, l'ancienne image se lisant « aller à droite » ; stylo ← icon-pencil ; surligneur ← icon-marker-pen ; texte ← icon-text ; cercle ← icon-circle ; rectangle ← icon-square ; polygone ← icon-polygon (les sommets sont des points pleins, exception de la norme) ; ligne ← icon-line ; pointille ← icon-dashed-line ; vague ← icon-squiggly-line (mise à l'horizontale, pour ne pas se confondre avec la ligne) ; « Dupliquer la sélection » ← icon-duplicate prend copier.svg (groupe Partout) : dupliquer, c'est copier ; annuler ← icon-undo ; retablir ← icon-redo (aussi dans la carte d'alignement, index.html).

### selection.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Sélection</title><path d="M6 3.5v15.5l4.2-3.8 2.9 6.3 2.8-1.3-2.9-6.2H18.5Z"/></svg>
```

### stylo.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Stylo</title><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/><path d="M14.5 5.5l3 3"/></svg>
```

### surligneur.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Surligneur</title><path d="M14.5 3.5l6 6-7.5 7.5-6-6Z"/><path d="M7 11l-2.5 4.5 4 4 4.5-2.5"/><path d="M3 21h6"/></svg>
```

### texte.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Texte</title><path d="M5 5h14M12 5v14M9.5 19h5"/></svg>
```

### cercle.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Cercle</title><circle cx="12" cy="12" r="8.5"/></svg>
```

### rectangle.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Rectangle</title><rect x="3.5" y="5.5" width="17" height="13" rx="1.5"/></svg>
```

### polygone.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Polygone</title><path d="M7 7.5L15 4.5l5 7-3.5 8.5L5.5 18Z"/><circle cx="7" cy="7.5" r="1.6" fill="currentColor" stroke="none"/><circle cx="15" cy="4.5" r="1.6" fill="currentColor" stroke="none"/><circle cx="20" cy="11.5" r="1.6" fill="currentColor" stroke="none"/><circle cx="16.5" cy="20" r="1.6" fill="currentColor" stroke="none"/><circle cx="5.5" cy="18" r="1.6" fill="currentColor" stroke="none"/></svg>
```

### ligne.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Ligne</title><path d="M5 19L19 5"/></svg>
```

### pointille.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Pointillé</title><path d="M5 19l2.5-2.5M10.75 13.25l2.5-2.5M16.5 7.5L19 5"/></svg>
```

### vague.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Vague</title><path d="M3 12c1.5-4 3-4 4.5 0s3 4 4.5 0 3-4 4.5 0 3 4 4.5 0"/></svg>
```

### annuler.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Annuler</title><path d="M9 14L4.5 9.5 9 5"/><path d="M4.5 9.5H15a4.5 4.5 0 0 1 0 9h-3"/></svg>
```

### retablir.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Rétablir</title><path d="M15 14l4.5-4.5L15 5"/><path d="M19.5 9.5H9a4.5 4.5 0 0 0 0 9h3"/></svg>
```


## Annotation, seconde partie (validé le 11 déc. 2026, vers 19 h 46)

Correspondance : « Personnaliser » des trois palettes (`icon-gear`, `js/travaux-outils.js` vers les lignes 531, 2078, 2549) prend reglages.svg (groupe En-tête) : c'est la même fonction, et l'engrenage est devenu l'image du procédé dans les tampons, affichés dans la même palette ; palette-tampons ← icon-palette-tampons (Grégoire garde l'étoile dans un cercle) ; palette-codes ← icon-palette-codes ; bibliotheque ← icons8-library-2 (bibliothèque de tampons, et type « Configuration pédagogique partagée » dans `js/import-export.js`) ; verrouille ← icon-lock **pour le verrou seulement** (évaluation verrouillée dans `js/evaluation.js` et `js/travaux-ui.js`, « Séance verrouillée » dans `js/saisie-presences.js`) ; deverrouille ← icon-open-lock ; confidentiel ← icon-lock **pour la confidentialité** (titre « Informations confidentielles » vers la ligne 12209 d'index.html, avis « le fichier contient des données personnelles » vers les lignes 12392 et 12580, mention « Confidentiel » dans `js/profil-etudiant-sections-affichage.js`) : un bouclier, le cadenas voulant déjà dire « verrouillé » ; chronometre ← icons8-stopwatch ; plein-ecran ← icon-fit-to-width (quatre coins, sans flèches) ; quitter-plein-ecran ← icon-collapse ; deplacer ← icon-drag ; haut, bas, precedent, suivant ← icon-chevron-up, -down, -left, -right ; pivoter ← icon-rotate ; pipette ← icon-pipette (balance des blancs, `js/travaux-preparation.js`).

### palette-tampons.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Palette Tampons</title><circle cx="12" cy="12" r="9"/><path d="M12.00 7.50L13.29 10.62L16.66 10.89L14.09 13.08L14.88 16.36L12.00 14.60L9.12 16.36L9.91 13.08L7.34 10.89L10.71 10.62Z"/></svg>
```

### palette-codes.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Palette Codes</title><rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><path d="M10.4 7.5l-1 9M14.6 7.5l-1 9M7.5 10.3h9M7.3 13.7h9"/></svg>
```

### bibliotheque.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Bibliothèque</title><rect x="3.5" y="4" width="4" height="15" rx="1"/><rect x="9" y="6.5" width="4" height="12.5" rx="1"/><path d="M14.6 7.4l3.7-1 3.3 12.4-3.7 1Z"/><path d="M2.5 21h19"/></svg>
```

### verrouille.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Verrouillé</title><rect x="4.5" y="10.5" width="15" height="10.5" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><path d="M12 14.5v2.5"/></svg>
```

### deverrouille.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Déverrouillé</title><rect x="4.5" y="10.5" width="15" height="10.5" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 7.7-1.5"/><path d="M12 14.5v2.5"/></svg>
```

### confidentiel.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Confidentiel</title><path d="M12 3l7.5 3v5.5c0 4.7-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.8-7.5-9.5V6Z"/></svg>
```

### chronometre.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Chronomètre</title><circle cx="12" cy="13.5" r="7.5"/><path d="M10 2.5h4M12 2.5V6M12 13.5V10M18.2 7.3l1.3-1.3"/></svg>
```

### plein-ecran.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Plein écran</title><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>
```

### quitter-plein-ecran.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Quitter le plein écran</title><path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/></svg>
```

### deplacer.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Déplacer</title><path d="M12 3v18M3 12h18M9.5 5.5L12 3l2.5 2.5M9.5 18.5L12 21l2.5-2.5M5.5 9.5L3 12l2.5 2.5M18.5 9.5L21 12l-2.5 2.5"/></svg>
```

### haut.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Monter</title><path d="M6 15l6-6 6 6"/></svg>
```

### bas.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Descendre</title><path d="M6 9l6 6 6-6"/></svg>
```

### precedent.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Précédent</title><path d="M15 6l-6 6 6 6"/></svg>
```

### suivant.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Suivant</title><path d="M9 6l6 6-6 6"/></svg>
```

### pivoter.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Pivoter</title><path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v4.5h-4.5"/></svg>
```

### pipette.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Balance des blancs</title><path d="M16.35 4.25a2.4 2.4 0 0 1 3.4 3.4l-2.4 2.4-3.4-3.4Z"/><path d="M12.3 5l6.7 6.7"/><path d="M14.2 8L6 16.2l-1.5 3.3 3.3-1.5L16 9.8"/></svg>
```


## Les derniers usages des icônes de l'ancien menu (validé le 11 déc. 2026, vers 19 h 48)

Six fichiers du menu du codex servent encore hors du menu. Correspondance : archiver ← icon-filing-cabinet (titre de la fenêtre « Archiver » vers la ligne 12352 d'index.html, bandeau « LECTURE SEULE — Trimestre clos » vers la ligne 3903, et `js/reserve-ouvrir.js`) : nouveau dessin, une boîte d'archives ; exporter.svg ← icon-export pour le titre « Extraire un codex data » (vers la ligne 12518) ; importer.svg ← icon-export pour le bandeau « Codex data chargé » (vers la ligne 8556) : contresens corrigé, les données viennent d'entrer ; importer.svg ← icon-import pour le bouton « Choisir un fichier .zip d'archive… » (`js/reserve-ouvrir.js`) ; importer.svg ← icon-plus pour la zone « Glisse tes fichiers ici » (vers la ligne 1045 de `js/travaux-ui.js` ou d'index.html, 40 px) ; exporter.svg ← icon-downloading pour « Télécharger .txt » du rapport de comparaison (vers la ligne 12501) ; le titre de la fenêtre « Comparaison de codex » (vers la ligne 12488) **perd son icône**, comme le menu d'où on l'ouvre.

### archiver.svg

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Archiver</title><rect x="3" y="4" width="18" height="4.5" rx="1"/><path d="M5 8.5v10.5A1.5 1.5 0 0 0 6.5 20.5h11a1.5 1.5 0 0 0 1.5-1.5V8.5"/><path d="M10 12.5h4"/></svg>
```


## Bilan au 11 déc. 2026, 19 h 48

Les 64 icônes de fonction de l'inventaire sont revues, plus les cinq dessins maison repris. 61 fichiers SVG arrêtés ci-dessus. Quatre dessins servent à plusieurs fonctions par décision (copier pour « Dupliquer la sélection », reglages pour « Personnaliser », pratique pour l'avatar de l'assistant, annoter pour le titre d'aide « Mode Annoter » ; importer et exporter pour les derniers usages). Fermer garde icon-close-window. Retirés : les icônes du menu du codex et celle du titre « Comparaison de codex ».
