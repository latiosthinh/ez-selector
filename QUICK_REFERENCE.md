# Quick Reference

## Basic Workflow

### 1. Start Tracking Session

```bash
node mcp-click-tracker.mjs https://example.com
```

### 2. Ask AI Assistant

```
Use chrome-devtools-mcp to:
1. Navigate to the page
2. Inject click tracking
3. Wait for me to click elements
4. Retrieve and save selectors
```

### 3. Click Elements

Click on buttons, links, or any elements you want to capture.

### 4. Tell AI "done"

The AI will retrieve clicks and generate selector files.

## Output Files

- `selectors/TIMESTAMP.json` - Complete data
- `selectors/TIMESTAMP.spec.ts` - Playwright tests

## MCP Commands Used

The AI uses these chrome-devtools-mcp tools:

1. `mcp_chrome_devtools_list_pages` - List browser pages
2. `mcp_chrome_devtools_navigate_page` - Navigate to URL
3. `mcp_chrome_devtools_evaluate_script` - Inject tracking & retrieve clicks

## Selector Examples

### High Reliability (95%)
```typescript
page.locator('button[data-value="add-to-cart"]')
page.locator('button[data-testid="submit-button"]')
```

### Good Reliability (85%)
```typescript
page.locator('button[aria-label="Close dialog"]')
page.locator('input[name="email"]')
```

### Medium Reliability (80%)
```typescript
page.locator('button.submit-button')
page.locator('#user-profile')  // if stable
```

### Low Reliability (50%)
```typescript
page.locator('#a63e5361-f550')  // random ID - avoid!
```

## Tips

- **Prefer data attributes**: `data-value`, `data-testid`, `data-action`
- **Use ARIA labels**: Good for accessibility and testing
- **Avoid random IDs**: UUIDs change on every build
- **Avoid utility classes**: Tailwind/Bootstrap classes are too generic
- **Test selectors**: Verify they work after page updates

## Troubleshooting

### No clicks captured?
- Make sure chrome-devtools-mcp is connected
- Check that tracking script was injected
- Verify you're clicking in the correct browser window

### Selectors not working?
- Check reliability score (aim for 80%+)
- Try alternative selectors provided
- Page structure may have changed

### AI not responding?
- Ensure MCP tools are configured
- Check chrome-devtools-mcp connection
- Restart Chrome with debugging enabled

## Advanced Usage

### Custom URL
```bash
node mcp-click-tracker.mjs https://your-app.com/page
```

### Multiple Sessions
Each run creates a new timestamped file set.

### Integrating with Tests
Copy the generated `.spec.ts` file to your test suite and add navigation:

```typescript
test.beforeEach(async ({ page }) => {
  await page.goto('https://your-app.com');
});
```

## Support

For issues or questions, check the main README.md or documentation in `/docs`.
