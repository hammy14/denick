/**
 * Server-side logging system
 * Provides structured logging with multiple transports
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { dirname } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const logsDir = path.join(__dirname, '../logs')

// Ensure logs directory exists
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true })
}

const LOG_LEVELS = {
  ERROR: 0,
  WARN: 1,
  INFO: 2,
  DEBUG: 3,
  TRACE: 4,
}

const LOG_LEVEL_NAMES = {
  0: 'ERROR',
  1: 'WARN',
  2: 'INFO',
  3: 'DEBUG',
  4: 'TRACE',
}

class Logger {
  constructor(options = {}) {
    this.name = options.name || 'app'
    this.level = LOG_LEVELS[options.level?.toUpperCase()] ?? LOG_LEVELS.INFO
    this.enableConsole = options.enableConsole ?? true
    this.enableFile = options.enableFile ?? false
    this.maxFileSize = options.maxFileSize ?? 10 * 1024 * 1024 // 10MB
    this.maxFiles = options.maxFiles ?? 5
    this.currentLogFile = null
    this.currentFileSize = 0
  }

  /**
   * Format log message with timestamp and level
   */
  formatMessage(level, message, data = null) {
    const timestamp = new Date().toISOString()
    const levelName = LOG_LEVEL_NAMES[level]
    const dataStr = data ? ` | ${JSON.stringify(data)}` : ''
    return `[${timestamp}] [${levelName}] [${this.name}] ${message}${dataStr}`
  }

  /**
   * Get current log file path
   */
  getLogFilePath() {
    const date = new Date().toISOString().split('T')[0]
    return path.join(logsDir, `${this.name}-${date}.log`)
  }

  /**
   * Rotate log file if it exceeds max size
   */
  rotateLogFile() {
    const logFile = this.getLogFilePath()
    
    if (fs.existsSync(logFile)) {
      const stats = fs.statSync(logFile)
      if (stats.size > this.maxFileSize) {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
        const rotatedFile = logFile.replace('.log', `-${timestamp}.log`)
        fs.renameSync(logFile, rotatedFile)
        this.currentFileSize = 0

        // Clean up old files
        this.cleanupOldLogs()
      }
    }
  }

  /**
   * Clean up old log files
   */
  cleanupOldLogs() {
    try {
      const files = fs.readdirSync(logsDir)
        .filter(f => f.startsWith(this.name))
        .sort()
        .reverse()

      if (files.length > this.maxFiles) {
        files.slice(this.maxFiles).forEach(file => {
          fs.unlinkSync(path.join(logsDir, file))
        })
      }
    } catch (err) {
      console.error('Error cleaning up logs:', err.message)
    }
  }

  /**
   * Write to file
   */
  writeToFile(message) {
    if (!this.enableFile) return

    try {
      this.rotateLogFile()
      const logFile = this.getLogFilePath()
      fs.appendFileSync(logFile, message + '\n', 'utf8')
      this.currentFileSize += message.length + 1
    } catch (err) {
      console.error('Error writing to log file:', err.message)
    }
  }

  /**
   * Log message at specified level
   */
  log(level, message, data = null) {
    if (level > this.level) return

    const formatted = this.formatMessage(level, message, data)

    if (this.enableConsole) {
      const levelName = LOG_LEVEL_NAMES[level]
      const color = {
        0: '\x1b[31m', // red
        1: '\x1b[33m', // yellow
        2: '\x1b[36m', // cyan
        3: '\x1b[37m', // white
        4: '\x1b[90m', // gray
      }[level]
      const reset = '\x1b[0m'
      console.log(`${color}${formatted}${reset}`)
    }

    this.writeToFile(formatted)
  }

  error(message, data = null) {
    this.log(LOG_LEVELS.ERROR, message, data)
  }

  warn(message, data = null) {
    this.log(LOG_LEVELS.WARN, message, data)
  }

  info(message, data = null) {
    this.log(LOG_LEVELS.INFO, message, data)
  }

  debug(message, data = null) {
    this.log(LOG_LEVELS.DEBUG, message, data)
  }

  trace(message, data = null) {
    this.log(LOG_LEVELS.TRACE, message, data)
  }
}

/**
 * Create a logger instance
 */
export function createLogger(name, options = {}) {
  return new Logger({ name, ...options })
}

/**
 * Express middleware for request logging
 */
export function requestLogger(logger) {
  return (req, res, next) => {
    const start = Date.now()
    const originalSend = res.send

    res.send = function (data) {
      const duration = Date.now() - start
      const status = res.statusCode
      const statusColor = status >= 400 ? 'error' : status >= 300 ? 'warn' : 'info'
      
      logger[statusColor](
        `${req.method} ${req.path}`,
        {
          status,
          duration: `${duration}ms`,
          ip: req.ip,
          userAgent: req.get('user-agent')?.substring(0, 50),
        }
      )

      return originalSend.call(this, data)
    }

    next()
  }
}

/**
 * Express middleware for error logging
 */
export function errorLogger(logger) {
  return (err, req, res, next) => {
    logger.error(`${req.method} ${req.path}`, {
      error: err.message,
      stack: err.stack?.split('\n').slice(0, 3),
      status: err.status || 500,
    })
    next(err)
  }
}

export default Logger
