import { denied, invalid } from '../generated/utils/domainError.js';
import type { CreateTodoFunctions } from '../generated/todo/createTodoFunctions.js';
import { requireClaims } from './assertCredential.js';
import { requireDueDate } from './dueDate.js';
import { requireText } from './requiredText.js';

export const createTodoFunctions: CreateTodoFunctions = {
    async ensureCanCreate(bag) {
        const claims = requireClaims(bag);
        const requested = bag.assignee?.trim() ?? '';
        if (claims.role === 'admin') {
            requireText(bag, requested, 'assignee');
            const names = bag.userNames ?? [];
            if (!names.includes(requested)) {
                invalid(bag, `assignee ${requested} is not an IdP user.`);
            }
            bag.assignee = requested;
            return;
        }
        if (requested.length > 0 && requested !== claims.customerId) {
            denied(bag, 'assignee_mismatch');
        }
        bag.assignee = claims.customerId;
    },
    async ensureCategoryPresent(bag) {
        requireText(bag, bag.description, 'description');
        requireText(bag, bag.categoryId, 'categoryId');
        if (!bag.categoryExists) {
            invalid(bag, `category ${bag.categoryId} does not exist.`);
        }
    },
    async ensureDueDateValid(bag) {
        requireDueDate(bag, bag.dueDate);
    }
};
