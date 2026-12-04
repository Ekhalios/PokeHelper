import { expect, it } from 'vitest';
import { parseCsv } from './csv';

it('parse un CSV avec guillemets, virgules et retours à la ligne', () => {
  const text = '﻿id,name,text\r\n1,Séisme,"Une, virgule"\n2,Crocs Feu,"Ligne 1\nLigne 2 ""citée"""\n';
  expect(parseCsv(text)).toEqual([
    { id: '1', name: 'Séisme', text: 'Une, virgule' },
    { id: '2', name: 'Crocs Feu', text: 'Ligne 1\nLigne 2 "citée"' },
  ]);
});
