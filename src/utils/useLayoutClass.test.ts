import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeLayoutClass } from './useLayoutClass';

describe('computeLayoutClass', () => {
  it('keeps portrait phones in phone-portrait when Android soft keyboard collapses height', () => {
    assert.equal(computeLayoutClass(390, 844), 'phone-portrait');
    assert.equal(computeLayoutClass(390, 450), 'phone-portrait');
    assert.equal(computeLayoutClass(390, 300), 'phone-portrait');
    assert.equal(
      computeLayoutClass(540, 420, { keyboardOpen: true, prevLayout: 'phone-portrait' }),
      'phone-portrait'
    );
  });

  it('detects true landscape phones accurately', () => {
    assert.equal(computeLayoutClass(568, 320), 'phone-landscape');
    assert.equal(computeLayoutClass(667, 375), 'phone-landscape');
    assert.equal(computeLayoutClass(844, 390), 'phone-landscape');
    assert.equal(computeLayoutClass(915, 412), 'phone-landscape');
  });

  it('detects tablet-portrait and desktop breakpoints', () => {
    assert.equal(computeLayoutClass(768, 1024), 'tablet-portrait');
    assert.equal(computeLayoutClass(1023, 768), 'tablet-portrait');
    assert.equal(computeLayoutClass(1024, 768), 'desktop');
    assert.equal(computeLayoutClass(1440, 900), 'desktop');
  });
});
