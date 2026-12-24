import { mintPortalToken } from '../../adapters/auth/jwt.js';

export const adminCredential = mintPortalToken('admin', 'admin');
export const aliceCredential = mintPortalToken('alice', 'user');
export const bobCredential = mintPortalToken('bob', 'user');

export const adminAuth = { credential: adminCredential };
export const aliceAuth = { credential: aliceCredential };
export const bobAuth = { credential: bobCredential };
