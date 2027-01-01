import type { Reference } from 'langium';
import {
    type Command,
    type Field,
    type MetacodeFile,
    type Query,
    type TypeDecl,
    type UiFile,
    type UiForm,
    type UiFormField,
    type UiLeafControl,
    type UiList,
    type UiLiteral,
    type UiNode,
    type UiPath,
    type UiSource,
    isCommand,
    isNamedType,
    isPrimitive,
    isQuery,
    isTypeBody,
    isTypeDecl,
    isUiControlSource,
    isUiEventSource,
    isUiForm,
    isUiFormSource,
    isUiIf,
    isUiLeafControl,
    isUiList,
    isUiLiteral,
    isUiPath
} from './generated/ast.js';
import { unquoteApiString } from './api-text.js';
import { indexModules } from './api-model.js';
import { CATCH_ERROR_FIELDS } from './catch-bag.js';

export type UiValueType = 'String' | 'Integer' | 'Boolean';
export type UiPathKind = UiValueType | 'Object';

export type DomainCommand = {
    name: string;
    params: Field[];
    module: MetacodeFile;
    ast: Command;
};

export type UiHost =
    | { kind: 'leaf'; control: UiLeafControl }
    | { kind: 'form'; form: UiForm }
    | { kind: 'field'; form: UiForm; field: UiFormField };

export type UiQueryRef = {
    module: string;
    name: string;
};

export type UiCatalog = {
    id: string;
    file: UiFile;
    imports: string[];
    nodes: UiNode[];
    controls: Array<UiForm | UiLeafControl>;
};

export type UiModel = {
    file: UiFile;
    files: UiFile[];
    catalogs: UiCatalog[];
    flavour: string;
    imports: string[];
    nodes: UiNode[];
    controls: Array<UiForm | UiLeafControl>;
    queries: UiQueryRef[];
};

export type UiListScope = {
    name: string;
    query: string;
    field: string;
};

export function uiModuleName(module: Reference<MetacodeFile> | undefined): string {
    return module?.ref?.name ?? module?.$refText ?? '';
}

export function findCommand(module: MetacodeFile, name: string): DomainCommand | undefined {
    for (const member of module.members) {
        if (isCommand(member) && member.name === name) {
            return { name, params: member.params, module, ast: member };
        }
    }
    return undefined;
}

export function moduleHasQuery(module: MetacodeFile, name: string): boolean {
    return module.members.some((member) => isQuery(member) && member.name === name);
}

export function moduleHasName(module: MetacodeFile, name: string): boolean {
    return module.members.some((member) => 'name' in member && member.name === name);
}

export function findQuery(
    modules: MetacodeFile[],
    imported: string[],
    queryName: string
): { module: MetacodeFile; query: Query } | undefined {
    const byName = indexModules(modules);
    const matches: Array<{ module: MetacodeFile; query: Query }> = [];
    for (const name of imported) {
        const module = byName.get(name);
        if (!module) {
            continue;
        }
        for (const member of module.members) {
            if (isQuery(member) && member.name === queryName) {
                matches.push({ module, query: member });
            }
        }
    }
    return matches.length === 1 ? matches[0] : undefined;
}

export function queryField(query: Query, fieldName: string): Field | undefined {
    return query.returnType.fields.find((field) => field.name === fieldName);
}

export function fieldIsArray(field: Field): boolean {
    return field.type.arrays.length > 0;
}

export function itemTypeDecl(modules: MetacodeFile[], field: Field): TypeDecl | undefined {
    if (field.type.arrays.length === 0) {
        return undefined;
    }
    const primary = field.type.primary;
    if (!isNamedType(primary)) {
        return undefined;
    }
    const ref = primary.decl.ref;
    if (ref && isTypeDecl(ref)) {
        return ref;
    }
    const typeName = primary.decl.ref?.name ?? primary.decl.$refText;
    for (const module of modules) {
        for (const member of module.members) {
            if (isTypeDecl(member) && member.name === typeName) {
                return member;
            }
        }
    }
    return undefined;
}

