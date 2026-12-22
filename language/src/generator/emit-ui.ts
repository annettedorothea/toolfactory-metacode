import path from 'node:path';
import {
    type Field,
    type UiEvent,
    type UiForm,
    type UiFormField,
    type UiLeafControl,
    type UiLiteral,
    type UiSource,
    type WidgetKind,
    isUiControlSource,
    isUiEventSource,
    isUiForm,
    isUiFormSource,
    isUiIf,
    isUiLeafControl,
    isUiList,
    isUiLiteral,
    isUiPath,
    type UiNode,
    type UiPath
} from '../generated/ast.js';
import {
    allEvents,
    findCommand,
    findQuery,
    hostUiId,
    itemFields,
    queryField,
    isTextLikeKind,
    literalJs,
    primitiveUiType,
    resolveUiModel,
    uiModuleName,
    type UiHost,
    type UiModel
} from '../ui-model.js';
import { indexModules } from '../api-model.js';
import { pascal } from './ts-type.js';
import type { MetacodeFile } from '../generated/ast.js';

export const UI_WIDGET_KINDS = ['textField', 'datePicker', 'checkbox', 'button', 'custom'] as const;

export type UiEmitter = {
    emitControls: (model: UiModel, controlsPath: string) => string;
    emitBind: (model: UiModel, modules: MetacodeFile[], bindPath: string) => string;
    emitPreview: (
        model: UiModel,
        previewPath: string,
        options?: { controlsPath?: string; bindPath?: string }
    ) => string;
    emitView: (model: UiModel, modules: MetacodeFile[], viewPath: string) => string;
    emitWidgetDefault: (kind: WidgetKind) => string;
    emitFormSlots: (form: UiForm, slotsPath: string) => string;
    emitFormLayout: (form: UiForm, layoutPath: string, slotsPath: string) => string;
};

export function emitterFor(flavour: string): UiEmitter {
    if (flavour !== 'vanilla') {
        throw new Error(`Unsupported UI flavour '${flavour}'.`);
    }
    return {
        emitControls,
        emitBind,
        emitPreview,
        emitView,
        emitWidgetDefault,
        emitFormSlots,
        emitFormLayout
    };
}

export function emitControls(model: UiModel, controlsPath: string): string {
    const widgetKinds = usedWidgetKinds(model);
    const widgetImports =
        widgetKinds.length > 0
            ? `import { ${widgetKinds.join(', ')} } from '${relativeJs(
                  controlsPath,
                  path.join('src', 'ui', 'widgets', 'index.ts')
              )}';\n`
            : '';
    const formImports = model.controls
        .filter(isUiForm)
        .map((form) => {
            const layoutRel = relativeJs(
                controlsPath,
                path.join('src', 'ui', 'forms', `${form.name}.ts`)
            );
            return `import { render${pascal(form.name)} } from '${layoutRel}';`;
        })
        .join('\n');
    const factories = model.controls.map((control) => emitFactory(control)).join('\n\n');
    return `${widgetImports}${formImports ? `${formImports}\n` : ''}
${factories}
`;
}

export function emitBind(model: UiModel, modules: MetacodeFile[], bindPath: string): string {
    const imports = moduleApiImports(model.imports, bindPath);
    const typeFields = model.imports.map((name) => `    ${name}: ${pascal(name)}Api;`).join('\n');
    const dualClick = dualClickIds(model);
    const handlers = allEvents(model.file)
        .map(({ event, host, lists }) => emitHandler(event, host, modules, lists, dualClick))
        .join('\n');
    const kinds = [...new Set(allEvents(model.file).map(({ event }) => event.event))];
    const listeners = kinds
        .map(
            (kind) => `    root.addEventListener(${JSON.stringify(kind)}, (event) => {
        dispatch(event, modules);
    });`
        )
        .join('\n');
    const helpers = runtimeHelpers(model);

    return `${imports}

${helpers}

export type UiModules = {
${typeFields}
};

export function bindUi(root: HTMLElement, modules: UiModules): void {
${listeners}
}

function dispatch(event: Event, modules: UiModules): void {
    const target = event.target;
    if (!(target instanceof Element)) {
        return;
    }
    const el = target.closest('[data-ui]') as HTMLElement | null;
    if (!el) {
        return;
    }
    const id = el.getAttribute('data-ui');
    if (!id) {
        return;
    }
${handlers}
}
`;
}

