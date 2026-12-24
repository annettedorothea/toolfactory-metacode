const prefix = process.env.LOG_SERVICE_PREFIX?.trim();

function log(level, message, context) {
    const suffix = context && Object.keys(context).length > 0 ? ` ${JSON.stringify(context)}` : '';
    console.error(`[${level}] ${prefix ? `[${prefix}] ` : ''}${message}${suffix}`);
}

export const loggingAdapter = {
    debug(message, context) {
        if (process.env.LOG_LEVEL === 'debug') {
            log('debug', message, context);
        }
    },
    info: (message, context) => log('info', message, context),
    warn: (message, context) => log('warn', message, context),
    error: (message, context) => log('error', message, context)
};
