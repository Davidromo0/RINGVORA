import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createOverlayStack } from './overlayStack';

describe('overlayStack', () => {
  it('closes overlays strictly in LIFO order on Escape and closeTop', () => {
    const stack = createOverlayStack();
    const closed: string[] = [];

    const id1 = stack.register(() => closed.push('profile'));
    const id2 = stack.register(() => closed.push('editor'));
    const id3 = stack.register(() => closed.push('menu'), {
      lockScroll: false,
      dimBackdrop: false,
    });

    assert.equal(stack.getCount(), 3);
    assert.equal(stack.getScrollLockCount(), 2);
    assert.equal(stack.isTop(id1), false);
    assert.equal(stack.isTop(id3), true);

    assert.equal(stack.handleEscapeKey(), true);
    assert.deepEqual(closed, ['menu']);
    stack.unregister(id3);

    assert.equal(stack.closeTop(), true);
    assert.deepEqual(closed, ['menu', 'editor']);
    stack.unregister(id2);

    assert.equal(stack.handleEscapeKey(), true);
    assert.deepEqual(closed, ['menu', 'editor', 'profile']);
    stack.unregister(id1);

    assert.equal(stack.getCount(), 0);
    assert.equal(stack.getScrollLockCount(), 0);
    assert.equal(stack.handleEscapeKey(), false);
    assert.equal(stack.closeTop(), false);
  });

  it('assigns primary backdrop only to the lowest dimBackdrop overlay', () => {
    const stack = createOverlayStack();
    const menuId = stack.register(() => {}, { lockScroll: false, dimBackdrop: false });
    const drawerId = stack.register(() => {}, { dimBackdrop: true });
    const modalId = stack.register(() => {}, { dimBackdrop: true });

    assert.equal(stack.isPrimaryBackdrop(menuId), false);
    assert.equal(stack.isPrimaryBackdrop(drawerId), true);
    assert.equal(stack.isPrimaryBackdrop(modalId), false);

    stack.unregister(drawerId);
    assert.equal(stack.isPrimaryBackdrop(modalId), true);
  });

  it('handles out-of-order and duplicate unregister calls safely', () => {
    const stack = createOverlayStack();
    const id1 = stack.register(() => {});
    const id2 = stack.register(() => {});

    stack.unregister(id1);
    stack.unregister(id1);
    assert.equal(stack.getCount(), 1);
    assert.equal(stack.isTop(id2), true);

    let updatedCalled = false;
    stack.updateClose(id2, () => {
      updatedCalled = true;
    });
    stack.closeTop();
    assert.equal(updatedCalled, true);
  });

  it('respects closeOnEscape: false without touching lower overlays', () => {
    const stack = createOverlayStack();
    let lowerClosed = false;
    let upperClosed = false;

    stack.register(() => {
      lowerClosed = true;
    });
    stack.register(
      () => {
        upperClosed = true;
      },
      { closeOnEscape: false }
    );

    assert.equal(stack.handleEscapeKey(), false);
    assert.equal(lowerClosed, false);
    assert.equal(upperClosed, false);
  });
});