export function emitPreview(
    model: UiModel,
    previewPath: string,
    options: { controlsPath?: string; bindPath?: string } = {}
): string {
    const queryLoads = model.queries
        .map(
            (query) =>
                `        ${JSON.stringify(`${query.module}.${query.name}`)}: await modules.${query.module}.${query.name}({})`
        )
        .join(',\n');
    const viewMap = model.queries
        .map(
            (query) =>
                `        ${query.name}: (raw[${JSON.stringify(`${query.module}.${query.name}`)}] as Record<string, unknown>) ?? {}`
        )
        .join(',\n');
    const viewImport = `import { renderUiView, type UiViews } from '${relativeJs(
        previewPath,
        path.join('src', 'ui', 'generated', 'view.ts')
    )}';\n`;
    const modulesImport = options.bindPath
        ? `import type { UiModules } from '${relativeJs(previewPath, options.bindPath)}';\n`
        : `${moduleApiImports(model.imports, previewPath)}\n\nexport type UiModules = {\n${model.imports
              .map((name) => `    ${name}: ${pascal(name)}Api;`)
              .join('\n')}\n};\n`;

    return `${viewImport}${modulesImport}
export function previewMarkup(): string {
    return \`<div class="ui-preview">
  <section class="ui-preview-view" id="ui-preview-view"></section>
  <pre class="ui-preview-queries" id="ui-preview-queries"></pre>
</div>\`;
}

export function previewViews(raw: Record<string, unknown>): UiViews {
    return {
${viewMap}
    };
}

export function renderPreviewView(raw: Record<string, unknown>): string {
    return renderUiView(previewViews(raw));
}

export async function readPreviewQueries(modules: UiModules): Promise<Record<string, unknown>> {
    return {
${queryLoads}
    };
}
`;
}

export function emitWidgetDefault(kind: WidgetKind): string {
    switch (kind) {
        case 'textField':
            return `import { openTag } from './attrs.js';

export type TextFieldAttrs = {
    'data-ui': string;
    value?: string;
    class?: string;
    id?: string;
    placeholder?: string;
    autofocus?: boolean;
    list?: string;
    'aria-label'?: string;
    [key: string]: string | boolean | undefined;
};

export function textField(attrs: TextFieldAttrs): string {
    return \`\${openTag('input', { ...attrs, 'data-widget': 'textField' })} />\`;
}
`;
        case 'datePicker':
            return `import { openTag } from './attrs.js';

export type DatePickerAttrs = {
    'data-ui': string;
    value?: string;
    class?: string;
    id?: string;
    'aria-label'?: string;
    [key: string]: string | boolean | undefined;
};

export function datePicker(attrs: DatePickerAttrs): string {
    return \`\${openTag('input', { type: 'date', ...attrs, 'data-widget': 'datePicker' })} />\`;
}
`;
        case 'checkbox':
            return `import { openTag } from './attrs.js';

export type CheckboxAttrs = {
    'data-ui': string;
    checked?: boolean;
    class?: string;
    id?: string;
    'aria-label'?: string;
    [key: string]: string | boolean | undefined;
};

export function checkbox(attrs: CheckboxAttrs): string {
    return \`\${openTag('input', { type: 'checkbox', ...attrs, 'data-widget': 'checkbox' })} />\`;
}
`;
        case 'custom':
            return `import { escapeAttr, openTag } from './attrs.js';

export type CustomAttrs = {
    'data-ui': string;
    class?: string;
    id?: string;
    item?: Record<string, unknown>;
    [key: string]: unknown;
};

export function custom(attrs: CustomAttrs): string {
    const { item, label, ...rest } = attrs;
    const text = label != null ? String(label) : item ? String((item as { description?: string; name?: string }).description ?? (item as { name?: string }).name ?? '') : '';
    return \`\${openTag('div', { ...(rest as Record<string, string | boolean | undefined>), 'data-widget': 'custom' })}>\${escapeAttr(text)}</div>\`;
}
`;
        case 'button':
            return `import { escapeAttr, openTag } from './attrs.js';

export type ButtonAttrs = {
    'data-ui': string;
    label?: string;
    class?: string;
    id?: string;
    type?: 'button' | 'submit';
    'aria-label'?: string;
    [key: string]: string | boolean | undefined;
};

export function button(attrs: ButtonAttrs): string {
    const { label = '', type = 'button', ...rest } = attrs;
    return \`\${openTag('button', { type, ...rest, 'data-widget': 'button' })}>\${escapeAttr(String(label))}</button>\`;
}
`;
        default: {
            const _exhaustive: never = kind;
            return _exhaustive;
        }
    }
}

