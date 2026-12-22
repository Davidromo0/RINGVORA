import test from 'node:test';
import assert from 'node:assert/strict';
import { computeVirtualWindow } from '../components/ui/VirtualList';

test('VirtualList: does not virtualize lists at or below threshold (60)', () => {
  const res = computeVirtualWindow({
    totalCount: 60,
    itemHeight: 64,
    containerHeight: 400,
    scrollTop: 0,
  });
  assert.equal(res.virtualized, false);
  assert.equal(res.startIndex, 0);
  assert.equal(res.endIndex, 60);
  assert.equal(res.offsetTop, 0);
});

test('VirtualList: computes bounded window with overscan for lists > 60', () => {
  const res = computeVirtualWindow({
    totalCount: 250,
    itemHeight: 50,
    containerHeight: 500,
    scrollTop: 2500,
    overscan: 4,
  });
  assert.equal(res.virtualized, true);
  // scrollTop 2500 / 50 = 50 -> start 50-4=46, end min(250, 50+10+4)=64
  assert.equal(res.startIndex, 46);
  assert.equal(res.endIndex, 64);
  assert.equal(res.offsetTop, 46 * 50);
  assert.equal(res.totalHeight, 250 * 50);
});

test('VirtualList: handles empty and overscrolled offsets safely', () => {
  const empty = computeVirtualWindow({
    totalCount: 0,
    itemHeight: 50,
    containerHeight: 400,
    scrollTop: 0,
  });
  assert.equal(empty.virtualized, false);
  assert.equal(empty.endIndex, 0);

  const bottom = computeVirtualWindow({
    totalCount: 100,
    itemHeight: 50,
    containerHeight: 500,
    scrollTop: 99999,
    overscan: 3,
  });
  assert.equal(bottom.virtualized, true);
  assert.equal(bottom.endIndex, 100);
  assert.ok(bottom.startIndex >= 0 && bottom.startIndex < 100);
});
