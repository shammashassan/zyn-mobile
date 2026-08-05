import assert from 'node:assert/strict';
import test from 'node:test';

import { getPosCartSummary } from '../src/components/pos/pos-cart-summary';

test('describes a multi-item cart for the floating checkout action', () => {
  assert.deepEqual(getPosCartSummary({ itemCount: 3, total: 1240, currencySymbol: '₹' }), {
    itemLabel: '3 items',
    totalLabel: '₹1,240.00',
  });
});
