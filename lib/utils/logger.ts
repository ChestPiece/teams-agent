// Logging utility for Teams Agent

import type { LogEntry } from "@/lib/types";

type LogLevel = "debug" | "info" | "warn" | "error";

class Logger {
  private isDevelopment = process.env.NODE_ENV === "development";
  private logLevel: LogLevel = "info";

  constructor() {
    if (process.env.LOG_LEVEL) {
      this.logLevel = process.env.LOG_LEVEL as LogLevel;
    }
  }

  private shouldLog(level: LogLevel): boolean {
    const levels: Record<LogLevel, number> = {
      debug: 0,
      info: 1,
      warn: 2,
      error: 3,
    };
    return levels[level] >= levels[this.logLevel];
  }

  private formatLogEntry(
    level: LogLevel,
    message: string,
    context?: Record<string, unknown>,
    error?: Error,
  ): LogEntry {
    return {
      level,
      timestamp: new Date(),
      message,
      context,
      error,
    };
  }

  private outputLog(entry: LogEntry): void {
    const timestamp = entry.timestamp.toISOString();
    const prefix = `[${timestamp}] [${entry.level.toUpperCase()}]`;

    if (this.isDevelopment) {
      const contextStr =
        entry.context && Object.keys(entry.context).length > 0
          ? JSON.stringify(entry.context)
          : "";

      if (entry.error) {
        console.log(
          `${prefix} ${entry.message}`,
          contextStr,
          entry.error.stack,
        );
      } else {
        console.log(`${prefix} ${entry.message}`, contextStr);
      }
    } else {
      // Production: Send to external logging service if needed
      const logData = {
        timestamp: entry.timestamp,
        level: entry.level,
        message: entry.message,
        context: entry.context,
        error: entry.error ? entry.error.message : undefined,
        stack: entry.error ? entry.error.stack : undefined,
      };
      console.log(JSON.stringify(logData));
    }
  }

  debug(message: string, context?: Record<string, unknown>): void {
    if (this.shouldLog("debug")) {
      const entry = this.formatLogEntry("debug", message, context);
      this.outputLog(entry);
    }
  }

  info(message: string, context?: Record<string, unknown>): void {
    if (this.shouldLog("info")) {
      const entry = this.formatLogEntry("info", message, context);
      this.outputLog(entry);
    }
  }

  warn(message: string, context?: Record<string, unknown>): void {
    if (this.shouldLog("warn")) {
      const entry = this.formatLogEntry("warn", message, context);
      this.outputLog(entry);
    }
  }

  error(
    message: string,
    error?: Error,
    context?: Record<string, unknown>,
  ): void {
    if (this.shouldLog("error")) {
      const entry = this.formatLogEntry("error", message, context, error);
      this.outputLog(entry);
    }
  }
}

export const logger = new Logger();
