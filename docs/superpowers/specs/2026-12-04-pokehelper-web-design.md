# PokeHelper Web : spécification de conception

- **Date** : 2026-12-04
- **Statut** : validé en brainstorming, à relire
- **Remplace** : le build Unity WebGL publié sur https://ekhalios.github.io/PokeHelper/

## 1. Objectif

Refaire PokeHelper en site web natif. C'est un outil d'aide aux combats **Pokémon Showdown, format Random Battle gén. 9**, utilisé **sur PC**, ouvert à côté de l'onglet de combat.

En quelques secondes au clavier, l'utilisateur doit pouvoir :

1. Comparer **son Pokémon** et **le Pokémon adverse** : faiblesses et résistances des deux, efficacité des attaques dans les deux sens, qui est le plus rapide.
2. Voir les **attaques, talents, objets et types Téra que l'adversaire peut avoir** d'après les sets du générateur Random Battle, colorés selon leur efficacité.
3. Retrouver vite la **fiche complète** d'un Pokémon : stats, talents, formes, évolutions, attaques.
4. Lire au survol **ce que fait une attaque, un talent ou un objet**.

**Tout le site est en français.** La recherche accepte aussi les noms anglais vus sur Showdown, mais aucun texte anglais n'est affiché.

### Hors périmètre

Calculateur de dégâts, constructeur d'équipe, formats autres que `gen9randombattle`, météo et terrains, mode mobile dédié. Le site doit rester utilisable sur une fenêtre étroite (environ 700 px), mais n'est pas optimisé pour téléphone.

## 2. Architecture

Site **statique** avec des **données précompilées au build**. Aucun appel d'API au moment de l'usage, à l'exception des images de sprites.

```
scripts/build-data/      Script Node/TS : télécharge, fusionne, traduit, valide → public/data/*.json
src/lib/                 Logique pure (sans React), testée unitairement
src/components/          Interface React
public/data/             JSON générés (ignorés par git), chargés par fetch au démarrage
.github/workflows/       Build + tests + déploiement GitHub Pages
```

- **Stack** : Vite + React + TypeScript, Vitest pour les tests.
- **Dépôt** : `Ekhalios/PokeHelper`. Le build Unity (`Build/`, `StreamingAssets/`, `TemplateData/`, `index.html`) est supprimé dans la branche de refonte, et l'historique git est conservé.
- **Déploiement** : une GitHub Action lance `build-data`, les tests, `vite build`, puis publie sur GitHub Pages à la même URL qu'aujourd'hui. Elle se déclenche à chaque push sur `main`, **une fois par semaine** (lundi, pour récupérer les mises à jour des sets Random Battle) et manuellement.
  - Action manuelle unique : dans les réglages du dépôt, passer la source GitHub Pages sur « GitHub Actions ».
- **Résilience** : si une source ne répond pas ou si les données échouent à la validation, l'Action échoue et le site en ligne garde la version précédente.

## 3. Données

### 3.1 Sources (téléchargées au build uniquement)

| Source | Contenu utilisé |
|---|---|
| `@pkmn/dex` (npm, données Showdown, gén. 9) | Espèces et formes (types, stats de base, talents, poids, taille, évolutions), attaques (type, catégorie, puissance, précision, PP, priorité, drapeaux, effets secondaires), talents, objets, table des types, learnsets |
| `https://pkmn.github.io/randbats/data/gen9randombattle.json` | Pour chaque Pokémon : niveau, rôles, attaques par rôle, talents, objets, types Téra, et EV/IV spécifiques éventuels |
| CSV PokéAPI (`PokeAPI/pokeapi`, `data/v2/csv/`, langue `fr` = id 5) | Noms FR des espèces, formes, attaques, talents, objets et types, plus les descriptions officielles FR (attaques, talents, objets) |
| Textes FR écrits à la main dans `src/lib/abilityEffects.ts` | Description **précise** des talents qui modifient le calcul des types, affichée en plus du texte officiel |

> Le `talents.json` de TyraDex a été écarté. Environ un tiers de ses descriptions ont des espaces manquants, conséquence d'un scraping HTML (« les capacités detype Sol.Immunité contre leschamps »). On utilise donc la description officielle FR de PokéAPI pour tous les talents, et nos propres textes précis pour ceux qui changent les types.

`@pkmn/img` fournit les URL des sprites (serveur Showdown). En cas d'échec de chargement, on affiche une silhouette neutre.

### 3.2 Correspondances

La clé de fusion est l'**identifiant Showdown** (`garchomp`, `firefang`, `roughskin`).

- Côté PokéAPI : on normalise l'identifiant en retirant tout ce qui n'est pas alphanumérique (`fire-fang` → `firefang`).
- Les espèces sont reliées par numéro de Pokédex.
- Les formes passent par `pokemon_form_names` et une **table de correspondance manuelle** dans le script pour les cas qui ne s'alignent pas (Ogerpon, Morphéo, Rotom, formes régionales, Urshifu…).
- Les talents décrits dans `talents.json` sont reliés par leur nom FR.

