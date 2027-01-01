import { type ValidationAcceptor, type ValidationChecks } from 'langium';
import {
    type MetacodeAstType,
    type UiDisplay,
    type UiEvent,
    type UiFile,
    type UiForm,
    type UiFormField,
    type UiIf,
    type UiLeafControl,
    type UiList,
    isUiControlSource,
    isUiEventSource,
    isUiForm,
    isUiFormField,
    isUiFormSource,
    isUiLeafControl,
    isUiLiteral,
    isUiPath,
    type UiSource,
    type UiStateQuery
} from './generated/ast.js';
import type { MetacodeUiServices } from './metacode-module.js';
import {
    allowedEvents,
    collectControls,
    fieldIsArray,
    findCommand,
    findQuery,
    formFieldType,
    formOf,
    hostKind,
    hostOfEvent,
    instanceParams,
    isTextLikeKind,
    listsOf,
    moduleHasQuery,
    pathKind,
    pathText,
    pathType,
    primitiveUiType,
    queryDeclaredInState,
    queryField,
    sourceType,
    uiModuleName
} from './ui-model.js';
import { loadUiSiblingFiles, loadUiSiblingModules } from './ui-workspace.js';

const FLAVOURS = new Set(['vanilla']);

export function registerUiValidationChecks(services: MetacodeUiServices): void {
    const registry = services.validation.ValidationRegistry;
    const validator = services.validation.UiValidator;
    const checks: ValidationChecks<MetacodeAstType> = {
        UiFile: validator.checkUiFile,
        UiStateQuery: validator.checkUiStateQuery,
        UiLeafControl: validator.checkUiLeafControl,
        UiForm: validator.checkUiForm,
        UiFormField: validator.checkUiFormField,
        UiList: validator.checkUiList,
        UiIf: validator.checkUiIf,
        UiDisplay: validator.checkUiDisplay,
        UiEvent: validator.checkUiEvent
    };
    registry.register(checks, validator);
}

export class UiValidator {
    constructor(private readonly services: MetacodeUiServices) {}

    checkUiFile = async (file: UiFile, accept: ValidationAcceptor): Promise<void> => {
        const modules = await loadUiSiblingModules(file, this.services.shared);
        const imported = new Set<string>();
        for (const entry of file.imports) {
            const moduleName = uiModuleName(entry.module);
            if (imported.has(moduleName)) {
                accept('error', `Duplicate import '${moduleName}'.`, {
                    node: entry,
                    property: 'module'
                });
            }
            imported.add(moduleName);
            if (!modules.has(moduleName) && !entry.module.ref) {
                accept('error', `Unknown module '${moduleName}'.`, {
                    node: entry,
                    property: 'module'
                });
            }
        }

        const flavour = file.flavour ?? 'vanilla';
        if (!FLAVOURS.has(flavour)) {
            accept('error', `Unsupported flavour '${flavour}'.`, {
                node: file,
                property: 'flavour'
            });
        }

        if (!file.state) {
            accept('error', 'UI file must declare a state block.', { node: file });
        }

        if (file.nodes.length === 0) {
            accept('error', 'UI file must declare at least one control.', { node: file });
        }

        const stateNames = new Set<string>();
        for (const entry of file.state?.queries ?? []) {
            if (stateNames.has(entry.name)) {
                accept('error', `Duplicate state query '${entry.name}'.`, {
                    node: entry,
                    property: 'name'
                });
            }
            stateNames.add(entry.name);
        }

        const siblingsForState = await loadUiSiblingFiles(file, this.services.shared);
        for (const sibling of siblingsForState) {
            if (sibling.file === file) {
                continue;
            }
            const otherQueries = new Set(
                (sibling.file.state?.queries ?? []).map((entry) => entry.name)
            );
            for (const entry of file.state?.queries ?? []) {
                if (otherQueries.has(entry.name)) {
                    accept(
                        'error',
                        `Duplicate state query '${entry.name}' in '${sibling.id}.ui'.`,
                        {
                            node: entry,
                            property: 'name'
                        }
                    );
                }
            }
        }

        const seen = new Map<string, UiForm | UiLeafControl>();
        for (const control of collectControls(file.nodes)) {
            const name = isUiForm(control) || isUiLeafControl(control) ? control.name : '';
            const previous = seen.get(name);
            if (previous) {
                accept('error', `Duplicate control '${name}'.`, {
                    node: control,
                    property: 'name'
                });
            } else if (isUiForm(control) || isUiLeafControl(control)) {
                seen.set(name, control);
            }
        }

        const siblings = siblingsForState;
        for (const sibling of siblings) {
            if (sibling.file === file) {
                continue;
            }
            const otherNames = new Set(
                collectControls(sibling.file.nodes).map((control) => control.name)
            );
            for (const control of collectControls(file.nodes)) {
                if (otherNames.has(control.name)) {
                    accept('error', `Duplicate control '${control.name}' in '${sibling.id}.ui'.`, {
                        node: control,
                        property: 'name'
                    });
                }
            }
        }
    };

