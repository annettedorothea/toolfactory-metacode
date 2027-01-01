import {
    type Field,
    type MetacodeFile,
    type Query,
    type UiDisplay,
    type UiEvent,
    type UiForm,
    type UiFormField,
    type UiIf,
    type UiLeafControl,
    type UiLiteral,
    type UiNode,
    type UiPath,
    type UiSource,
    isNamedType,
    isPrimitive,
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
} from '../generated/ast.js';
import { unquoteApiString } from '../api-text.js';
import {
    allowedEvents,
    findQuery,
    formFieldType,
    itemFields,
    pathLast,
    pathText,
    sourceType,
    uiModuleName,
    type UiCatalog,
    type UiHost,
    type UiListScope,
    type UiModel,
    type UiValueType
} from '../ui-model.js';
import { formatGeneratedJson } from './json-pretty.js';

export type UiCatalogDocument = {
    catalogs: UiCatalogJson[];
    queries: UiQueryJson[];
};

export type UiCatalogJson = {
    id: string;
    lists: UiListJson[];
    controls: UiControlJson[];
};

export type UiListJson = {
    name: string;
    query: string;
    field: string;
    itemKey?: string;
    itemAttr?: string;
};

export type UiIfJson = {
    left: string;
    op?: string;
    right?: string | number | boolean;
};

export type UiDisplayJson = {
    attr: string;
    from: string;
};

export type UiBindingSourceJson =
    | { kind: 'event'; field: string }
    | { kind: 'form'; field: string }
    | { kind: 'control'; field: string }
    | { kind: 'listItem'; list: string; field: string }
    | { kind: 'query'; query: string; field: string }
    | { kind: 'literal'; value: string | number | boolean };

export type UiBindingJson = {
    param: string;
    from: UiBindingSourceJson;
};

export type UiAgentParamJson = {
    name: string;
    from: string;
    type?: UiValueType;
    list?: string;
    itemKey?: string;
};

export type UiEventJson = {
    event: string;
    command: { module: string; name: string };
    bindings: UiBindingJson[];
    agentParams: UiAgentParamJson[];
};

export type UiLocatorJson = {
    dataUi: string;
    listItem?: string;
    itemAttr?: string;
};

export type UiControlJson = {
    id: string;
    name: string;
    kind: string;
    form?: string;
    fields?: UiControlJson[];
    allowedEvents: string[];
    display: UiDisplayJson[];
    events: UiEventJson[];
    locator: UiLocatorJson;
    list?: UiListJson;
    if?: UiIfJson[];
};

export type UiQueryFieldJson = {
    name: string;
    type: string;
    optional?: boolean;
    items?: {
        name?: string;
        fields: UiQueryFieldJson[];
    };
};

export type UiQueryJson = {
    name: string;
    module: string;
    fields: UiQueryFieldJson[];
};

type WalkScope = {
    lists: UiListScope[];
    listJson: UiListJson[];
    ifs: UiIfJson[];
};

export function emitUiCatalogJson(model: UiModel, modules: MetacodeFile[]): string {
    return formatGeneratedJson(buildUiCatalog(model, modules));
}

export function buildUiCatalog(model: UiModel, modules: MetacodeFile[]): UiCatalogDocument {
    const queryKeys = new Set<string>();
    const catalogs = model.catalogs.map((catalog) => emitCatalog(catalog, modules, queryKeys));
    return {
        catalogs,
        queries: [...queryKeys]
            .map((key) => {
                const [moduleName, queryName] = key.split('\0');
                const found = findQuery(modules, [moduleName!], queryName!);
                return found ? emitQuery(found.module.name, found.query, modules) : undefined;
            })
            .filter((query): query is UiQueryJson => query !== undefined)
    };
}

function emitCatalog(
    catalog: UiCatalog,
    modules: MetacodeFile[],
    queryKeys: Set<string>
): UiCatalogJson {
    const lists: UiListJson[] = [];
    const controls: UiControlJson[] = [];
    walkNodes(
        catalog.nodes,
        { lists: [], listJson: [], ifs: [] },
        catalog,
        modules,
        queryKeys,
        lists,
        controls
    );
    return { id: catalog.id, lists, controls };
}

