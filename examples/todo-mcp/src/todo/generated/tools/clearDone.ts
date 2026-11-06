import { clearDoneFunctions } from '../../clearDoneFunctions.js';
import type { ClearDoneBag, TodoGateways } from '../types.js';

export type ClearDoneDeps = {
    gateways: TodoGateways;
};

export async function clearDone(
    categoryId: string,
    uuid: string | undefined,
    credential: string | undefined,
    deps: ClearDoneDeps
): Promise<unknown> {
    const bag: ClearDoneBag = {
        categoryId,
        uuid,
        credential: credential?.trim() || undefined
    };

    await clearDoneFunctions.callTool(bag, deps.gateways);

    return bag.result ?? null;
}
