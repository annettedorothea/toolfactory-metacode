export async function whoami(credential: string | undefined): Promise<Record<string, unknown>> {
    if (!credential) {
        throw new Error('unauthenticated');
    }

    const parts = credential.split('.');
    if (parts.length === 3 && parts[1]) {
        try {
            let b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
            while (b64.length % 4 !== 0) {
                b64 += '=';
            }
            const claims = JSON.parse(Buffer.from(b64, 'base64').toString('utf8')) as Record<
                string,
                unknown
            >;
            return {
                authenticated: true,
                customerId: typeof claims.customerId === 'string' ? claims.customerId : null,
                role: typeof claims.role === 'string' ? claims.role : null,
                sub: typeof claims.sub === 'string' ? claims.sub : null,
                claims
            };
        } catch {
            // not a JWT payload — fall through
        }
    }

    return { authenticated: true };
}
