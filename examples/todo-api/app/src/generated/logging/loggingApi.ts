import { log, type LogCallOptions } from './commands/log.js';
import type { LoggingDispatchDeps } from './dispatch.js';

export type LoggingApi = {
    log(params: { description: string }, options?: LogCallOptions): Promise<void>
};

export type LoggingModules = {
    logging: LoggingApi
};

export function createLoggingApi(deps: LoggingDispatchDeps): LoggingApi {
    return {
        log: (params, options) => log(params.description, deps, options),
    };
}
