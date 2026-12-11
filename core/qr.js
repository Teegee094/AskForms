/**
 * Pure-JS ISO/IEC 18004 QR Code Generator (Byte mode, ECC Level M, Versions 1-10)
 * Generates crisp vector SVG QR codes for any form URL with zero dependencies.
 */

const textEncoder = new TextEncoder();

// GF(256) with primitive polynomial 0x11d (285)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i += 1) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsComputeEcc(data, ecCount) {
  const gen = rsGeneratorPoly(ecCount);
  const work = new Uint8Array(data.length + ecCount);
  work.set(data, 0);
  for (let i = 0; i < data.length; i += 1) {
    const coef = work[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j += 1) {
        work[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return work.slice(data.length);
}

// Level M specifications for Versions 1..10: [totalCodewords, ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data]
const VERSION_M_SPEC = {
  1: [26, 10, 1, 16, 0, 0],
  2: [44, 16, 1, 28, 0, 0],
  3: [70, 26, 1, 44, 0, 0],
  4: [100, 18, 2, 32, 0, 0],
  5: [134, 24, 2, 43, 0, 0],
  6: [172, 16, 4, 27, 0, 0],
  7: [196, 18, 4, 31, 0, 0],
  8: [242, 22, 2, 38, 2, 39],
  9: [292, 22, 3, 36, 2, 37],
  10: [346, 26, 4, 43, 1, 44],
};

const ALIGNMENT_CENTERS = {
  1: [],
  2: [6, 18],
  3: [6, 22],
  4: [6, 26],
  5: [6, 30],
  6: [6, 34],
  7: [6, 22, 38],
  8: [6, 24, 42],
  9: [6, 26, 46],
  10: [6, 28, 50],
};

function selectVersion(byteLen) {
  for (let v = 1; v <= 10; v += 1) {
    const spec = VERSION_M_SPEC[v];
    const totalDataCodewords = spec[2] * spec[3] + spec[4] * spec[5];
    const countBits = v <= 9 ? 8 : 16;
    const maxDataBits = totalDataCodewords * 8;
    const neededBits = 4 + countBits + byteLen * 8;
    if (neededBits <= maxDataBits) return v;
  }
  return 10;
}

function encodeDataCodewords(bytes, version) {
  const spec = VERSION_M_SPEC[version];
  const totalDataCodewords = spec[2] * spec[3] + spec[4] * spec[5];
  const countBits = version <= 9 ? 8 : 16;
  const maxBytes = Math.floor((totalDataCodewords * 8 - 4 - countBits) / 8);
  const input = bytes.slice(0, maxBytes);

  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i -= 1) {
      bits.push((val >> i) & 1);
    }
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(input.length, countBits);
  for (let i = 0; i < input.length; i += 1) {
    pushBits(input[i], 8);
  }

  const maxBits = totalDataCodewords * 8;
  const termLen = Math.min(4, maxBits - bits.length);
  pushBits(0, termLen);
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j += 1) b = (b << 1) | bits[i + j];
    codewords.push(b);
  }
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (codewords.length < totalDataCodewords) {
    codewords.push(padBytes[padIdx % 2]);
    padIdx += 1;
  }
  return new Uint8Array(codewords);
}

function interleaveCodewords(data, version) {
  const [, ecPerBlock, g1Count, g1Size, g2Count, g2Size] = VERSION_M_SPEC[version];
  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;

  for (let i = 0; i < g1Count; i += 1) {
    const blk = data.slice(offset, offset + g1Size);
    offset += g1Size;
    dataBlocks.push(blk);
    ecBlocks.push(rsComputeEcc(blk, ecPerBlock));
  }
  for (let i = 0; i < g2Count; i += 1) {
    const blk = data.slice(offset, offset + g2Size);
    offset += g2Size;
    dataBlocks.push(blk);
    ecBlocks.push(rsComputeEcc(blk, ecPerBlock));
  }

  const out = [];
  const maxDataLen = Math.max(g1Size, g2Size);
  for (let i = 0; i < maxDataLen; i += 1) {
    for (const blk of dataBlocks) {
      if (i < blk.length) out.push(blk[i]);
    }
  }
  for (let i = 0; i < ecPerBlock; i += 1) {
    for (const blk of ecBlocks) {
      out.push(blk[i]);
    }
  }
  return new Uint8Array(out);
}

