import type { ToggleTodoBag } from './todoTypes.js';

export interface ToggleTodoFunctions {
    ensureTodoPresent(bag: ToggleTodoBag): Promise<void>
    ensureCanMutate(bag: ToggleTodoBag): Promise<void>
    computeDone(bag: ToggleTodoBag): Promise<void>
}
