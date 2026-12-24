import { invalid } from '../generated/utils/domainError.js';
import type { ToggleAllFunctions } from '../generated/todo/toggleAllFunctions.js';
import { assigneeScope, requireClaims } from './assertCredential.js';
import { requireText } from './requiredText.js';

export const toggleAllFunctions: ToggleAllFunctions = {
    async ensureCategoryPresent(bag) {
        requireText(bag, bag.categoryId, 'categoryId');
        if (!bag.categoryExists) {
            invalid(bag, `category ${bag.categoryId} does not exist.`);
        }
    },
    async ensureCanToggle(bag) {
        requireClaims(bag);
    },
    async computeAssignee(bag) {
        bag.assignee = assigneeScope(requireClaims(bag));
    },
    async resolveOutcome(bag) {
        const scope = bag.assignee ?? '';
        const todos = (bag.todos ?? []).filter(
            (todo) => scope.length === 0 || todo.assignee === scope
        );
        if (todos.length > 0 && todos.every((todo) => todo.done)) {
            return 'reopenAll';
        }
        return 'completeOpen';
    }
};
