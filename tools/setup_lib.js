// copies three.js (from node_modules) into stage/lib so the page can import it without a bundler
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), src = path.join(ROOT, 'node_modules', 'three');
for (const d of ['build', 'examples/jsm']) fs.cpSync(path.join(src, d), path.join(ROOT, 'stage', 'lib', path.basename(d)), { recursive: true });
console.log('three.js copied to stage/lib');
