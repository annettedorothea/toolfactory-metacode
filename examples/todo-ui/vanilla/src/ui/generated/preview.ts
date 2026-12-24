import { renderUiCatalog, type UiViews } from './view.js';
import type { UiModules } from './bindUi.js';

export const uiCatalogs = ["categories", "commons", "todos"] as const;

export function previewMarkup(): string {
    return `<div class="ui-preview">
  <nav class="ui-preview-tabs" id="ui-preview-tabs"></nav>
  <div class="ui-preview-body">
    <section class="ui-preview-view" id="ui-preview-view"></section>
    <aside class="ui-preview-side">
      <pre class="ui-preview-queries" id="ui-preview-queries"></pre>
      <div class="ui-preview-journal" id="ui-preview-journal"></div>
    </aside>
  </div>
</div>`;
}

export function previewViews(raw: Record<string, unknown>): UiViews {
    return {
        categoryView: (raw["categories.categoryView"] as Record<string, unknown>) ?? {},
        routeView: (raw["commons.routeView"] as Record<string, unknown>) ?? {},
        shellView: (raw["commons.shellView"] as Record<string, unknown>) ?? {},
        todoView: (raw["todos.todoView"] as Record<string, unknown>) ?? {}
    };
}

export function renderPreviewCatalog(catalog: string, raw: Record<string, unknown>): string {
    return renderUiCatalog(catalog, previewViews(raw));
}

export async function readPreviewQueries(modules: UiModules): Promise<Record<string, unknown>> {
    return {
        "categories.categoryView": await modules.categories.categoryView({}),
        "commons.routeView": await modules.commons.routeView({}),
        "commons.shellView": await modules.commons.shellView({}),
        "todos.todoView": await modules.todos.todoView({})
    };
}
