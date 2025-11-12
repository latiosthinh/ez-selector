# Project Structure

## Minimal MCP Click Tracker

This project has been cleaned to contain only the essential files for MCP-based click tracking.

```
dom-selector/
├── src/
│   ├── tracking/
│   │   ├── FileWriter.ts      # Writes selector files
│   │   └── index.ts            # Module exports
│   ├── types/
│   │   └── index.ts            # TypeScript types
│   └── utils/
│       └── Logger.ts           # Logging utility
├── dist/                       # Compiled JavaScript
├── selectors/                  # Generated selector files
│   ├── 20251112_163055.json   # Example output
│   └── 20251112_163055.spec.ts
├── mcp-click-tracker.mjs       # Main entry point
├── README.md                   # Documentation
├── QUICK_REFERENCE.md          # Quick start guide
├── PROJECT_STATUS.md           # Current status
├── package.json                # Dependencies
└── tsconfig.json               # TypeScript config
```

## What's Included

### Core Files
- **mcp-click-tracker.mjs** - Main script that initializes tracking session
- **src/tracking/FileWriter.ts** - Handles file I/O for selectors
- **src/utils/Logger.ts** - Logging utility
- **src/types/index.ts** - TypeScript type definitions

### Documentation
- **README.md** - Main documentation
- **QUICK_REFERENCE.md** - Quick start guide
- **PROJECT_STATUS.md** - Project status and history

### Configuration
- **package.json** - Node.js dependencies
- **tsconfig.json** - TypeScript compiler settings

### Output
- **selectors/** - Generated selector files (JSON + TypeScript)

## What Was Removed

All non-essential code has been removed:
- ❌ Broken CDP implementation (browser/, server/, tools/)
- ❌ Old tracking code (ClickEventCapture, ClickTrackingSession)
- ❌ Test files and debug scripts
- ❌ Old documentation (docs/, examples/)
- ❌ Backup and broken files

## Dependencies

**Runtime:**
- Node.js 18+
- chrome-devtools-mcp (MCP server)

**Development:**
- TypeScript 5.x
- @modelcontextprotocol/sdk

## Build

```bash
npm install
npm run build
```

This compiles TypeScript to JavaScript in the `dist/` folder.

## Usage

```bash
node mcp-click-tracker.mjs [URL]
```

Then ask your AI assistant to execute the MCP workflow.

## File Sizes

Total essential code: ~500 lines
- FileWriter.ts: ~300 lines
- Logger.ts: ~50 lines
- types/index.ts: ~150 lines

## Maintenance

This minimal structure makes the project:
- ✅ Easy to understand
- ✅ Easy to maintain
- ✅ Easy to extend
- ✅ No dead code
- ✅ Clear purpose

---
*Last updated: 2025-11-12*
