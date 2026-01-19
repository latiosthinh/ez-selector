#!/usr/bin/env node

/**
 * Fully Automated Click Tracker (FIXED VERSION)
 * 
 * Usage: node auto-track.mjs [URL]
 * 
 * What it does:
 * 1. Launches Chrome with debugging enabled
 * 2. Navigates to target URL
 * 3. Injects click tracking into page (with page reload)
 * 4. Monitors clicks in real-time
 * 5. Auto-saves selectors every 5 seconds
 * 6. Stops when Chrome closes or Ctrl+C
 * 
 * Key Fix: Uses Page.addScriptToEvaluateOnNewDocument + reload
 * to properly inject into page context (not isolated context)
 */

import { spawn } from 'child_process';
import { FileWriter } from './dist/tracking/FileWriter.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Configuration
const TARGET_URL = process.argv[2] || 'https://www.northshorecare.com/adult-diapers/adult-diapers-with-tabs/northshore-megamax-tab-style-briefs';
const OUTPUT_DIR = process.env.OUTPUT_DIR || './selectors';
const CHROME_PORT = 9222;
const POLL_INTERVAL = 5000; // Check for new clicks every 5 seconds
const CHROME_USER_DATA = path.join(process.env.TEMP || '/tmp', `chrome-auto-track-${Date.now()}`);

console.log('🚀 Automated Click Tracker\n');
console.log(`📍 Target URL: ${TARGET_URL}`);
console.log(`📁 Output: ${OUTPUT_DIR}\n`);

let chromeProcess = null;
let sessionId = null;
let fileWriter = null;
let lastClickCount = 0;
let isTracking = false;

// Launch Chrome with debugging
async function launchChrome() {
  console.log('1️⃣  Launching Chrome with debugging...');

  const chromeArgs = [
    `--remote-debugging-port=${CHROME_PORT}`,
    `--user-data-dir=${CHROME_USER_DATA}`,
    '--no-first-run',
    '--no-default-browser-check',
    TARGET_URL
  ];

  const chromePath = process.platform === 'win32'
    ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
    : process.platform === 'darwin'
      ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
      : 'google-chrome';

  chromeProcess = spawn(chromePath, chromeArgs, {
    detached: false,
    stdio: 'ignore'
  });

  chromeProcess.on('exit', () => {
    console.log('\n🛑 Chrome closed - Finalizing...');
    finalize();
  });

  // Wait for Chrome to start
  await new Promise(resolve => setTimeout(resolve, 3000));
  console.log('✅ Chrome launched\n');
}

// Get WebSocket URL for the page
async function getWebSocketUrl() {
  try {
    const response = await fetch(`http://localhost:${CHROME_PORT}/json`);
    const pages = await response.json();
    console.log(`   Found ${pages.length} target(s)`);

    // Filter for actual pages (ignore background pages, service workers, etc)
    const candidates = pages.filter(p => p.type === 'page');
    console.log(`   Found ${candidates.length} page(s)`);

    candidates.forEach((p, i) => {
      console.log(`   [${i}] ${p.url.substring(0, 100)}...`);
    });

    // Try to find the page matching our target URL
    let page = candidates.find(p => p.url.includes(TARGET_URL) || TARGET_URL.includes(p.url));

    if (!page && candidates.length > 0) {
      console.log('   Target URL not found in pages, using first available page');
      page = candidates[0];
    }

    if (!page) {
      throw new Error('No page found');
    }

    console.log(`   👉 Attaching to: ${page.url.substring(0, 80)}...`);
    return page.webSocketDebuggerUrl;
  } catch (error) {
    console.error('   Error getting WebSocket URL:', error.message);
    throw error;
  }
}

// Connect to Chrome via WebSocket
async function connectToChrome() {
  console.log('2️⃣  Connecting to Chrome...');

  const wsUrl = await getWebSocketUrl();
  if (!wsUrl) {
    throw new Error('Could not find Chrome page');
  }

  const WebSocket = (await import('ws')).default;
  const ws = new WebSocket(wsUrl);

  return new Promise((resolve, reject) => {
    ws.on('open', () => {
      console.log('✅ Connected to Chrome\n');
      resolve(ws);
    });
    ws.on('error', reject);
  });
}

// Send CDP command
let messageId = 0;
async function sendCommand(ws, method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++messageId;
    const message = JSON.stringify({ id, method, params });

    const handler = (data) => {
      const response = JSON.parse(data);
      if (response.id === id) {
        ws.removeListener('message', handler);
        if (response.error) {
          reject(new Error(response.error.message));
        } else {
          resolve(response.result);
        }
      }
    };

    ws.on('message', handler);
    ws.send(message);
  });
}

