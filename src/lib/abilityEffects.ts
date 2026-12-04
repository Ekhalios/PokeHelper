export const TYPE_ABILITY_TEXT: Record<string, string> = {
  levitate: 'Immunité aux attaques de type Sol (sauf Mille Flèches).',
  eartheater: 'Immunité aux attaques de type Sol : elles soignent 25 % des PV max.',
  waterabsorb: 'Immunité aux attaques de type Eau : elles soignent 25 % des PV max.',
  stormdrain: "Immunité aux attaques de type Eau : elles augmentent l'Attaque Spéciale d'un cran.",
  dryskin: 'Immunité aux attaques de type Eau (soigne 25 % des PV max). Les attaques de type Feu infligent 25 % de dégâts en plus.',
  voltabsorb: 'Immunité aux attaques de type Électrik : elles soignent 25 % des PV max.',
  lightningrod: "Immunité aux attaques de type Électrik : elles augmentent l'Attaque Spéciale d'un cran.",
  motordrive: "Immunité aux attaques de type Électrik : elles augmentent la Vitesse d'un cran.",
  flashfire: 'Immunité aux attaques de type Feu : elles augmentent de 50 % la puissance des attaques Feu du Pokémon.',
  wellbakedbody: 'Immunité aux attaques de type Feu : elles augmentent la Défense de deux crans.',
  sapsipper: "Immunité aux attaques de type Plante : elles augmentent l'Attaque d'un cran.",
  thickfat: 'Les attaques de type Feu et Glace infligent moitié moins de dégâts.',
  heatproof: 'Les attaques de type Feu infligent moitié moins de dégâts.',
  waterbubble: 'Les attaques de type Feu infligent moitié moins de dégâts. Immunité à la brûlure.',
  purifyingsalt: 'Les attaques de type Spectre infligent moitié moins de dégâts. Immunité aux problèmes de statut.',
  filter: 'Les attaques super efficaces infligent 25 % de dégâts en moins.',
  solidrock: 'Les attaques super efficaces infligent 25 % de dégâts en moins.',
  prismarmor: 'Les attaques super efficaces infligent 25 % de dégâts en moins.',
  wonderguard: 'Seules les attaques super efficaces touchent ce Pokémon.',
  terashell: 'À PV max, toutes les attaques sont peu efficaces (×½) sur ce Pokémon.',
  scrappy: 'Les attaques Normal et Combat touchent les Pokémon de type Spectre.',
  mindseye: 'Les attaques Normal et Combat touchent les Pokémon de type Spectre. La précision ne peut pas baisser.',
};

export function modifiesTypes(abilityId: string): boolean {
  return abilityId in TYPE_ABILITY_TEXT;
}
