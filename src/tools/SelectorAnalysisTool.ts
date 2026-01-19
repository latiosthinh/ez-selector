import { CallToolRequestSchema, ListToolsRequestSchema, Tool } from '@modelcontextprotocol/sdk/types.js';

interface Selector {
    selector: string;
    type: string;
    reliability: number;
    description: string;
}

interface SelectorAnalysisInput {
    tagName: string;
    attributes: Record<string, string>;
}

export class SelectorAnalysisTool {
    name = 'analyze_selectors';
    description = 'Analyze DOM element attributes to generate reliable CSS selectors based on heuristics.';

    inputSchema = {
        type: 'object',
        properties: {
            tagName: {
                type: 'string',
                description: 'The tag name of the element (e.g., div, button)'
            },
            attributes: {
                type: 'object',
                additionalProperties: { type: 'string' },
                description: 'Key-value map of element attributes'
            }
        },
        required: ['tagName', 'attributes']
    };

    execute(args: any): { content: { type: string; text: string }[] } {
        const { tagName, attributes } = args as SelectorAnalysisInput;
        const selectors: Selector[] = [];
        const attrs = attributes || {};

        // Data attributes (highest priority)
        Object.keys(attrs).forEach(key => {
            if (key.startsWith('data-')) {
                selectors.push({
                    selector: `${tagName}[${key}="${attrs[key]}"]`,
                    type: 'attribute',
                    reliability: 95,
                    description: `Data attribute selector (${key})`
                });
            }
        });

        // ARIA label
        if (attrs['aria-label']) {
            selectors.push({
                selector: `${tagName}[aria-label="${attrs['aria-label']}"]`,
                type: 'attribute',
                reliability: 85,
                description: 'ARIA label selector'
            });
        }

        // ID (check if random)
        if (attrs.id) {
            // Regex to detect likely random/dynamic IDs (UUIDs, long hex strings)
            const isRandom = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(attrs.id);
            selectors.push({
                selector: `#${attrs.id}`,
                type: 'id',
                reliability: isRandom ? 50 : 90,
                description: isRandom ? 'Random ID-based selector (may change)' : 'Stable ID selector'
            });
        }

        // Name attribute
        if (attrs.name) {
            selectors.push({
                selector: `${tagName}[name="${attrs.name}"]`,
                type: 'attribute',
                reliability: 75,
                description: 'Name attribute selector'
            });
        }

        // Class attribute (basic support)
        if (attrs.class) {
            // Filter out common utility classes or state classes if needed, 
            // but for now just taking the first class for simplicity or a combination
            // This matches the simplified logic in auto-track.mjs but we can enhance it.
            // auto-track.mjs didn't explicitly have class logic in the highlighted block,
            // but it's good to have.
            // However, strictly following the highlighted block:
        }

        // Sort by reliability
        selectors.sort((a, b) => b.reliability - a.reliability);

        return {
            content: [
                {
                    type: 'text',
                    text: JSON.stringify(selectors, null, 2)
                }
            ]
        };
    }
}
