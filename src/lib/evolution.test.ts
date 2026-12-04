import { expect, it } from 'vitest';
import { evolutionStages } from './evolution';
import { fixture } from '../test/fixture';

it("reconstruit la chaîne d'évolution depuis n'importe quel stade", () => {
  const ids = (id: string) => evolutionStages(fixture, id).map((stage) => stage.map((p) => p.id));
  expect(ids('garchomp')).toEqual([['gible'], ['gabite'], ['garchomp']]);
  expect(ids('gible')).toEqual([['gible'], ['gabite'], ['garchomp']]);
  expect(ids('corviknight')).toEqual([['corviknight']]);
});