### 3.3 Fichiers générés

| Fichier | Contenu | Chargement |
|---|---|---|
| `pokemon.json` | Par forme : id, num, nom FR, nom EN (pour la recherche seulement), types, stats de base, talents (dont caché), taille, poids, catégorie FR, chaîne d'évolution, formes liées | au démarrage |
| `randbats.json` | Par forme : niveau, liste de rôles `{ nom FR, attaques[], talents[], objets[], teraTypes[], evs?, ivs? }` | au démarrage |
| `moves.json` | Par attaque : nom FR, type, catégorie, puissance, précision, PP, priorité, étiquettes FR (Contact, Morsure, Son, Poing, Tranchant…), **effets FR générés**, description officielle FR | au démarrage |
| `abilities.json` | Nom FR, description FR, indicateur `modifieTypes` | au démarrage |
| `items.json` | Nom FR, description FR | au démarrage |
| `learnsets.json` | Attaques apprenables en gén. 9 par forme | à la demande (onglet « Attaques ») |

### 3.4 Effets d'attaque en français

Le script produit une phrase FR à partir des champs structurés de Showdown. Les champs couverts :
- `secondary` / `secondaries` : chance et statut, peur, variations de stats
- `drain`, `recoil`, `heal`, `selfSwitch`, `multihit`, `critRatio`, `ohko`
- `boosts` et `self.boosts`
- la priorité

Exemple : « 10 % de chance de brûler · 10 % de chance d'apeurer la cible ».

Les attaques à logique spéciale qui ne sont pas couvertes n'affichent que la description officielle FR.

### 3.5 Validation au build

- Chaque Pokémon, attaque, talent, objet et type Téra présent dans `randbats.json` **doit** avoir un nom FR, sinon le build échoue.
- Pour le reste (Pokémon hors Random Battle, etc.), une traduction manquante garde le nom anglais et figure dans un **rapport** imprimé en fin de build, sans le faire échouer.

## 4. Logique (`src/lib/`)

Fonctions pures, sans React, chacune testée.

- **`typeChart`** : efficacité d'un type d'attaque sur 1 ou 2 types défensifs (table gén. 9). Cas spéciaux : Lyophilisation super efficace sur Eau, Flying Press combinant deux types, Mille Flèches touchant Vol.
- **`defense`** : pour des types défensifs, plus un talent et un Téra optionnels, renvoie les groupes ×4, ×2, ×½, ×¼ et ×0.
  - Talents défensifs gérés (identifiants Showdown) : `levitate`, `waterabsorb`, `voltabsorb`, `lightningrod`, `motordrive`, `flashfire`, `sapsipper`, `stormdrain`, `dryskin`, `eartheater`, `wellbakedbody`, `thickfat`, `heatproof`, `waterbubble`, `purifyingsalt`, `filter`, `solidrock`, `prismarmor`, `wonderguard`, `terashell`.
  - Talent offensif géré : `scrappy` et `mindseye` (Normal et Combat touchent Spectre).
- **`stats`** : stats réelles au niveau donné. IV 31 et EV 84 par stat par défaut (Random Battle), nature neutre, avec prise en compte des `evs`/`ivs` du set s'ils sont présents.
  - PV = ⌊(2B+IV+⌊EV/4⌋)·N/100⌋+N+10
  - Autres stats = ⌊(2B+IV+⌊EV/4⌋)·N/100⌋+5
- **`speed`** : compare les deux vitesses et renvoie « plus rapide », « plus lent » ou « égalité ». Ajoute une note si l'adversaire peut avoir Mouchoir Choix (×1,5) ou des attaques prioritaires.
- **`sets`** : pour une forme, renvoie l'union des attaques, talents, objets et Téra de tous ses rôles, avec le ou les rôles d'origine. Si la forme est absente de Random Battle, on prend le niveau 100 et ses attaques apprenables offensives de son type (STAB), marquées « estimation ».
- **`matchup`** : à partir des deux côtés (forme ou types manuels, Téra, talent actif, attaques épinglées), produit tout ce que l'écran Matchup affiche.
- **`search`** : index unique (Pokémon, attaques, talents). Il normalise (minuscules, accents retirés, ponctuation ignorée), cherche dans les noms FR et EN, et tolère les fautes avec une distance d'édition ≤ 1 pour 4 à 6 caractères et ≤ 2 au-delà. Ordre de classement : préfixe exact, puis sous-chaîne, puis approximatif ; à égalité, les Pokémon de Random Battle passent devant.

## 5. Interface

Style **sombre et moderne** : fond `#16181f`, cartes `#20232d`, couleurs officielles des types. Les maquettes validées sont dans `docs/superpowers/specs/mockups/`.

### 5.1 Écran unique « Matchup »

**Règle de disposition : colonne de gauche = moi, colonne de droite = adversaire, sur tout l'écran.**