function walkNodes(
    nodes: UiNode[],
    scope: WalkScope,
    catalog: UiCatalog,
    modules: MetacodeFile[],
    queryKeys: Set<string>,
    lists: UiListJson[],
    controls: UiControlJson[]
): void {
    for (const node of nodes) {
        if (isUiLeafControl(node)) {
            controls.push(emitLeaf(node, scope, catalog, modules, queryKeys));
            continue;
        }
        if (isUiForm(node)) {
            const form = emitForm(node, scope, catalog, modules, queryKeys);
            controls.push(form);
            for (const field of form.fields ?? []) {
                controls.push(field);
            }
            continue;
        }
        if (isUiList(node)) {
            noteQuery(catalog, modules, node.query, queryKeys);
            const itemKey = listItemKey(node.nodes, node.name);
            const listJson: UiListJson = {
                name: node.name,
                query: node.query,
                field: node.field,
                ...(itemKey ? { itemKey, itemAttr: `data-item-${kebab(itemKey)}` } : {})
            };
            lists.push(listJson);
            walkNodes(
                node.nodes,
                {
                    lists: [
                        ...scope.lists,
                        { name: node.name, query: node.query, field: node.field }
                    ],
                    listJson: [...scope.listJson, listJson],
                    ifs: scope.ifs
                },
                catalog,
                modules,
                queryKeys,
                lists,
                controls
            );
            continue;
        }
        if (isUiIf(node)) {
            notePath(catalog, modules, node.left, scope.lists, queryKeys);
            if (node.right && isUiPath(node.right)) {
                notePath(catalog, modules, node.right, scope.lists, queryKeys);
            }
            walkNodes(
                node.nodes,
                { lists: scope.lists, listJson: scope.listJson, ifs: [...scope.ifs, emitIf(node)] },
                catalog,
                modules,
                queryKeys,
                lists,
                controls
            );
        }
    }
}

function emitForm(
    form: UiForm,
    scope: WalkScope,
    catalog: UiCatalog,
    modules: MetacodeFile[],
    queryKeys: Set<string>
): UiControlJson {
    const host: UiHost = { kind: 'form', form };
    return {
        id: form.name,
        name: form.name,
        kind: 'form',
        fields: form.fields.map((field) =>
            emitField(form, field, scope, catalog, modules, queryKeys)
        ),
        allowedEvents: [...allowedEvents('form')],
        display: [],
        events: form.events.map((event) =>
            emitEvent(event, host, scope, catalog, modules, queryKeys)
        ),
        locator: locatorFor(form.name, scope),
        ...scopeExtras(scope)
    };
}

function emitField(
    form: UiForm,
    field: UiFormField,
    scope: WalkScope,
    catalog: UiCatalog,
    modules: MetacodeFile[],
    queryKeys: Set<string>
): UiControlJson {
    const host: UiHost = { kind: 'field', form, field };
    const id = `${form.name}.${field.name}`;
    return {
        id,
        name: field.name,
        kind: field.kind,
        form: form.name,
        allowedEvents: [...allowedEvents(field.kind)],
        display: field.displays.map((display) =>
            emitDisplay(display, scope, catalog, modules, queryKeys)
        ),
        events: field.events.map((event) =>
            emitEvent(event, host, scope, catalog, modules, queryKeys)
        ),
        locator: locatorFor(id, scope),
        ...scopeExtras(scope)
    };
}

function emitLeaf(
    control: UiLeafControl,
    scope: WalkScope,
    catalog: UiCatalog,
    modules: MetacodeFile[],
    queryKeys: Set<string>
): UiControlJson {
    const host: UiHost = { kind: 'leaf', control };
    return {
        id: control.name,
        name: control.name,
        kind: control.kind,
        allowedEvents: [...allowedEvents(control.kind)],
        display: control.displays.map((display) =>
            emitDisplay(display, scope, catalog, modules, queryKeys)
        ),
        events: control.events.map((event) =>
            emitEvent(event, host, scope, catalog, modules, queryKeys)
        ),
        locator: locatorFor(control.name, scope),
        ...scopeExtras(scope)
    };
}

function emitDisplay(
    display: UiDisplay,
    scope: WalkScope,
    catalog: UiCatalog,
    modules: MetacodeFile[],
    queryKeys: Set<string>
): UiDisplayJson {
    notePath(catalog, modules, display.source, scope.lists, queryKeys);
    return { attr: display.attr, from: pathText(display.source) };
}

