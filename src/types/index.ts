/**
 * Type definitions for DOM Element Selector MCP
 */

/**
 * Element selection request parameters
 */
export interface ElementSelectionRequest {
  browserUrl: string;
  tabId?: string;
  selectionMode: 'single' | 'multiple';
  selectorPreferences?: SelectorPreferences;
}

/**
 * Selector generation preferences
 */
export interface SelectorPreferences {
  preferIds: boolean;
  preferDataAttributes: boolean;
  avoidPositional: boolean;
  maxDepth: number;
}

/**
 * Element selection result
 */
export interface ElementSelectionResult {
  success: boolean;
  element?: ElementMetadata;
  selectors?: GeneratedSelector[];
  error?: string;
  errorDetails?: {
    category: string;
    severity: string;
    recoverable: boolean;
    troubleshooting: string[];
    context?: any;
  };
  metadata?: {
    executionTime?: number;
    connectionId?: string;
    timestamp?: string;
    preferences?: SelectorPreferences;
  };
}

/**
 * Metadata about a DOM element
 */
export interface ElementMetadata {
  tagName: string;
  attributes: Record<string, string>;
  textContent: string;
  boundingBox: BoundingBox;
  isVisible: boolean;
  isInteractable: boolean;
  parentContext?: ElementMetadata;
}

/**
 * Generated CSS selector with metadata
 */
export interface GeneratedSelector {
  selector: string;
  type: 'id' | 'class' | 'attribute' | 'structural';
  reliability: number;
  description: string;
}

/**
 * Bounding box coordinates and dimensions
 */
export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Browser connection information
 */
export interface BrowserConnection {
  id: string;
  websocketUrl: string;
  isConnected: boolean;
  tabs: TabInfo[];
  lastActivity: Date;
}

/**
 * Information about a browser tab
 */
export interface TabInfo {
  id: string;
  url: string;
  title: string;
  isActive: boolean;
}

/**
 * MCP Tool interface
 */
export interface MCPTool {
  name: string;
  description: string;
  inputSchema: any;
  execute(params: any): Promise<ToolResult>;
}

/**
 * Tool execution result
 */
export interface ToolResult {
  content: Array<{
    type: 'text' | 'image' | 'resource';
    text?: string;
    data?: string;
    mimeType?: string;
  }>;
  isError?: boolean;
}

/**
 * Chrome DevTools Protocol types
 */
export interface CDPMessage {
  id: number;
  method: string;
  params?: any;
}

export interface CDPResponse {
  id: number;
  result?: any;
  error?: {
    code: number;
    message: string;
    data?: any;
  };
}

export interface CDPEvent {
  method: string;
  params?: any;
}

/**
 * Connection state and configuration
 */
export interface ConnectionConfig {
  websocketUrl: string;
  reconnectAttempts?: number;
  reconnectDelay?: number;
  connectionTimeout?: number;
  commandTimeout?: number;
}

export interface ConnectionState {
  isConnected: boolean;
  reconnectAttempts: number;
  lastError?: string;
  lastActivity: Date;
}

/**
 * Click tracking types
 */
export interface ClickEventData {
  timestamp: number;
  coordinates: { x: number; y: number };
  elementSnapshot: {
    tagName: string;
    attributes: Record<string, string>;
    textContent: string;
    boundingBox: {
      x: number;
      y: number;
      width: number;
      height: number;
    };
  };
}

/**
 * Tracking session configuration
 */
export interface TrackingSessionConfig {
  connectionId: string;
  outputDirectory: string;
  selectorPreferences?: SelectorPreferences;
  enableConsoleLogging: boolean;
  chromeExecutablePath?: string;
  debounceMs?: number;
  maxQueueSize?: number;
  batchSize?: number;
}