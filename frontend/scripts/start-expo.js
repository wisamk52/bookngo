#!/usr/bin/env node

/**
 * Ensures Expo always starts on a valid port inside the sandbox.
 * Expo occasionally tries to bind to port 65536 when the automatic
 * free-port search overflows; we clamp the ports before spawning the CLI.
 */

const { spawn } = require('child_process');
const path = require('path');

const clampPort = (value, fallback) => {
  const numeric = Number.parseInt(value, 10);
  if (Number.isInteger(numeric) && numeric >= 0 && numeric < 65536) {
    return String(numeric);
  }
  return String(fallback);
};

const env = { ...process.env };

const devServerPort = clampPort(env.EXPO_DEV_SERVER_PORT, 8081);
env.EXPO_DEV_SERVER_PORT = devServerPort;
env.EXPO_METRO_PORT = clampPort(env.EXPO_METRO_PORT, devServerPort);
env.RCT_METRO_PORT = clampPort(env.RCT_METRO_PORT, devServerPort);
env.EXPO_PACKAGER_PORT = clampPort(env.EXPO_PACKAGER_PORT, devServerPort);
env.EXPO_WEB_PORT = clampPort(env.EXPO_WEB_PORT, 19006);

const expoPkgPath = require.resolve('expo/package.json');
const expoCliPath = path.join(path.dirname(expoPkgPath), 'bin', 'cli');
const patchFreeportPath = path.join(__dirname, 'patch-freeport.js');
const existingNodeOptions = env.NODE_OPTIONS ? `${env.NODE_OPTIONS} ` : '';
if (!existingNodeOptions.includes(patchFreeportPath)) {
  env.NODE_OPTIONS = `${existingNodeOptions}--require ${patchFreeportPath}`.trim();
}
const args = process.argv.slice(2);

const child = spawn(process.execPath, [expoCliPath, ...args], {
  env,
  stdio: 'inherit',
});

child.on('close', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});
