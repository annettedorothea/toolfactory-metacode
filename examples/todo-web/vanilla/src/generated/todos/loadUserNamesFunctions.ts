import type { TodosLookups } from './todosLookups.js';
import type { LoadUserNamesBag, LoadUserNamesOutcome } from './todosTypes.js';

export interface LoadUserNamesFunctions {
    setNames(bag: LoadUserNamesBag, lookups: TodosLookups): Promise<void>
    resolveOutcome(bag: LoadUserNamesBag, lookups: TodosLookups): Promise<LoadUserNamesOutcome>
}
