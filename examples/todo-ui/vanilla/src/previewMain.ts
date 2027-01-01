import { createAppDeps } from './adapters/deps.js';
import { getState, hydrateSessionFromStorage, subscribe } from './adapters/todoStore.js';
import { bindUi } from './ui/generated/bindUi.js';
import { attachUiQueries, readUiQueries } from './ui/generated/queries.js';
import { previewMarkup, renderPreviewCatalog, uiCatalogs } from './ui/generated/preview.js';
import { escapeHtml } from './ui/escape.js';
import { scheduleDatePickerPaint } from './ui/datePaint.js';
import { restoreFocus, snapshotFocus } from './ui/focus.js';

const found = document.querySelector<HTMLElement>('#preview');
if (!found) {
    throw new Error('#preview missing');
}
const previewRoot: HTMLElement = found;

hydrateSessionFromStorage();
const deps = createAppDeps({ history: false });
if (import.meta.env.DEV) {
    attachUiQueries(deps.modules);
}
const expandedJournal = new Set<number>();

previewRoot.innerHTML = previewMarkup();

const viewRoot = previewRoot.querySelector<HTMLElement>('#ui-preview-view');
if (!viewRoot) {
    throw new Error('#ui-preview-view missing');
}
const appRoot: HTMLElement = viewRoot;

bindUi(appRoot, deps.modules);

previewRoot.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) {
        return;
    }
    const tab = target.closest<HTMLElement>('[data-ui-catalog]');
    const catalog = tab?.dataset.uiCatalog;
    if (catalog) {
        const next = new URL(window.location.href);
        next.searchParams.set('ui', catalog);
        window.history.replaceState(null, '', `${next.pathname}${next.search}`);
        void paint();
        return;
    }
    const journalItem = target.closest<HTMLElement>('[data-journal-index]');
    const rawIndex = journalItem?.dataset.journalIndex;
    if (rawIndex === undefined) {
        return;
    }
    const index = Number(rawIndex);
    if (expandedJournal.has(index)) {
        expandedJournal.delete(index);
    } else {
        expandedJournal.add(index);
    }
    renderJournal();
});

let paintId = 0;

function selectedCatalog(): string {
    const wanted = new URLSearchParams(window.location.search).get('ui');
    if (wanted && (uiCatalogs as readonly string[]).includes(wanted)) {
        return wanted;
    }
    return uiCatalogs[0] ?? '';
}

function renderTabs(active: string): void {
    const nav = previewRoot.querySelector('#ui-preview-tabs');
    if (!nav) {
        return;
    }
    if (uiCatalogs.length < 2) {
        nav.replaceChildren();
        return;
    }
    nav.innerHTML = uiCatalogs
        .map(
            (id) =>
                `<button type="button" data-ui-catalog="${id}" aria-pressed="${id === active ? 'true' : 'false'}">${id}</button>`
        )
        .join('');
}

function journalEntries(): Array<{
    index: number;
    label: string;
    bag: unknown;
}> {
    return getState()
        .journal.map((record, index) => ({ record, index }))
        .filter(({ record }) => Boolean(record.command) || record.stage === 'failed')
        .map(({ record, index }) => {
            const op = record.command ?? record.query ?? '';
            const outcome = record.outcome ? ` ${record.outcome}` : '';
            const error = record.error === undefined ? '' : ` ${String(record.error)}`;
            return {
                index,
                label: `${index + 1} ${record.module}.${op} ${record.stage}${outcome}${error}`,
                bag: record.bag
            };
        });
}

function renderJournal(): void {
    const journal = previewRoot.querySelector('#ui-preview-journal');
    if (!journal) {
        return;
    }
    journal.innerHTML = journalEntries()
        .map((entry) => {
            const open = expandedJournal.has(entry.index);
            const bag = open
                ? `<pre class="ui-preview-journal-bag">${escapeHtml(JSON.stringify(entry.bag, null, 2))}</pre>`
                : '';
            return `<button type="button" class="ui-preview-journal-item" data-journal-index="${entry.index}" aria-expanded="${open ? 'true' : 'false'}">${escapeHtml(entry.label)}</button>${bag}`;
        })
        .join('');
}

async function paintNow(): Promise<void> {
    const id = ++paintId;
    const snap = snapshotFocus(appRoot);
    const catalog = selectedCatalog();
    const views = await readUiQueries(deps.modules);
    if (id !== paintId) {
        return;
    }
    renderTabs(catalog);
    const queries = previewRoot.querySelector('#ui-preview-queries');
    if (queries) {
        queries.textContent = JSON.stringify(views, null, 2);
    }
    renderJournal();
    appRoot.innerHTML = renderPreviewCatalog(catalog, views);
    restoreFocus(appRoot, snap);
}

const paint = scheduleDatePickerPaint(appRoot, () => {
    void paintNow();
});

subscribe(() => {
    paint();
});

async function bootstrap(): Promise<void> {
    await deps.modules.commons.init({ categoryName: 'defaultCategory', filter: 'all' });
    await paintNow();
}

void bootstrap();
