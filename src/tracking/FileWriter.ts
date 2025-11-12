import * as fs from 'fs/promises';
import * as path from 'path';
import { Logger } from '../utils/Logger.js';
import { ElementMetadata, GeneratedSelector } from '../types/index.js';

/**
 * Entry for a captured selector with metadata
 */
export interface SelectorEntry {
  timestamp: string;
  elementIndex: number;
  element: ElementMetadata;
  generatedSelectors: GeneratedSelector[];
  recommendedSelector: string;
}

/**
 * Session metadata stored in output files
 */
export interface SessionMetadata {
  sessionId: string;
  startTime: string;
  endTime?: string;
  connectionId: string;
  totalElements: number;
}

/**
 * Complete session data structure for JSON file
 */
interface SessionData extends SessionMetadata {
  selectors: SelectorEntry[];
}

/**
 * FileWriter manages output files for continuous click tracking sessions
 * Handles queue-based writing, atomic operations, and file validation
 */
export class FileWriter {
  private logger: Logger;
  private outputDirectory: string;
  private sessionId: string = '';
  private connectionId: string = '';
  private startTime: string = '';
  private jsonPath: string = '';
  private typescriptPath: string = '';
  private writeQueue: SelectorEntry[] = [];
  private isWriting: boolean = false;
  private elementCount: number = 0;
  private sessionData: SessionData | null = null;
  private readonly maxRetries: number = 3;
  private readonly retryDelay: number = 100;
  private readonly maxQueueSize: number;
  private readonly batchSize: number;
  private flushInterval: NodeJS.Timeout | null = null;
  private readonly flushIntervalMs: number = 5000; // Flush every 5 seconds

  constructor(
    outputDirectory: string,
    maxQueueSize: number = 100,
    batchSize: number = 10
  ) {
    this.outputDirectory = outputDirectory;
    this.maxQueueSize = maxQueueSize;
    this.batchSize = batchSize;
    this.logger = new Logger('FileWriter');
  }

  /**
   * Initialize session files (JSON and TypeScript)
   * Creates the output directory if it doesn't exist
   */
  async initializeFiles(sessionId: string, connectionId: string): Promise<{
    jsonPath: string;
    typescriptPath: string;
  }> {
    this.sessionId = sessionId;
    this.connectionId = connectionId;
    this.startTime = new Date().toISOString();
    this.elementCount = 0;

    // Create output directory if it doesn't exist
    try {
      await fs.mkdir(this.outputDirectory, { recursive: true });
    } catch (error) {
      this.logger.error('Failed to create output directory', error);
      throw new Error(`Failed to create output directory: ${error}`);
    }

    // Generate file paths with timestamp
    const timestamp = this.formatTimestamp(new Date());
    this.jsonPath = path.join(this.outputDirectory, `${timestamp}.json`);
    this.typescriptPath = path.join(this.outputDirectory, `${timestamp}.spec.ts`);

    // Initialize session data
    this.sessionData = {
      sessionId: this.sessionId,
      startTime: this.startTime,
      connectionId: this.connectionId,
      totalElements: 0,
      selectors: []
    };

    // Initialize JSON file
    await this.writeJsonFile();

    // Initialize TypeScript file with header
    await this.initializeTypeScriptFile();

    // Start periodic flush to ensure data is written even if batch size isn't reached
    this.startPeriodicFlush();

    this.logger.info(`Initialized session files: ${this.jsonPath}, ${this.typescriptPath}`);

    return {
      jsonPath: this.jsonPath,
      typescriptPath: this.typescriptPath
    };
  }

  /**
   * Start periodic flush to ensure data is written regularly
   * Prevents data loss and reduces memory usage
   */
  private startPeriodicFlush(): void {
    this.flushInterval = setInterval(() => {
      if (this.writeQueue.length > 0 && !this.isWriting) {
        this.processQueue().catch(error => {
          this.logger.error('Error in periodic flush', error);
        });
      }
    }, this.flushIntervalMs);
  }

  /**
   * Stop periodic flush
   */
  private stopPeriodicFlush(): void {
    if (this.flushInterval) {
      clearInterval(this.flushInterval);
      this.flushInterval = null;
    }
  }

  /**
   * Append a selector entry to the queue for writing
   * Implements batched writes and memory-efficient queue management
   * Requirements: 3.1, 3.2, 3.5
   */
  async appendSelector(entry: SelectorEntry): Promise<void> {
    if (!this.sessionData) {
      throw new Error('Session not initialized. Call initializeFiles first.');
    }

    // Check if queue is at max capacity
    if (this.writeQueue.length >= this.maxQueueSize) {
      this.logger.warn(`Write queue at max capacity (${this.maxQueueSize}), forcing flush`);
      await this.processQueue();
    }

    // Add to queue
    this.writeQueue.push(entry);
    this.elementCount++;

    // Trigger batch write when batch size is reached
    if (this.writeQueue.length >= this.batchSize) {
      // Process synchronously when batch size is reached to ensure data integrity
      await this.processQueue();
    }
  }

