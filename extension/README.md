# PokeHelper pour Showdown (extension Chrome)

Affiche PokeHelper dans un panneau latéral pendant tes combats sur `play.pokemonshowdown.com`, rempli automatiquement :
- ton Pokémon actif (tes 4 vraies attaques, ton objet, ton talent, ton Téra) ;
- le Pokémon adverse (ce qu'il a révélé filtre ses sets Random Battle) ;
- les dégâts dans les deux sens, en tenant compte des PV, des boosts et du statut.

L'extension **lit seulement** le combat : elle n'envoie rien à Showdown et ne joue jamais à ta place.

## Installation (une seule fois)
1. Télécharge le dépôt (bouton **Code → Download ZIP** sur GitHub, puis dézippe), ou garde ton clone local.
2. Dans Chrome, ouvre `chrome://extensions` et active le **Mode développeur** (en haut à droite).
3. Clique sur **Charger l'extension non empaquetée** et choisis le dossier `extension/`.
4. Épingle l'icône PokeHelper (pièce de puzzle → épingle).

## Utilisation
Sur Showdown, clique sur l'icône PokeHelper : le panneau s'ouvre à droite et suit le combat affiché.
Les mises à jour du site arrivent toutes seules ; seul un changement dans ce dossier demande de cliquer sur « Recharger » dans `chrome://extensions`.

## Limites
- Fonctionne avec le client classique de Showdown (`play.pokemonshowdown.com`), pas avec le « nouveau client ».
- La météo, les terrains et les écrans ne sont pas pris en compte dans les dégâts (une note le signale).
