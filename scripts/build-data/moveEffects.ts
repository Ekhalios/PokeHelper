type Boosts = Partial<Record<string, number>>;
interface Secondary { chance?: number; status?: string; volatileStatus?: string; boosts?: Boosts; self?: { boosts?: Boosts } | null; }

export interface RawMove {
  category: 'Physical' | 'Special' | 'Status';
  priority: number;
  target: string;
  flags: Record<string, unknown>;
  secondary?: Secondary | null;
  secondaries?: Secondary[] | null;
  drain?: [number, number];
  recoil?: [number, number];
  heal?: [number, number];
  selfSwitch?: boolean | string;
  multihit?: number | [number, number];
  critRatio?: number;
  ohko?: boolean | string;
  boosts?: Boosts | null;
  self?: { boosts?: Boosts } | null;
  status?: string;
  volatileStatus?: string;
}

/** [infinitif, présent] */
const STATUS_FR: Record<string, [string, string]> = {
  brn: ['brûler', 'Brûle'], par: ['paralyser', 'Paralyse'], psn: ['empoisonner', 'Empoisonne'],
  tox: ['empoisonner gravement', 'Empoisonne gravement'], slp: ['endormir', 'Endort'], frz: ['geler', 'Gèle'],
  flinch: ['apeurer', 'Apeure'], confusion: ['rendre confuse', 'Rend confuse'],
};
const BOOST_FR: Record<string, string> = {
  atk: "l'Attaque", def: 'la Défense', spa: "l'Attaque Spéciale", spd: 'la Défense Spéciale',
  spe: 'la Vitesse', accuracy: 'la Précision', evasion: "l'Esquive",
};
const SELF_TARGETS = new Set(['self', 'adjacentAllyOrSelf', 'allySide', 'allies', 'allyTeam']);
const TAGS: [string, string][] = [
  ['contact', 'Contact'], ['bite', 'Morsure'], ['punch', 'Poing'], ['sound', 'Son'], ['slicing', 'Tranchant'],
  ['bullet', 'Projectile'], ['pulse', 'Aura'], ['wind', 'Vent'], ['powder', 'Poudre'], ['dance', 'Danse'],
];

const pct = ([n, d]: [number, number]) => `${Math.round((n / d) * 100)} %`;
const de = (verb: string) => (/^[aeiouéèh]/i.test(verb) ? `d'${verb}` : `de ${verb}`);

function boostPhrases(boosts: Boosts, who: string, infinitive: boolean): string[] {
  const byDelta = new Map<number, string[]>();
  for (const [stat, n] of Object.entries(boosts)) {
    if (!n || !BOOST_FR[stat]) continue;
    byDelta.set(n, [...(byDelta.get(n) ?? []), BOOST_FR[stat]]);
  }
  return [...byDelta].map(([n, stats]) => {
    const verb = n > 0 ? (infinitive ? 'augmenter' : 'Augmente') : (infinitive ? 'baisser' : 'Baisse');
    const k = Math.abs(n);
    return `${verb} ${stats.join(' et ')} ${who} de ${k} cran${k > 1 ? 's' : ''}`;
  });
}

function secondaryPhrases(s: Secondary): string[] {
  const chance = s.chance ?? 100;
  const wrap = (inf: string, conj: string) => (chance < 100 ? `${chance} % de chance ${de(inf)}` : conj);
  const out: string[] = [];
  for (const key of [s.status, s.volatileStatus]) {
    if (key && STATUS_FR[key]) out.push(wrap(`${STATUS_FR[key][0]} la cible`, `${STATUS_FR[key][1]} la cible`));
  }
  if (s.boosts) {
    const inf = boostPhrases(s.boosts, 'de la cible', true);
    const conj = boostPhrases(s.boosts, 'de la cible', false);
    inf.forEach((p, i) => out.push(wrap(p, conj[i])));
  }
  if (s.self?.boosts) {
    const inf = boostPhrases(s.self.boosts, 'du lanceur', true);
    const conj = boostPhrases(s.self.boosts, 'du lanceur', false);
    inf.forEach((p, i) => out.push(wrap(p, conj[i])));
  }
  return out;
}

export function describeMove(m: RawMove): string[] {
  const out: string[] = [];
  if (m.priority) out.push(`Priorité ${m.priority > 0 ? '+' : ''}${m.priority}`);
  if (m.category === 'Status') {
    for (const key of [m.status, m.volatileStatus]) {
      if (key && STATUS_FR[key]) out.push(`${STATUS_FR[key][1]} la cible`);
    }
  }
  if (m.boosts) out.push(...boostPhrases(m.boosts, SELF_TARGETS.has(m.target) ? 'du lanceur' : 'de la cible', false));
  if (m.self?.boosts) out.push(...boostPhrases(m.self.boosts, 'du lanceur', false));
  const secondaries = m.secondaries ?? (m.secondary ? [m.secondary] : []);
  for (const s of secondaries) out.push(...secondaryPhrases(s));
  if (m.drain) out.push(`Récupère ${pct(m.drain)} des dégâts infligés`);
  if (m.recoil) out.push(`Le lanceur subit ${pct(m.recoil)} des dégâts infligés en contrecoup`);
  if (m.heal) out.push(`Restaure ${pct(m.heal)} des PV max du lanceur`);
  if (m.selfSwitch) out.push("Le lanceur est remplacé après l'attaque");
  if (Array.isArray(m.multihit)) out.push(`Frappe ${m.multihit[0]} à ${m.multihit[1]} fois`);
  else if (m.multihit) out.push(`Frappe ${m.multihit} fois`);
  if (m.critRatio && m.critRatio >= 2) out.push('Taux de critique élevé');
  if (m.ohko) out.push('K.O. en un coup si elle touche');
  if (m.flags.recharge) out.push('Le lanceur doit se reposer au tour suivant');
  if (m.flags.charge) out.push("Se charge pendant un tour avant d'attaquer");
  return out;
}

export function moveTags(flags: object): string[] {
  const f = flags as Record<string, unknown>;
  return TAGS.filter(([flag]) => f[flag]).map(([, label]) => label);
}
