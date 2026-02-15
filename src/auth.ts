export interface PaprikaCredentials {
  email: string;
  password: string;
}

export function loadCredentials(): PaprikaCredentials {
  const email = process.env['PAPRIKA_EMAIL'];
  const password = process.env['PAPRIKA_PASSWORD'];

  if (!email || email.trim() === '') {
    throw new Error(
      'PAPRIKA_EMAIL environment variable is not set. ' +
      'Set it to your Paprika cloud sync email address.'
    );
  }

  if (!password || password.trim() === '') {
    throw new Error(
      'PAPRIKA_PASSWORD environment variable is not set. ' +
      'Set it to your Paprika cloud sync password.'
    );
  }

  return { email: email.trim(), password: password.trim() };
}

export function buildAuthHeader(creds: PaprikaCredentials): string {
  const encoded = Buffer.from(`${creds.email}:${creds.password}`).toString('base64');
  return `Basic ${encoded}`;
}