export function emitWidgetAttrsHelper(): string {
    return `export function escapeAttr(value: string): string {
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
}

export function openTag(
    tag: string,
    attrs: Record<string, string | boolean | undefined>
): string {
    const parts = [\`<\${tag}\`];
    for (const [key, value] of Object.entries(attrs)) {
        if (value === undefined || value === false) {
            continue;
        }
        if (value === true) {
            parts.push(\` \${key}\`);
            continue;
        }
        parts.push(\` \${key}="\${escapeAttr(value)}"\`);
    }
    return parts.join('');
}
`;
}

export function emitWidgetIndex(kinds: readonly WidgetKind[]): string {
    return `${kinds.map((kind) => `export { ${kind} } from './${kind}.js';`).join('\n')}
`;
}

export function emitUikitCss(): string {
    return `:where([data-widget='button']) {
    font: inherit;
    font-size: 0.95rem;
    line-height: 1.2;
    padding: 0.35rem 0.7rem;
    border: 1px solid #c8c8c8;
    border-radius: 6px;
    background: #f6f6f6;
    color: #222;
    cursor: pointer;
}

:where([data-widget='button']):hover {
    background: #ececec;
}

:where([data-widget='textField']),
:where([data-widget='datePicker']) {
    font: inherit;
    font-size: 0.95rem;
    padding: 0.35rem 0.5rem;
    border: 1px solid #c8c8c8;
    border-radius: 6px;
    background: #fff;
    color: #222;
}

:where([data-widget='textField']):focus,
:where([data-widget='datePicker']):focus {
    outline: 2px solid #8aa;
    outline-offset: 1px;
}

:where([data-widget='checkbox']) {
    width: 1rem;
    height: 1rem;
    margin: 0;
    accent-color: #444;
}

:where([data-widget='custom']) {
    font: inherit;
    color: #222;
}
`;
}

export function emitFormSlots(form: UiForm, slotsPath: string): string {
    const kinds = [...new Set(form.fields.map((field) => field.kind))];
    const imports =
        kinds.length > 0
            ? `import { ${kinds.join(', ')} } from '${relativeJs(
                  slotsPath,
                  path.join('src', 'ui', 'widgets', 'index.ts')
              )}';\n`
            : '';
    const slots = form.fields.map((field) => emitFieldSlot(form, field)).join('\n\n');
    const submit = form.events.some((event) => event.event === 'submit')
        ? `

${escapeHelper()}

export function submitSlot(attrs: { label?: string; class?: string } = {}): string {
    const label = escapeAttr(attrs.label ?? ${JSON.stringify(form.name)});
    const cls = attrs.class ? \` class="\${escapeAttr(attrs.class)}"\` : '';
    return \`<button type="submit" data-widget="button"\${cls}>\${label}</button>\`;
}`
        : '';
    return `${imports}
${slots}${submit}
`;
}

