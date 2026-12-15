import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rules = fs.readFileSync('firestore.rules', 'utf8');
const blueprint = JSON.parse(fs.readFileSync('firebase-blueprint.json', 'utf8'));

test('rules start with global default-deny catch-all', () => {
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('all blueprint collections have explicit match blocks in firestore.rules', () => {
  const requiredPaths = [
    'match /users/{userId}',
    'match /inventory/{cardEntryId}',
    'match /hudPresets/{presetId}',
    'match /publicProfiles/{userId}',
    'match /clans/{clanId}',
    'match /members/{memberId}',
    'match /roadmapVotes/{voteId}',
    'match /featureRequests/{requestId}',
    'match /supportTickets/{ticketId}',
    'match /betaSignups/{userId}',
  ];
  for (const block of requiredPaths) {
    assert.ok(rules.includes(block), `Missing rules block: ${block}`);
  }
  assert.equal(Object.keys(blueprint.firestore).length, 10);
});

test('Dirty Dozen security invariants are structurally enforced', () => {
  assert.ok(rules.includes('data.keys().hasAll('));
  assert.ok(rules.includes('data.keys().hasOnly('));
  assert.ok(rules.includes('request.auth.token.email_verified == true'));
  assert.match(rules, /match \/users\/\{userId\}[\s\S]*?allow list: if false;/);
  assert.ok(rules.includes("id.matches('^[a-zA-Z0-9_\\\\-]+$')"));
  assert.ok(rules.includes('incoming().createdAt == request.time'));
  assert.ok(rules.includes('incoming().updatedAt == request.time'));
  assert.ok(rules.includes("existing().status != 'resolved'"));
  assert.ok(rules.includes("incoming().status == 'waitlisted'"));
  assert.ok(rules.includes("val.matches('^#[0-9a-fA-F]{6}$')"));
  assert.ok(rules.includes('existsAfter(/databases/$(database)/documents/clans/$(clanId)/members/$(request.auth.uid))'));
  assert.ok(rules.includes("incoming().role == 'member' ||"));
  assert.ok(!rules.includes('allow list: if isSignedIn();'));
});