function emitEvent(
    event: UiEvent,
    host: UiHost,
    scope: WalkScope,
    catalog: UiCatalog,
    modules: MetacodeFile[],
    queryKeys: Set<string>
): UiEventJson {
    const bindings = (event.bindings?.bindings ?? []).map((binding) => {
        if (isUiPath(binding.source)) {
            notePath(catalog, modules, binding.source, scope.lists, queryKeys);
        }
        return {
            param: binding.param,
            from: emitSource(binding.source, scope.lists)
        };
    });
    return {
        event: event.event,
        command: {
            module: uiModuleName(event.module),
            name: event.command
        },
        bindings,
        agentParams: agentParams(event, host, scope, catalog, modules)
    };
}

function agentParams(
    event: UiEvent,
    host: UiHost,
    scope: WalkScope,
    catalog: UiCatalog,
    modules: MetacodeFile[]
): UiAgentParamJson[] {
    const params: UiAgentParamJson[] = [];
    for (const binding of event.bindings?.bindings ?? []) {
        const source = binding.source;
        if (isUiLiteral(source) || isQueryPath(source, scope.lists)) {
            continue;
        }
        const type = sourceType(source, host, modules, catalog.imports, scope.lists);
        if (isUiEventSource(source)) {
            params.push({
                name: binding.param,
                from: `event.${source.field}`,
                ...(type ? { type } : {})
            });
            continue;
        }
        if (isUiFormSource(source)) {
            const form = formOfHost(host);
            const fieldType = form ? formFieldType(form, source.field) : type;
            params.push({
                name: binding.param,
                from: `form.${source.field}`,
                ...(fieldType ? { type: fieldType } : {})
            });
            continue;
        }
        if (isUiControlSource(source)) {
            params.push({
                name: binding.param,
                from: `control.${source.field}`,
                ...(type ? { type } : {})
            });
            continue;
        }
        if (isUiPath(source)) {
            const list = [...scope.lists].reverse().find((entry) => entry.name === source.head);
            if (!list) {
                continue;
            }
            params.push({
                name: binding.param,
                from: pathText(source),
                ...(type ? { type } : {}),
                list: list.name,
                itemKey: pathLast(source)
            });
        }
    }
    return params;
}

function emitSource(source: UiSource, lists: UiListScope[]): UiBindingSourceJson {
    if (isUiEventSource(source)) {
        return { kind: 'event', field: source.field };
    }
    if (isUiFormSource(source)) {
        return { kind: 'form', field: source.field };
    }
    if (isUiControlSource(source)) {
        return { kind: 'control', field: source.field };
    }
    if (isUiLiteral(source)) {
        return { kind: 'literal', value: literalValue(source) };
    }
    if (isUiPath(source)) {
        const list = [...lists].reverse().find((entry) => entry.name === source.head);
        if (list) {
            return { kind: 'listItem', list: source.head, field: pathLast(source) };
        }
        return { kind: 'query', query: source.head, field: source.fields.join('.') };
    }
    return { kind: 'literal', value: '' };
}

function emitIf(node: UiIf): UiIfJson {
    const result: UiIfJson = { left: pathText(node.left) };
    if (node.op) {
        result.op = node.op;
    }
    if (node.right) {
        result.right = isUiPath(node.right) ? pathText(node.right) : literalValue(node.right);
    }
    return result;
}

function emitQuery(moduleName: string, query: Query, modules: MetacodeFile[]): UiQueryJson {
    return {
        name: query.name,
        module: moduleName,
        fields: query.returnType.fields.map((field) => emitQueryField(field, modules))
    };
}

function emitQueryField(field: Field, modules: MetacodeFile[]): UiQueryFieldJson {
    const json: UiQueryFieldJson = {
        name: field.name,
        type: fieldTypeLabel(field)
    };
    if (field.optional) {
        json.optional = true;
    }
    const nested = nestedFields(field, modules);
    if (nested.length > 0) {
        json.items = {
            ...(namedTypeName(field) ? { name: namedTypeName(field) } : {}),
            fields: nested.map((entry) => emitQueryField(entry, modules))
        };
    }
    return json;
}