    checkUiStateQuery = async (entry: UiStateQuery, accept: ValidationAcceptor): Promise<void> => {
        const file = uiFileOf(entry);
        const modules = [...(await loadUiSiblingModules(file, this.services.shared)).values()];
        const imported = file.imports.map((entryImport) => uiModuleName(entryImport.module));
        const found = findQuery(modules, imported, entry.name);
        if (!found) {
            accept('error', `Unknown query '${entry.name}'.`, {
                node: entry,
                property: 'name'
            });
            return;
        }
        if (!found.query.params.every((param) => param.optional)) {
            accept('error', `State query '${entry.name}' must not require parameters.`, {
                node: entry,
                property: 'name'
            });
        }
    };

    checkUiList = async (list: UiList, accept: ValidationAcceptor): Promise<void> => {
        const file = uiFileOf(list);
        const modules = [...(await loadUiSiblingModules(file, this.services.shared)).values()];
        const imported = file.imports.map((entry) => uiModuleName(entry.module));
        const found = findQuery(modules, imported, list.query);
        if (!found) {
            accept('error', `Unknown query '${list.query}'.`, {
                node: list,
                property: 'query'
            });
            return;
        }
        if (!queryDeclaredInState(file, list.query)) {
            accept('error', `Query '${list.query}' is not declared in state.`, {
                node: list,
                property: 'query'
            });
            return;
        }
        const field = queryField(found.query, list.field);
        if (!field) {
            accept('error', `Unknown query field '${list.query}.${list.field}'.`, {
                node: list,
                property: 'field'
            });
            return;
        }
        if (!fieldIsArray(field)) {
            accept('error', `List source '${list.query}.${list.field}' is not an array.`, {
                node: list,
                property: 'field'
            });
        }
        if (list.nodes.length === 0) {
            accept('error', `List '${list.name}' must declare at least one node.`, { node: list });
        }
    };

    checkUiIf = async (node: UiIf, accept: ValidationAcceptor): Promise<void> => {
        const file = uiFileOf(node);
        const modules = [...(await loadUiSiblingModules(file, this.services.shared)).values()];
        const imported = file.imports.map((entry) => uiModuleName(entry.module));
        const lists = listsOf(node);
        checkQueryPathInState(file, node.left, lists, accept, node, 'left');
        const leftKind = pathKind(node.left, modules, imported, lists);
        const leftType = leftKind === 'Object' ? undefined : leftKind;
        if (!leftKind) {
            accept('error', `Unknown or unsupported path '${pathText(node.left)}'.`, {
                node: node,
                property: 'left'
            });
        }
        if (node.op && node.right) {
            const rightType = isUiPath(node.right)
                ? pathType(node.right, modules, imported, lists)
                : isUiLiteral(node.right)
                  ? sourceType(
                        node.right,
                        { kind: 'form', form: { fields: [] } as never },
                        modules,
                        imported,
                        lists
                    )
                  : undefined;
            if (isUiPath(node.right)) {
                checkQueryPathInState(file, node.right, lists, accept, node, 'right');
            }
            if (isUiPath(node.right) && !rightType) {
                accept('error', `Unknown or unsupported path '${pathText(node.right)}'.`, {
                    node: node,
                    property: 'right'
                });
            }
            if (leftKind === 'Object') {
                accept('error', `Comparison expects a primitive path.`, {
                    node: node,
                    property: 'left'
                });
            }
            if (leftType && rightType && leftType !== rightType) {
                accept('error', `Comparison expects ${leftType}, got ${rightType}.`, {
                    node: node,
                    property: 'right'
                });
            }
        } else if (leftKind && leftKind !== 'Boolean' && leftKind !== 'Object') {
            accept('error', `Truthy if requires a Boolean or object path.`, {
                node: node,
                property: 'left'
            });
        }
        if (node.nodes.length === 0) {
            accept('error', 'if must declare at least one node.', { node });
        }
    };