export function emitFormLayout(form: UiForm, layoutPath: string, slotsPath: string): string {
    const parts = [
        ...form.params.map((param) => `${param.name}: ${tsOf(param.type)}`),
        ...form.fields
            .filter((field) => isTextLikeKind(field.kind) || field.kind === 'checkbox')
            .map((field) =>
                field.kind === 'checkbox' ? `${field.name}?: boolean` : `${field.name}?: string`
            )
    ];
    const required = form.params.length > 0;
    const argsType = parts.length > 0 ? `{ ${parts.join('; ')} }` : 'Record<string, never>';
    const argsParam = required ? `args: ${argsType}` : `args: ${argsType} = {}`;
    const slotsImport = `import * as slots from '${relativeJs(layoutPath, slotsPath)}';`;
    const paramAttrs = form.params
        .map(
            (param) =>
                ` data-param-${kebab(param.name)}="\${escapeAttr(String(args.${param.name}))}"`
        )
        .join('');
    const fieldCalls = form.fields
        .map((field) => {
            if (isTextLikeKind(field.kind)) {
                return `      \${slots.${field.name}Slot({ value: args.${field.name} })}`;
            }
            if (field.kind === 'checkbox') {
                return `      \${slots.${field.name}Slot({ checked: args.${field.name} })}`;
            }
            return `      \${slots.${field.name}Slot({})}`;
        })
        .join('\n');
    const submit = form.events.some((event) => event.event === 'submit')
        ? `\n      \${slots.submitSlot({})}`
        : '';
    return `${slotsImport}

${escapeHelper()}

export function render${pascal(form.name)}(${argsParam}): string {
    return \`<form data-ui="${form.name}"${paramAttrs}>
${fieldCalls}${submit}
    </form>\`;
}
`;
}

function emitFieldSlot(form: UiForm, field: UiFormField): string {
    const id = `${form.name}.${field.name}`;
    if (field.kind === 'textField') {
        return `export function ${field.name}Slot(attrs: {
    value?: string;
    class?: string;
    id?: string;
    placeholder?: string;
    autofocus?: boolean;
    list?: string;
    'aria-label'?: string;
} = {}): string {
    return textField({ 'data-ui': ${JSON.stringify(id)}, ...attrs });
}`;
    }
    if (field.kind === 'datePicker') {
        return `export function ${field.name}Slot(attrs: {
    value?: string;
    class?: string;
    id?: string;
    'aria-label'?: string;
} = {}): string {
    return datePicker({ 'data-ui': ${JSON.stringify(id)}, ...attrs });
}`;
    }
    if (field.kind === 'checkbox') {
        return `export function ${field.name}Slot(attrs: {
    checked?: boolean;
    class?: string;
    id?: string;
    'aria-label'?: string;
} = {}): string {
    return checkbox({ 'data-ui': ${JSON.stringify(id)}, ...attrs });
}`;
    }
    return `export function ${field.name}Slot(attrs: {
    label?: string;
    class?: string;
    id?: string;
    type?: 'button' | 'submit';
    'aria-label'?: string;
} = {}): string {
    return button({ 'data-ui': ${JSON.stringify(id)}, label: attrs.label ?? ${JSON.stringify(field.name)}, ...attrs });
}`;
}

function emitFactory(control: UiForm | UiLeafControl): string {
    if (isUiLeafControl(control)) {
        return emitLeafFactory(control);
    }
    if (isUiForm(control)) {
        return emitFormFactory(control);
    }
    return '';
}

function emitLeafFactory(control: UiLeafControl): string {
    const fn = factoryName(control.name);
    const extra = [
        ...control.params.map((param) => `${param.name}?: ${tsOf(param.type)}`),
        'value?: string',
        'checked?: boolean',
        'item?: Record<string, unknown>',
        'class?: string',
        'label?: string'
    ];
    const argsParam = `args: { ${extra.join('; ')} } = {}`;
    const paramAttrs = control.params
        .map(
            (param) =>
                `        'data-param-${kebab(param.name)}': args.${param.name} != null ? String(args.${param.name}) : undefined,`
        )
        .join('\n');
    const call = widgetCall(control.kind, control.name, paramAttrs);
    return `export function ${fn}(${argsParam}): string {
    return ${call};
}`;
}

function widgetCall(kind: WidgetKind, name: string, paramAttrs: string): string {
    const dataUi = JSON.stringify(name);
    if (kind === 'checkbox') {
        return `checkbox({
        'data-ui': ${dataUi},
        checked: args.checked,
        class: args.class,
${paramAttrs}
    })`;
    }
    if (kind === 'textField') {
        return `textField({
        'data-ui': ${dataUi},
        value: args.value,
        class: args.class,
${paramAttrs}
    })`;
    }
    if (kind === 'datePicker') {
        return `datePicker({
        'data-ui': ${dataUi},
        value: args.value,
        class: args.class,
${paramAttrs}
    })`;
    }
    if (kind === 'custom') {
        return `custom({
        'data-ui': ${dataUi},
        item: args.item,
        class: args.class,
        label: args.label,
${paramAttrs}
    })`;
    }
    return `button({
        'data-ui': ${dataUi},
        label: args.label ?? ${JSON.stringify(name)},
        class: args.class,
${paramAttrs}
    })`;
}

