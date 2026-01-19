# DOM Element Selector - Automated Click Tracker

Capture user clicks and generate reliable CSS selectors for test automation - **fully automated!**

## ⚡ Quick Start

**One command - that's it!**

```bash
node auto-track.mjs [URL]
```

That's all! The tool will:
1. ✅ Launch Chrome automatically
2. ✅ Navigate to the URL
3. ✅ Track all your clicks in real-time
4. ✅ Auto-save selectors every 5 seconds
5. ✅ Stop when you close Chrome

## Example

```bash
# Track clicks on any website
node auto-track.mjs https://example.com

# Or use the default demo site
node auto-track.mjs
```

Then just:
- 👆 Click around the page
- 💾 Selectors save automatically
- 🛑 Close Chrome when done

## Output

Two files are generated:
- `selectors/auto-TIMESTAMP.json` - Complete selector data
- `selectors/auto-TIMESTAMP.spec.ts` - Ready-to-use Playwright tests

## Example Output

```typescript
test('Element 1: button "Add to Cart"', async ({ page }) => {
  // Recommended selector (reliability: 95%)
  const element = page.locator('button[data-value="add-to-cart"]');
  await element.click();
});
```

## Features

- ✅ **Fully Automated**: One command, zero interaction needed
- ✅ **Real-time Saving**: Selectors save every 5 seconds
- ✅ **Smart Selectors**: 95% reliability using stable attributes
- ✅ **Playwright Ready**: Auto-generates test files
- ✅ **No Manual Steps**: Everything happens automatically

## How It Works

1. **Launch**: Opens Chrome with debugging enabled
2. **Inject**: Adds click tracking to the page
3. **Monitor**: Watches for clicks every 5 seconds
4. **Save**: Auto-saves JSON + Playwright tests
5. **Stop**: Finalizes when Chrome closes

## Selector Priority

1. **Data attributes** (95%) - `button[data-value="..."]`
2. **ARIA labels** (85%) - `button[aria-label="..."]`
3. **Stable IDs** (90%) - `#user-profile-button`
4. **Name attributes** (75%) - `input[name="email"]`
5. **Random IDs** (50%) - `#uuid-123` (flagged as unstable)

## Requirements

- Node.js 18+
- Chrome browser
- Windows/Mac/Linux

## Installation

```bash
npm install
npm run build
```

## Advanced Usage

### Custom URL
```bash
node auto-track.mjs https://your-app.com/page
```

### Stop Early
Press `Ctrl+C` or close Chrome

### Multiple Sessions
Each run creates new timestamped files

## Project Structure

```
├── auto-track.mjs          # Main automated script
├── src/
│   ├── tracking/
│   │   └── FileWriter.ts   # File I/O
│   ├── types/              # TypeScript types
│   └── utils/              # Utilities
└── selectors/              # Generated files
```

## Alternative: Manual MCP Mode

For more control, use the MCP-based workflow:

```bash
node mcp-click-tracker.mjs
```

Then ask your AI assistant to execute the tracking workflow.

## Documentation

- [Quick Reference](./QUICK_REFERENCE.md) - Common workflows
- [Project Structure](./PROJECT_STRUCTURE.md) - Code organization
- [Project Status](./PROJECT_STATUS.md) - Current status

## Tips

- **Click slowly**: Give the tool time to capture each click
- **Check output**: Files save every 5 seconds
- **Test selectors**: Verify they work after page updates
- **Prefer data attributes**: Most reliable for testing

## Troubleshooting

### Chrome doesn't open?
- Check Chrome is installed at the default location
- Try specifying a custom URL

### No clicks captured?
- Make sure you're clicking in the Chrome window that opened
- Wait 5 seconds for auto-save
- Check the console for errors

### Selectors not working?
- Check reliability score (aim for 80%+)
- Try alternative selectors provided
- Page structure may have changed

## License

MIT
