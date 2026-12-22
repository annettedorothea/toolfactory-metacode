import * as slots from '../generated/forms/filtersSlots.js';

export function renderFilters(args: { filter?: string } = {}): string {
    const filter = args.filter ?? 'all';
    return `<form data-ui="filters">
      <ul class="filters">
        <li>${slots.allSlot({ label: 'All', class: filter === 'all' ? 'selected' : '' })}</li>
        <li>${slots.openSlot({ label: 'Active', class: filter === 'open' ? 'selected' : '' })}</li>
        <li>${slots.doneSlot({ label: 'Completed', class: filter === 'done' ? 'selected' : '' })}</li>
      </ul>
    </form>`;
}
