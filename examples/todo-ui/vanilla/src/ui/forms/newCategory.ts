import { newCategoryName } from '../controls/newCategory.name.js';

export function renderNewCategory(
    args: { name?: string; views?: Record<string, Record<string, unknown>> } = {}
): string {
    return `<form data-ui="newCategory">
      ${newCategoryName({ value: args.name })}
      <button type="submit" class="submit-hidden">Add</button>
    </form>`;
}
