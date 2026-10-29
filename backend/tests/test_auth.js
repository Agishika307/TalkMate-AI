// backend/test_auth.js
// Automated verification tests for Google Sign-In, Password Hashing, JWT Tokens, and Account Linking

import assert from 'assert';
import { verifyGoogleIdToken } from '../src/services/googleAuth.js';
import {
  hashPassword,
  comparePassword,
  generateToken,
  verifyToken,
  sanitizeUser,
} from '../src/services/auth.js';
import {
  createUser,
  getUserByEmail,
  getUserByGoogleId,
  linkGoogleAccount,
  setUserPassword,
} from '../src/services/user.js';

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
  await testAsync('Rejects missing Google idToken with status 400', async () => {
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
  await testAsync('Rejects invalid or expired Google token with status 401', async () => {
    process.env.GOOGLE_CLIENT_ID = 'test-client-id.apps.googleusercontent.com';

    try {
      await verifyGoogleIdToken('invalid.jwt.token_sample_string');
      assert.fail('Should have failed token verification');
    } catch (err) {
      assert.strictEqual(err.status, 401);
      assert.ok(err.message.includes('Google token verification failed'));
    }
  });

  // 4. Test Password Hashing and Comparison
  await testAsync('Bcrypt hashes passwords and correctly verifies valid vs invalid passwords', async () => {
    const rawPassword = 'SecretPassword123!';
    const hash = await hashPassword(rawPassword);

    assert.notStrictEqual(hash, rawPassword);
    assert.ok(hash.startsWith('$2')); // bcrypt salt identifier

    const isMatch = await comparePassword(rawPassword, hash);
    assert.strictEqual(isMatch, true, 'Valid password should verify successfully');

    const isMismatch = await comparePassword('WrongPassword123!', hash);
    assert.strictEqual(isMismatch, false, 'Invalid password should be rejected');

    const isMismatchEmpty = await comparePassword('', hash);
    assert.strictEqual(isMismatchEmpty, false, 'Empty password should be rejected');
  });

  // 5. Test JWT Token Generation and Verification
  test('JWT token generation and verification with signed payload', () => {
    const mockUser = {
      id: 'u_test_12345',
      email: 'test@example.com',
      name: 'Test Learner',
    };

    const token = generateToken(mockUser);
    assert.ok(typeof token === 'string' && token.length > 20);

    const decoded = verifyToken(token);
    assert.strictEqual(decoded.userId, mockUser.id);
    assert.strictEqual(decoded.email, mockUser.email);
    assert.strictEqual(decoded.name, mockUser.name);

    // Tampered token test
    assert.throws(
      () => verifyToken(token + 'tampered_signature'),
      (err) => err.status === 401
    );
  });

  // 6. Test User Sanitization (never leak password_hash)
  test('sanitizeUser strips password_hash from user object', () => {
    const rawUserWithHash = {
      id: 'u_1001',
      name: 'Alice',
      email: 'alice@test.com',
      password_hash: '$2a$10$xyzFakeBcryptHashString1234567890',
      level: 'intermediate',
      streak: 5,
    };

    const sanitized = sanitizeUser(rawUserWithHash);
    assert.strictEqual(sanitized.password_hash, undefined);
    assert.strictEqual(sanitized.id, 'u_1001');
    assert.strictEqual(sanitized.email, 'alice@test.com');
    assert.strictEqual(sanitized.streak, 5);
  });

  // 7. Test User Service method exports
  test('User service exports necessary methods including password operations', () => {
    assert.strictEqual(typeof createUser, 'function');
    assert.strictEqual(typeof getUserByEmail, 'function');
    assert.strictEqual(typeof getUserByGoogleId, 'function');
    assert.strictEqual(typeof linkGoogleAccount, 'function');
    assert.strictEqual(typeof setUserPassword, 'function');
  });

  console.log(`\nTests Summary: ${passed} Passed, ${failed} Failed`);
  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
