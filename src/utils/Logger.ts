/**
 * Logger utility for consistent logging across the MCP server
 */
export class Logger {
  private level: 'error' | 'warn' | 'info' | 'debug';
  private timestamps: boolean;
  private context: string;

  constructor(context: string, level: 'error' | 'warn' | 'info' | 'debug' = 'info', timestamps: boolean = true) {
    this.context = context;
    this.level = level;
    this.timestamps = timestamps;
  }

  private shouldLog(level: 'error' | 'warn' | 'info' | 'debug'): boolean {
    const levels = ['error', 'warn', 'info', 'debug'];
    return levels.indexOf(level) <= levels.indexOf(this.level);
  }

  private formatMessage(level: string, message: string, ...args: any[]): string {
    const timestamp = this.timestamps ? `[${new Date().toISOString()}] ` : '';
    const contextStr = this.context ? `[${this.context}] ` : '';
    const argsStr = args.length > 0 ? ' ' + args.map(arg => 
      typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
    ).join(' ') : '';
    
    return `${timestamp}${contextStr}[${level.toUpperCase()}] ${message}${argsStr}`;
  }

  error(message: string, ...args: any[]): void {
    if (this.shouldLog('error')) {
      console.error(this.formatMessage('error', message, ...args));
    }
  }

  warn(message: string, ...args: any[]): void {
    if (this.shouldLog('warn')) {
      console.error(this.formatMessage('warn', message, ...args));
    }
  }

  info(message: string, ...args: any[]): void {
    if (this.shouldLog('info')) {
      console.error(this.formatMessage('info', message, ...args));
    }
  }

  debug(message: string, ...args: any[]): void {
    if (this.shouldLog('debug')) {
      console.error(this.formatMessage('debug', message, ...args));
    }
  }

  setLevel(level: 'error' | 'warn' | 'info' | 'debug'): void {
    this.level = level;
  }

  setTimestamps(enabled: boolean): void {
    this.timestamps = enabled;
  }
}

/**
 * Global logger instance
 */
let globalLogger: Logger | null = null;

/**
 * Initialize the global logger
 */
export function initLogger(level: 'error' | 'warn' | 'info' | 'debug' = 'info', timestamps: boolean = true): Logger {
  globalLogger = new Logger('MCP', level, timestamps);
  return globalLogger;
}

/**
 * Get the global logger instance
 */
export function getLogger(context?: string): Logger {
  if (!globalLogger) {
    globalLogger = new Logger('MCP');
  }
  
  if (context) {
    return new Logger(context, globalLogger['level'], globalLogger['timestamps']);
  }
  
  return globalLogger;
}