export function itemFields(modules: MetacodeFile[], field: Field): Field[] {
    if (field.type.arrays.length === 0) {
        return [];
    }
    const declared = itemTypeDecl(modules, field);
    if (declared) {
        return declared.fields;
    }
    const primary = field.type.primary;
    if (primary && typeof primary === 'object' && 'fields' in primary) {
        return (primary as { fields: Field[] }).fields;
    }
    return [];
}

export function primitiveUiType(field: Field): UiValueType | undefined {
    if (field.type.arrays.length > 0) {
        return undefined;
    }
    const primary = field.type.primary;
    if (!isPrimitive(primary)) {
        return undefined;
    }
    switch (primary.kind) {
        case 'String':
        case 'DateTime':
            return 'String';
        case 'Integer':
        case 'Float':
            return 'Integer';
        case 'Boolean':
            return 'Boolean';
        default:
            return undefined;
    }
}

export function hostOfEvent(event: { $container: UiForm | UiFormField | UiLeafControl }): UiHost {
    const container = event.$container;
    if (isUiLeafControl(container)) {
        return { kind: 'leaf', control: container };
    }
    if (isUiForm(container)) {
        return { kind: 'form', form: container };
    }
    return { kind: 'field', form: container.$container, field: container };
}

export function hostKind(host: UiHost): string {
    if (host.kind === 'leaf') {
        return host.control.kind;
    }
    if (host.kind === 'form') {
        return 'form';
    }
    return host.field.kind;
}

export function isTextLikeKind(kind: string): boolean {
    return kind === 'textField' || kind === 'datePicker';
}

export function isValueFieldKind(kind: string): boolean {
    return isTextLikeKind(kind) || kind === 'checkbox';
}

export function hostUiId(host: UiHost): string {
    if (host.kind === 'leaf') {
        return host.control.name;
    }
    if (host.kind === 'form') {
        return host.form.name;
    }
    return `${host.form.name}.${host.field.name}`;
}

export function instanceParams(host: UiHost): UiLeafControl['params'] {
    if (host.kind === 'leaf') {
        return host.control.params;
    }
    if (host.kind === 'form') {
        return host.form.params;
    }
    return host.form.params;
}

export function formOf(host: UiHost): UiForm | undefined {
    if (host.kind === 'form') {
        return host.form;
    }
    if (host.kind === 'field') {
        return host.form;
    }
    return undefined;
}

export function allowedEvents(kind: string): Set<string> {
    switch (kind) {
        case 'button':
            return new Set(['click', 'dblclick']);
        case 'custom':
            return new Set(['click', 'dblclick', 'change', 'input']);
        case 'textField':
        case 'datePicker':
            return new Set(['input', 'change', 'keydown']);
        case 'checkbox':
            return new Set(['change', 'click']);
        case 'form':
            return new Set(['submit']);
        default:
            return new Set();
    }
}

export function eventSourceType(field: string): UiValueType | undefined {
    if (field === 'value') {
        return 'String';
    }
    if (field === 'keyCode') {
        return 'Integer';
    }
    if (field === 'checked') {
        return 'Boolean';
    }
    return undefined;
}

export function formFieldType(form: UiForm, fieldName: string): UiValueType | undefined {
    const field = form.fields.find((entry) => entry.name === fieldName);
    if (!field) {
        return undefined;
    }
    if (field.kind === 'checkbox') {
        return 'Boolean';
    }
    if (isTextLikeKind(field.kind) || field.kind === 'custom') {
        return 'String';
    }
    return undefined;
}

export function literalType(literal: UiLiteral): UiValueType | undefined {
    if (literal.string !== undefined) {
        return 'String';
    }
    if (literal.int !== undefined) {
        return 'Integer';
    }
    if (literal.bool !== undefined) {
        return 'Boolean';
    }
    return undefined;
}

export function pathText(path: UiPath): string {
    return [path.head, ...path.fields].join('.');
}

export function pathLast(path: UiPath): string {
    return path.fields[path.fields.length - 1] ?? '';
}

