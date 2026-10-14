import { OAuth2Client } from 'google-auth-library';

let clientInstance = null;

function getClient(clientId) {
  if (!clientInstance) {
    clientInstance = new OAuth2Client(clientId);
  }
  return clientInstance;
}

/**
 * Verify a Google ID token securely using Google's public certs.
 * Never trust payload claims sent directly from the client.
 *
 * @param {string} idToken - The Google JWT ID token
 * @returns {Promise<{ sub: string, email: string, name: string, picture: string|null, emailVerified: boolean }>}
 */
export async function verifyGoogleIdToken(idToken) {
  if (!idToken || typeof idToken !== 'string') {
    const error = new Error('Google ID token (idToken) is required');
    error.status = 400;
    throw error;
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    const error = new Error('Server configuration error: GOOGLE_CLIENT_ID is not configured');
    error.status = 500;
    throw error;
  }

  const client = getClient(clientId);

  let ticket;
  try {
    ticket = await client.verifyIdToken({
      idToken,
      audience: clientId,
    });
  } catch (err) {
    const error = new Error(`Google token verification failed: ${err.message}`);
    error.status = 401;
    throw error;
  }

  const payload = ticket.getPayload();
  if (!payload) {
    const error = new Error('Google token contains no payload');
    error.status = 401;
    throw error;
  }

  // Stable Google subject identifier
  const sub = payload.sub;
  if (!sub) {
    const error = new Error('Google token missing subject identifier (sub)');
    error.status = 401;
    throw error;
  }

  if (!payload.email) {
    const error = new Error('Google token missing email claim');
    error.status = 400;
    throw error;
  }

  if (!payload.email_verified) {
    const error = new Error('Google email is not verified');
    error.status = 403;
    throw error;
  }

  return {
    sub,
    email: payload.email.toLowerCase().trim(),
    name: payload.name || payload.given_name || payload.email.split('@')[0],
    picture: payload.picture || null,
    emailVerified: true,
  };
}
