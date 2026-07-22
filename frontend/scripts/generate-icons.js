const fs = require('fs');
const path = require('path');

// Simple SVG to PNG placeholder - in production use sharp or similar
// This creates placeholder SVG files that can be converted to PNG

const sizes = [72, 96, 128, 144, 152, 192, 384, 512];
const iconsDir = path.join(__dirname, 'public', 'icons');

// Read the source SVG
const sourceSvg = fs.readFileSync(path.join(__dirname, '..', 'public', 'icons', 'icon-source.svg'), 'utf8');

// Generate SVG files for each size (these can be converted to PNG later)
sizes.forEach(size => {
  // Replace the width/height in the SVG
  const sizedSvg = sourceSvg
    .replace('width="512"', `width="${size}"`)
    .replace('height="512"', `height="${size}"`);
  
  const outputPath = path.join(__dirname, '..', 'public', 'icons', `icon-${size}x${size}.svg`);
  fs.writeFileSync(outputPath, sizedSvg);
  console.log(`Generated ${outputPath}`);
});

console.log('\nNote: For production, convert these SVGs to PNG using a tool like:');
console.log('  npx @svgr/cli --out-dir public/icons public/icons/icon-source.svg');
console.log('Or use sharp: npx sharp-cli -i public/icons/icon-source.svg -o public/icons/icon-[width]x[height].png --resize');
console.log('\nOr use an online converter like https://svgtopng.com/');