export type BagFieldShape = {
    name: string;
    ts: string;
    optional: boolean;
};

export type BagVersionEntry = {
    id: string;
    kind: 'interface' | 'alias';
    fields?: BagFieldShape[];
    aliasOf?: string;
};

export type BagVersionsFile = {
    modules: Record<string, Record<string, BagVersionEntry[]>>;
};

export function versionTypeSuffix(versionId: string): string {
    const parts = versionId.split(/[^a-zA-Z0-9]+/).filter(Boolean);
    if (parts.length === 0) {
        return 'Default';
    }
    return parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join('');
}

export function shapesEqual(a: BagFieldShape[], b: BagFieldShape[]): boolean {
    if (a.length !== b.length) {
        return false;
    }
    const sortKey = (f: BagFieldShape) => f.name;
    const left = [...a].sort((x, y) => sortKey(x).localeCompare(sortKey(y)));
    const right = [...b].sort((x, y) => sortKey(x).localeCompare(sortKey(y)));
    return left.every(
        (f, i) =>
            f.name === right[i]!.name &&
            f.ts === right[i]!.ts &&
            f.optional === right[i]!.optional
    );
}

export function resolveBagFields(
    entries: BagVersionEntry[],
    versionId: string
): BagFieldShape[] | undefined {
    const entry = entries.find((e) => e.id === versionId);
    if (!entry) {
        return undefined;
    }
    if (entry.kind === 'interface') {
        return entry.fields;
    }
    if (entry.aliasOf) {
        return resolveBagFields(entries, entry.aliasOf);
    }
    return undefined;
}

export function upsertOperationBagVersion(
    entries: BagVersionEntry[],
    versionId: string,
    fields: BagFieldShape[]
): BagVersionEntry[] {
    const existingIndex = entries.findIndex((e) => e.id === versionId);
    if (existingIndex >= 0) {
        const next = [...entries];
        next[existingIndex] = { id: versionId, kind: 'interface', fields };
        return next;
    }

    const previous = entries.length > 0 ? entries[entries.length - 1] : undefined;
    if (previous) {
        const prevFields = resolveBagFields(entries, previous.id);
        if (prevFields && shapesEqual(fields, prevFields)) {
            return [
                ...entries,
                { id: versionId, kind: 'alias', aliasOf: previous.id }
            ];
        }
    }

    return [...entries, { id: versionId, kind: 'interface', fields }];
}

export function bagTypeName(operationName: string, versionId: string): string {
    return `${pascal(operationName)}Bag${versionTypeSuffix(versionId)}`;
}

function pascal(name: string): string {
    return name.charAt(0).toUpperCase() + name.slice(1);
}
