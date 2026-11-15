export async function resolveCredential(inbound) {
    if (typeof inbound === 'string' && inbound.trim().length > 0) {
        return inbound.trim();
    }
    return 'demo-api-key';
}