function nestedFields(field: Field, modules: MetacodeFile[]): Field[] {
    if (field.type.arrays.length > 0) {
        return itemFields(modules, field);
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

function namedTypeName(field: Field): string | undefined {
    return isNamedType(field.type.primary)
        ? (field.type.primary.decl.ref?.name ?? field.type.primary.decl.$refText)
        : undefined;
}

function fieldTypeLabel(field: Field): string {
    const arrays = '[]'.repeat(field.type.arrays.length);
    const primary = field.type.primary;
    if (isPrimitive(primary)) {
        return `${primary.kind}${arrays}`;
    }
    if (isNamedType(primary)) {
        return `${primary.decl.ref?.name ?? primary.decl.$refText}${arrays}`;
    }
    return `object${arrays}`;
}

function listItemKey(nodes: UiNode[], listName: string): string | undefined {
    const fields: string[] = [];
    const take = (path: UiPath) => {
        const itemField = path.fields[0];
        if (path.head === listName && itemField && !fields.includes(itemField)) {
            fields.push(itemField);
        }
    };
    const walk = (entries: UiNode[]) => {
        for (const node of entries) {
            if (isUiLeafControl(node)) {
                for (const event of node.events) {
                    for (const binding of event.bindings?.bindings ?? []) {
                        if (isUiPath(binding.source)) {
                            take(binding.source);
                        }
                    }
                }
                continue;
            }
            if (isUiForm(node)) {
                for (const field of node.fields) {
                    for (const event of field.events) {
                        for (const binding of event.bindings?.bindings ?? []) {
                            if (isUiPath(binding.source)) {
                                take(binding.source);
                            }
                        }
                    }
                }
                for (const event of node.events) {
                    for (const binding of event.bindings?.bindings ?? []) {
                        if (isUiPath(binding.source)) {
                            take(binding.source);
                        }
                    }
                }
                continue;
            }
            if (isUiIf(node) || isUiList(node)) {
                walk(node.nodes);
            }
        }
    };
    walk(nodes);
    if (fields.length === 1) {
        return fields[0];
    }
    return fields.find((field) => field === 'id' || field.endsWith('Id')) ?? fields[0];
}

function notePath(
    catalog: UiCatalog,
    modules: MetacodeFile[],
    path: UiPath,
    lists: UiListScope[],
    queryKeys: Set<string>
): void {
    const list = [...lists].reverse().find((entry) => entry.name === path.head);
    if (list) {
        noteQuery(catalog, modules, list.query, queryKeys);
        return;
    }
    noteQuery(catalog, modules, path.head, queryKeys);
}

function noteQuery(
    catalog: UiCatalog,
    modules: MetacodeFile[],
    queryName: string,
    queryKeys: Set<string>
): void {
    const found = findQuery(modules, catalog.imports, queryName);
    if (found) {
        queryKeys.add(`${found.module.name}\0${found.query.name}`);
    }
}

function scopeExtras(scope: WalkScope): { list?: UiListJson; if?: UiIfJson[] } {
    const extras: { list?: UiListJson; if?: UiIfJson[] } = {};
    const list = scope.listJson[scope.listJson.length - 1];
    if (list) {
        extras.list = list;
    }
    if (scope.ifs.length > 0) {
        extras.if = scope.ifs;
    }
    return extras;
}

function locatorFor(dataUi: string, scope: WalkScope): UiLocatorJson {
    const list = scope.listJson[scope.listJson.length - 1];
    if (!list) {
        return { dataUi };
    }
    return {
        dataUi,
        listItem: list.name,
        ...(list.itemAttr ? { itemAttr: list.itemAttr } : {})
    };
}

function literalValue(literal: UiLiteral): string | number | boolean {
    if (literal.string !== undefined) {
        return unquoteApiString(literal.string);
    }
    if (literal.int !== undefined) {
        return Number(literal.int);
    }
    if (literal.bool !== undefined) {
        return literal.bool === 'true';
    }
    return '';
}

function isQueryPath(source: UiSource, lists: UiListScope[]): boolean {
    return isUiPath(source) && !lists.some((list) => list.name === source.head);
}

function formOfHost(host: UiHost): UiForm | undefined {
    if (host.kind === 'form') {
        return host.form;
    }
    if (host.kind === 'field') {
        return host.form;
    }
    return undefined;
}

function kebab(name: string): string {
    return name.replace(/[A-Z]/g, (ch) => `-${ch.toLowerCase()}`);
}
