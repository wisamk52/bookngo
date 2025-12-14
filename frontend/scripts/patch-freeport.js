const Module = require('module');
const path = require('path');

const shimPath = path.join(__dirname, 'shims', 'freeport-async.js');
const originalResolveFilename = Module._resolveFilename;

Module._resolveFilename = function patchedResolve(request, parent, isMain, options) {
  if (request === 'freeport-async') {
    return shimPath;
  }
  return originalResolveFilename.call(this, request, parent, isMain, options);
};
