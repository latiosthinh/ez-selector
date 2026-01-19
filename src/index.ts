import { MCPServer } from './server/MCPServer.js';

async function main() {
    const server = new MCPServer();
    await server.start();
}

main().catch((error) => {
    console.error('Fatal error in main():', error);
    process.exit(1);
});
