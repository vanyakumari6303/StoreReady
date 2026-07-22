const fs = require('fs');
const content = fs.readFileSync('test_results.txt', 'utf16le');
fs.writeFileSync('test_results_converted.txt', content, 'utf8');
console.log('Conversion complete. Length:', content.length);
