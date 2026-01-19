# Auto-Track Fix Documentation

## Problem

The original `auto-track.mjs` had these issues:
1. ❌ Chrome opened but no clicks were tracked
2. ❌ No JSON/TypeScript files were generated
3. ❌ Mouse clicks were not recorded

## Root Cause

The script was using `Runtime.evaluate()` to inject the tracking code, which executes in an **isolated context** separate from the actual page. This means:

- The injected `window.__autoTrack` object existed only in the isolated context
- The page's actual `window` object never received the click listener
- Clicks on the page were never captured

## Solution

Changed the injection method to use `Page.addScriptToEvaluateOnNewDocument()` + page reload:

### Before (Broken):
```javascript
await sendCommand(ws, 'Runtime.evaluate', {
  expression: script,
  returnByValue: true
});
```

### After (Fixed):
```javascript
// 1. Enable Page domain
await sendCommand(ws, 'Page.enable');

// 2. Register script to run on page load
await sendCommand(ws, 'Page.addScriptToEvaluateOnNewDocument', {
  source: script
});

// 3. Reload page to inject script into actual page context
await sendCommand(ws, 'Page.reload', { ignoreCache: false });
```

## How It Works Now

1. **Launch Chrome** - Opens Chrome with `--remote-debugging-port=9222`
2. **Connect** - Establishes WebSocket connection to Chrome DevTools Protocol
3. **Register Script** - Tells Chrome to run tracking script on next page load
4. **Reload Page** - Triggers page reload, injecting script into real page context
5. **Track Clicks** - Now clicks are captured because listener is on actual page
6. **Monitor** - Polls every 5 seconds for new clicks
7. **Auto-Save** - Generates JSON and Playwright test files automatically

## Usage

```bash
# Default URL (NorthShore Care)
node auto-track.mjs

# Custom URL
node auto-track.mjs https://example.com

# Test it
node test-auto-track.mjs
```

## Output Files

For each session, generates:
- `selectors/auto-{timestamp}.json` - Complete click data with selectors
- `selectors/auto-{timestamp}.spec.ts` - Ready-to-run Playwright tests

## Verification

You'll know it's working when you see:
```
✅ Click tracking active

4️⃣  Monitoring clicks (auto-saving every 5 seconds)...
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
👆 Click elements in the browser!
💾 Selectors auto-save in real-time
🛑 Close Chrome when done
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📊 Captured 1 clicks (+1 new)
💾 Saved to auto-1731456789.json and auto-1731456789.spec.ts
```

## Technical Details

### CDP Context Types

Chrome DevTools Protocol has multiple execution contexts:

1. **Main Page Context** (contextId: 1)
   - The actual page's JavaScript environment
   - Where user scripts run
   - Where we NEED to inject tracking

2. **Isolated Context** (created by extensions/devtools)
   - Separate from page
   - Cannot access page's window object
   - Where `Runtime.evaluate()` runs by default

### Why Page Reload?

`Page.addScriptToEvaluateOnNewDocument()` only affects **future** page loads. To inject into the current page, we must:
1. Register the script
2. Reload the page
3. Script runs during page load in main context

### Alternative Approaches

Other methods that could work:
- `Page.createIsolatedWorld()` + `Runtime.evaluate()` with specific contextId
- Browser extension with content scripts
- MCP chrome-devtools tools (what we used in previous session)

## Comparison with MCP Approach

| Method | Pros | Cons |
|--------|------|------|
| **CDP Direct** (this fix) | Standalone, no dependencies | Requires page reload |
| **MCP Tools** | More reliable, no reload | Requires MCP server setup |

## Files Modified

- `auto-track.mjs` - Fixed injection method
- Added `AUTO_TRACK_FIX.md` - This documentation
- Added `test-auto-track.mjs` - Quick test script

## Next Steps

1. Test with your target URL
2. Click around the page
3. Watch console for "📊 Captured X clicks"
4. Check `./selectors/` for generated files
5. Run the generated Playwright tests

## Troubleshooting

**No clicks captured?**
- Check browser console (F12) for `[AutoTrack]` messages
- Verify page reloaded after "Click tracking active"
- Try clicking different elements

**Chrome won't launch?**
- Check Chrome path in script (line ~60)
- Try running Chrome manually first
- Verify port 9222 is available

**Files not saving?**
- Check `./selectors/` directory exists
- Verify write permissions
- Look for error messages in console
