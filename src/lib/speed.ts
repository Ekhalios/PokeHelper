export type SpeedResult = 'faster' | 'slower' | 'tie';
export interface PriorityMove { name: string; priority: number; }
export interface SpeedComparison { mine: number; theirs: number; result: SpeedResult; notes: string[]; }

export interface SpeedContext {
  meName: string;
  themName: string;
  theirItems: string[];
  theirPriority: PriorityMove[];
  myPriority: PriorityMove[];
}

const list = (moves: PriorityMove[]) => moves.map((m) => `${m.name} (+${m.priority})`).join(', ');

export function compareSpeed(mine: number, theirs: number, ctx: SpeedContext): SpeedComparison {
  const result: SpeedResult = mine > theirs ? 'faster' : mine < theirs ? 'slower' : 'tie';
  const notes: string[] = [];
  if (ctx.theirItems.includes('choicescarf')) {
    const scarf = Math.floor(theirs * 1.5);
    notes.push(`${ctx.themName} peut tenir un Mouchoir Choix : Vitesse ${scarf}${result === 'faster' && scarf > mine ? ', il te dépasserait' : ''}`);
  }
  if (ctx.theirPriority.length) notes.push(`${ctx.themName} peut frapper en premier avec ${list(ctx.theirPriority)}`);
  if (ctx.myPriority.length) notes.push(`${ctx.meName} peut frapper en premier avec ${list(ctx.myPriority)}`);
  return { mine, theirs, result, notes };
}
