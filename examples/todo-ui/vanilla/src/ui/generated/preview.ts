import { renderUiView, type UiViews } from './view.js';
import type { UiModules } from './bindUi.js';

export function previewMarkup(): string {
    return `<div class="ui-preview">
  <section class="ui-preview-view" id="ui-preview-view"></section>
  <pre class="ui-preview-queries" id="ui-preview-queries"></pre>
</div>`;
}

export function previewViews(raw: Record<string, unknown>): UiViews {
    return {
        routeView: (raw["commons.routeView"] as Record<string, unknown>) ?? {},
        categoryView: (raw["categories.categoryView"] as Record<string, unknown>) ?? {},
        todoView: (raw["todos.todoView"] as Record<string, unknown>) ?? {}
    };
}

export function renderPreviewView(raw: Record<string, unknown>): string {
    return renderUiView(previewViews(raw));
}

export async function readPreviewQueries(modules: UiModules): Promise<Record<string, unknown>> {
    return {
        "commons.routeView": await modules.commons.routeView({}),
        "categories.categoryView": await modules.categories.categoryView({}),
        "todos.todoView": await modules.todos.todoView({})
    };
}