export function pathType(
    path: UiPath,
    modules: MetacodeFile[],
    imported: string[],
    lists: UiListScope[]
): UiValueType | undefined {
    const kind = pathKind(path, modules, imported, lists);
    return kind === 'Object' ? undefined : kind;
}

export function pathKind(
    path: UiPath,
    modules: MetacodeFile[],
    imported: string[],
    lists: UiListScope[]
): UiPathKind | undefined {
    const start = pathStartField(path, modules, imported, lists);
    if (!start) {
        return undefined;
    }
    let current: PathCursor = start;
    for (let i = 1; i < path.fields.length; i++) {
        const next = objectField(current, path.fields[i]!, modules);
        if (!next) {
            return undefined;
        }
        current = next;
    }
    return cursorKind(current);
}

export function pathObjectFields(
    path: Pick<UiPath, 'head' | 'fields'>,
    modules: MetacodeFile[],
    imported: string[],
    lists: UiListScope[]
): Array<{ name: string; detail: string }> {
    if (path.fields.length === 0) {
        return pathHeadFields(path.head, modules, imported, lists);
    }
    const start = pathStartField(
        { head: path.head, fields: path.fields } as UiPath,
        modules,
        imported,
        lists
    );
    if (!start) {
        return [];
    }
    let current: PathCursor = start;
    for (let i = 1; i < path.fields.length; i++) {
        const next = objectField(current, path.fields[i]!, modules);
        if (!next) {
            return [];
        }
        current = next;
    }
    return cursorFields(current, modules);
}

export function sourceType(
    source: UiSource,
    host: UiHost,
    modules: MetacodeFile[] = [],
    imported: string[] = [],
    lists: UiListScope[] = []
): UiValueType | undefined {
    if (isUiEventSource(source)) {
        return eventSourceType(source.field);
    }
    if (isUiFormSource(source)) {
        const form = formOf(host);
        return form ? formFieldType(form, source.field) : undefined;
    }
    if (isUiControlSource(source)) {
        return instanceParams(host).find((param) => param.name === source.field)?.type as
            UiValueType | undefined;
    }
    if (isUiPath(source)) {
        return pathType(source, modules, imported, lists);
    }
    if (isUiLiteral(source)) {
        return literalType(source);
    }
    return undefined;
}

export function literalJs(literal: UiLiteral): string {
    if (literal.string !== undefined) {
        return JSON.stringify(unquoteApiString(literal.string));
    }
    if (literal.int !== undefined) {
        return literal.int;
    }
    if (literal.bool !== undefined) {
        return literal.bool;
    }
    return 'undefined';
}

export function fileStateQueryNames(file: UiFile): string[] {
    return (file.state?.queries ?? []).map((entry) => entry.name);
}

export function queryDeclaredInState(file: UiFile, queryName: string): boolean {
    return fileStateQueryNames(file).includes(queryName);
}

export function stateQueries(files: UiFile[], modules: MetacodeFile[]): UiQueryRef[] {
    const queries: UiQueryRef[] = [];
    const seen = new Set<string>();
    for (const file of files) {
        const imported = file.imports.map((entry) => uiModuleName(entry.module));
        for (const name of fileStateQueryNames(file)) {
            const found = findQuery(modules, imported, name);
            if (!found) {
                continue;
            }
            const key = `${found.module.name}.${found.query.name}`;
            if (seen.has(key)) {
                continue;
            }
            seen.add(key);
            queries.push({ module: found.module.name, name: found.query.name });
        }
    }
    return queries;
}

export function walkNodes(nodes: UiNode[], visit: (node: UiNode) => void): void {
    for (const node of nodes) {
        visit(node);
        if (isUiList(node) || isUiIf(node)) {
            walkNodes(node.nodes, visit);
        }
    }
}

export function collectControls(nodes: UiNode[]): Array<UiForm | UiLeafControl> {
    const controls: Array<UiForm | UiLeafControl> = [];
    walkNodes(nodes, (node) => {
        if (isUiForm(node) || isUiLeafControl(node)) {
            controls.push(node);
        }
    });
    return controls;
}