    checkUiDisplay = async (display: UiDisplay, accept: ValidationAcceptor): Promise<void> => {
        const host = display.$container;
        const kind = isUiLeafControl(host) ? host.kind : isUiFormField(host) ? host.kind : '';
        if (display.attr === 'value' && !isTextLikeKind(kind)) {
            accept('error', `value is only valid on textField or datePicker.`, {
                node: display,
                property: 'attr'
            });
        }
        if (display.attr === 'checked' && kind !== 'checkbox') {
            accept('error', `checked is only valid on checkbox.`, {
                node: display,
                property: 'attr'
            });
        }
        if (display.attr === 'label' && kind !== 'custom' && kind !== 'button') {
            accept('error', `label is only valid on button or custom.`, {
                node: display,
                property: 'attr'
            });
        }
        const file = uiFileOf(display);
        const modules = [...(await loadUiSiblingModules(file, this.services.shared)).values()];
        const imported = file.imports.map((entry) => uiModuleName(entry.module));
        checkQueryPathInState(file, display.source, listsOf(display), accept, display, 'source');
        const actual = pathType(display.source, modules, imported, listsOf(display));
        const want = display.attr === 'checked' ? 'Boolean' : 'String';
        if (!actual) {
            accept('error', `Unknown or unsupported path '${pathText(display.source)}'.`, {
                node: display,
                property: 'source'
            });
            return;
        }
        if (actual !== want) {
            accept('error', `Display '${display.attr}' expects ${want}, got ${actual}.`, {
                node: display,
                property: 'source'
            });
        }
    };

    checkUiLeafControl = (control: UiLeafControl, accept: ValidationAcceptor): void => {
        const seen = new Set<string>();
        for (const param of control.params) {
            if (seen.has(param.name)) {
                accept('error', `Duplicate instance param '${param.name}'.`, {
                    node: param,
                    property: 'name'
                });
            }
            seen.add(param.name);
        }
        if (control.events.length === 0 && control.kind !== 'custom') {
            accept('error', `Control '${control.name}' must declare at least one event.`, {
                node: control
            });
        }
        checkDuplicateEvents(control.events, accept);
    };

    checkUiForm = (form: UiForm, accept: ValidationAcceptor): void => {
        const seenParams = new Set<string>();
        for (const param of form.params) {
            if (seenParams.has(param.name)) {
                accept('error', `Duplicate instance param '${param.name}'.`, {
                    node: param,
                    property: 'name'
                });
            }
            seenParams.add(param.name);
        }
        const seen = new Set<string>();
        for (const field of form.fields) {
            if (seen.has(field.name)) {
                accept('error', `Duplicate form field '${field.name}'.`, {
                    node: field,
                    property: 'name'
                });
            }
            seen.add(field.name);
        }
        if (form.fields.length === 0 && form.events.length === 0) {
            accept('error', `Form '${form.name}' must declare a field or event.`, { node: form });
        }
        checkDuplicateEvents(form.events, accept);
    };

    checkUiFormField = (field: UiFormField, accept: ValidationAcceptor): void => {
        checkDuplicateEvents(field.events, accept);
    };

    checkUiEvent = async (event: UiEvent, accept: ValidationAcceptor): Promise<void> => {
        const host = hostOfEvent(event);
        const kind = hostKind(host);
        if (!allowedEvents(kind).has(event.event)) {
            accept('error', `Event '${event.event}' is not valid on ${kind}.`, {
                node: event,
                property: 'event'
            });
        }

        const file = uiFileOf(event);
        const modules = await loadUiSiblingModules(file, this.services.shared);
        const importedList = file.imports.map((entry) => uiModuleName(entry.module));
        const imported = new Set(importedList);
        const moduleName = uiModuleName(event.module);
        if (!imported.has(moduleName)) {
            accept('error', `Module '${moduleName}' is not imported.`, {
                node: event,
                property: 'module'
            });
        }
        const module = event.module.ref ?? modules.get(moduleName);
        if (!module) {
            return;
        }
        const command = findCommand(module, event.command);
        if (!command) {
            if (moduleHasQuery(module, event.command)) {
                accept('error', `Cannot map query '${moduleName}.${event.command}'.`, {
                    node: event,
                    property: 'command'
                });
            } else {
                accept('error', `Unknown command '${moduleName}.${event.command}'.`, {
                    node: event,
                    property: 'command'
                });
            }
            return;
        }

        const bindings = event.bindings?.bindings ?? [];
        const bound = new Map<string, (typeof bindings)[number]>();
        for (const binding of bindings) {
            if (bound.has(binding.param)) {
                accept('error', `Duplicate binding '${binding.param}'.`, {
                    node: binding,
                    property: 'param'
                });
            }
            bound.set(binding.param, binding);
            checkSource(binding.source, host, event, accept, modules, importedList, listsOf(event));
            const expected = command.params.find((field) => field.name === binding.param);
            if (!expected) {
                accept(
                    'error',
                    `Param '${binding.param}' is not an input of ${moduleName}.${event.command}.`,
                    { node: binding, property: 'param' }
                );
                continue;
            }
            const commandType = primitiveUiType(expected);
            if (!commandType) {
                accept(
                    'error',
                    `Param '${binding.param}' of ${moduleName}.${event.command} has an unsupported type.`,
                    { node: binding, property: 'param' }
                );
                continue;
            }
            const actual = sourceType(
                binding.source,
                host,
                [...modules.values()],
                importedList,
                listsOf(event)
            );
            if (actual && actual !== commandType) {
                accept(
                    'error',
                    `Binding '${binding.param}' expects ${commandType}, got ${actual}.`,
                    { node: binding, property: 'source' }
                );
            }
        }

        for (const field of command.params) {
            if (!primitiveUiType(field) && !field.optional) {
                accept(
                    'error',
                    `Param '${field.name}' of ${moduleName}.${event.command} has an unsupported type.`,
                    { node: event, property: 'command' }
                );
            }
            if (!bound.has(field.name) && !field.optional) {
                accept(
                    'error',
                    `Missing binding '${field.name}' for ${moduleName}.${event.command}.`,
                    { node: event }
                );
            }
        }
    };
}

