import type { UiModules } from './bindUi.js';

export async function readUiQueries(modules: UiModules): Promise<Record<string, unknown>> {
    return {
        "categories.categoryView": await modules.categories.categoryView({}),
        "commons.shellView": await modules.commons.shellView({}),
        "commons.routeView": await modules.commons.routeView({}),
        "todos.todoView": await modules.todos.todoView({})
    };
}

export function attachUiQueries(modules: UiModules): void {
    window.metacodeUiQueries = () => readUiQueries(modules);
}

declare global {
    interface Window {
        metacodeUiQueries?: () => Promise<Record<string, unknown>>;
    }
}
