import test from 'node:test';
import assert from 'node:assert/strict';
import { CRATES } from '../data/ascendxData.ts';
import {
  calculateCardOdds,
  calculateLevelAndDivision,
  canClaimDaily,
  isValidHexColor,
  rollCratePull,
  validateBetaSignup,
  validateClanInput,
  validateFeatureRequest,
  validateSupportTicket,
} from './gameLogic.ts';

test('calculateLevelAndDivision advances levels and divisions accurately', () => {
  assert.deepEqual(calculateLevelAndDivision(0), {
    level: 1,
    division: 'Rookie',
    xpIntoLevel: 0,
    xpForNextLevel: 500,
    percent: 0,
  });
  const bronze = calculateLevelAndDivision(2000);
  assert.equal(bronze.level, 5);
  assert.equal(bronze.division, 'Bronze');

  const immortal = calculateLevelAndDivision(300000);
  assert.equal(immortal.division, 'Immortal');
});

test('rollCratePull returns deterministic card and Moon Court finish', () => {
  const moonCrate = CRATES.find((c) => c.id === 'mythic')!;
  const pull = rollCratePull(moonCrate, () => 0.92);
  assert.equal(pull.card.edition, 'Moon Court');
  assert.equal(pull.finish.name, 'Sakura Bloom');
  assert.ok(pull.xpGained > 0);
});

test('calculateCardOdds enforces Moon Court vs Standard finish eligibility', () => {
  const validMoon = calculateCardOdds('mizuki', 'mythic', 'Sakura Bloom');
  assert.equal(validMoon.eligible, true);
  assert.ok(validMoon.combinedChance > 0);

  const invalidFinish = calculateCardOdds('mizuki', 'mythic', 'Holographic');
  assert.equal(invalidFinish.eligible, false);
  assert.equal(invalidFinish.combinedChance, 0);
});

test('canClaimDaily gates same-day claims', () => {
  assert.equal(canClaimDaily('', '2026-12-14'), true);
  assert.equal(canClaimDaily('2026-12-13', '2026-12-14'), true);
  assert.equal(canClaimDaily('2026-12-14', '2026-12-14'), false);
});

test('schema-synchronized validators reject invalid payloads and accept valid ones', () => {
  assert.equal(validateClanInput({ name: 'Moon Court', tag: 'MOON', motto: 'Rise above' }), null);
  assert.notEqual(validateClanInput({ name: 'A', tag: 'bad tag!', motto: 'ok' }), null);

  assert.equal(
    validateSupportTicket({
      subject: 'HUD overlay flicker',
      message: 'Seeing minor flicker when switching to Vulkan renderer.',
      category: 'Client Bug',
      platform: 'Windows 10/11',
    }),
    null,
  );
  assert.notEqual(
    validateSupportTicket({ subject: 'Hi', message: 'short', category: 'Bad', platform: 'Web' }),
    null,
  );

  assert.equal(
    validateFeatureRequest({
      title: 'Discord trade alerts',
      description: 'Notify linked web users when someone sends a card trade offer.',
      product: 'Bot',
    }),
    null,
  );
  assert.equal(validateBetaSignup({ platform: 'Windows 10/11', minecraftIgn: 'SakuraMC' }), null);
  assert.equal(isValidHexColor('#ff87b2'), true);
  assert.equal(isValidHexColor('not-a-color'), false);
});
