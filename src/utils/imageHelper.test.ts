import test from 'node:test';
import assert from 'node:assert/strict';
import { computeSquareCrop, validateImageFile } from './imageHelper';

test('validateImageFile accepts valid images under 10 MB and rejects non-images or oversized files', () => {
  assert.equal(validateImageFile({ type: 'image/jpeg', size: 500_000 }).valid, true);
  assert.equal(validateImageFile({ type: 'image/png', size: 2_000_000 }).valid, true);
  assert.equal(validateImageFile({ type: 'application/pdf', size: 100_000 }).valid, false);
  assert.equal(validateImageFile({ type: 'image/jpeg', size: 12 * 1024 * 1024 }).valid, false);
});

test('computeSquareCrop centers landscape and portrait images accurately', () => {
  assert.deepEqual(computeSquareCrop(800, 600), { sx: 100, sy: 0, size: 600 });
  assert.deepEqual(computeSquareCrop(600, 1000), { sx: 0, sy: 200, size: 600 });
  assert.deepEqual(computeSquareCrop(400, 400), { sx: 0, sy: 0, size: 400 });
});