// Setup binding for real-time communication
async function setupBinding(ws) {
  await sendCommand(ws, 'Runtime.enable');
  await sendCommand(ws, 'Runtime.addBinding', { name: 'onTrackedClick' });

  // Handle incoming binding calls
  ws.on('message', (data) => {
    try {
      const response = JSON.parse(data);
      if (response.method === 'Runtime.bindingCalled' && response.params.name === 'onTrackedClick') {
        const clickData = JSON.parse(response.params.payload);

        // Add to our local list
        allClicks.push(clickData);

        console.log(`⚡ received click: ${clickData.elementSnapshot.tagName}`);
      }
    } catch (e) {
      // Ignore parse errors for non-binding messages
    }
  });
}

// Global store for clicks
const allClicks = [];

// Inject tracking script using Page.addScriptToEvaluateOnNewDocument
async function injectTracking(ws) {
  console.log('3️⃣  Injecting click tracking...');

  // Setup the binding communication channel first
  await setupBinding(ws);

  const script = `
(function() {
  if (window.__autoTrack) return;
  
  window.__autoTrack = {
    handler: function(event) {
      try {
        const element = event.target;
        const rect = element.getBoundingClientRect();
        
        // Basic safe serialization
        const data = {
          timestamp: Date.now(),
          coordinates: { x: event.clientX, y: event.clientY },
          elementSnapshot: {
            tagName: element.tagName ? element.tagName.toLowerCase() : 'unknown',
            attributes: {},
            textContent: (element.textContent || '').trim().substring(0, 200),
            boundingBox: {
              x: rect.x, y: rect.y, width: rect.width, height: rect.height
            }
          }
        };
        
        if (element.attributes) {
          for (let i = 0; i < element.attributes.length; i++) {
            const attr = element.attributes[i];
            data.elementSnapshot.attributes[attr.name] = attr.value;
          }
        }
        
        // Send to Node.js immediately
        if (window.onTrackedClick) {
          window.onTrackedClick(JSON.stringify(data));
        }
        
        console.log('[AutoTrack] Click sent');
      } catch (e) {
        console.error('[AutoTrack] Error handling click:', e);
      }
    }
  };
  
  document.addEventListener('click', window.__autoTrack.handler.bind(window.__autoTrack), true);
  console.log('[AutoTrack] Initialized');
})();
`;

  try {
    // Enable Page domain
    await sendCommand(ws, 'Page.enable');

    // Add script to run on every page load
    await sendCommand(ws, 'Page.addScriptToEvaluateOnNewDocument', {
      source: script
    });

    // Reload the page to inject the script
    console.log('   Reloading page to activate tracking...');
    await sendCommand(ws, 'Page.reload', { ignoreCache: false });

    // Wait for page to reload
    await new Promise(resolve => setTimeout(resolve, 3000));

    console.log('✅ Click tracking active\n');
  } catch (error) {
    console.error('   Error injecting script:', error.message);
    throw error;
  }
}

// Generate selectors from element data
function generateSelectors(element) {
  const selectors = [];
  const attrs = element.attributes;

  // 1. Data attributes (often most stable for testing)
  Object.keys(attrs).forEach(key => {
    if (key.startsWith('data-')) {
      selectors.push({
        selector: `${element.tagName}[${key}="${attrs[key]}"]`,
        type: 'attribute',
        description: `Data attribute: ${key}`
      });
    }
  });

  // 2. ARIA label
  if (attrs['aria-label']) {
    selectors.push({
      selector: `${element.tagName}[aria-label="${attrs['aria-label']}"]`,
      type: 'attribute',
      description: 'ARIA label'
    });
  }

  // 3. ID
  if (attrs.id) {
    selectors.push({
      selector: `#${attrs.id}`,
      type: 'id',
      description: 'ID attribute'
    });
  }

  // 4. Name attribute
  if (attrs.name) {
    selectors.push({
      selector: `${element.tagName}[name="${attrs.name}"]`,
      type: 'attribute',
      description: 'Name attribute'
    });
  }

  // 5. Fallback class
  if (attrs.class) {
    selectors.push({
      selector: `${element.tagName}.${attrs.class.split(' ')[0]}`,
      type: 'class',
      description: 'Primary Class'
    });
  }

  // No numeric sorting - preserve the priority order defined above
  return selectors;
}