export function resolveUiModel(file: UiFile, modules: MetacodeFile[], id = 'ui'): UiModel {
    return resolveUiProject([{ id, file }], modules);
}

export function resolveUiProject(
    files: Array<{ id: string; file: UiFile }>,
    modules: MetacodeFile[]
): UiModel {
    if (files.length === 0) {
        throw new Error('Expected at least one .ui file.');
    }
    const catalogs: UiCatalog[] = files.map(({ id, file }) => ({
        id,
        file,
        imports: file.imports.map((entry) => uiModuleName(entry.module)),
        nodes: file.nodes,
        controls: collectControls(file.nodes)
    }));
    const flavour = catalogs[0]!.file.flavour ?? 'vanilla';
    for (const catalog of catalogs) {
        const next = catalog.file.flavour ?? 'vanilla';
        if (next !== flavour) {
            throw new Error(
                `UI flavour '${next}' in '${catalog.id}.ui' does not match '${flavour}'.`
            );
        }
    }
    const imports: string[] = [];
    for (const catalog of catalogs) {
        for (const name of catalog.imports) {
            if (!imports.includes(name)) {
                imports.push(name);
            }
        }
    }
    return {
        file: catalogs[0]!.file,
        files: catalogs.map((catalog) => catalog.file),
        catalogs,
        flavour,
        imports,
        nodes: catalogs.flatMap((catalog) => catalog.nodes),
        controls: catalogs.flatMap((catalog) => catalog.controls),
        queries: stateQueries(
            catalogs.map((catalog) => catalog.file),
            modules
        )
    };
}

export function modelEvents(model: UiModel): ReturnType<typeof allEvents> {
    return model.files.flatMap((file) => allEvents(file));
}

export function allEvents(file: UiFile): Array<{
    event: import('./generated/ast.js').UiEvent;
    host: UiHost;
    lists: UiListScope[];
}> {
    const events: Array<{
        event: import('./generated/ast.js').UiEvent;
        host: UiHost;
        lists: UiListScope[];
    }> = [];
    const walk = (nodes: UiNode[], lists: UiListScope[]) => {
        for (const node of nodes) {
            if (isUiLeafControl(node)) {
                for (const event of node.events) {
                    events.push({ event, host: { kind: 'leaf', control: node }, lists });
                }
                continue;
            }
            if (isUiForm(node)) {
                for (const field of node.fields) {
                    for (const event of field.events) {
                        events.push({
                            event,
                            host: { kind: 'field', form: node, field },
                            lists
                        });
                    }
                }
                for (const event of node.events) {
                    events.push({ event, host: { kind: 'form', form: node }, lists });
                }
                continue;
            }
            if (isUiList(node)) {
                walk(node.nodes, [
                    ...lists,
                    { name: node.name, query: node.query, field: node.field }
                ]);
                continue;
            }
            if (isUiIf(node)) {
                walk(node.nodes, lists);
            }
        }
    };
    walk(file.nodes, []);
    return events;
}

export function listsOf(node: { $container?: unknown }): UiListScope[] {
    const lists: UiListScope[] = [];
    let current: { $container?: unknown } | undefined = node;
    while (current) {
        if (isUiList(current as UiList)) {
            const list = current as UiList;
            lists.unshift({ name: list.name, query: list.query, field: list.field });
        }
        current = current.$container as { $container?: unknown } | undefined;
    }
    return lists;
}

type PathCursor =
    | { kind: 'field'; field: Field }
    | { kind: 'catch'; name: string; signature: string; optional: boolean };

function pathStartField(
    path: UiPath,
    modules: MetacodeFile[],
    imported: string[],
    lists: UiListScope[]
): PathCursor | undefined {
    const first = path.fields[0];
    if (!first) {
        return undefined;
    }
    const list = [...lists].reverse().find((entry) => entry.name === path.head);
    if (list) {
        const found = findQuery(modules, imported, list.query);
        const arrayField = found ? queryField(found.query, list.field) : undefined;
        if (!found || !arrayField) {
            return undefined;
        }
        const itemField = itemFields(modules, arrayField).find((field) => field.name === first);
        return itemField ? { kind: 'field', field: itemField } : undefined;
    }
    const found = findQuery(modules, imported, path.head);
    const field = found ? queryField(found.query, first) : undefined;
    return field ? { kind: 'field', field } : undefined;
}

