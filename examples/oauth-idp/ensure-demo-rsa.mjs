import { generateKeyPairSync } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const pemPath = join(dirname(fileURLToPath(import.meta.url)), 'demo-rsa-private.pem');

export function ensureDemoRsaPrivateKeyPem() {
    try {
        return readFileSync(pemPath, 'utf8');
    } catch (err) {
        if (err?.code !== 'ENOENT') {
            throw err;
        }
    }
    const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const pem = privateKey.export({ type: 'pkcs8', format: 'pem' });
    try {
        writeFileSync(pemPath, pem, { encoding: 'utf8', mode: 0o600, flag: 'wx' });
        return pem;
    } catch (err) {
        if (err?.code !== 'EEXIST') {
            throw err;
        }
        return readFileSync(pemPath, 'utf8');
    }
}
