import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { SelectorAnalysisTool } from '../tools/SelectorAnalysisTool.js';
import { StartAutoTrackingTool } from '../tools/StartAutoTrackingTool.js';

export class MCPServer {
    private server: Server;
    private selectorTool: SelectorAnalysisTool;
    private startTrackingTool: StartAutoTrackingTool;

    constructor() {
        this.server = new Server(
            {
                name: 'dom-element-selector-mcp',
                version: '1.0.0',
            },
            {
                capabilities: {
                    tools: {},
                },
            }
        );

        this.selectorTool = new SelectorAnalysisTool();
        this.startTrackingTool = new StartAutoTrackingTool();
        this.setupHandlers();
    }

    private setupHandlers() {
        this.server.setRequestHandler(ListToolsRequestSchema, async () => {
            return {
                tools: [
                    {
                        name: this.selectorTool.name,
                        description: this.selectorTool.description,
                        inputSchema: this.selectorTool.inputSchema
                    },
                    {
                        name: this.startTrackingTool.name,
                        description: this.startTrackingTool.description,
                        inputSchema: this.startTrackingTool.inputSchema
                    }
                ]
            };
        });

        this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
            if (request.params.name === this.selectorTool.name) {
                return this.selectorTool.execute(request.params.arguments);
            }
            if (request.params.name === this.startTrackingTool.name) {
                return this.startTrackingTool.execute(request.params.arguments);
            }
            throw new Error(`Tool not found: ${request.params.name}`);
        });
    }

    async start() {
        const transport = new StdioServerTransport();
        await this.server.connect(transport);
        console.error('DOM Element Selector MCP server running on stdio');
    }
}
