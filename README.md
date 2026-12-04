
# PokeHelper

Aide aux combats **Pokémon Showdown, Random Battle gén. 9**, entièrement en français.

En ligne : https://ekhalios.github.io/PokeHelper/

## Utilisation
- `Ctrl+K` : rechercher (FR ou EN). `Entrée` = adversaire, `Maj+Entrée` = moi, `Ctrl+Entrée` = fiche.
- Survoler une attaque, un talent ou un objet affiche ses effets ; un clic l'épingle.
- Sur ta liste d'attaques, clique sur tes 4 vraies attaques pour masquer les autres.

## Extension Chrome pour Showdown
Le dossier [`extension/`](extension/README.md) contient une extension qui affiche PokeHelper dans un panneau latéral pendant tes combats, rempli automatiquement, avec le calcul de dégâts. Voir [extension/README.md](extension/README.md) pour l'installer.

## Développement
```bash
npm install
npm run data   # télécharge et génère public/data/*.json
npm run dev
npm test
```

Les données viennent de Showdown (`@pkmn/dex`), des sets Random Battle (`pkmn/randbats`) et des traductions PokéAPI. Le site se reconstruit chaque lundi via GitHub Actions.
