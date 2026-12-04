import { expect, it } from 'vitest';
import { buildFrench, cleanText, type CsvTables } from './french';
import { parseCsv } from './csv';

const t = (s: string) => parseCsv(s.trim());
const tables: CsvTables = {
  pokemon: t('id,identifier,species_id,height,weight,base_experience,order,is_default\n445,garchomp,445,19,950,300,1,1\n10058,garchomp-mega,445,19,950,315,2,0'),
  pokemon_species_names: t('pokemon_species_id,local_language_id,name,genus\n445,9,Garchomp,Mach Pokémon\n445,5,Carchacrok,Pokémon Supersonic\n773,5,Silvallié,Pokémon Multigénome'),
  pokemon_forms: t('id,identifier,form_identifier,pokemon_id,introduced_in_version_group_id,is_default,is_battle_only,is_mega,form_order,order\n10200,ogerpon-wellspring-mask,wellspring-mask,1,1,0,0,0,1,1\n10058,garchomp-mega,mega,1,1,0,1,1,1,1\n10237,silvally-bug,bug,773,17,0,0,0,7,1118'),
  pokemon_form_names: t('pokemon_form_id,local_language_id,form_name,pokemon_name\n10200,5,Masque du Puits,Ogerpon du Puits\n10058,5,Méga-Carchacrok,Méga-Carchacrok\n10237,5,Type : Insecte,'),
  moves: t('id,identifier\n424,fire-fang\n11,vice-grip'),
  move_names: t('move_id,local_language_id,name\n424,5,Crocs Feu\n424,9,Fire Fang\n11,5,Force Poigne'),
  move_flavor_text: t('move_id,version_group_id,language_id,flavor_text\n424,20,5,Ancien texte.\n424,25,5,"Morsure\nenflammée."\n424,25,9,English.'),
  abilities: t('id,identifier\n24,rough-skin'),
  ability_names: t('ability_id,local_language_id,name\n24,5,Peau Dure'),
  ability_flavor_text: t('ability_id,version_group_id,language_id,flavor_text\n24,25,5,Blesse l’attaquant.'),
  items: t('id,identifier\n275,choice-scarf'),
  item_names: t('item_id,local_language_id,name\n275,5,Mouchoir Choix'),
  item_flavor_text: t('item_id,version_group_id,language_id,flavor_text\n275,25,5,Augmente la Vitesse.'),
};

it('traduit espèces, formes, attaques, talents et objets', () => {
  const fr = buildFrench(tables);
  expect(fr.speciesName(445)).toBe('Carchacrok');
  expect(fr.genus(445)).toBe('Pokémon Supersonic');
  expect(fr.formName('garchompmega')).toBe('Méga-Carchacrok');
  expect(fr.formName('ogerponwellspring')).toBe('Ogerpon du Puits');
  expect(fr.formName('inconnu')).toBeUndefined();
  expect(fr.formName('silvallybug', 773)).toBe('Silvallié (Type : Insecte)');
  expect(fr.moveName('visegrip')).toBe('Force Poigne');
  expect(fr.heightm('garchomp', 445)).toBe(1.9);
  expect(fr.heightm('garchompmega', 445)).toBe(1.9);
  expect(fr.heightm('inconnu', 445)).toBe(1.9);
  expect(fr.moveName('firefang')).toBe('Crocs Feu');
  expect(fr.moveDesc('firefang')).toBe('Morsure enflammée.');
  expect(fr.abilityName('roughskin')).toBe('Peau Dure');
  expect(fr.abilityDesc('roughskin')).toBe('Blesse l’attaquant.');
  expect(fr.itemName('choicescarf')).toBe('Mouchoir Choix');
  expect(fr.itemDesc('choicescarf')).toBe('Augmente la Vitesse.');
});

it('cleanText remplace les sauts de ligne et césures', () => {
  expect(cleanText('Ligne\nsuite\f fin­')).toBe('Ligne suite fin');
});
