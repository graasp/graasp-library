import { expect, test } from 'vitest';

import { mapTags } from './collections';
import type { ItemOrSearchedItem } from './types';

test('mapTags sorts the tags of all categories by name', () => {
  const collection = {
    discipline: ['stars', 'Physics'],
    level: ['Secondary'],
    'resource-type': ['video', 'Apps'],
  } as unknown as ItemOrSearchedItem;

  expect(mapTags(collection).map(({ name }) => name)).toEqual([
    'Apps',
    'Physics',
    'Secondary',
    'stars',
    'video',
  ]);
});