function checkDuplicateEvents(events: UiEvent[], accept: ValidationAcceptor): void {
    const seen = new Set<string>();
    for (const event of events) {
        if (seen.has(event.event)) {
            accept('error', `Duplicate event '${event.event}'.`, {
                node: event,
                property: 'event'
            });
        }
        seen.add(event.event);
    }
}

function checkSource(
    source: UiSource,
    host: ReturnType<typeof hostOfEvent>,
    event: UiEvent,
    accept: ValidationAcceptor,
    modules: Map<string, import('./generated/ast.js').MetacodeFile>,
    imported: string[],
    lists: ReturnType<typeof listsOf>
): void {
    if (isUiEventSource(source)) {
        if (source.field === 'keyCode' && event.event !== 'keydown') {
            accept('error', `event.keyCode is only valid on keydown.`, {
                node: source,
                property: 'field'
            });
        }
        if (source.field === 'checked' && hostKind(host) !== 'checkbox') {
            accept('error', `event.checked is only valid on checkbox.`, {
                node: source,
                property: 'field'
            });
        }
        if (
            source.field === 'value' &&
            !isTextLikeKind(hostKind(host)) &&
            hostKind(host) !== 'custom'
        ) {
            accept('error', `event.value is only valid on textField, datePicker, or custom.`, {
                node: source,
                property: 'field'
            });
        }
        return;
    }
    if (isUiFormSource(source)) {
        const form = formOf(host);
        if (!form) {
            accept('error', `form.${source.field} is only valid inside a form.`, {
                node: source
            });
            return;
        }
        if (!form.fields.some((field) => field.name === source.field)) {
            accept('error', `Unknown form field '${source.field}'.`, {
                node: source,
                property: 'field'
            });
            return;
        }
        if (!formFieldType(form, source.field)) {
            accept('error', `Form field '${source.field}' has no value.`, {
                node: source,
                property: 'field'
            });
        }
        return;
    }
    if (isUiControlSource(source)) {
        if (!instanceParams(host).some((param) => param.name === source.field)) {
            accept('error', `Unknown control param '${source.field}'.`, {
                node: source,
                property: 'field'
            });
        }
        return;
    }
    if (isUiPath(source)) {
        const file = uiFileOf(source);
        if (
            !lists.some((list) => list.name === source.head) &&
            !queryDeclaredInState(file, source.head)
        ) {
            accept('error', `Query '${source.head}' is not declared in state.`, {
                node: source
            });
        }
        if (!pathType(source, [...modules.values()], imported, lists)) {
            accept('error', `Unknown or unsupported path '${pathText(source)}'.`, {
                node: source
            });
        }
        return;
    }
    if (isUiLiteral(source)) {
        return;
    }
}

function checkQueryPathInState(
    file: UiFile,
    path: import('./generated/ast.js').UiPath,
    lists: ReturnType<typeof listsOf>,
    accept: ValidationAcceptor,
    node: import('./generated/ast.js').UiIf | import('./generated/ast.js').UiDisplay,
    property: string
): void {
    if (lists.some((list) => list.name === path.head)) {
        return;
    }
    if (!queryDeclaredInState(file, path.head)) {
        accept('error', `Query '${path.head}' is not declared in state.`, {
            node,
            property
        });
    }
}

function uiFileOf(node: { $container?: unknown }): UiFile {
    let current: { $container?: unknown } | undefined = node;
    while (current) {
        if ((current as UiFile).$type === 'UiFile') {
            return current as UiFile;
        }
        current = current.$container as { $container?: unknown } | undefined;
    }
    throw new Error('UI node is not contained in a UI file.');
}
