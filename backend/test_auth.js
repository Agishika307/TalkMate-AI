// backend/test_auth.js
// Automated verification tests for Google Sign-In, Account Linking, and Standard Auth

import assert from 'assert';
import { verifyGoogleIdToken } from './src/services/googleAuth.js';
import {
  createUser,
  getUserByEmail,
  getUserByGoogleId,
  linkGoogleAccount,
} from './src/services/user.js';

console.log('--- Starting TalkMate AI Authentication Unit & Integration Tests ---');

async function runTests() {
  let passed = 0;
  let failed = 0;

  function test(name, fn) {
    try {
      fn();
      console.log(`✓ PASS: ${name}`);
      passed++;
    } catch (e) {
      console.error(`✗ FAIL: ${name}`, e.message);
      failed++;
    }
  }

  async function testAsync(name, fn) {
    try {
      await fn();
      console.log(`✓ PASS: ${name}`);
      passed++;
    } catch (e) {
      console.error(`✗ FAIL: ${name}`, e.message);
      failed++;
    }
  }

  // 1. Test missing token verification
  await testAsync('Rejects missing idToken with status 400', async () => {
    try {
      await verifyGoogleIdToken('');
      assert.fail('Should have thrown');
    } catch (err) {
      assert.strictEqual(err.status, 400);
      assert.ok(err.message.includes('required'));
    }
  });

  // 2. Test missing GOOGLE_CLIENT_ID configuration
  await testAsync('Rejects when GOOGLE_CLIENT_ID is not configured', async () => {
    const originalClientId = process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_ID;

    try {
      await verifyGoogleIdToken('sample.invalid.token');
      assert.fail('Should have thrown 500 error');
    } catch (err) {
      assert.strictEqual(err.status, 500);
      assert.ok(err.message.includes('GOOGLE_CLIENT_ID'));
    } finally {
      if (originalClientId) process.env.GOOGLE_CLIENT_ID = originalClientId;
    }
  });

  // 3. Test invalid/forged token rejected with 401
  await testAsync('Rejects invalid or expired token with status 401', async () => {
    process.env.GOOGLE_CLIENT_ID = 'test-client-id.apps.googleusercontent.com';

    try {
      await verifyGoogleIdToken('invalid.jwt.token_sample_string');
      assert.fail('Should have failed token verification');
    } catch (err) {
      assert.strictEqual(err.status, 401);
      assert.ok(err.message.includes('Google token verification failed'));
    }
  });

  // 4. Test User Service logic (mock DB state)
  test('User service exports necessary methods', () => {
    assert.strictEqual(typeof createUser, 'function');
    assert.strictEqual(typeof getUserByEmail, 'function');
    assert.strictEqual(typeof getUserByGoogleId, 'function');
    assert.strictEqual(typeof linkGoogleAccount, 'function');
  });

  console.log(`\nTests Summary: ${passed} Passed, ${failed} Failed`);
  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
