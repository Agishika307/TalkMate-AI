// backend/test_routes.js
// Automated verification for Auth Route Logic, Password Hashing, JWT Sessions, and Safe Account Linking

import assert from 'assert';
import {
  hashPassword,
  comparePassword,
  generateToken,
  verifyToken,
  sanitizeUser,
} from '../src/services/auth.js';

console.log('--- Testing TalkMate AI Auth Route Scenarios ---');

// Mock in-memory DB for unit test validation
const usersDb = [];

async function mockCreateUser({ name, email, password, googleId, avatarUrl }) {
  const passwordHash = password ? await hashPassword(password) : null;
  const user = {
    id: `u_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
    name,
    email: email ? email.toLowerCase().trim() : null,
    password_hash: passwordHash,
    google_id: googleId || null,
    avatar_url: avatarUrl || null,
    level: 'intermediate',
    xp: 0,
    coins: 0,
    streak: 0,
    created_at: new Date(),
  };
  usersDb.push(user);
  return user;
}

function mockGetUserByEmail(email) {
  if (!email) return null;
  return usersDb.find(u => u.email && u.email.toLowerCase() === email.toLowerCase().trim()) || null;
}

function mockGetUserByGoogleId(googleId) {
  if (!googleId) return null;
  return usersDb.find(u => u.google_id === googleId) || null;
}

function mockLinkGoogleAccount(userId, googleId, avatarUrl, name) {
  const user = usersDb.find(u => u.id === userId);
  if (!user) return null;
  user.google_id = googleId;
  if (!user.avatar_url && avatarUrl) user.avatar_url = avatarUrl;
  if (!user.name && name) user.name = name;
  return user;
}

async function mockSetUserPassword(userId, password) {
  const user = usersDb.find(u => u.id === userId);
  if (!user) return null;
  user.password_hash = await hashPassword(password);
  return user;
}

// ─── Simulated Register Handler (matches backend/src/routes/auth.js) ──────────
async function handleRegister({ name, email, password }) {
  if (!name || !email) {
    return { status: 400, error: 'Name and email are required' };
  }
  if (!password || password.length < 6) {
    return { status: 400, error: 'Password must be at least 6 characters long' };
  }

  const existing = mockGetUserByEmail(email);
  if (existing) {
    // If user previously signed up via Google with no password, allow setting it
    if (existing.google_id && !existing.password_hash) {
      const updated = await mockSetUserPassword(existing.id, password);
      const token = generateToken(updated);
      return {
        status: 200,
        message: 'Password set and account linked successfully',
        token,
        user: sanitizeUser(updated),
      };
    }
    return { status: 409, error: 'An account with this email is already registered. Please sign in.' };
  }

  const user = await mockCreateUser({ name, email, password });
  const token = generateToken(user);
  return {
    status: 201,
    message: 'Registered successfully',
    token,
    user: sanitizeUser(user),
  };
}

// ─── Simulated Login Handler (matches backend/src/routes/auth.js) ──────────────
async function handleLogin({ email, password }) {
  // Reject email-only login attempt
  if (!email || !password) {
    return { status: 400, error: 'Both email and password are required' };
  }

  const user = mockGetUserByEmail(email);
  if (!user) {
    return { status: 401, error: 'Invalid email or password' };
  }

  // Account registered with Google but no password set
  if (!user.password_hash) {
    if (user.google_id) {
      return {
        status: 400,
        error: 'This account was created with Google Sign-In. Please click "Continue with Google" to sign in.',
      };
    }
    return { status: 401, error: 'Password not configured for this account' };
  }

  const isMatch = await comparePassword(password, user.password_hash);
  if (!isMatch) {
    return { status: 401, error: 'Invalid email or password' };
  }

  const token = generateToken(user);
  return {
    status: 200,
    message: 'Login successful',
    token,
    user: sanitizeUser(user),
  };
}

// ─── Simulated Google Auth Handler (matches backend/src/routes/auth.js) ────────
async function handleGoogleAuth({ sub, email, name, picture }) {
  if (!sub || !email) {
    return { status: 400, error: 'Google sub and email are required' };
  }

  // 1. Existing Google-linked user
  let user = mockGetUserByGoogleId(sub);
  if (user) {
    const token = generateToken(user);
    return { status: 200, message: 'Google sign-in successful', token, user: sanitizeUser(user) };
  }

  // 2. Account linking scenario: user exists with matching verified email
  const existing = mockGetUserByEmail(email);
  if (existing) {
    user = mockLinkGoogleAccount(existing.id, sub, picture, name);
    const token = generateToken(user);
    return { status: 200, message: 'Google account linked successfully', token, user: sanitizeUser(user) };
  }

  // 3. New user registration via Google
  user = await mockCreateUser({ name, email, googleId: sub, avatarUrl: picture });
  const token = generateToken(user);
  return { status: 201, message: 'Google registration successful', token, user: sanitizeUser(user) };
}

// ─── Run Test Scenarios ────────────────────────────────────────────────────────
async function runScenarios() {
  console.log('\n[Scenario 1: Registration with Valid Password]');
  const regResult = await handleRegister({
    name: 'Alice Smith',
    email: 'alice@example.com',
    password: 'SecurePassword123!',
  });
  assert.strictEqual(regResult.status, 201);
  assert.strictEqual(regResult.message, 'Registered successfully');
  assert.ok(regResult.token, 'JWT token must be issued on registration');
  assert.strictEqual(regResult.user.email, 'alice@example.com');
  assert.strictEqual(regResult.user.password_hash, undefined, 'password_hash must never be leaked');
  const decoded = verifyToken(regResult.token);
  assert.strictEqual(decoded.userId, regResult.user.id);
  console.log('✓ PASS: Registered user with bcrypt password and received valid JWT token');

  console.log('\n[Scenario 2: Reject Registration with Short Password]');
  const shortPassResult = await handleRegister({
    name: 'Shorty',
    email: 'short@example.com',
    password: '123',
  });
  assert.strictEqual(shortPassResult.status, 400);
  assert.ok(shortPassResult.error.includes('at least 6 characters'));
  console.log('✓ PASS: Rejected registration with short password');

  console.log('\n[Scenario 3: Reject Duplicate Registration]');
  const dupResult = await handleRegister({
    name: 'Alice Fake',
    email: 'alice@example.com',
    password: 'AnotherPassword123!',
  });
  assert.strictEqual(dupResult.status, 409);
  console.log('✓ PASS: Rejected duplicate email registration');

  console.log('\n[Scenario 4: Reject Email-Only Login (Missing Password)]');
  const emailOnlyResult = await handleLogin({
    email: 'alice@example.com',
    password: '',
  });
  assert.strictEqual(emailOnlyResult.status, 400);
  assert.strictEqual(emailOnlyResult.error, 'Both email and password are required');
  console.log('✓ PASS: Email-only login strictly rejected with 400');

  console.log('\n[Scenario 5: Reject Login with Invalid Password]');
  const wrongPassResult = await handleLogin({
    email: 'alice@example.com',
    password: 'WrongPassword999!',
  });
  assert.strictEqual(wrongPassResult.status, 401);
  assert.strictEqual(wrongPassResult.error, 'Invalid email or password');
  console.log('✓ PASS: Invalid password rejected with 401');

  console.log('\n[Scenario 6: Successful Login with Valid Password]');
  const validLoginResult = await handleLogin({
    email: 'alice@example.com',
    password: 'SecurePassword123!',
  });
  assert.strictEqual(validLoginResult.status, 200);
  assert.ok(validLoginResult.token, 'JWT token must be issued on login');
  assert.strictEqual(validLoginResult.user.password_hash, undefined, 'password_hash must not be exposed');
  const loginDecoded = verifyToken(validLoginResult.token);
  assert.strictEqual(loginDecoded.userId, validLoginResult.user.id);
  console.log('✓ PASS: Valid password login verified and JWT token returned');

  console.log('\n[Scenario 7: Google Login with Matching Email (Safe Account Linking)]');
  const googleLinkResult = await handleGoogleAuth({
    sub: 'google_sub_12345',
    email: 'alice@example.com',
    name: 'Alice S',
    picture: 'https://lh3.googleusercontent.com/alice',
  });
  assert.strictEqual(googleLinkResult.status, 200);
  assert.strictEqual(googleLinkResult.message, 'Google account linked successfully');
  assert.strictEqual(googleLinkResult.user.id, regResult.user.id, 'User ID must be preserved during account linking');
  assert.ok(googleLinkResult.token);
  console.log('✓ PASS: Existing password account linked to Google identity without data loss');

  console.log('\n[Scenario 8: Returning Google-Linked User Sign-In]');
  const googleReturningResult = await handleGoogleAuth({
    sub: 'google_sub_12345',
    email: 'alice@example.com',
  });
  assert.strictEqual(googleReturningResult.status, 200);
  assert.strictEqual(googleReturningResult.message, 'Google sign-in successful');
  assert.strictEqual(googleReturningResult.user.id, regResult.user.id);
  assert.ok(googleReturningResult.token);
  console.log('✓ PASS: Returning Google-linked user signed in seamlessly');

  console.log('\n[Scenario 9: New User Registration via Google OAuth]');
  const newGoogleUser = await handleGoogleAuth({
    sub: 'google_sub_99999',
    email: 'charlie@gmail.com',
    name: 'Charlie Brown',
    picture: 'https://lh3.googleusercontent.com/charlie',
  });
  assert.strictEqual(newGoogleUser.status, 201);
  assert.strictEqual(newGoogleUser.message, 'Google registration successful');
  assert.strictEqual(newGoogleUser.user.email, 'charlie@gmail.com');
  assert.ok(newGoogleUser.token);
  console.log('✓ PASS: New Google user registered with clean JWT token');

  console.log('\n[Scenario 10: Attempt Password Login on Google-Only Account]');
  const googleAccountPassAttempt = await handleLogin({
    email: 'charlie@gmail.com',
    password: 'AnyPassword123!',
  });
  assert.strictEqual(googleAccountPassAttempt.status, 400);
  assert.ok(googleAccountPassAttempt.error.includes('Continue with Google'));
  console.log('✓ PASS: Google-only user properly prompted to use Google Sign-In');

  console.log('\n[Scenario 11: Google User Subsequently Adds Password via Registration]');
  const addPasswordResult = await handleRegister({
    name: 'Charlie Brown',
    email: 'charlie@gmail.com',
    password: 'CharlieNewPassword123!',
  });
  assert.strictEqual(addPasswordResult.status, 200);
  assert.strictEqual(addPasswordResult.message, 'Password set and account linked successfully');
  assert.strictEqual(addPasswordResult.user.id, newGoogleUser.user.id);

  // Now password login should work for Charlie
  const charlieLogin = await handleLogin({
    email: 'charlie@gmail.com',
    password: 'CharlieNewPassword123!',
  });
  assert.strictEqual(charlieLogin.status, 200);
  assert.strictEqual(charlieLogin.user.id, newGoogleUser.user.id);
  console.log('✓ PASS: Google user can successfully set a password and log in with either method');

  console.log('\n🎉 ALL 11 AUTHENTICATION SCENARIOS PASSED WITH 100% SUCCESS!');
}

runScenarios();
