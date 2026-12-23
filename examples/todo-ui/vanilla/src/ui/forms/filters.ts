import * as slots from '../generated/forms/filtersSlots.js';

export function renderFilters(
    args: {
        views?: Record<string, Record<string, unknown>>;
    } = {}
): string {
    const filter = String(args.views?.routeView?.filter ?? 'all');
    return `<form data-ui="filters">
      <ul class="filters">
        <li>${slots.allSlot({ class: filter === 'all' ? 'selected' : '' })}</li>
        <li>${slots.openSlot({ class: filter === 'open' ? 'selected' : '' })}</li>
        <li>${slots.doneSlot({ class: filter === 'done' ? 'selected' : '' })}</li>
      </ul>
    </form>`;
}
