# Extension Chrome PokeHelper + calculateur de dégâts : spécification

- **Date** : 2026-12-04
- **Statut** : validé en brainstorming
- **S'appuie sur** : `2026-12-04-pokehelper-web-design.md` (le site PokeHelper)

## 1. Objectif

Sur `play.pokemonshowdown.com`, un panneau latéral Chrome affiche automatiquement l'écran Matchup de PokeHelper pour le combat en cours. Ton Pokémon actif et le Pokémon adverse actif sont lus dans le client Showdown, ce qui supprime toute saisie manuelle.

Le Matchup gagne aussi un **calculateur de dégâts dans les deux sens** : tes attaques sur lui et ses attaques possibles sur toi. Il fonctionne en mode extension et en mode manuel.

**Hors périmètre** :
- l'affichage de l'équipe ;
- la météo, les terrains et les écrans dans le calcul (une note signale seulement qu'ils sont actifs) ;
- la publication sur le Chrome Web Store ;
- le nouveau client Showdown (preact) ;
- toute action dans le combat : l'extension lit seulement.

## 2. Architecture (approche « coquille »)

```
extension/                      Manifest V3, chargée en « non empaquetée »
  manifest.json                 host : play.pokemonshowdown.com ; permission sidePanel
  reader.js     (monde MAIN)    lit window.app → instantané → window.postMessage
  bridge.js     (monde isolé)   relaie l'instantané → chrome.runtime
  background.js                 ouvre le panneau au clic ; garde le dernier instantané par onglet
  panel.html / panel.js         iframe du site (?mode=extension) ; lui transmet les instantanés
src/lib/snapshot.ts             format BattleSnapshot + conversion en état de Matchup
src/lib/damage.ts               enveloppe @smogon/calc (fourchettes, KO en FR)
src/hooks/useExtensionFeed.ts   reçoit les instantanés (postMessage) en mode extension
```

Toute l'interface et toute la logique restent dans le site, déployé via GitHub Pages. L'extension ne change presque jamais.

## 3. Lecture du combat (`reader.js`)

- **Combat suivi** : `app.curRoom` s'il a un `battle`. Sinon, le dernier salon de combat focalisé. S'il n'y a aucun combat, l'instantané est `null`.
- **Rythme** : toutes les 500 ms. L'instantané est envoyé seulement s'il a changé (comparaison JSON).
- **Format** (`v: 1`) :
  - `me` : à partir de `battle.mySide.active[0]` et de l'entrée correspondante de `battle.myPokemon` (repérée par `ident`). Champs : `species` (`speciesForme`), `level`, `hpPercent`, `status`, `boosts`, `terastallized`, `teraType`, `item`, `ability`, `moves` (ids) et `stats`. `me` vaut `null` en spectateur.
  - `them` : à partir de `battle.farSide.active[0]`. Champs : `species`, `level`, `hpPercent`, `status`, `boosts`, `terastallized`, `item` (révélé, sinon vide), `ability` (révélé, sinon vide), `revealedMoves` (noms tirés de `moveTrack`).
  - `field` : `weather` et `terrain` (chaînes, vides si aucun), plus `screens` (true si Protection, Mur Lumière ou Voile Aurore est actif d'un côté). Ces champs ne servent qu'à la note.
  - `roomId`, `turn` et `format` (`battle.tier`).
- **Si la lecture échoue** (exception ou structure inattendue), on envoie `{ v: 1, error: 'unreadable' }`.

## 4. Site en mode extension

- **Activation** : `?mode=extension`. Le site écoute alors `message`. Il n'accepte que les messages dont `event.source === window.parent`, dont l'origine commence par `chrome-extension://` et dont la forme est valide (`v === 1`).
- **Conversion** (`snapshotToState`) :
  - l'espèce Showdown passe par `toId` et doit correspondre à une entrée de `pokemon.json`. Sinon, le côté est vide et la carte indique « Pokémon non reconnu ».
  - **Ton côté** : `pinned` reçoit tes 4 attaques (le set est complet, donc la liste est réduite), `activeAbility` ton talent, `tera` ton Téra s'il est actif, et on garde tes PV en %.
  - **Côté adverse** : `tera` reçoit son Téra s'il est actif, `activeAbility` son talent révélé, et on garde ses PV en %. Ses **attaques révélées filtrent ses rôles** : on garde les rôles qui les contiennent toutes, ou tous les rôles si aucun ne correspond.
  - Un objet révélé fixe l'objet utilisé pour le calcul.
- **Mode automatique** : chaque nouvel instantané remplace l'état. La recherche manuelle reste utilisable, mais l'instantané suivant reprend la main. Un bandeau en haut affiche « Suivi du combat · tour N ».
- **États spéciaux** : « En attente d'un combat Showdown… » quand l'instantané est `null`, et « Lecture du combat impossible, Showdown a peut-être changé » sur `error`.

## 5. Calculateur de dégâts (`damage.ts`)

- **Moteur** : `@smogon/calc`, génération 9.
- **Attaquant et défenseur** : niveau, EV 84 et IV 31 (ou les `evs`/`ivs` du set), nature neutre, objet, talent, boosts et Téra (`teraType` + `isTera`).
- **Objet ou talent inconnu** : on calcule chaque combinaison possible du set, à partir de ses `items` et de ses `abilities`, et on renvoie l'enveloppe (min des min, max des max) avec le détail par objet.
- **Sortie par attaque** : `{ minPct, maxPct, ko: { hits: n, chance: % | null }, details: [{ label, minPct, maxPct }] }`, en % des PV max du défenseur. Le risque de KO tient compte des PV actuels du défenseur (`hpPercent`, 100 en mode manuel).
- **Affichage**, dans chaque ligne d'attaque offensive des deux listes :
  - les dégâts « 42–50 % » ;
  - un badge FR : « KO direct », « KO en 2 », « KO en 3 », « KO possible (31 %) » ;
  - une mini-barre de PV ;
  - le détail par objet au survol.
- Les attaques de statut n'ont pas de calcul. Si le calcul échoue sur une attaque à mécanique exotique, on affiche « — ».

## 6. Robustesse et sécurité

- **Permissions** : seulement `play.pokemonshowdown.com`, plus `sidePanel`. Aucune requête réseau depuis l'extension, en dehors du chargement du site dans l'iframe.
- **Contenu de l'instantané** : seulement des données de combat, ni pseudo ni chat.
- **Panneau** : il renvoie le dernier instantané à chaque (re)chargement du site.

## 7. Tests

- **`snapshot.test.ts`** :
  - conversion des espèces et des formes (`Ogerpon-Wellspring`) ;
  - mon set → `pinned`, Téra, talent ;
  - filtrage des rôles par attaques révélées ;
  - espèce inconnue.
- **`damage.test.ts`** :
  - une valeur de référence du calculateur officiel ;
  - enveloppe avec objet inconnu (Bandeau Choix contre Restes) ;
  - KO tenant compte des PV actuels ;
  - attaque de statut absente.
- **`reader.test.ts`** : `reader.js` exécuté sur un faux `window.app` qui reproduit la structure Showdown (joueur et spectateur), plus le cas d'erreur.
- **`useExtensionFeed`** : rejet des messages d'une autre source ou mal formés.
- **Réel** : extension chargée dans Chrome, essai en spectateur sur un combat Random Battle public. La lecture de `myPokemon` sera validée par l'utilisateur sur son premier combat.
