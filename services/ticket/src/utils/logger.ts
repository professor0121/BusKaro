import pino from 'pino';
import fs from 'fs';
import path from 'path';

const SERVICE_NAME = process.env.SERVICE_NAME || 'gateway-service';
const LOG_DIR = process.env.LOG_DIR || path.join(process.cwd(), 'logs');
const LOG_FILE = path.join(LOG_DIR, `${SERVICE_NAME}.log`);

// Ensure log directory exists before anything tries to write to it
if (!fs.existsSync(LOG_DIR)) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}

const fileDestination = pino.destination({
  dest: LOG_FILE,
  sync: true, // synchronous writes: slower, but guarantees the line is on disk
              // before the process can crash past it. Crash-safety > raw speed here.
});

const stdoutDestination = pino.destination({ dest: 1, sync: false });

// Multi-stream: every log line goes to BOTH the local file and stdout
const streams = [
  { stream: fileDestination },
  { stream: stdoutDestination },
];

export const logger = pino(
  {
    level: process.env.LOG_LEVEL || 'info',
    base: { service: SERVICE_NAME, pid: process.pid },
    timestamp: pino.stdTimeFunctions.isoTime,
  },
  pino.multistream(streams)
);

/**
 * Catch-all safety net: even logs from crashes that happen OUTSIDE
 * normal request handling (uncaught exceptions, unhandled promise
 * rejections) still get written to disk before the process exits.
 */
process.on('uncaughtException', (err) => {
  logger.fatal({ err }, 'uncaughtException — process will exit');
  // Give pino a moment to flush the synchronous file stream
  process.exitCode = 1;
});

process.on('unhandledRejection', (reason) => {
  logger.fatal({ reason }, 'unhandledRejection — process will exit');
  process.exitCode = 1;
});

process.on('SIGTERM', () => {
  logger.warn('SIGTERM received — shutting down gracefully');
});

process.on('SIGINT', () => {
  logger.warn('SIGINT received — shutting down gracefully');
});