function emitFormFactory(form: UiForm): string {
    const fn = factoryName(form.name);
    return `export function ${fn}(args: Record<string, unknown> = {}): string {
    return render${pascal(form.name)}(args as never);
}`;
}

function dualClickIds(model: UiModel): Set<string> {
    const eventsById = new Map<string, Set<string>>();
    for (const { event, host } of allEvents(model.file)) {
        const id = hostUiId(host);
        const kinds = eventsById.get(id) ?? new Set<string>();
        kinds.add(event.event);
        eventsById.set(id, kinds);
    }
    return new Set(
        [...eventsById.entries()]
            .filter(([, kinds]) => kinds.has('click') && kinds.has('dblclick'))
            .map(([id]) => id)
    );
}

function emitHandler(
    event: UiEvent,
    host: UiHost,
    modules: MetacodeFile[],
    lists: import('../ui-model.js').UiListScope[],
    dualClick: Set<string>
): string {
    const id = hostUiId(host);
    const moduleName = uiModuleName(event.module);
    const module = indexModules(modules).get(moduleName);
    const command = module ? findCommand(module, event.command) : undefined;
    const bindings = event.bindings?.bindings ?? [];
    const args =
        command && command.params.length > 0
            ? `{ ${command.params
                  .map((field) => {
                      const binding = bindings.find((entry) => entry.param === field.name);
                      const expr = binding
                          ? sourceExpr(binding.source, host, field, lists)
                          : defaultForField(field);
                      return `${field.name}: ${expr}`;
                  })
                  .join(', ')} }`
            : '{}';
    const prevent = event.event === 'submit' ? '        event.preventDefault();\n' : '';
    const invoke = `void modules.${moduleName}.${event.command}(${args}).catch((error) => {
            console.error(${JSON.stringify(`${moduleName}.${event.command} failed`)}, error);
        });`;
    const body =
        event.event === 'click' && dualClick.has(id)
            ? `        scheduleClick(() => {
            ${invoke}
        });`
            : `        ${invoke}`;
    return `    if (id === ${JSON.stringify(id)} && event.type === ${JSON.stringify(event.event)}) {
${prevent}${body}
        return;
    }`;
}

function sourceExpr(
    source: UiSource,
    host: UiHost,
    field: Field,
    lists: import('../ui-model.js').UiListScope[]
): string {
    const want = primitiveUiType(field) ?? 'String';
    if (isUiEventSource(source)) {
        if (source.field === 'keyCode') {
            return 'keyCodeOf(event as KeyboardEvent)';
        }
        if (source.field === 'checked') {
            return '(event.target as HTMLInputElement).checked';
        }
        return coerce('(event.target as HTMLInputElement).value', want);
    }
    if (isUiFormSource(source)) {
        const form =
            host.kind === 'form' ? host.form : host.kind === 'field' ? host.form : undefined;
        const formName = form?.name ?? '';
        const formField = form?.fields.find((entry) => entry.name === source.field);
        if (formField?.kind === 'checkbox') {
            return `formChecked(el, ${JSON.stringify(`${formName}.${source.field}`)})`;
        }
        return coerce(`formValue(el, ${JSON.stringify(`${formName}.${source.field}`)})`, want);
    }
    if (isUiControlSource(source)) {
        return coerce(`paramOf(el, ${JSON.stringify(source.field)})`, want);
    }
    if (isUiPath(source)) {
        const list = [...lists].reverse().find((entry) => entry.name === source.head);
        if (list) {
            return coerce(
                `itemField(el, ${JSON.stringify(source.head)}, ${JSON.stringify(source.field)})`,
                want
            );
        }
        return coerce(
            `queryField(el, ${JSON.stringify(source.head)}, ${JSON.stringify(source.field)})`,
            want
        );
    }
    if (isUiLiteral(source)) {
        return literalJs(source as UiLiteral);
    }
    return 'undefined';
}

