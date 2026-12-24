import type { ShellViewBag } from './commonsTypes.js';

export interface ShellViewFunctions {
    computeSessionLabel(bag: ShellViewBag): Promise<void>
}
