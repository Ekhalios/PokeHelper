export type SpeedResult = 'faster' | 'slower' | 'tie';
export interface SpeedComparison { mine: number; theirs: number; result: SpeedResult; notes: string[]; }

export function compareSpeed(mine: number, theirs: number, theirItems: string[], theirPriorityMoves: string[]): SpeedComparison {
  const result: SpeedResult = mine > theirs ? 'faster' : mine < theirs ? 'slower' : 'tie';
  const notes: string[] = [];
  if (theirItems.includes('choicescarf')) notes.push(`Mouchoir Choix possible : ${Math.floor(theirs * 1.5)}`);
  if (theirPriorityMoves.length) notes.push(`Attaque prioritaire possible : ${theirPriorityMoves.join(', ')}`);
  return { mine, theirs, result, notes };
}
