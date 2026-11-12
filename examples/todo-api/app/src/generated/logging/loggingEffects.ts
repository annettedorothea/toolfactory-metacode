export interface LoggingEffects {
    appendLog(args: { description: string }): Promise<void>
}
