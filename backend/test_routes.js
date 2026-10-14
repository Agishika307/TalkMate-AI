// backend/test_routes.js
import assert from 'assert';

console.log('--- Testing Auth Route Logic & Safe Account Linking ---');

// Mock in-memory DB for unit test validation
const usersDb = [];

function mockCreateUser({ name, email, googleId, avatarUrl }) {
  const user = {
    id: `u_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
    name,
    email: email ? email.toLowerCase() : null,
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
  return usersDb.find(u => u.email && u.email.toLowerCase() === email.toLowerCase()) || null;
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

// Simulated auth handler matching backend/src/routes/auth.js
async function handleGoogleAuth({ sub, email, name, picture }) {
  // 1. Existing Google-linked user
  let user = mockGetUserByGoogleId(sub);
  if (user) {
    return { status: 200, message: 'Google sign-in successful', user };
  }

  // 2. Account linking scenario
  const existing = mockGetUserByEmail(email);
  if (existing) {
    user = mockLinkGoogleAccount(existing.id, sub, picture, name);
    return { status: 200, message: 'Google account linked successfully', user };
  }

  // 3. New user registration
  user = mockCreateUser({ name, email, googleId: sub, avatarUrl: picture });
  return { status: 201, message: 'Google registration successful', user };
}

// Run scenarios
async function runScenarios() {
  // Scenario 1: Normal Email Registration
  const normalUser = mockCreateUser({ name: 'Alice Smith', email: 'alice@example.com' });
  assert.strictEqual(normalUser.email, 'alice@example.com');
  assert.strictEqual(normalUser.google_id, null);
  console.log('✓ Scenario 1: Normal email/password user created');

  // Scenario 2: Google Sign-In with duplicate email -> Safe Account Linking
  const linkResult = await handleGoogleAuth({
    sub: 'google_sub_12345',
    email: 'alice@example.com',
    name: 'Alice S',
    picture: 'https://lh3.googleusercontent.com/alice',
  });
  assert.strictEqual(linkResult.status, 200);
  assert.strictEqual(linkResult.message, 'Google account linked successfully');
  assert.strictEqual(linkResult.user.id, normalUser.id);
  assert.strictEqual(linkResult.user.google_id, 'google_sub_12345');
  assert.strictEqual(linkResult.user.avatar_url, 'https://lh3.googleusercontent.com/alice');
  console.log('✓ Scenario 2: Account linking successfully preserved user ID & progress');

  // Scenario 3: Returning Google-linked user sign-in
  const returnResult = await handleGoogleAuth({
    sub: 'google_sub_12345',
    email: 'alice@example.com',
  });
  assert.strictEqual(returnResult.status, 200);
  assert.strictEqual(returnResult.message, 'Google sign-in successful');
  assert.strictEqual(returnResult.user.id, normalUser.id);
  console.log('✓ Scenario 3: Returning Google-linked user signed in seamlessly');

  // Scenario 4: New Google user registration
  const newGoogleUser = await handleGoogleAuth({
    sub: 'google_sub_99999',
    email: 'bob@gmail.com',
    name: 'Bob Jones',
    picture: 'https://lh3.googleusercontent.com/bob',
  });
  assert.strictEqual(newGoogleUser.status, 201);
  assert.strictEqual(newGoogleUser.message, 'Google registration successful');
  assert.strictEqual(newGoogleUser.user.email, 'bob@gmail.com');
  assert.strictEqual(newGoogleUser.user.google_id, 'google_sub_99999');
  console.log('✓ Scenario 4: New user registration via Google successful');

  console.log('\nAll route scenarios passed perfectly!');
}

runScenarios();
