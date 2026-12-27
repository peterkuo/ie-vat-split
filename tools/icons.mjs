// Custom IE VAT & Threshold geometric icon (emerald #1d573f tile + warm ivory #f5f4ee split divider & %).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

mkdirSync('icons', { recursive: true });

for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n;
      const v = (y + 0.5) / n;

      // Crisp split-invoice frame + percentage diagonal + two dots
      const inOuterCard = u >= 0.22 && u <= 0.78 && v >= 0.18 && v <= 0.82 &&
        (u <= 0.28 || u >= 0.72 || v <= 0.24 || v >= 0.76);
      const onSplitLine = u >= 0.26 && u <= 0.74 && Math.abs(v - 0.56) <= 0.025;
      const onDiag = distToSegment(u, v, 0.37, 0.46, 0.63, 0.30) <= 0.028;
      const inDot1 = Math.hypot(u - 0.40, v - 0.32) <= 0.042;
      const inDot2 = Math.hypot(u - 0.60, v - 0.44) <= 0.042;
      const onBottomBar = u >= 0.34 && u <= 0.66 && Math.abs(v - 0.66) <= 0.024;

      const isGoldAccent = onBottomBar;
      const isIvory = inOuterCard || onSplitLine || onDiag || inDot1 || inDot2;

      const color = isGoldAccent ? 0xd9a441 : isIvory ? 0xf5f4ee : 0x1d573f;
      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
