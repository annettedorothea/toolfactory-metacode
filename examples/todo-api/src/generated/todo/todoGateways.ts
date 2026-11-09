import type { Translation } from './todoTypes.js';

export interface TodoGateways {
    translateToGerman(description: string): Promise<Translation>
}