function objectField(
    current: PathCursor,
    name: string,
    modules: MetacodeFile[]
): PathCursor | undefined {
    if (current.kind === 'catch') {
        return undefined;
    }
    if (fieldIsArray(current.field)) {
        return undefined;
    }
    const primary = current.field.type.primary;
    if (isPrimitive(primary) && primary.kind === 'CatchError') {
        const field = CATCH_ERROR_FIELDS.find((entry) => entry.name === name);
        return field
            ? {
                  kind: 'catch',
                  name: field.name,
                  signature: field.signature,
                  optional: field.optional
              }
            : undefined;
    }
    const fields = objectFields(current.field, modules);
    const field = fields.find((entry) => entry.name === name);
    return field ? { kind: 'field', field } : undefined;
}

function objectFields(field: Field, modules: MetacodeFile[]): Field[] {
    if (field.type.arrays.length > 0) {
        return [];
    }
    const primary = field.type.primary;
    if (isTypeBody(primary)) {
        return primary.fields;
    }
    if (isNamedType(primary)) {
        const ref = primary.decl.ref;
        if (ref && isTypeDecl(ref)) {
            return ref.fields;
        }
        const typeName = primary.decl.ref?.name ?? primary.decl.$refText;
        for (const module of modules) {
            for (const member of module.members) {
                if (isTypeDecl(member) && member.name === typeName) {
                    return member.fields;
                }
            }
        }
    }
    return [];
}

function cursorKind(current: PathCursor): UiPathKind | undefined {
    if (current.kind === 'catch') {
        if (current.signature === 'String') {
            return 'String';
        }
        if (current.signature === 'Integer') {
            return 'Integer';
        }
        return undefined;
    }
    const primitive = primitiveUiType(current.field);
    if (primitive) {
        return primitive;
    }
    if (fieldIsArray(current.field)) {
        return undefined;
    }
    const primary = current.field.type.primary;
    if (isPrimitive(primary) && primary.kind === 'CatchError') {
        return 'Object';
    }
    if (isNamedType(primary) || isTypeBody(primary)) {
        return 'Object';
    }
    return undefined;
}

function cursorFields(
    current: PathCursor,
    modules: MetacodeFile[]
): Array<{ name: string; detail: string }> {
    if (current.kind === 'catch') {
        return [];
    }
    if (fieldIsArray(current.field)) {
        return [];
    }
    const primary = current.field.type.primary;
    if (isPrimitive(primary) && primary.kind === 'CatchError') {
        return CATCH_ERROR_FIELDS.map((field) => ({
            name: field.name,
            detail: field.signature
        }));
    }
    return objectFields(current.field, modules).map((field) => ({
        name: field.name,
        detail: primitiveUiType(field) ?? (fieldIsArray(field) ? 'array' : 'field')
    }));
}

function pathHeadFields(
    head: string,
    modules: MetacodeFile[],
    imported: string[],
    lists: UiListScope[]
): Array<{ name: string; detail: string }> {
    const list = [...lists].reverse().find((entry) => entry.name === head);
    if (list) {
        const found = findQuery(modules, imported, list.query);
        const arrayField = found ? queryField(found.query, list.field) : undefined;
        if (!found || !arrayField) {
            return [];
        }
        return itemFields(modules, arrayField).map((field) => ({
            name: field.name,
            detail: primitiveUiType(field) ?? (fieldIsArray(field) ? 'array' : 'field')
        }));
    }
    const found = findQuery(modules, imported, head);
    if (!found) {
        return [];
    }
    return found.query.returnType.fields.map((field) => ({
        name: field.name,
        detail: primitiveUiType(field) ?? (fieldIsArray(field) ? 'array' : 'field')
    }));
}