function coerce(expr: string, want: string): string {
    if (want === 'Integer') {
        return `Number(${expr})`;
    }
    if (want === 'Boolean') {
        return `${expr} === 'true'`;
    }
    return expr;
}

function defaultForField(field: Field): string {
    const kind = primitiveUiType(field);
    if (kind === 'Integer') {
        return '0';
    }
    if (kind === 'Boolean') {
        return 'false';
    }
    return "''";
}

function tsOf(type: string): string {
    if (type === 'Integer') {
        return 'number';
    }
    if (type === 'Boolean') {
        return 'boolean';
    }
    return 'string';
}

function factoryName(name: string): string {
    return `html${pascal(name)}`;
}

function factoryImports(controls: Array<UiForm | UiLeafControl>): string {
    return controls.map((control) => factoryName(control.name)).join(', ');
}

function usedWidgetKinds(model: UiModel): WidgetKind[] {
    const kinds = new Set<WidgetKind>();
    for (const control of model.controls) {
        if (isUiLeafControl(control)) {
            kinds.add(control.kind);
        }
    }
    return UI_WIDGET_KINDS.filter((kind) => kinds.has(kind));
}

function kebab(name: string): string {
    return name.replace(/[A-Z]/g, (ch) => `-${ch.toLowerCase()}`);
}

function escapeHelper(): string {
    return `function escapeAttr(value: string): string {
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
}`;
}

function runtimeHelpers(model: UiModel): string {
    const sources = allEvents(model.file).flatMap(({ event }) => event.bindings?.bindings ?? []);
    const needClickDelay = dualClickIds(model).size > 0;
    const needKeys = sources.some(
        (binding) => isUiEventSource(binding.source) && binding.source.field === 'keyCode'
    );
    const needParams = sources.some((binding) => isUiControlSource(binding.source));
    const pathBindings = allEvents(model.file).flatMap(({ event, lists }) =>
        (event.bindings?.bindings ?? [])
            .filter((binding) => isUiPath(binding.source))
            .map((binding) => ({ source: binding.source, lists }))
    );
    const needItem = pathBindings.some(
        ({ source, lists }) => isUiPath(source) && lists.some((list) => list.name === source.head)
    );
    const needQuery = pathBindings.some(
        ({ source, lists }) => isUiPath(source) && !lists.some((list) => list.name === source.head)
    );
    const formSources = sources.filter((binding) => isUiFormSource(binding.source));
    const needFormValue = formSources.some((binding) => {
        const source = binding.source;
        if (!isUiFormSource(source)) {
            return false;
        }
        return allEvents(model.file).some(({ host }) => {
            const form =
                host.kind === 'form' ? host.form : host.kind === 'field' ? host.form : undefined;
            const field = form?.fields.find((entry) => entry.name === source.field);
            return field?.kind !== 'checkbox';
        });
    });
    const needFormChecked = formSources.some((binding) => {
        const source = binding.source;
        if (!isUiFormSource(source)) {
            return false;
        }
        return allEvents(model.file).some(({ host }) => {
            const form =
                host.kind === 'form' ? host.form : host.kind === 'field' ? host.form : undefined;
            return form?.fields.find((entry) => entry.name === source.field)?.kind === 'checkbox';
        });
    });
    const parts: string[] = [];
    if (needClickDelay) {
        parts.push(`let pendingClick: ReturnType<typeof setTimeout> | undefined;

function scheduleClick(run: () => void): void {
    if (pendingClick !== undefined) {
        clearTimeout(pendingClick);
    }
    pendingClick = setTimeout(() => {
        pendingClick = undefined;
        run();
    }, 250);
}`);
    }
    if (needKeys) {
        parts.push(`function keyCodeOf(event: KeyboardEvent): number {
    if (event.key === 'Enter') return 13;
    if (event.key === 'Escape') return 27;
    return event.keyCode;
}`);
    }
    if (needParams) {
        parts.push(`function paramAttr(name: string): string {
    return \`data-param-\${name.replace(/[A-Z]/g, (ch) => \`-\${ch.toLowerCase()}\`)}\`;
}

function paramOf(el: HTMLElement, name: string): string {
    const host = (el.closest('[data-ui]') as HTMLElement | null) ?? el;
    const named = host.getAttribute(paramAttr(name));
    if (named !== null) {
        return named;
    }
    const form = host.closest('form');
    return form?.getAttribute(paramAttr(name)) ?? '';
}`);
    }
    if (needItem) {
        parts.push(`function itemField(el: HTMLElement, list: string, field: string): string {
    const row = el.closest(\`[data-list-item="\${list}"]\`);
    return row?.getAttribute(\`data-item-\${field.replace(/[A-Z]/g, (ch) => \`-\${ch.toLowerCase()}\`)}\`) ?? '';
}`);
    }
    if (needQuery) {
        parts.push(`function queryField(el: HTMLElement, query: string, field: string): string {
    const root = el.closest('[data-ui-view]') ?? el.ownerDocument?.body;
    return root?.getAttribute(\`data-query-\${query}-\${field}\`) ?? '';
}`);
    }
    if (needFormValue || needFormChecked) {
        const fns = [
            `function formRoot(el: HTMLElement): HTMLFormElement | null {
    return el.closest('form');
}`
        ];
        if (needFormValue) {
            fns.push(`function formValue(el: HTMLElement, fieldId: string): string {
    const form = formRoot(el);
    const field = form?.querySelector<HTMLInputElement>(\`[data-ui="\${fieldId}"]\`);
    return field?.value ?? '';
}`);
        }
        if (needFormChecked) {
            fns.push(`function formChecked(el: HTMLElement, fieldId: string): boolean {
    const form = formRoot(el);
    const field = form?.querySelector<HTMLInputElement>(\`[data-ui="\${fieldId}"]\`);
    return Boolean(field?.checked);
}`);
        }
        parts.push(fns.join('\n\n'));
    }
    return parts.length > 0 ? `${parts.join('\n\n')}\n` : '';
}

