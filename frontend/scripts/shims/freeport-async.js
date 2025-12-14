const net = require('net');

const DEFAULT_PORT_RANGE_START = 11000;
const MAX_PORT = 65535;

function clampPort(port) {
  if (typeof port !== 'number' || Number.isNaN(port) || port < 0) {
    return DEFAULT_PORT_RANGE_START;
  }
  if (port > MAX_PORT) {
    return DEFAULT_PORT_RANGE_START;
  }
  return port;
}

function clampRangeStart(rangeStart, rangeSize) {
  const normalized = clampPort(rangeStart);
  const maxStart = MAX_PORT - Math.max(rangeSize - 1, 0);
  if (normalized > maxStart) {
    return DEFAULT_PORT_RANGE_START;
  }
  return normalized;
}

function testPortAsync(port, hostname) {
  return new Promise((fulfill) => {
    const server = net.createServer();
    server.listen({ port, host: hostname }, () => {
      server.once('close', () => setTimeout(() => fulfill(true), 0));
      server.close();
    });
    server.on('error', () => setTimeout(() => fulfill(false), 0));
  });
}

async function availableAsync(port, options = {}) {
  const hostnames =
    options.hostnames && options.hostnames.length ? options.hostnames : [null];

  for (const hostname of hostnames) {
    if (!(await testPortAsync(port, hostname))) {
      return false;
    }
  }
  return true;
}

function nextRangeStart(currentStart, rangeSize) {
  const nextStart = currentStart + rangeSize;
  if (nextStart > MAX_PORT) {
    return DEFAULT_PORT_RANGE_START;
  }
  return nextStart;
}

function freePortRangeAsync(rangeSize, rangeStart, options = {}) {
  const normalizedRangeSize = Math.max(rangeSize || 1, 1);

  return new Promise((fulfill, reject) => {
    const lowPort = clampRangeStart(rangeStart, normalizedRangeSize);
    const awaitables = [];

    for (let i = 0; i < normalizedRangeSize; i += 1) {
      const candidate = lowPort + i;
      if (candidate > MAX_PORT) {
        const safeStart = clampRangeStart(DEFAULT_PORT_RANGE_START, normalizedRangeSize);
        return freePortRangeAsync(normalizedRangeSize, safeStart, options).then(fulfill, reject);
      }
      awaitables.push(availableAsync(candidate, options));
    }

    return Promise.all(awaitables)
      .then((results) => {
        const ports = [];
        for (let i = 0; i < results.length; i += 1) {
          if (!results[i]) {
            const safeStart = nextRangeStart(lowPort, normalizedRangeSize);
            return freePortRangeAsync(normalizedRangeSize, safeStart, options).then(
              fulfill,
              reject
            );
          }
          ports.push(lowPort + i);
        }
        return fulfill(ports);
      })
      .catch(reject);
  });
}

async function freePortAsync(rangeStart, options = {}) {
  const ports = await freePortRangeAsync(1, rangeStart, options);
  return ports[0];
}

module.exports = freePortAsync;
module.exports.availableAsync = availableAsync;
module.exports.rangeAsync = freePortRangeAsync;
