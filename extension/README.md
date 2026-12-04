# PokeHelper pour Showdown (extension Chrome)

Affiche PokeHelper dans un panneau latéral pendant tes combats sur `play.pokemonshowdown.com`, rempli automatiquement :
- ton Pokémon actif (tes 4 vraies attaques, ton objet, ton talent, ton Téra) ;
- le Pokémon adverse (ce qu'il a révélé filtre ses sets Random Battle) ;
- les dégâts dans les deux sens, en tenant compte des PV, des boosts et du statut.

L'extension **lit** le combat. Elle n'agit qu'à ton clic : cliquer sur un Pokémon de « Ton équipe » appuie sur le vrai bouton de switch de Showdown (qui garde ses règles : piégé, K.O., pas ton tour…). Elle ne joue jamais toute seule. Survoler un Pokémon affiche sa carte d'aperçu contre l'adversaire.

Après une mise à jour de l'extension, recharge aussi l'onglet Showdown (sinon le switch répond « recharge l'onglet Showdown »).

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