  /**
   * Finalize files with end time and final statistics
   */
  async finalizeFiles(): Promise<void> {
    if (!this.sessionData) {
      this.logger.warn('No session to finalize');
      return;
    }

    // Stop periodic flush
    this.stopPeriodicFlush();

    // Process any remaining items in queue
    await this.processQueue();

    // Update session data with end time
    this.sessionData.endTime = new Date().toISOString();
    this.sessionData.totalElements = this.elementCount;

    // Write final JSON file
    await this.writeJsonFile();

    // Finalize TypeScript file
    await this.finalizeTypeScriptFile();

    // Validate files
    await this.validateFiles();

    this.logger.info(`Finalized session files with ${this.elementCount} elements`);
  }

  /**
   * Get current queue size
   */
  getQueueSize(): number {
    return this.writeQueue.length;
  }

  /**
   * Get queue statistics for monitoring
   */
  getQueueStats(): {
    currentSize: number;
    maxSize: number;
    batchSize: number;
    utilizationPercent: number;
    isWriting: boolean;
  } {
    return {
      currentSize: this.writeQueue.length,
      maxSize: this.maxQueueSize,
      batchSize: this.batchSize,
      utilizationPercent: Math.round((this.writeQueue.length / this.maxQueueSize) * 100),
      isWriting: this.isWriting
    };
  }

  /**
   * Process the write queue with batched writes
   * Implements memory-efficient queue management
   * Requirements: 2.5, 3.1, 3.2, 3.5
   */
  private async processQueue(): Promise<void> {
    if (this.isWriting || this.writeQueue.length === 0) {
      return;
    }

    this.isWriting = true;

    try {
      // Process entries in batches
      const batch: SelectorEntry[] = [];
      
      while (this.writeQueue.length > 0) {
        const entry = this.writeQueue.shift()!;
        batch.push(entry);
        
        // Add to session data
        this.sessionData!.selectors.push(entry);
        this.sessionData!.totalElements = this.elementCount;

        // Write batch when batch size is reached or queue is empty
        if (batch.length >= this.batchSize || this.writeQueue.length === 0) {
          await this.writeBatch(batch);
          // Clear batch after successful write to free memory
          batch.length = 0;
        }
      }
    } catch (error) {
      this.logger.error('Error processing write queue', error);
      throw error;
    } finally {
      this.isWriting = false;
    }
  }

  /**
   * Write a batch of entries to files
   * Optimizes I/O by batching multiple entries
   */
  private async writeBatch(batch: SelectorEntry[]): Promise<void> {
    if (batch.length === 0) {
      return;
    }

    // Write JSON file once for the entire batch
    await this.writeJsonFile();

    // Append all TypeScript test cases in one operation
    const testCases = batch.map(entry => this.generateTestCase(entry)).join('');
    await this.appendFileWithRetry(this.typescriptPath, testCases);

    this.logger.debug(`Wrote batch of ${batch.length} entries`);
  }

  /**
   * Write complete JSON file (atomic operation)
   */
  private async writeJsonFile(): Promise<void> {
    const content = JSON.stringify(this.sessionData, null, 2);
    await this.writeFileWithRetry(this.jsonPath, content);
  }

  /**
   * Initialize TypeScript file with header and test structure
   */
  private async initializeTypeScriptFile(): Promise<void> {
    const header = `import { test, expect } from '@playwright/test';

/**
 * Auto-generated Playwright test from continuous click tracking
 * Session: ${this.sessionId}
 * Generated: ${this.startTime}
 * Connection: ${this.connectionId}
 */

test.describe('Click Tracking Session', () => {
`;

    await this.writeFileWithRetry(this.typescriptPath, header);
  }

  /**
   * Generate a test case for a selector entry
   * Used for batched writing
   */
  private generateTestCase(entry: SelectorEntry): string {
    const elementDesc = this.getElementDescription(entry.element);
    const alternatives = entry.generatedSelectors
      .filter(s => s.selector !== entry.recommendedSelector)
      .map(s => `    // const element = page.locator('${this.escapeSelector(s.selector)}'); // ${s.type}, reliability: ${s.reliability}%`)
      .join('\n');

    return `
  test('Element ${entry.elementIndex}: ${elementDesc}', async ({ page }) => {
    // Element: ${entry.element.tagName}${entry.element.textContent ? ` with text "${this.truncateText(entry.element.textContent)}"` : ''}
    // Recommended selector (reliability: ${this.getRecommendedReliability(entry)}%)
    const element = page.locator('${this.escapeSelector(entry.recommendedSelector)}');
    
${alternatives ? '    // Alternative selectors:\n' + alternatives + '\n' : ''}    
    await element.click();
  });
`;
  }

