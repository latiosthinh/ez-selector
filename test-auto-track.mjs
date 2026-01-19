#!/usr/bin/env node

/**
 * Quick test for auto-track.mjs
 * Tests the click tracking on a simple page
 */

import { spawn } from 'child_process';
import { setTimeout } from 'timers/promises';

console.log('🧪 Testing auto-track.mjs\n');

// Use a simple test page
const TEST_URL = 'https://example.com';

console.log(`📍 Test URL: ${TEST_URL}`);
console.log('⏱️  Will run for 15 seconds then stop\n');

// Start auto-track
const autoTrack = spawn('node', ['auto-track.mjs', TEST_URL], {
  stdio: 'inherit'
});

// Let it run for 15 seconds
await setTimeout(15000);

console.log('\n⏹️  Stopping test...');
autoTrack.kill('SIGINT');

await setTimeout(2000);

console.log('\n✅ Test complete!');
console.log('📁 Check ./selectors/ for output files\n');
