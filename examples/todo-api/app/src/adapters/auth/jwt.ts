import {
    createHmac,
    createPublicKey,
    createVerify,
    generateKeyPairSync,
    type KeyObject
} from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_SECRET = 'demo-todo-secret';
const here = dirname(fileURLToPath(import.meta.url));
const demoRsaPrivateKeyPath = join(here, '../../../../../oauth-idp/demo-rsa-private.pem');

let rs256PublicKey: KeyObject | undefined;

export function jwtSecret(): string {
    return process.env.TODO_API_JWT_SECRET?.trim() || DEFAULT_SECRET;
}

function ensureDemoRsaPrivateKeyPem(): string {
    try {
        return readFileSync(demoRsaPrivateKeyPath, 'utf8');
    } catch (err) {
        if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
            throw err;
        }
    }
    const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const pem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
    try {
        writeFileSync(demoRsaPrivateKeyPath, pem, { encoding: 'utf8', mode: 0o600, flag: 'wx' });
        return pem;
    } catch (err) {
        if ((err as NodeJS.ErrnoException).code !== 'EEXIST') {
            throw err;
        }
        return readFileSync(demoRsaPrivateKeyPath, 'utf8');
    }
}

function getRs256PublicKey(): KeyObject {
    if (!rs256PublicKey) {
        rs256PublicKey = createPublicKey(ensureDemoRsaPrivateKeyPem());
    }
    return rs256PublicKey;
}

function base64urlEncode(buf: Buffer): string {
    return Buffer.from(buf)
        .toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/u, '');
}

function base64urlDecodeJson(segment: string): Record<string, unknown> {
    let b64 = segment.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) {
        b64 += '=';
    }
    return JSON.parse(Buffer.from(b64, 'base64').toString('utf8')) as Record<string, unknown>;
}

function decodeSignature(sigSeg: string): Buffer {
    let b64 = sigSeg.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) {
        b64 += '=';
    }
    return Buffer.from(b64, 'base64');
}

function validatePayload(
    payloadSeg: string
): { ok: true; payload: Record<string, unknown> } | { ok: false; error: string } {
    let payload: Record<string, unknown>;
    try {
        payload = base64urlDecodeJson(payloadSeg);
    } catch {
        return { ok: false, error: 'bad_payload' };
    }
    const now = Math.floor(Date.now() / 1000);
    if (typeof payload.exp === 'number' && payload.exp < now) {
        return { ok: false, error: 'expired' };
    }
    return { ok: true, payload };
}

export function signJwt(payload: Record<string, unknown>, secret = jwtSecret()): string {
    const header = { alg: 'HS256', typ: 'JWT' };
    const headerSeg = base64urlEncode(Buffer.from(JSON.stringify(header)));
    const payloadSeg = base64urlEncode(Buffer.from(JSON.stringify(payload)));
    const signingInput = `${headerSeg}.${payloadSeg}`;
    const sig = createHmac('sha256', secret).update(signingInput).digest();
    return `${signingInput}.${base64urlEncode(sig)}`;
}

function verifyJwtHs256(
    headerSeg: string,
    payloadSeg: string,
    sigSeg: string,
    secret: string
): { ok: true; payload: Record<string, unknown> } | { ok: false; error: string } {
    const signingInput = `${headerSeg}.${payloadSeg}`;
    const expected = createHmac('sha256', secret).update(signingInput).digest();
    let actual: Buffer;
    try {
        actual = decodeSignature(sigSeg);
    } catch {
        return { ok: false, error: 'bad_signature' };
    }
    if (actual.length !== expected.length || !actual.equals(expected)) {
        return { ok: false, error: 'bad_signature' };
    }
    return validatePayload(payloadSeg);
}

function verifyJwtRs256(
    headerSeg: string,
    payloadSeg: string,
    sigSeg: string
): { ok: true; payload: Record<string, unknown> } | { ok: false; error: string } {
    const signingInput = `${headerSeg}.${payloadSeg}`;
    const verifier = createVerify('RSA-SHA256');
    verifier.update(signingInput);
    verifier.end();
    let sig: Buffer;
    try {
        sig = decodeSignature(sigSeg);
    } catch {
        return { ok: false, error: 'bad_signature' };
    }
    if (!verifier.verify(getRs256PublicKey(), sig)) {
        return { ok: false, error: 'bad_signature' };
    }
    return validatePayload(payloadSeg);
}

export function verifyJwt(
    token: string,
    secret = jwtSecret()
): { ok: true; payload: Record<string, unknown> } | { ok: false; error: string } {
    const parts = String(token).trim().split('.');
    if (parts.length !== 3) {
        return { ok: false, error: 'invalid_format' };
    }
    const [headerSeg, payloadSeg, sigSeg] = parts;
    let header: Record<string, unknown>;
    try {
        header = base64urlDecodeJson(headerSeg);
    } catch {
        return { ok: false, error: 'invalid_format' };
    }
    if (header.alg === 'RS256') {
        return verifyJwtRs256(headerSeg, payloadSeg, sigSeg);
    }
    return verifyJwtHs256(headerSeg, payloadSeg, sigSeg, secret);
}

export function mintPortalToken(customerId: string, role: string): string {
    const now = Math.floor(Date.now() / 1000);
    const tokenTtlSeconds = 30 * 24 * 60 * 60;
    return signJwt({
        customerId,
        role,
        token_use: 'portal',
        iat: now,
        exp: now + tokenTtlSeconds
    });
}