  /**
   * Finalize TypeScript file by closing the test.describe block
   */
  private async finalizeTypeScriptFile(): Promise<void> {
    const footer = `
});

/**
 * Session Summary:
 * - Total Elements Captured: ${this.elementCount}
 * - Session Duration: ${this.calculateDuration()}
 * - Files: ${path.basename(this.jsonPath)}, ${path.basename(this.typescriptPath)}
 */
`;

    await this.appendFileWithRetry(this.typescriptPath, footer);
  }

  /**
   * Validate that output files are valid
   */
  private async validateFiles(): Promise<void> {
    // Validate JSON file
    try {
      const jsonContent = await fs.readFile(this.jsonPath, 'utf-8');
      JSON.parse(jsonContent);
      this.logger.debug('JSON file validation passed');
    } catch (error) {
      this.logger.error('JSON file validation failed', error);
      throw new Error(`Invalid JSON file: ${error}`);
    }

    // Validate TypeScript file exists and is readable
    try {
      await fs.access(this.typescriptPath, fs.constants.R_OK);
      this.logger.debug('TypeScript file validation passed');
    } catch (error) {
      this.logger.error('TypeScript file validation failed', error);
      throw new Error(`Invalid TypeScript file: ${error}`);
    }
  }

  /**
   * Write file with retry logic
   */
  private async writeFileWithRetry(filePath: string, content: string): Promise<void> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        await fs.writeFile(filePath, content, 'utf-8');
        return;
      } catch (error) {
        lastError = error as Error;
        this.logger.warn(`Write attempt ${attempt} failed for ${filePath}`, error);
        
        if (attempt < this.maxRetries) {
          await this.delay(this.retryDelay * attempt);
        }
      }
    }

    throw new Error(`Failed to write file after ${this.maxRetries} attempts: ${lastError?.message}`);
  }

  /**
   * Append to file with retry logic
   */
  private async appendFileWithRetry(filePath: string, content: string): Promise<void> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        await fs.appendFile(filePath, content, 'utf-8');
        return;
      } catch (error) {
        lastError = error as Error;
        this.logger.warn(`Append attempt ${attempt} failed for ${filePath}`, error);
        
        if (attempt < this.maxRetries) {
          await this.delay(this.retryDelay * attempt);
        }
      }
    }

    throw new Error(`Failed to append to file after ${this.maxRetries} attempts: ${lastError?.message}`);
  }

  /**
   * Format timestamp for file naming
   */
  private formatTimestamp(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    
    return `${year}${month}${day}_${hours}${minutes}${seconds}`;
  }

  /**
   * Get element description for test case naming
   */
  private getElementDescription(element: ElementMetadata): string {
    if (element.attributes.id) {
      return `${element.tagName}#${element.attributes.id}`;
    }
    if (element.textContent) {
      return `${element.tagName} "${this.truncateText(element.textContent)}"`;
    }
    if (element.attributes.class) {
      return `${element.tagName}.${element.attributes.class.split(' ')[0]}`;
    }
    return element.tagName;
  }

  /**
   * Get reliability score for recommended selector
   */
  private getRecommendedReliability(entry: SelectorEntry): number {
    const recommended = entry.generatedSelectors.find(
      s => s.selector === entry.recommendedSelector
    );
    return recommended?.reliability ?? 0;
  }

  /**
   * Escape selector for TypeScript string
   */
  private escapeSelector(selector: string): string {
    return selector.replace(/'/g, "\\'").replace(/\\/g, '\\\\');
  }

  /**
   * Truncate text to reasonable length
   */
  private truncateText(text: string, maxLength: number = 50): string {
    const trimmed = text.trim();
    if (trimmed.length <= maxLength) {
      return trimmed;
    }
    return trimmed.substring(0, maxLength) + '...';
  }

  /**
   * Calculate session duration
   */
  private calculateDuration(): string {
    if (!this.sessionData?.endTime) {
      return 'ongoing';
    }

    const start = new Date(this.startTime);
    const end = new Date(this.sessionData.endTime);
    const durationMs = end.getTime() - start.getTime();
    const seconds = Math.floor(durationMs / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    if (minutes > 0) {
      return `${minutes}m ${remainingSeconds}s`;
    }
    return `${seconds}s`;
  }

  /**
   * Delay helper for retry logic
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
