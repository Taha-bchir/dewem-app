type LogContext = Record<string, unknown>;

function serialize(value: unknown): unknown {
  if (value instanceof Error) {
    return {
      name: value.name,
      message: value.message,
      stack: value.stack,
      ...(value.cause !== undefined ? { cause: serialize(value.cause) } : {}),
    };
  }
  return value;
}

function write(
  level: 'info' | 'warn' | 'error',
  message: string,
  context: LogContext = {},
) {
  const entry = Object.fromEntries(
    Object.entries(context).map(([key, value]) => [key, serialize(value)]),
  );
  const line = JSON.stringify({
    level,
    time: new Date().toISOString(),
    message,
    ...entry,
  });

  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);
}

/** Server-side structured logger. Internal error details go here, never to clients. */
export const logger = {
  info: (message: string, context?: LogContext) =>
    write('info', message, context),
  warn: (message: string, context?: LogContext) =>
    write('warn', message, context),
  error: (message: string, context?: LogContext) =>
    write('error', message, context),
};