function buildBaseMatrix(version) {
  const size = 17 + version * 4;
  // grid: null = empty data cell, 0/1 = light/dark, funcGrid tracks reserved function modules
  const grid = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
  const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

  const setFunc = (r, c, val) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      grid[r][c] = val ? 1 : 0;
      isFunc[r][c] = 1;
    }
  };

  const drawFinder = (topR, leftC) => {
    for (let r = -1; r <= 7; r += 1) {
      for (let c = -1; c <= 7; c += 1) {
        const rr = topR + r;
        const cc = leftC + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const onBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const inCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        setFunc(rr, cc, inOuter && (onBorder || inCenter) ? 1 : 0);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Alignment patterns
  const centers = ALIGNMENT_CENTERS[version] || [];
  for (const cr of centers) {
    for (const cc of centers) {
      if (isFunc[cr][cc]) continue;
      for (let dr = -2; dr <= 2; dr += 1) {
        for (let dc = -2; dc <= 2; dc += 1) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setFunc(cr + dr, cc + dc, dark ? 1 : 0);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i += 1) {
    if (!isFunc[6][i]) setFunc(6, i, i % 2 === 0 ? 1 : 0);
    if (!isFunc[i][6]) setFunc(i, 6, i % 2 === 0 ? 1 : 0);
  }

  // Dark module
  setFunc(size - 8, 8, 1);

  // Reserve format info strips
  for (let i = 0; i < 9; i += 1) {
    if (!isFunc[8][i]) setFunc(8, i, 0);
    if (!isFunc[i][8]) setFunc(i, 8, 0);
  }
  for (let i = 0; i < 8; i += 1) {
    if (!isFunc[8][size - 1 - i]) setFunc(8, size - 1 - i, 0);
    if (!isFunc[size - 1 - i][8]) setFunc(size - 1 - i, 8, 0);
  }

  // Version info for V7+
  if (version >= 7) {
    let rem = version;
    for (let i = 0; i < 12; i += 1) rem = (rem << 1) ^ ((rem >> 11) * 0x1f25);
    const vBits = (version << 12) | rem;
    for (let i = 0; i < 18; i += 1) {
      const bit = (vBits >> i) & 1;
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      setFunc(a, b, bit);
      setFunc(b, a, bit);
    }
  }

  return { size, grid, isFunc };
}

function placeDataBits(size, grid, isFunc, codewords) {
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  let upward = true;

  for (let rightCol = size - 1; rightCol >= 1; rightCol -= 2) {
    if (rightCol === 6) rightCol -= 1; // Skip vertical timing column
    for (let step = 0; step < size; step += 1) {
      const r = upward ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc += 1) {
        const c = rightCol - dc;
        if (!isFunc[r][c]) {
          let bit = 0;
          if (bitIdx < totalBits) {
            bit = (codewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
            bitIdx += 1;
          }
          grid[r][c] = bit;
        }
      }
    }
    upward = !upward;
  }
}

function formatBitsForMask(maskPattern) {
  // ECC Level M = 0b00
  const data = (0b00 << 3) | (maskPattern & 7);
  let rem = data;
  for (let i = 0; i < 10; i += 1) {
    rem = (rem << 1) ^ ((rem >> 9) * 0x537);
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function applyMaskAndFormat(size, baseGrid, isFunc, maskId) {
  const m = baseGrid.map((row) => Int8Array.from(row));
  const shouldInvert = (r, c) => {
    switch (maskId) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return false;
    }
  };

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (!isFunc[r][c] && shouldInvert(r, c)) {
        m[r][c] ^= 1;
      }
    }
  }

  const fmt = formatBitsForMask(maskId);
  for (let i = 0; i < 6; i += 1) m[8][i] = (fmt >> i) & 1;
  m[8][7] = (fmt >> 6) & 1;
  m[8][8] = (fmt >> 7) & 1;
  m[7][8] = (fmt >> 8) & 1;
  for (let i = 9; i < 15; i += 1) m[14 - i][8] = (fmt >> i) & 1;

  for (let i = 0; i < 8; i += 1) m[size - 1 - i][8] = (fmt >> i) & 1;
  for (let i = 8; i < 15; i += 1) m[8][size - 15 + i] = (fmt >> i) & 1;
  m[size - 8][8] = 1;

  return m;
}

function computePenalty(matrix) {
  const n = matrix.length;
  let penalty = 0;

  // Rule 1: 5+ consecutive same-color modules in row or col
  for (let r = 0; r < n; r += 1) {
    let runColor = matrix[r][0];
    let runLen = 1;
    for (let c = 1; c < n; c += 1) {
      if (matrix[r][c] === runColor) {
        runLen += 1;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = matrix[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }
  for (let c = 0; c < n; c += 1) {
    let runColor = matrix[0][c];
    let runLen = 1;
    for (let r = 1; r < n; r += 1) {
      if (matrix[r][c] === runColor) {
        runLen += 1;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = matrix[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }

  // Rule 2: 2x2 blocks
  for (let r = 0; r < n - 1; r += 1) {
    for (let c = 0; c < n - 1; c += 1) {
      const v = matrix[r][c];
      if (v === matrix[r][c + 1] && v === matrix[r + 1][c] && v === matrix[r + 1][c + 1]) {
        penalty += 3;
      }
    }
  }

  // Rule 3: 1:1:3:1:1 finder-like pattern
  const checkLine = (arr) => {
    for (let i = 0; i <= n - 7; i += 1) {
      if (
        arr[i] === 1 && arr[i + 1] === 0 && arr[i + 2] === 1 &&
        arr[i + 3] === 1 && arr[i + 4] === 1 && arr[i + 5] === 0 && arr[i + 6] === 1
      ) {
        const leftWhite = i >= 4 && arr[i - 1] === 0 && arr[i - 2] === 0 && arr[i - 3] === 0 && arr[i - 4] === 0;
        const rightWhite = i + 10 < n && arr[i + 7] === 0 && arr[i + 8] === 0 && arr[i + 9] === 0 && arr[i + 10] === 0;
        if (leftWhite || rightWhite) penalty += 40;
      }
    }
  };
  for (let r = 0; r < n; r += 1) checkLine(matrix[r]);
  const colBuf = new Int8Array(n);
  for (let c = 0; c < n; c += 1) {
    for (let r = 0; r < n; r += 1) colBuf[r] = matrix[r][c];
    checkLine(colBuf);
  }

  // Rule 4: Balance of dark modules
  let darkCount = 0;
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (matrix[r][c]) darkCount += 1;
    }
  }
  const pct = (darkCount * 100) / (n * n);
  const k = Math.floor(Math.abs(pct - 50) / 5);
  penalty += k * 10;

  return penalty;
}

export function generateQrMatrix(text) {
  const bytes = textEncoder.encode(String(text || 'https://askforms.app'));
  const version = selectVersion(bytes.length);
  const data = encodeDataCodewords(bytes, version);
  const interleaved = interleaveCodewords(data, version);
  const { size, grid, isFunc } = buildBaseMatrix(version);
  placeDataBits(size, grid, isFunc, interleaved);

  let bestMatrix = null;
  let bestScore = Infinity;
  for (let maskId = 0; maskId < 8; maskId += 1) {
    const candidate = applyMaskAndFormat(size, grid, isFunc, maskId);
    const score = computePenalty(candidate);
    if (score < bestScore) {
      bestScore = score;
      bestMatrix = candidate;
    }
  }
  return bestMatrix;
}

export function generateQrSvg(text, { size = 220, fg = '#14383E', bg = '#FFFFFF', margin = 3 } = {}) {
  const matrix = generateQrMatrix(text);
  const n = matrix.length;
  const total = n + margin * 2;
  const paths = [];

  for (let r = 0; r < n; r += 1) {
    let runStart = -1;
    for (let c = 0; c <= n; c += 1) {
      const isDark = c < n && matrix[r][c] === 1;
      if (isDark && runStart === -1) {
        runStart = c;
      } else if (!isDark && runStart !== -1) {
        paths.push(`M${runStart + margin},${r + margin}h${c - runStart}v1h-${c - runStart}z`);
        runStart = -1;
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${total} ${total}" role="img" aria-label="QR code for form link" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="${bg}"/><path d="${paths.join('')}" fill="${fg}"/></svg>`;
}
