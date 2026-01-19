import { spawn, ChildProcess } from 'child_process';
import * as path from 'path';
import * as fs from 'fs';
import { fileURLToPath } from 'url';

/**
 * Tool for starting the auto-tracking process
 * wraps the auto-track.mjs script execution
 */
export class StartAutoTrackingTool {
    name = 'start_auto_tracking';
    description = 'Start the automated click tracking session. This launches a Chrome instance (if not connected) and begins recording clicks to files.';

    inputSchema = {
        type: 'object',
        properties: {
            targetUrl: {
                type: 'string',
                description: 'The URL to navigate to and track'
            },
            outputDir: {
                type: 'string',
                description: 'Directory to save tracking files',
                default: './selectors'
            }
        },
        required: ['targetUrl']
    };

    execute(args: any): { content: { type: string; text: string }[] } {
        try {
            const { targetUrl, outputDir } = args;

            // We'll spawn the existing auto-track.mjs script
            // This is the most reliable way to preserve the exact functionality 
            // of the working script we just fixed.

            // Resolve path relative to this file's location (dist/tools/StartAutoTrackingTool.js)
            // We need to go up two levels to reach the project root where auto-track.mjs resides
            const __filename = fileURLToPath(import.meta.url);
            const __dirname = path.dirname(__filename);
            // dist/tools -> dist -> root
            let scriptPath = path.resolve(__dirname, '../../auto-track.mjs');

            // Fallback: check current working directory if not found relative to module
            if (!fs.existsSync(scriptPath)) {
                const cwdPath = path.resolve(process.cwd(), 'auto-track.mjs');
                if (fs.existsSync(cwdPath)) {
                    scriptPath = cwdPath;
                } else {
                    // Debug info
                    console.error(`Could not find auto-track.mjs. Checked: \n1. ${scriptPath}\n2. ${cwdPath}`);
                    throw new Error(`Auto-track script not found. Looked at: ${scriptPath}`);
                }
            }

            // Prepare output directory
            const resolvedOutputDir = path.resolve(process.cwd(), outputDir || './selectors');
            if (!fs.existsSync(resolvedOutputDir)) {
                fs.mkdirSync(resolvedOutputDir, { recursive: true });
            }

            const logPath = path.join(resolvedOutputDir, 'auto-track.log');
            const logStream = fs.openSync(logPath, 'a');

            // Start the process detached so it keeps running
            const child = spawn('node', [scriptPath, targetUrl], {
                detached: true,
                stdio: ['ignore', logStream, logStream], // Redirect output to log file
                cwd: process.cwd(),
                env: { ...process.env, OUTPUT_DIR: resolvedOutputDir }
            });

            child.unref();

            return {
                content: [
                    {
                        type: 'text',
                        text: `Started auto-tracking session for ${targetUrl}.\nProcess ID: ${child.pid}\nOutput Directory: ${resolvedOutputDir}\nLog File: ${logPath}\n\nCheck the output directory for captured selectors (JSON/Spec files) after clicking elements and closing the browser.`
                    }
                ]
            };
        } catch (error: any) {
            return {
                content: [
                    {
                        type: 'text',
                        text: `Failed to start tracking: ${error.message}`
                    }
                ]
            };
        }
    }
}
