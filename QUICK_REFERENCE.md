# Quick Reference

## Automated Mode (Recommended)

### One Command - Everything Automatic

```bash
node auto-track.mjs [URL]
```

**That's it!** The tool:
- Launches Chrome
- Tracks clicks
- Saves selectors every 5 seconds
- Stops when you close Chrome

### Example

```bash
# Default demo site
node auto-track.mjs

# Custom URL
node auto-track.mjs https://example.com
```

### What You Do

1. Run the command
2. Click elements in the browser
3. Close Chrome when done

### What You Get

- `selectors/auto-TIMESTAMP.json` - Complete data
- `selectors/auto-TIMESTAMP.spec.ts` - Playwright tests

## Manual MCP Mode

For more control or AI-assisted tracking:

```bash
node mcp-click-tracker.mjs [URL]
```

Then ask your AI assistant:
> "Track clicks using chrome-devtools-mcp"

## Output Files

### JSON Format
```json
{
  "sessionId": "auto-1234567890",
  "totalElements": 4,
  "selectors": [
    {
      "elementIndex": 1,
      "recommendedSelector": "button[data-value='add-to-cart']",
      "generatedSelectors": [...]
    }
  ]
}
```

### Playwright Test
```typescript
test('Element 1: button "Add to Cart"', async ({ page }) => {
  const element = page.locator('button[data-value="add-to-cart"]');
  await element.click();
});
```

## Selector Examples

### High Reliability (95%)
```typescript
page.locator('button[data-value="add-to-cart"]')
page.locator('button[data-testid="submit"]')
```

### Good Reliability (85%)
```typescript
page.locator('button[aria-label="Close"]')
page.locator('input[name="email"]')
```

### Medium Reliability (75-80%)
```typescript
page.locator('button.submit-button')
page.locator('#user-profile')  // if stable
```

### Low Reliability (50%)
```typescript
page.locator('#a63e5361-f550')  // random UUID - avoid!
```

## Common Commands

### Start Tracking
```bash
node auto-track.mjs
```

### Stop Tracking
- Close Chrome window, or
- Press `Ctrl+C` in terminal

### Check Output
```bash
ls selectors/
```

### View Latest Results
```bash
# Windows
type selectors\auto-*.json | tail -1

# Mac/Linux
cat selectors/auto-*.json | tail -1
```

## Tips

### For Best Results
- ✅ Click slowly (one click per second)
- ✅ Wait 5 seconds before closing Chrome
- ✅ Click on unique, meaningful elements
- ✅ Avoid clicking the same element repeatedly

### Selector Quality
- ✅ Prefer data attributes: `data-value`, `data-testid`
- ✅ Use ARIA labels: `aria-label`, `aria-describedby`
- ✅ Avoid random IDs: UUIDs, timestamps
- ✅ Avoid utility classes: Tailwind, Bootstrap

## Troubleshooting

### Chrome doesn't open
```bash
# Check Chrome path
"C:\Program Files\Google\Chrome\Application\chrome.exe" --version

# Or specify custom path in auto-track.mjs
```

### No clicks captured
- Make sure you're clicking in the correct Chrome window
- Wait 5 seconds for auto-save
- Check console for errors

### Files not saving
- Check `selectors/` folder exists
- Verify write permissions
- Look for error messages in console

### Selectors not working in tests
- Check reliability score (aim for 80%+)
- Try alternative selectors
- Page may have changed since capture

## Advanced Usage

### Multiple Sessions
Each run creates new files - no conflicts!

```bash
node auto-track.mjs https://site1.com
# Close Chrome
node auto-track.mjs https://site2.com
# Close Chrome
```

### Integrate with Tests
```typescript
import { test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('https://your-app.com');
});

// Paste generated tests here
```

### Custom Polling Interval
Edit `auto-track.mjs`:
```javascript
const POLL_INTERVAL = 3000; // Check every 3 seconds
```

## Keyboard Shortcuts

- `Ctrl+C` - Stop tracking and save
- Close Chrome - Stop tracking and save

## File Naming

Format: `auto-TIMESTAMP.{json,spec.ts}`

Example:
- `auto-1762942760591.json`
- `auto-1762942760591.spec.ts`

## Support

For issues:
1. Check console output for errors
2. Verify Chrome is installed
3. Try with default URL first
4. Check README.md for details
