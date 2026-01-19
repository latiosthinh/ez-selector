# DOM Element Selector - MCP & AI Agent

Capture user clicks and generate reliable CSS selectors for test automation - **optimized for AI Agents!**

This tool is designed to work seamlessly with **Cursor** (and other AI agents) to automate the creation of robust Playwright tests.

## 🚀 Quick Start (AI-First)

The easiest way to get started is to let the tool configure your environment for your AI agent.

### 1. Initialize Project
Run this command in your project root:

```bash
npx ez-locator init
```

This will:
1. Create a `.cursor/commands/dom-selector.md` rule file (teaching your AI agent how to use this tool).
2. Create a `selectors/` directory for output.
3. Configure your environment.

### 2. Use with Cursor
Open your **Cursor Command Palette** (Cmd+K or Ctrl+K) or **Chat** and simply ask:

> "Use the dom-selector rule to track clicks on https://example.com"

Your AI agent will then:
1. Launch the tracking tool automatically.
2. Wait for you to interact with the website.
3. Analyze the captured clicks.
4. Generate high-quality Playwright code for you.

---

## 🛠️ Manual Usage

If you prefer to run the tool manually without an AI agent:

```bash
# Track clicks on any website
node auto-track.mjs https://example.com
```

1. **Launch**: Chrome opens automatically.
2. **Click**: Interact with the page.
3. **Save**: Selectors are auto-saved to `./selectors/` every 5 seconds.
4. **Stop**: Close Chrome or press `Ctrl+C`.

---

## 📦 Output

Two files are generated in the `selectors/` directory:
- `auto-TIMESTAMP.json`: Raw data containing all potential selectors (Data attributes, ARIA, IDs, etc.).
- `auto-TIMESTAMP.spec.ts`: A Generated Playwright test skeleton.

**Note on Reliability**: The tool provides a list of candidate selectors. It is recommended to use an AI agent to analyze these candidates and pick the most robust one for your specific testing needs.

---

## 🔧 MCP Server Integration

This tool acts as a **Model Context Protocol (MCP)** server, exposing tools to your AI agent:

- **`start_auto_tracking`**: Launches the browser and begins recording.
- **`analyze_selectors`**: Suggests best selectors based on DOM attributes.

To start the MCP server locally:
```bash
npm start
```

---

## Project Structure

```
├── .cursor/commands/       # AI Agent instructions (created by init)
├── selectors/              # Output directory for JSON/Spec files
├── auto-track.mjs          # Core tracking script
├── src/
│   ├── tools/              # MCP Tools implementation
│   ├── server/             # MCP Server logic
│   └── bin/                # CLI entry points
└── dist/                   # Compiled code
```

## Troubleshooting

### Chrome doesn't open?
- Ensure Chrome is installed.
- Check the `selectors/auto-track.log` file for error details.

### No clicks captured?
- Ensure you are interacting with the specific Chrome window launched by the tool.
- The tool uses a real-time push mechanism, so clicks should appear instantly in the log.

## License

MIT
