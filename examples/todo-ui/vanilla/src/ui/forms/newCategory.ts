import * as slots from '../generated/forms/newCategorySlots.js';

export function renderNewCategory(args: { name?: string } = {}): string {
    return `<form data-ui="newCategory">
      ${slots.nameSlot({ value: args.name })}
      ${slots.submitSlot({ label: 'Add', class: 'submit-hidden' })}
    </form>`;
}
