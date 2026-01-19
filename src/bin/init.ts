#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function init() {
    console.log('🚀 Initializing ez-dom-selector...');

    const cwd = process.cwd();
    const cursorDir = path.join(cwd, '.cursor');
    const selectorsDir = path.join(cwd, 'selectors');

    // Create .cursor directory if it doesn't exist
    if (!fs.existsSync(cursorDir)) {
        console.log(`📁 Creating directory: ${cursorDir}`);
        fs.mkdirSync(cursorDir, { recursive: true });
    }

    // Create selectors directory if it doesn't exist
    if (!fs.existsSync(selectorsDir)) {
        console.log(`📁 Creating directory: ${selectorsDir}`);
        fs.mkdirSync(selectorsDir, { recursive: true });
    }

    // Find the assets directory relative to this script
    // In dev: src/assets
    // In prod (dist): ../src/assets or similar structure depending on build
    // We'll try to locate it relative to the package root

    // Assuming the structure:
    // dist/bin/init.js (where we are running)
    // src/assets/commands
    // or packaged assets folder

    // We need to ensure assets are included in the build or package
    const sourceAssetsDir = path.resolve(__dirname, '..', '..', 'src', 'assets', 'commands');
    const targetCommandsDir = path.join(cursorDir, 'commands');

    if (fs.existsSync(sourceAssetsDir)) {
        console.log(`📦 Copying assets from ${sourceAssetsDir} to ${targetCommandsDir}`);

        if (!fs.existsSync(targetCommandsDir)) {
            fs.mkdirSync(targetCommandsDir, { recursive: true });
        }

        const files = fs.readdirSync(sourceAssetsDir);
        for (const file of files) {
            if (file.endsWith('.md')) {
                const srcPath = path.join(sourceAssetsDir, file);
                const destPath = path.join(targetCommandsDir, file);
                fs.copyFileSync(srcPath, destPath);
                console.log(`   - Copied ${file}`);
            }
        }
    } else {
        // If not found in standard dev location, look in dist/assets if we copied them during build
        // For now, let's warn if we can't find them, but in a real npm package we'd ensure they are bundled
        console.warn(`⚠️  Warning: Assets directory not found at ${sourceAssetsDir}.`);
        console.warn('   Ensure you include src/assets in your package files.');
    }

    // Create a config file or similar if needed
    const configFile = path.join(cwd, 'dom-selector.config.json');
    if (!fs.existsSync(configFile)) {
        const config = {
            outputDir: "./selectors",
            autoTrack: true
        };
        fs.writeFileSync(configFile, JSON.stringify(config, null, 2));
        console.log(`📄 Created default config: ${configFile}`);
    }

    console.log('\n✅ Initialization complete!');
    console.log('👉 You can now run the MCP server or auto-tracking tools.');
    console.log('   The .cursor/commands folder now contains the "dom-selector" agent instructions.');
}

init().catch(console.error);