1. **Barre de recherche** (`Ctrl+K` depuis n'importe où).
   - `Entrée` place le Pokémon en adversaire, `Maj+Entrée` en « moi », `Ctrl+Entrée` ouvre sa fiche, `↑`/`↓` permettent de naviguer.
   - Un résultat attaque ou talent ouvre son infobulle épinglée.
   - Un bouton ⇄ échange les deux côtés.
2. **Deux cartes Pokémon** :
   - sprite, nom, niveau Random Battle, types ;
   - talents (probable ou possibles) ;
   - objets possibles (adversaire) ;
   - stats réelles au niveau Random Battle, vitesse en évidence ;
   - **sélecteur Téra**, qui recalcule la défense de ce côté ;
   - bouton **« Types manuels »**, qui remplace le Pokémon par 1 ou 2 types (attaques et vitesse masquées).
3. **Bandeau vitesse** : qui est le plus rapide, avec les valeurs et les réserves (Mouchoir Choix, priorité).
4. **Attaques** :
   - à gauche, « Tes attaques → sur lui » ; à droite, « Ses attaques possibles → sur toi » ;
   - chaque ligne montre le nom, la catégorie, la puissance et le multiplicateur coloré (vert ×2/×4, neutre ×1, rouge ×½/×¼, barré ×0), triée par multiplicateur puis puissance ;
   - les attaques de statut sont regroupées sur une ligne sous la liste ;
   - côté « moi », cliquer sur une attaque l'**épingle**. Dès qu'au moins une attaque est épinglée, les autres sont masquées (lien « tout afficher »). L'épinglage est prévu pour indiquer ses 4 vraies attaques.
5. **Défenses** : à gauche, « Ta défense » ; à droite, « Sa défense ». Chaque côté liste Faible, Résiste et Immunisé.
   - Un talent qui modifie les types est appliqué s'il est certain (talent unique).
   - S'il n'est que possible, il est signalé par ⚠, et un clic sur le talent l'active ou le désactive.

Un clic sur un nom de Pokémon ouvre sa fiche.

### 5.2 Fiche Pokémon (panneau latéral droit)

Le panneau s'ouvre par-dessus le Matchup et se ferme avec `Échap`.

- **En-tête** : sprite, n°, catégorie, génération, nom, types, taille, poids, bascule entre les formes liées (Normal, Méga, régionales…).
- **Onglet Résumé** : stats de base en barres avec le total, talents avec description (talent caché marqué), faiblesses et résistances, chaîne d'évolution cliquable avec ses conditions.
- **Onglet Random Battle** : un bloc par rôle (niveau, attaques, talents, objets, Téra).
- **Onglet Attaques** : learnset gén. 9, filtrable par type et catégorie, triable par puissance.

### 5.3 Infobulles

Elles s'affichent au survol de toute attaque, tout talent ou tout objet, partout sur le site. Un clic épingle l'infobulle, et `Échap` ou un clic ailleurs la ferme.

- **Attaque** : type, catégorie, puissance, précision, PP, priorité, étiquettes, effets FR générés, description officielle.
- **Talent** : description officielle FR, texte précis et mention « modifie le calcul des types » si c'est le cas, Pokémon de Random Battle qui ont ce talent.
- **Objet** : description FR.

### 5.4 Persistance

L'état du Matchup est sauvegardé dans `localStorage` et restauré au chargement : les deux côtés, le Téra, le talent actif et les attaques épinglées.

### 5.5 Erreurs

- Si les JSON ne se chargent pas, un écran « Données indisponibles » s'affiche avec un bouton « Réessayer ».
- Un sprite introuvable est remplacé par une silhouette.
- Une recherche sans résultat affiche « Aucun résultat ».

## 6. Tests

- **Unitaires (Vitest)** sur `src/lib/` :
  - table des types : Glace ×4 sur Dragon/Sol, Électrik ×0 sur Sol, Lyophilisation sur Eau ;
  - talents : Lévitation, Absorbe-Eau, Filtre ;
  - Téra : remplacement des types défensifs ;
  - stats : valeurs de référence calculées à la main ;
  - vitesse : égalité et Mouchoir Choix ;
  - recherche : « carc » → Carchacrok, « garchomp » → Carchacrok, « ecras » → Écras'Face, « carchacrk » → Carchacrok ;
  - sets : union des rôles, et cas d'un Pokémon absent de Random Battle.
- **Données** : test sur les JSON générés pour vérifier qu'aucune entrée de Random Battle n'a de nom FR manquant et que chaque attaque d'un set existe dans `moves.json`.
- **CI** : les tests doivent passer avant le déploiement.

## 7. Critères de réussite

- La recherche, le Matchup et les infobulles réagissent sans délai perceptible après le chargement initial.
- Taper « garch » puis `Entrée` affiche Carchacrok en adversaire, avec ses attaques Random Battle colorées contre le Pokémon de gauche.
- Aucun texte anglais visible.
- Le site se met à jour seul chaque semaine avec les sets Random Battle de Showdown.