function moduleApiImports(imports: string[], fromFile: string): string {
    return imports
        .map((name) => {
            const target = path.join('src', 'generated', name, `${name}Api.ts`);
            return `import type { ${pascal(name)}Api } from '${relativeJs(fromFile, target)}';`;
        })
        .join('\n');
}

function relativeJs(fromFile: string, toFile: string): string {
    let rel = path.relative(path.dirname(fromFile), toFile).replace(/\\/g, '/');
    if (!rel.startsWith('.')) {
        rel = `./${rel}`;
    }
    return rel.replace(/\.ts$/, '.js');
}

export function emitView(model: UiModel, modules: MetacodeFile[], viewPath: string): string {
    const controlsImport = `import { ${factoryImports(model.controls)} } from '${relativeJs(
        viewPath,
        path.join('src', 'ui', 'generated', 'controls.ts')
    )}';`;
    const queryLoads = model.queries
        .map((query) => `    ${query.name}: Record<string, unknown>;`)
        .join('\n');
    const body = emitNodes(model.nodes, model, modules, []);
    const queryAttrs = model.queries
        .flatMap((query) => {
            const found = findQuery(modules, model.imports, query.name);
            if (!found) {
                return [];
            }
            return found.query.returnType.fields
                .filter((field) => primitiveUiType(field))
                .map(
                    (field) =>
                        ` data-query-${query.name}-${field.name}="\${escapeAttr(String(views.${query.name}.${field.name} ?? ''))}"`
                );
        })
        .join('');
    return `${controlsImport}

${escapeHelper()}

export type UiViews = {
${queryLoads}
};

export function renderUiView(views: UiViews): string {
    return \`<div data-ui-view${queryAttrs}>
${body}
    </div>\`;
}
`;
}

function emitNodes(
    nodes: UiNode[],
    model: UiModel,
    modules: MetacodeFile[],
    lists: import('../ui-model.js').UiListScope[]
): string {
    return nodes.map((node) => emitNode(node, model, modules, lists)).join('\n');
}

