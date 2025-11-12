# DOM Element Selector - MCP Click Tracker

A tool that captures user clicks and generates reliable CSS selectors for test automation, powered by chrome-devtools-mcp.

## Features

- ✅ **MCP-Powered**: Uses chrome-devtools-mcp for reliable browser interaction
- ✅ **Smart Selectors**: Prioritizes stable attributes (data-*, aria-label) over random IDs
- ✅ **High Reliability**: 95% reliability scores for generated selectors
- ✅ **Playwright Ready**: Auto-generates Playwright test files
- ✅ **JSON Export**: Complete selector data in JSON format

## Quick Start

### 1. Install Dependencies

```bash
npm install
npm run build
```

### 2. Setup Chrome DevTools MCP

Make sure you have chrome-devtools-mcp configured in your MCP settings.

### 3. Run the Tracker

```bash
node mcp-click-tracker.mjs [URL]
```

Then ask your AI assistant:
> "Use chrome-devtools-mcp to track clicks on this page. Inject tracking, let me click, then save the selectors."

### 4. Click Around

Click on elements you want to capture (buttons, links, etc.)

### 5. Get Results

The AI will save:
- `selectors/TIMESTAMP.json` - Complete selector data
- `selectors/TIMESTAMP.spec.ts` - Ready-to-use Playwright tests

## Example Output

```typescript
test('Element 1: button with text "Add to Cart"', async ({ page }) => {
  // Recommended selector (reliability: 95%)
  const element = page.locator('button[data-value="add-to-cart"]');
  await element.click();
});
```

## How It Works

1. **Inject Tracking**: JavaScript is injected into the page to capture clicks
2. **Capture Data**: Each click captures element attributes, text, and position
3. **Generate Selectors**: Smart algorithm creates multiple selector options
4. **Rank by Reliability**: Selectors are scored based on stability
5. **Export**: JSON and Playwright test files are generated

## Selector Priority

1. **Data attributes** (95%) - `button[data-value="..."]`
2. **ARIA labels** (85%) - `button[aria-label="..."]`
3. **Stable IDs** (90%) - `#user-profile-button`
4. **Unique classes** (80%) - `button.submit-button`
5. **Random IDs** (50%) - `#a63e5361-f550-481d` (flagged as unstable)

## Requirements

- Node.js 18+
- Chrome browser
- chrome-devtools-mcp configured
- AI assistant with MCP access

## Project Structure

```
├── src/                    # TypeScript source
│   ├── tracking/          # Click tracking logic
│   ├── browser/           # Browser connection (legacy)
│   └── types/             # Type definitions
├── selectors/             # Generated selector files
├── mcp-click-tracker.mjs  # Main entry point
└── package.json
```

## Documentation

- [Quick Reference](./QUICK_REFERENCE.md) - Common commands and workflows
- [Auto Tracking Guide](./AUTO_TRACKING_GUIDE.md) - Detailed usage guide

## License

MIT
