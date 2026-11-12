import type { LoggingEffects } from '../../generated/logging/loggingEffects.js';

export type LogEntry = {
    description: string;
};

const logs: LogEntry[] = [];

export function drainLogs(): LogEntry[] {
    return logs.splice(0, logs.length);
}

export function createLoggingEffects(): LoggingEffects {
    return {
        async appendLog(args) {
            console.log('appendLog', args);
            logs.push({ description: args.description });
        }
    };
}
