import type { TodoViews } from './todoPorts.js';
import type { NotifyCreatedBag, NotifyCreatedOutcome } from './todoTypes.js';

/** Generated contract for handwritten notifyCreated logic. */
export interface NotifyCreatedFunctions {
    choose(bag: NotifyCreatedBag, views: TodoViews): Promise<NotifyCreatedOutcome>
}
