#!/usr/bin/env node

/**
 * Interactive Click Tracker
 * Run this and follow the prompts
 */

import readline from 'readline';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const TARGET_URL = process.argv[2] || 'https://www.northshorecare.com/adult-diapers/adult-diapers-with-tabs/northshore-megamax-tab-style-briefs';
const SESSION_ID = `track-${Date.now()}`;

console.log('🚀 Click Tracker\n');
console.log(`Session: ${SESSION_ID}`);
console.log(`URL: ${TARGET_URL}\n`);

console.log('═══════════════════════════════════════════════════════════');
console.log('INSTRUCTIONS');
console.log('═══════════════════════════════════════════════════════════\n');

console.log('This tool requires an AI assistant with MCP access.\n');

console.log('Tell your AI assistant:\n');
console.log('  "Start click tracking for this session.');
console.log(`   Session ID: ${SESSION_ID}`);
console.log(`   URL: ${TARGET_URL}`);
console.log('   Use chrome-devtools-mcp to:');
console.log('   1. Navigate to the URL');
console.log('   2. Inject click tracking');
console.log('   3. Wait for me to click');
console.log('   4. Save selectors to ./selectors/"\n');

console.log('═══════════════════════════════════════════════════════════\n');

rl.question('Press Enter when ready to start...', () => {
  console.log('\n✅ Session info saved to .session.json');
  console.log('📋 Copy the session ID above and give it to your AI assistant.\n');
  
  const sessionInfo = {
    sessionId: SESSION_ID,
    targetUrl: TARGET_URL,
    outputDir: './selectors',
    timestamp: new Date().toISOString()
  };
  
  require('fs').writeFileSync('.session.json', JSON.stringify(sessionInfo, null, 2));
  
  rl.close();
});
