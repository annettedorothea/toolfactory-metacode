export function escapeAttr(value: string): string {
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
}

export function openTag(tag: string, attrs: Record<string, string | boolean | undefined>): string {
    const parts = [`<${tag}`];
    for (const [key, value] of Object.entries(attrs)) {
        if (value === undefined || value === false) {
            continue;
        }
        if (value === true) {
            parts.push(` ${key}`);
            continue;
        }
        parts.push(` ${key}="${escapeAttr(value)}"`);
    }
    return parts.join('');
}
