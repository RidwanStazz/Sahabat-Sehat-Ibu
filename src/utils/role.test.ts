import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canEditHealthData,
  getRoleMeta,
  parseStoredRole,
  ROLE_STORAGE_KEY,
} from './role';

test('parseStoredRole accepts only ibu or monitoring', () => {
  assert.equal(parseStoredRole('ibu'), 'ibu');
  assert.equal(parseStoredRole('IBU'), 'ibu');
  assert.equal(parseStoredRole(' monitoring '), 'monitoring');
  assert.equal(parseStoredRole('admin'), null);
  assert.equal(parseStoredRole(''), null);
  assert.equal(parseStoredRole(null), null);
  assert.equal(parseStoredRole(undefined), null);
});

test('canEditHealthData grants edit access strictly to ibu role', () => {
  assert.equal(canEditHealthData('ibu'), true);
  assert.equal(canEditHealthData('monitoring'), false);
  assert.equal(canEditHealthData(null), false);
  assert.equal(canEditHealthData(undefined), false);
});

test('getRoleMeta returns distinct Indonesian labels and storage key is stable', () => {
  const ibu = getRoleMeta('ibu');
  const mon = getRoleMeta('monitoring');
  assert.equal(ibu.id, 'ibu');
  assert.equal(mon.id, 'monitoring');
  assert.match(ibu.shortLabel, /Pengguna Utama/i);
  assert.match(mon.shortLabel, /Hanya Lihat/i);
  assert.equal(ROLE_STORAGE_KEY, 'sahabat_sehat_ibu_role_v1');
});
