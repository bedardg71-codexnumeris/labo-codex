import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tranche } from './_helpers/tranche.js';
import { TITRES_LONGS } from './_helpers/titres-longs.js';

// « L'en-tête épuré » (7 nov. 2026) — ce que la consigne RETIRE ne revient pas en silence, ce qu'elle
// ajoute garde sa forme, et le doublon de la session ne revient pas dans le libellé du groupe.
// Le rendu se juge sur capture (Grégoire) et dans tests/integration/en-tete-epure-2026-11-07.spec.js.
// Remplace sentinelle-nouvel-en-tete-2026-11-07.test.js (le lot qu'elle gardait est remplacé).

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');
const html = lire('index.html');
const css = lire('styles.css');
const entete = tranche(html, '<header class="entete">', '</header>');
const bas = tranche(html, '<div class="entete-bas">', '<div class="conteneur">');
const config = lire('js/config.js');
const orchestre = lire('js/trimestre-v2-orchestre.js');

const labelsDe = (section) => [...config.match(new RegExp(`'${section}': \\[([\\s\\S]*?)\\]`))[1]
    .matchAll(/label: (["'])(.*?)\1/g)].map((m) => m[2]);

describe('en-tête épuré · ce qui disparaît', () => {
    it('le slogan : plus de logo à slogan dans l\'en-tête ni dans img/ (l\'original reste dans Logo/)', () => {
        expect(html).not.toContain('logo-slogan-cote');
        expect(existsSync(path.join(racine, 'img/labo-codex-logo-slogan-cote-blanc.svg'))).toBe(false);
        expect(existsSync(path.join(racine, 'Logo/labo-codex-logo-slogan-cote-blanc.svg'))).toBe(true);
    });
    it('le bloc de droite à trois rangées, son CSS et ses deux rangées d\'icônes', () => {
        expect(html).not.toMatch(/entete-bloc|entete-icones/);
        expect(css).not.toMatch(/\.entete-bloc|\.entete-icones/);
    });
    it('les tuiles et les icônes de la navigation principale, et leurs classes', () => {
        expect(html).not.toMatch(/class="nav-icon|nav-separateur-vertical/);
        expect(css).not.toMatch(/\.nav-icon\b|\.ico-(home|combo-chart|mind-map|calendar|profile|pulse|juggler|cop-aqpc)\b|\.nav-separateur-vertical/);
    });
    it('les deux selects mobiles (remplacés par la variante C), et leur code', () => {
        expect(html).not.toMatch(/select-nav-mobile|select-sous-nav-mobile/);
        expect(css).not.toMatch(/\.select-nav-mobile|\.select-sous-nav-mobile/);
        const js = readdirSync(path.join(racine, 'js')).filter((f) => f.endsWith('.js')).map((f) => lire('js/' + f)).join('\n');
        expect(js).not.toMatch(/select-nav-mobile|select-sous-nav-mobile|SelectMobile/);
    });
});

describe('en-tête épuré · la bande du haut', () => {
    it('le logo seul, en couleur sur sombre (lettres blanches, signes orange, 7 nov.)', () => {
        // ESSAI (8 déc. 2026, branche essai/accueil-aujourdhui, jamais à fusionner) : le logo Luciole de travail.
        expect(tranche(entete, '<h1 class="entete-logo">', '</h1>')).toMatch(/<img src="Logo\/luciole-logo-sur-sombre\.svg" alt="Luciole[^"]*" class="logo-entete logo-entete--luciole"/);
        expect(lire('img/labo-codex-logo-couleur-sur-sombre.svg')).toBe(lire('Logo/labo-codex-logo-couleur-sur-sombre.svg'));
    });
    // ↻ 8 déc. 2026 (Grégoire, piste B) : l'icône Luciole, le point lumineux seul, la même pour les onglets clairs et sombres.
    it('favicon et icône d\'accueil Luciole (le point lumineux) ; servies depuis Logo/ (12 déc. 2026)', () => {
        const tete = tranche(html, '<head>', '</head>');
        const icones = [...tete.matchAll(/<link rel="(icon|apple-touch-icon)"[^>]*>/g)].map((m) => m[0]);
        expect(icones).toEqual([
            '<link rel="icon" type="image/png" sizes="32x32" href="Logo/luciole-icone-32.png?v=20261210a">',
            '<link rel="icon" type="image/png" sizes="16x16" href="Logo/luciole-icone-16.png?v=20261210a">',
            '<link rel="icon" type="image/png" sizes="192x192" href="Logo/luciole-icone-application-192.png?v=20261210a">',
            '<link rel="icon" type="image/png" sizes="512x512" href="Logo/luciole-icone-application-512.png?v=20261210a">',
            '<link rel="apple-touch-icon" sizes="180x180" href="Logo/luciole-icone-application-180.png?v=20261210a">',
            '<link rel="apple-touch-icon" sizes="167x167" href="Logo/luciole-icone-application-167.png?v=20261210a">',
            '<link rel="apple-touch-icon" sizes="152x152" href="Logo/luciole-icone-application-152.png?v=20261210a">',
        ]);
        // ↻ 10 déc. 2026 : chaque lien porte un jeton ?v= ; la taille annoncée est celle du fichier.
        for (const lien of icones) {
            const f = lien.match(/href="Logo\/([^"?]+)\?v=\d{8}[a-z]"/)[1];
            const taille = Number(lien.match(/sizes="(\d+)x\1"/)[1]);
            expect(readFileSync(path.join(racine, 'Logo', f)).readUInt32BE(16), f).toBe(taille);
            expect(readFileSync(path.join(racine, 'Logo', f)).readUInt32BE(20), f).toBe(taille);
            expect(existsSync(path.join(racine, 'img', f)), `${f} : plus de copie dans img/ (12 déc. 2026, Grégoire : les logos Luciole vivent dans Logo/)`).toBe(false);
        }
        // Le favicon.ico de la racine (pages sans lien d'icône) : un ICO qui porte le 32 et le 16 de img/.
        const ico = readFileSync(path.join(racine, 'favicon.ico'));
        expect([ico.readUInt16LE(0), ico.readUInt16LE(2), ico.readUInt16LE(4)]).toEqual([0, 1, 2]);
        for (const f of ['luciole-icone-32.png', 'luciole-icone-16.png']) {
            expect(ico.includes(readFileSync(path.join(racine, 'Logo', f))), f).toBe(true);
        }
    });
    // ESSAI (8 déc. 2026, branche jamais fusionnée) : l'orange devient le jaune-vert de la luciole ; le logo de l'en-tête
    // est le SVG Luciole de travail, dont le point porte la couleur de --icone-aide-config.
    it('le point du logo Luciole sur sombre, inscrit en dur dans le SVG, est la couleur de --icone-aide-config', () => {
        const variable = css.match(/--icone-aide-config:\s*(#[0-9a-fA-F]{6})/)[1].toLowerCase();
        expect(variable).toBe('#a9d46f');
        expect(lire('Logo/luciole-logo-sur-sombre.svg').toLowerCase()).toContain(variable);
    });
    it('la navigation principale : sept mots, sans icône, dans l\'en-tête', () => {
        const nav = tranche(entete, '<nav class="navigation-principale">', '</nav>');
        const mots = [...nav.matchAll(/<span class="nav-label">([^<]+)<\/span>/g)].map((m) => m[1]);
        expect(mots).toEqual(['Accueil', 'Cadre', 'Conception', 'Animation', '&Eacute;valuation', 'Suivi', 'Labo']);   // « CoP » retiré le 8 déc. 2026 ; « Animation », septième mot, le 27 déc. 2026 (décision de Grégoire)
        expect(nav).not.toMatch(/<img|header-icon|nav-icon/);
    });
    // ↻ 27 déc. 2026 (onglet Animation) : le bouton du thème a quitté la barre pour le menu (décision de Grégoire).
    // ↻ 1er janv. 2027 (Grégoire) : il quitte le menu pour la bande du groupe, à GAUCHE du sélecteur ; l'anonymisation reste à droite.
    // Un espace de services d'aide n'a pas cette bande : sa ligne du menu (`menu-theme-services`) y reste, cachée ailleurs.
    it('à droite, dans l\'ordre : Codex, le menu (aria-label « Menu », aria-expanded) ; le thème est dans la bande du groupe', () => {
        const actions = tranche(entete, '<div class="entete-actions">');
        const iCodex = actions.indexOf('id="codex-controle"');
        const iMenu = actions.indexOf('id="entete-menu-bouton"');
        expect(iCodex).toBeGreaterThan(-1);
        expect(iCodex).toBeLessThan(iMenu);
        expect(html.match(/id="btn-toggle-theme-nav"/g)).toHaveLength(1);
        expect(tranche(entete, '<div id="entete-menu-panneau"', '</div>')).not.toMatch(/id="btn-toggle-theme-nav"/);
        const bande = tranche(html, '<div class="bande-groupe-centre">', '</select>');
        expect(bande).toMatch(/^<div class="bande-groupe-centre">\s*<button type="button" id="btn-toggle-theme-nav" class="bande-groupe-anonymisation bande-groupe-theme" title="Passer au mode sombre" aria-label="Passer au mode sombre" data-action="basculerTheme"><span class="header-icon ico-theme" aria-hidden="true"><\/span><\/button>\s*<div class="groupe-selecteur">/);
        expect(html.indexOf('id="btn-toggle-theme-nav"')).toBeLessThan(html.indexOf('id="selectGroupeCoursHeader"'));
        expect(html.indexOf('id="selectGroupeCoursHeader"')).toBeLessThan(html.indexOf('id="btn-toggle-anonymisation-nav"'));
        expect(actions).toMatch(/id="entete-menu-bouton"[^>]*aria-label="Menu" aria-expanded="false" aria-controls="entete-menu-panneau"/);
    });
    it('le menu : ses lignes dans l\'ordre de la consigne (Réglages en dernier), chacune avec son icône actuelle', () => {
        const menu = tranche(entete, '<div id="entete-menu-panneau"', '</div>');
        const lignes = [...menu.matchAll(/<span class="header-icon (ico-[a-z-]+)"[^>]*><\/span><span class="entete-menu-mot">([^<]+)<\/span>/g)]
            .map((m) => [m[2], m[1]]);
        // ↻ Correction de Grégoire du 7 nov. 2026 : Réglages en dernier.
        // ↻ Lot « Les deux parcours » (8 nov. 2026, esquisse 73) : « Visite guidée » et la ligne à interrupteur
        // deviennent une seule entrée « Assistance », qui ouvre le panneau et porte le rang du parcours.
        // ↻ 30 déc. 2026 (Grégoire) : « Parcours assistés » (était « Assistance »), puis la ligne à interrupteur « Aide dans les pages ».
        // ↻ Lot « La démo dans le menu » (16 nov. 2026, #1283) : deux lignes après « Assistance », dont une seule se
        // voit (styles.css, « mode-demo ») ; même icône, mêmes gestes que la porte de l'accueil et que le bandeau vert.
        expect(lignes).toEqual([['Parcours assistés', 'ico-guide'], ['Aide dans les pages', 'ico-assistance'], ['Explorer la démo', 'ico-demo'], ['Quitter la démo', 'ico-demo'],
            ['Aide', 'ico-aide-cercle'], ['Signaler', 'ico-bug'], ['Soutenir', 'ico-coeur'], ['R&eacute;glages', 'ico-tune']]);
        // ↻ 1er janv. 2027 : la ligne du thème ne sert plus qu'aux espaces de services d'aide (`menu-theme-services`), juste avant « Réglages ». Son mot porte un identifiant (js/modes.js l'écrit).
        expect(menu).toMatch(/<button id="menu-theme-services" class="entete-menu-item" data-action="basculerTheme"><span class="header-icon ico-theme" aria-hidden="true"><\/span><span id="btn-toggle-theme-mot" class="entete-menu-mot">Mode sombre<\/span><\/button>\s*<button data-action="afficherSection" data-param="reglages"/);
        expect(menu).toMatch(/id="btn-aide-pages-menu" class="entete-menu-item" role="switch"[^>]*data-action="basculerAssistance"/);
        expect(menu).toMatch(/id="menu-demo-explorer" class="entete-menu-item" data-action="explorerDonneesDemo"/);
        expect(menu).toMatch(/id="menu-demo-quitter" class="entete-menu-item" data-action="desactiverModeDemo"/);
        expect(menu).toMatch(/id="btn-assistance-menu"[^>]*data-action="ouvrirPanneauAssistance"[^>]*>.*<span id="assistance-menu-rang" class="entete-menu-rang"><\/span><\/button>/);
    });
    it('Aide et Réglages gardent .btn-action-header : navigation.js (zone protégée) s\'en sert pour les marquer « actif »', () => {
        expect(lire('js/navigation.js')).toContain('.btn-action-header[data-param="aide"]');
        expect((entete.match(/class="[^"]*\bbtn-action-header\b/g) || []).length).toBe(2);
        expect(entete).toMatch(/data-param="aide" class="entete-menu-item btn-action-header"/);
        expect(entete).toMatch(/data-param="reglages" class="entete-menu-item btn-action-header"/);
    });
    it('l\'aide dit où est la démo, dans les mots de Grégoire : « le menu en haut à droite » (16 nov. 2026, 12 h 23)', () => {
        // ↻ 30 déc. 2026 (Grégoire) : « Parcours assistés » (était « Assistance »), puis la ligne à interrupteur « Aide dans les pages ».
        // ↻ Lot « La démo dans le menu » (#1283) : trois phrases de l'aide et la fenêtre « Données démo ».
        // ↻ L'entrée dans la démo en une bulle (30 nov. 2026) : « Données démo » devient le lien qui ouvre sa fiche (plus rien
        // d'autre ne l'ouvre) ; le libellé et la phrase restent mot pour mot.
        expect(html).toContain('<li><button type="button" class="aide-lien-voir-aussi" data-aide="accueil-donnees-demo">Données démo</button>' + ", la ligne « Explorer la démo » du menu en haut à droite, ou le bouton « Explorer », dans « À propos » de la page d'accueil : un cours fictif déjà configuré, à part de tes vraies données (voir « Explorer la démonstration »).</li>");
        expect(html).toContain("<p>La ligne « Explorer la démo », dans le menu en haut à droite, ou le bouton « Explorer », dans « À propos » de la page d'accueil, ouvre un cours fictif, à part de tes vraies données, dans Suivi › Groupe ; le bandeau vert « Mode démonstration » reste au bas de l'écran.</p>");
        expect(html).toContain('<p class="mt-10">Pour en sortir : « Quitter la démo », dans le bandeau ou dans le même menu. Tes vraies données reviennent telles quelles.</p>');
        expect(html).not.toMatch(/Explorer la démo »,? (du|dans le) menu de l'en-tête/);
    });
});

describe('en-tête épuré · navigation secondaire et bande pâle', () => {
    it('les libellés courts des onglets, validés par Grégoire', () => {
        expect(labelsDe('calendrier')).toEqual(['Trimestre', 'Calendrier']);
        expect(labelsDe('conception')).toEqual(['Mon matériel', 'Alignement', 'Productions', 'Grilles', 'Échelles', 'Cartouches', 'Pratiques', 'Skills IA']);   // 22 déc. 2026 : « Skills IA », nom validé par Grégoire le 21 déc. à 22 h 29
        // 11 nov. 2026 : « Tableau de notation » après « Liste » (Grégoire, 7 h 33 ; le mot de la bascule, validé le 9 nov.).
        // ↻ 23 déc. 2026 (décisions de Grégoire, 7 h 45 à 8 h 34) : « Rythme » passe de Labo à Évaluation, après « Exporter » ; « Animation »
        // passe de Suivi à Labo, à la place de « Modélisation », qui devient un de ses outils.
        expect(labelsDe('evaluations')).toEqual(['Préparer', 'Liste', 'Tableau de notation', 'Annoter', 'Exporter', 'Rythme']);
        // ↻ 2 déc. 2026 (orthopédagogie, lot 1 ; autorisation de Grégoire, 9 h 42, pour `js/config.js` ligne 80 seulement) : le libellé « Rencontres » devient « Orthopédagogie » ; l'identifiant `rencontres` ne change pas.
        // ↻ 1.288, lot D (Grégoire, 23 déc. 2026, 8 h 36 et 8 h 37) : « Observation » quitte Labo et devient « Dépistage », à la fin de Suivi.
        expect(labelsDe('suivi')).toEqual(['Groupe', 'Étudiant·es', 'Présences', 'Profils', 'Interventions', 'Services d’aide', 'Dépistage', 'Cheminement']);   // ↻ 1er janv. 2027 (Grégoire, 8 h 46) : « Cheminement » passe de Labo à la fin de Suivi.
        // ↻ 27 déc. 2026 (onglet Animation) : « Animation », onglet principal, ses quatre outils pour sous-onglets ; « Suivi longitudinal » devient « Cheminement ».
        expect(labelsDe('animation')).toEqual(['Tableau blanc', 'Questions flash', 'Tirage au sort', 'Équipes']);
        expect(labelsDe('labo')).toEqual(['Comparaison', 'Études', 'Bilan']);
        // le repli de bilan-reflexif.js (config.js en cache) dit le même mot
        expect(lire('js/bilan-reflexif.js')).toContain("_labo.push({ id: 'bilan', label: 'Bilan' });");
    });
    it('chaque titre long que gardent les pages existe encore dans l\'application (hors config.js)', () => {
        const js = readdirSync(path.join(racine, 'js')).filter((f) => f.endsWith('.js') && f !== 'config.js').map((f) => lire('js/' + f)).join('\n');
        const absents = Object.values(TITRES_LONGS).flatMap((s) => Object.values(s))
            .filter((t) => !html.includes(t) && !html.includes(t.replace("'", '&#39;')) && !js.includes(t));
        expect(absents).toEqual([]);
    });
    it('la sous-navigation et la variante C vivent sous la bande du haut ; la bande pâle porte le thème, le groupe et l\'anonymisation, rien d\'autre', () => {
        expect(bas).toContain('id="sous-navigation" class="sous-navigation"');
        expect(bas).toContain('id="entete-section-bouton"');
        // La tranche s'arrête à la fin de l'en-tête (10 déc. 2026) : le bandeau du déménagement, posé après, n'est pas dans la bande pâle
        const bande = tranche(bas, '<div id="bandeau-groupe-cours" class="bande-groupe">', '<!-- LA VUE D\'ORTHOPÉDAGOGIE');
        expect(bande).toMatch(/<div class="groupe-selecteur">[\s\S]*<select id="selectGroupeCoursHeader"[\s\S]*<\/div>\s*<button id="btn-toggle-anonymisation-nav" class="bande-groupe-anonymisation"[^>]*data-action="basculerModeAnonymisation" aria-pressed="false">/);
        expect((bande.match(/<button /g) || []).length).toBe(2);   // ↻ 1er janv. 2027 : le thème, à gauche du sélecteur
    });
    it('le select natif reste, sous un affichage à deux tons masqué aux lecteurs d\'écran', () => {
        expect(bas).toMatch(/<span class="groupe-affichage" aria-hidden="true">/);
        expect(bas).toMatch(/<select id="selectGroupeCoursHeader"[^>]*aria-label="Groupe-cours actif"/);
    });
    it('les bulles : une bande en haut, une en bas, derrière le contenu, sans masque (Grégoire, 10 nov. 2026)', () => {
        expect(entete).toContain('id="bulles-container"');
        expect(bas).toContain('id="bulles-container-nav"');
        // Le masque par colonne du 7 nov. effaçait les bulles sur toute la hauteur, sous le logo, la
        // navigation, le groupe et le bloc « Codex » : un fond opaque en vue étendue. Il ne revient pas.
        const main = lire('js/main.js');
        expect(main).not.toMatch(/maskImage|webkitMaskImage|OBSTACLES_BULLES|masquerBullesSousLeContenu/);
        expect(css).not.toMatch(/\.bulles-container[^{]*\{[^}]*mask/);
        // « Derrière » : le conteneur à 0, les rangées de contenu au-dessus.
        const regle = (sel) => tranche(css, '\n' + sel + ' {', '}');
        expect(html).toMatch(/\.bulles-container \{[^}]*z-index: 0;/);
        expect(regle('.entete-ligne1')).toMatch(/position: relative;\s*z-index: 1;/);
        expect(regle('.entete-rangee-sections')).toMatch(/z-index: 2;/);
        expect(regle('.bande-groupe')).toMatch(/position: relative;\s*z-index: 1;/);
    });
    it('les seuils : marges de 7 px à ≤ 1000 px, variante C à ≤ 779 px (mesuré)', () => {
        expect(css).toMatch(/@media \(max-width: 1000px\) \{\s*body \{\s*--nav-mot-marge: 7px;/);
        expect(tranche(css, '@media (max-width: 779px) {', '/* Le bouton de la section active')).toMatch(/\.entete-ligne1 \.navigation-principale \{\s*display: none;/);
    });
});

describe('en-tête épuré · la session une seule fois dans le libellé du groupe', () => {
    const code = tranche(orchestre, 'function horaireSansSession', 'async function peuplerDropdownGroupeCoursActif');
    const horaireSansSession = new Function(code + '; return horaireSansSession;')();

    it('le nom d\'horaire qui porte la session la perd à l\'affichage', () => {
        expect(horaireSansSession('Mar-Ven A26', 'A26')).toBe('Mar-Ven');
        expect(horaireSansSession('Mar-Ven · A26', 'A26')).toBe('Mar-Ven');
        expect(horaireSansSession('Mar-Ven (A26)', 'A26')).toBe('Mar-Ven');
        expect(horaireSansSession('A26 Mar-Ven', 'A26')).toBe('Mar-Ven');
        expect(horaireSansSession('Lun-Mer a26', 'A26')).toBe('Lun-Mer');
    });
    it('rien d\'autre ne change : un nom sans session, une session collée à un mot, pas de session', () => {
        expect(horaireSansSession('Lun-AM / Mer-PM', 'Démonstration')).toBe('Lun-AM / Mer-PM');
        expect(horaireSansSession('Sa26', 'A26')).toBe('Sa26');
        expect(horaireSansSession('Mar- VenA26', 'A26')).toBe('Mar- VenA26');
        expect(horaireSansSession('Mar-Ven A26', '')).toBe('Mar-Ven A26');
        expect(horaireSansSession('A26', 'A26')).toBe('');
    });
    it('le libellé du groupe s\'en sert, et n\'écrit rien', () => {
        const peupler = tranche(orchestre, 'async function peuplerDropdownGroupeCoursActif', 'function changerGroupeCoursDepuisHeader');
        expect(peupler).toContain("const secondaire = joindre(horaireSansSession(hor.nom, session), session);");
        expect(code).not.toMatch(/setSync|\.nom\s*=/);
    });
});