function emitNode(
    node: UiNode,
    model: UiModel,
    modules: MetacodeFile[],
    lists: import('../ui-model.js').UiListScope[]
): string {
    if (isUiLeafControl(node)) {
        return `      \${${leafCall(node, lists)}}`;
    }
    if (isUiForm(node)) {
        return `      \${${formCall(node, lists)}}`;
    }
    if (isUiList(node)) {
        const next = [...lists, { name: node.name, query: node.query, field: node.field }];
        const inner = emitNodes(node.nodes, model, modules, next);
        const found = findQuery(modules, model.imports, node.query);
        const arrayField = found ? queryField(found.query, node.field) : undefined;
        const fields = arrayField ? itemFields(modules, arrayField) : [];
        const itemAttrs = fields
            .filter((field) => primitiveUiType(field))
            .map(
                (field) =>
                    ` data-item-${kebab(field.name)}="\${escapeAttr(String(${node.name}.${field.name} ?? ''))}"`
            )
            .join('');
        return `      <ul data-list="${node.name}">\${((views.${node.query}.${node.field} as Array<Record<string, unknown>>) ?? []).map((${node.name}) => \`<li data-list-item="${node.name}"${itemAttrs}>
${inner}
      </li>\`).join('')}</ul>`;
    }
    if (isUiIf(node)) {
        const cond = ifExpr(node, lists);
        const inner = emitNodes(node.nodes, model, modules, lists);
        return `      \${(${cond}) ? \`
${inner}
      \` : ''}`;
    }
    return '';
}

function leafCall(control: UiLeafControl, lists: import('../ui-model.js').UiListScope[]): string {
    const parts: string[] = [];
    for (const param of control.params) {
        parts.push(`${param.name}: ${JSON.stringify('')}`);
    }
    for (const display of control.displays) {
        const expr = pathExpr(display.source, lists);
        if (display.attr === 'checked') {
            parts.push(`checked: Boolean(${expr})`);
        } else if (display.attr === 'label') {
            parts.push(`label: String(${expr} ?? '')`);
        } else {
            parts.push(`value: String(${expr} ?? '')`);
        }
    }
    const list = lists[lists.length - 1];
    if (list) {
        parts.push(`item: ${list.name}`);
        if (control.kind === 'button') {
            parts.push(
                `label: String(${list.name}.name ?? ${list.name}.description ?? ${JSON.stringify(control.name)})`
            );
        }
    }
    const args = parts.length > 0 ? `{ ${parts.join(', ')} }` : '';
    return `${factoryName(control.name)}(${args})`;
}

function formCall(form: UiForm, lists: import('../ui-model.js').UiListScope[]): string {
    const parts: string[] = [];
    for (const param of form.params) {
        parts.push(`${param.name}: ${JSON.stringify('')}`);
    }
    for (const field of form.fields) {
        for (const display of field.displays) {
            const expr = pathExpr(display.source, lists);
            if (field.kind === 'checkbox') {
                parts.push(`${field.name}: Boolean(${expr})`);
            } else {
                parts.push(`${field.name}: String(${expr} ?? '')`);
            }
        }
    }
    const list = lists[lists.length - 1];
    if (list) {
        parts.push(`todoId: String(${list.name}.id ?? '')`);
        parts.push(`categoryId: String(${list.name}.categoryId ?? '')`);
    }
    if (form.name === 'filters') {
        parts.push('filter: String(views.routeView.filter ?? "all")');
    }
    if (form.name === 'newTodo') {
        parts.push('userNames: (views.todoView.userNames as string[]) ?? []');
    }
    const args = parts.length > 0 ? `{ ${parts.join(', ')} }` : '';
    return `${factoryName(form.name)}(${args})`;
}

function pathExpr(path: UiPath, lists: import('../ui-model.js').UiListScope[]): string {
    const list = [...lists].reverse().find((entry) => entry.name === path.head);
    if (list) {
        return `${path.head}.${path.field}`;
    }
    return `views.${path.head}.${path.field}`;
}

function ifExpr(
    node: import('../generated/ast.js').UiIf,
    lists: import('../ui-model.js').UiListScope[]
): string {
    const left = pathExpr(node.left, lists);
    if (!node.op || !node.right) {
        return `Boolean(${left})`;
    }
    const right = isUiPath(node.right)
        ? pathExpr(node.right, lists)
        : isUiLiteral(node.right)
          ? literalJs(node.right)
          : 'undefined';
    return `${left} ${node.op === '!=' ? '!==' : '==='} ${right}`;
}

export { resolveUiModel };
