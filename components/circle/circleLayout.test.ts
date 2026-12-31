import assert from 'node:assert/strict';
import test from 'node:test';
import { layoutCircle, nodesOverlap } from './circleLayout.ts';

test('a small circle keeps every person on one ring', () => {
  const layout = layoutCircle(2);
  assert.equal(layout.visible, 2);
  assert.equal(layout.hidden, 0);
  assert.equal(layout.more, null);
  assert.equal(nodesOverlap(layout), false);
});

test('25 people and 20 professionals stay inside the graph without overlapping', () => {
  for (const count of [20, 25]) {
    const layout = layoutCircle(count);
    assert.equal(layout.visible + layout.hidden, count);
    assert.ok(layout.hidden > 0);
    assert.ok(layout.more);
    assert.equal(layout.points.length, layout.visible);
    assert.equal(nodesOverlap(layout), false);
  }
});
