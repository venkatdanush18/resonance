import { readFileSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const size = 1024;
const scale = size / 512;
const samples = 2;
const pixels = Buffer.alloc(size * size * 4);
const dark = [9, 11, 13];
const ivory = [244, 242, 237];
const gold = [215, 197, 165];

function inTile(x, y) {
  const radius = 112 * scale;
  const qx = Math.abs(x - size / 2) - (size / 2 - radius);
  const qy = Math.abs(y - size / 2) - (size / 2 - radius);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) <= 0;
}

function colorAt(x, y) {
  if (!inTile(x, y)) return [0, 0, 0, 0];
  const center = size / 2;
  if (Math.abs(Math.hypot(x - center, y - center) - 198 * scale) <= 3.2 * scale) {
    return [...ivory, 180];
  }
  for (const barX of [180, 256, 332]) {
    const dx = Math.max(Math.abs(x - barX * scale) - 3 * scale, 0);
    const dy = Math.max(162 * scale - y, y - 350 * scale, 0);
    if (Math.hypot(dx, dy) <= 3 * scale) return [...ivory, 255];
  }
  const t = (x - 140 * scale) / (232 * scale);
  if (t >= 0 && t <= 1) {
    const waveY = 256 * scale + Math.sin(t * Math.PI * 4) * 43 * scale;
    const slope = Math.cos(t * Math.PI * 4) * 43 * Math.PI * 4 / 232;
    if (Math.abs(y - waveY) <= 3.8 * scale * Math.sqrt(1 + slope * slope)) return [...gold, 255];
  }
  if (Math.hypot(x - 140 * scale, y - 256 * scale) <= 7 * scale) return [...gold, 255];
  return [...dark, 255];
}

for (let y = 0; y < size; y += 1) {
  for (let x = 0; x < size; x += 1) {
    const color = [0, 0, 0, 0];
    for (let sy = 0; sy < samples; sy += 1) {
      for (let sx = 0; sx < samples; sx += 1) {
        const sample = colorAt(x + (sx + 0.5) / samples, y + (sy + 0.5) / samples);
        for (let channel = 0; channel < 4; channel += 1) color[channel] += sample[channel] / (samples * samples);
      }
    }
    const offset = (y * size + x) * 4;
    for (let channel = 0; channel < 4; channel += 1) pixels[offset + channel] = Math.round(color[channel]);
  }
}

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBytes = Buffer.from(type);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(Buffer.concat([typeBytes, data])));
  return Buffer.concat([length, typeBytes, data, checksum]);
}

const scanlines = Buffer.alloc(size * (size * 4 + 1));
for (let y = 0; y < size; y += 1) {
  const row = y * (size * 4 + 1);
  pixels.copy(scanlines, row + 1, y * size * 4, (y + 1) * size * 4);
}
const header = Buffer.alloc(13);
header.writeUInt32BE(size, 0);
header.writeUInt32BE(size, 4);
header[8] = 8;
header[9] = 6;
writeFileSync(process.argv[2], Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", header),
  chunk("IDAT", deflateSync(scanlines)),
  chunk("IEND", Buffer.alloc(0)),
]));

if (process.argv[3]) {
  const png = readFileSync(process.argv[2]);
  const iconChunkLength = Buffer.alloc(4);
  iconChunkLength.writeUInt32BE(png.length + 8);
  const iconChunk = Buffer.concat([Buffer.from("ic10"), iconChunkLength, png]);
  const header = Buffer.alloc(8);
  header.write("icns", 0, "ascii");
  header.writeUInt32BE(iconChunk.length + header.length, 4);
  writeFileSync(process.argv[3], Buffer.concat([header, iconChunk]));
}
