import { filtersAll } from '../controls/filters.all.js';
import { filtersOpen } from '../controls/filters.open.js';
import { filtersDone } from '../controls/filters.done.js';

export function renderFilters(
    args: {
        views?: Record<string, Record<string, unknown>>;
    } = {}
): string {
    const filter = String(args.views?.routeView?.filter ?? 'all');
    return `<form data-ui="filters">
      <ul class="filters">
        <li>${filtersAll({ class: filter === 'all' ? 'selected' : '' })}</li>
        <li>${filtersOpen({ class: filter === 'open' ? 'selected' : '' })}</li>
        <li>${filtersDone({ class: filter === 'done' ? 'selected' : '' })}</li>
      </ul>
    </form>`;
}
