import type { HealthGateways } from '../generated/health/healthGateways.js';
import { createProductClient } from '../http/productClient.js';

export function createHealthGateways(baseUrl = ''): HealthGateways {
    return {
        async fetchHealth() {
            return createProductClient({ baseUrl }).healthGetHealth();
        }
    };
}