// Save clicks to files
async function saveClicks(clicks) {
  if (clicks.length === 0) return;

  const selectors = clicks.map((click, index) => {
    const generatedSelectors = generateSelectors(click.elementSnapshot);

    return {
      timestamp: new Date(click.timestamp).toISOString(),
      elementIndex: index + 1,
      element: {
        ...click.elementSnapshot,
        isVisible: true,
        isInteractable: true
      },
      generatedSelectors,
      recommendedSelector: generatedSelectors[0]?.selector || click.elementSnapshot.tagName
    };
  });

  // Save JSON
  const jsonData = {
    sessionId,
    startTime: new Date().toISOString(),
    connectionId: 'auto-track',
    totalElements: clicks.length,
    selectors
  };

  const jsonPath = path.join(OUTPUT_DIR, `${sessionId}.json`);
  await fs.promises.writeFile(jsonPath, JSON.stringify(jsonData, null, 2));

  // Generate Playwright test
  let testContent = `import { test, expect } from '@playwright/test';\n\n`;
  testContent += `/**\n * Auto-generated Playwright test\n`;
  testContent += ` * Session: ${sessionId}\n`;
  testContent += ` * Total elements: ${clicks.length}\n */\n\n`;
  testContent += `test.describe('Auto-tracked Clicks', () => {\n\n`;

  selectors.forEach((sel, index) => {
    const text = (sel.element.textContent || '').substring(0, 50).replace(/\n/g, ' ');
    testContent += `  test('Element ${index + 1}: ${sel.element.tagName} "${text}"', async ({ page }) => {\n`;

    if (sel.generatedSelectors.length > 0) {
      testContent += `    // Candidate: ${sel.generatedSelectors[0].description}\n`;
      testContent += `    const element = page.locator('${sel.generatedSelectors[0].selector}');\n`;

      // List alternatives
      if (sel.generatedSelectors.length > 1) {
        testContent += `    \n    // Other candidates:\n`;
        sel.generatedSelectors.slice(1).forEach(alt => {
          testContent += `    // page.locator('${alt.selector}') // ${alt.description}\n`;
        });
      }
      testContent += `    \n    await element.click();\n`;
    } else {
      testContent += `    // NO GOOD SELECTOR FOUND\n`;
      testContent += `    // await page.locator('???').click();\n`;
    }

    testContent += `  });\n\n`;
  });

  testContent += `});\n`;

  const tsPath = path.join(OUTPUT_DIR, `${sessionId}.spec.ts`);
  await fs.promises.writeFile(tsPath, testContent);
}

// Monitor clicks and auto-save
async function monitorClicks(ws) {
  console.log('4️⃣  Monitoring clicks (auto-saving every 5 seconds)...\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('👆 Click elements in the browser!');
  console.log('⚡ Clicks are captured in real-time');
  console.log('🛑 Close Chrome when done');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  isTracking = true;

  while (isTracking) {
    try {
      await new Promise(resolve => setTimeout(resolve, POLL_INTERVAL));

      if (allClicks.length > lastClickCount) {
        const newClicks = allClicks.length - lastClickCount;
        console.log(`📊 Captured ${allClicks.length} clicks (+${newClicks} new)`);

        await saveClicks(allClicks);
        console.log(`💾 Saved to ${sessionId}.json and ${sessionId}.spec.ts`);

        lastClickCount = allClicks.length;
      }
    } catch (error) {
      if (isTracking) {
        console.error('Error monitoring clicks:', error.message);
      }
      break;
    }
  }
}

// Finalize and cleanup
async function finalize() {
  isTracking = false;

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('✅ Session Complete!');
  console.log(`📊 Total clicks captured: ${lastClickCount}`);

  if (lastClickCount > 0) {
    console.log(`📁 Files saved:`);
    console.log(`   - ${sessionId}.json`);
    console.log(`   - ${sessionId}.spec.ts`);
  } else {
    console.log(`⚠️  No clicks captured (no files saved)`);
    console.log(`   Tip: Ensure you are interacting with the launched Chrome window`);
  }

  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  // Cleanup temp directory
  try {
    // Wait a bit for any pending writes
    await new Promise(resolve => setTimeout(resolve, 500));
    await fs.promises.rm(CHROME_USER_DATA, { recursive: true, force: true });
  } catch (e) {
    // Ignore cleanup errors
  }

  process.exit(0);
}

// Main execution
async function main() {
  try {
    // Initialize session
    sessionId = `auto-${Date.now()}`;
    fileWriter = new FileWriter(OUTPUT_DIR);

    // Ensure output directory exists
    await fs.promises.mkdir(OUTPUT_DIR, { recursive: true });

    // Launch Chrome
    await launchChrome();

    // Connect to Chrome
    const ws = await connectToChrome();

    // Inject tracking
    await injectTracking(ws);

    // Monitor clicks
    await monitorClicks(ws);

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error.stack);

    if (chromeProcess) {
      chromeProcess.kill();
    }

    process.exit(1);
  }
}

// Handle Ctrl+C
process.on('SIGINT', () => {
  console.log('\n\n⌨️  Ctrl+C detected - Stopping...');
  if (chromeProcess) {
    chromeProcess.kill();
  }
  finalize();
});

// Start
main();
