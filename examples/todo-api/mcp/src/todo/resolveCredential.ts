export async function resolveCredential(inbound: string | undefined): Promise<string | undefined> {
    if (typeof inbound === 'string' && inbound.trim().length > 0) {
        return inbound.trim();
    }
    return 'demo-api-key';
}
