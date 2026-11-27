import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

function crc32(buf) {
  let table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c;
  }
  let crc = -1;
  for (let i = 0; i < buf.length; i++) {
    crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ -1) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type);
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  const crcVal = crc32(Buffer.concat([typeBuf, data]));
  crcBuf.writeUInt32BE(crcVal, 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function createPng(width, height, pixelFn) {
  const rawData = Buffer.alloc(height * (1 + width * 4));
  let offset = 0;
  for (let y = 0; y < height; y++) {
    rawData[offset++] = 0; // Filter: none
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = pixelFn(x, y, width, height);
      rawData[offset++] = r;
      rawData[offset++] = g;
      rawData[offset++] = b;
      rawData[offset++] = a;
    }
  }

  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 6; // color type: RGBA
  ihdrData[10] = 0; // compression
  ihdrData[11] = 0; // filter
  ihdrData[12] = 0; // interlace
  const ihdrChunk = makeChunk('IHDR', ihdrData);

  const compressed = zlib.deflateSync(rawData, { level: 9 });
  const idatChunk = makeChunk('IDAT', compressed);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

// Generate stylized TerraFlow sprout leaf logo
function terraFlowPixel(x, y, width, height, isMaskable = false) {
  // Normalize to [-1, 1]
  const nx = (x / width) * 2 - 1;
  const ny = (y / height) * 2 - 1;

  // Background: Rich deep slate #182235 with subtle gradient to #1e293b
  const bgR = Math.round(24 + (1 - ny) * 3);
  const bgG = Math.round(34 + (1 - ny) * 4);
  const bgB = Math.round(53 + (1 - ny) * 5);

  const scale = isMaskable ? 0.65 : 0.82;
  const sx = nx / scale;
  const sy = ny / scale;

  // Sprout icon mathematics:
  // Stem: quadratic curve rising from bottom center (0, 0.5) to (0, -0.1)
  const distFromCenter = Math.sqrt(sx * sx + sy * sy);

  // Left leaf: center (-0.22, -0.05), angled, rounded ellipse
  const lx = sx + 0.22;
  const ly = sy + 0.05;
  // Rotate by 35 degrees
  const angleL = -0.6;
  const rotLx = lx * Math.cos(angleL) - ly * Math.sin(angleL);
  const rotLy = lx * Math.sin(angleL) + ly * Math.cos(angleL);
  const inLeafL = (rotLx * rotLx) / (0.16 * 0.16) + (rotLy * rotLy) / (0.32 * 0.32) <= 1.0;

  // Right leaf: center (0.24, -0.18), angled
  const rx = sx - 0.24;
  const ry = sy + 0.18;
  const angleR = 0.55;
  const rotRx = rx * Math.cos(angleR) - ry * Math.sin(angleR);
  const rotRy = rx * Math.sin(angleR) + ry * Math.cos(angleR);
  const inLeafR = (rotRx * rotRx) / (0.14 * 0.14) + (rotRy * rotRy) / (0.28 * 0.28) <= 1.0;

  // Stem: curved line
  const inStem = (Math.abs(sx - 0.05 * Math.sin(sy * 4)) < 0.04) && (sy > -0.15 && sy < 0.55);

  // Accent soil mound at bottom
  const inSoil = (sy > 0.48 && distFromCenter < 0.65);

  if (inLeafL) {
    // Golden sand TerraFlow accent #fedfa9 -> #f59e0b
    return [254, 223, 169, 255];
  }
  if (inLeafR) {
    // Vibrant emerald leaf #10b981
    return [16, 185, 129, 255];
  }
  if (inStem) {
    // Warm bronze stem #ebdccf -> #fedfa9
    return [235, 220, 207, 255];
  }
  if (inSoil) {
    return [45, 34, 24, 255];
  }

  // Rounded icon border check for non-maskable icons
  if (!isMaskable) {
    // Subtle inner glowing border
    const cornerRadius = 0.88;
    const absX = Math.abs(nx);
    const absY = Math.abs(ny);
    if (absX > 0.94 || absY > 0.94) {
      return [235, 220, 207, 180]; // subtle border
    }
  }

  return [bgR, bgG, bgB, 255];
}

const publicDir = path.resolve('public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

console.log('Generating PWA & iOS App Icons...');

// 1. apple-touch-icon.png (180x180)
const appleIcon = createPng(180, 180, (x, y, w, h) => terraFlowPixel(x, y, w, h, false));
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), appleIcon);
console.log('Created public/apple-touch-icon.png (180x180)');

// 2. pwa-192x192.png
const pwa192 = createPng(192, 192, (x, y, w, h) => terraFlowPixel(x, y, w, h, false));
fs.writeFileSync(path.join(publicDir, 'pwa-192x192.png'), pwa192);
console.log('Created public/pwa-192x192.png (192x192)');

// 3. pwa-512x512.png
const pwa512 = createPng(512, 512, (x, y, w, h) => terraFlowPixel(x, y, w, h, false));
fs.writeFileSync(path.join(publicDir, 'pwa-512x512.png'), pwa512);
console.log('Created public/pwa-512x512.png (512x512)');

// 4. pwa-maskable-512x512.png
const pwaMaskable = createPng(512, 512, (x, y, w, h) => terraFlowPixel(x, y, w, h, true));
fs.writeFileSync(path.join(publicDir, 'pwa-maskable-512x512.png'), pwaMaskable);
console.log('Created public/pwa-maskable-512x512.png (512x512 maskable)');

// 5. icon.svg
const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%">
  <rect width="512" height="512" rx="112" fill="#182235" />
  <rect x="8" y="8" width="496" height="496" rx="104" fill="none" stroke="#ebdccf" stroke-width="6" stroke-opacity="0.25" />
  <g transform="translate(256, 260) scale(1.15)">
    <!-- Soil Mound -->
    <path d="M-100,140 Q0,105 100,140 Z" fill="#2d2218" opacity="0.8" />
    <!-- Curved Stem -->
    <path d="M0,135 Q-10,30 5,-40" fill="none" stroke="#ebdccf" stroke-width="16" stroke-linecap="round" />
    <!-- Left Leaf (Gold) -->
    <path d="M-5,10 C-70,0 -120,-60 -80,-120 C-40,-110 -10,-60 -5,10 Z" fill="#fedfa9" />
    <!-- Right Leaf (Emerald) -->
    <path d="M5,-20 C60,-40 120,-80 85,-140 C45,-125 15,-70 5,-20 Z" fill="#10b981" />
    <!-- Leaf veins -->
    <path d="M-15,-15 Q-55,-60 -75,-95" fill="none" stroke="#f59e0b" stroke-width="4" stroke-linecap="round" opacity="0.6" />
    <path d="M12,-35 Q50,-70 70,-115" fill="none" stroke="#059669" stroke-width="4" stroke-linecap="round" opacity="0.6" />
  </g>
</svg>`;
fs.writeFileSync(path.join(publicDir, 'icon.svg'), svgContent);
console.log('Created public/icon.svg');
