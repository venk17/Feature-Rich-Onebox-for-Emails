import pino from 'pino';

const isDevelopment = process.env.NODE_ENV === 'development';
const isPretty = process.env.LOG_PRETTY === 'true';

export const logger = pino({
  name: 'reachinbox-onebox',
  level: process.env.LOG_LEVEL || 'info',
  ...(isDevelopment && isPretty && {
    transport: {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'yyyy-mm-dd HH:MM:ss',
        ignore: 'pid,hostname'
      }
    }
  }),
  serializers: {
    req: pino.stdSerializers.req,
    res: pino.stdSerializers.res,
    error: pino.stdSerializers.err
  }
});

export const createChildLogger = (component: string) => {
  return logger.child({ component });
};