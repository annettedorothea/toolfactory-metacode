import type { ProcessOrderLineBag, ProcessOrderLineOutcome } from './ordersTypes.js';

export interface ProcessOrderLineFunctions {
    resolveOutcome(bag: ProcessOrderLineBag): Promise<ProcessOrderLineOutcome>
}
