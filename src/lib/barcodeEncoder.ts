import type { NumberFormat, ValidationStatus } from './checkDigits';

// Standard EAN-13 / UPC-A 7-module bar encoding tables
const L_CODES = [
  '0001101', // 0
  '0011001', // 1
  '0010011', // 2
  '0111101', // 3
  '0100011', // 4
  '0110001', // 5
  '0101111', // 6
  '0111011', // 7
  '0110111', // 8
  '0001011', // 9
];

const G_CODES = [
  '0100111', // 0
  '0110011', // 1
  '0011011', // 2
  '0100001', // 3
  '0011101', // 4
  '0111001', // 5
  '0000101', // 6
  '0010001', // 7
  '0001001', // 8
  '0010111', // 9
];

const R_CODES = [
  '1110010', // 0
  '1100110', // 1
  '1101100', // 2
  '1000010', // 3
  '1011100', // 4
  '1001110', // 5
  '1010000', // 6
  '1000100', // 7
  '1001000', // 8
  '1110100', // 9
];

const EAN13_PARITY = [
  'LLLLLL', // 0
  'LLGLGG', // 1
  'LLGGLG', // 2
  'LLGGGL', // 3
  'LGLLGG', // 4
  'LGGLLG', // 5
  'LGGGLL', // 6
  'LGLGLG', // 7
  'LGLGGL', // 8
  'LGGLGL', // 9
];

export interface BarcodeModule {
  bit: '0' | '1';
  isGuard: boolean;
  digitIndex: number | null; // index in original number string (or null for guards)
  isCheckDigit: boolean;
}

/**
 * Encodes an EAN-13 (13 digits, zero-padded if partial) or UPC-A (12 digits) string
 * into an array of 95 binary modules with digit-index metadata for highlighting.
 */
export function encodeBarcodeModules(
  rawDigits: string,
  format: NumberFormat,
): { modules: BarcodeModule[]; displayDigits: string; isEan: boolean } {
  const isEan = format !== 'upca';
  const targetLen = isEan ? 13 : 12;
  const padded = (rawDigits || '').replace(/\D/g, '').padEnd(targetLen, '0').slice(0, targetLen);
  const modules: BarcodeModule[] = [];

  const pushPattern = (
    pattern: string,
    isGuard: boolean,
    digitIndex: number | null,
    isCheckDigit: boolean,
  ) => {
    for (let i = 0; i < pattern.length; i++) {
      modules.push({
        bit: pattern[i] as '0' | '1',
        isGuard,
        digitIndex,
        isCheckDigit,
      });
    }
  };

  // Start guard: 101
  pushPattern('101', true, null, false);

  if (isEan) {
    const firstDigit = Number(padded[0]);
    const parity = EAN13_PARITY[firstDigit] || 'LLLLLL';

    // Left 6 digits (indices 1..6)
    for (let i = 0; i < 6; i++) {
      const digitVal = Number(padded[i + 1]);
      const table = parity[i] === 'L' ? L_CODES : G_CODES;
      pushPattern(table[digitVal], false, i + 1, false);
    }

    // Center guard: 01010
    pushPattern('01010', true, null, false);

    // Right 6 digits (indices 7..12, where 12 is check digit)
    for (let i = 0; i < 6; i++) {
      const idx = i + 7;
      const digitVal = Number(padded[idx]);
      pushPattern(R_CODES[digitVal], false, idx, idx === 12);
    }
  } else {
    // UPC-A: Left 6 digits (indices 0..5) using L-codes
    for (let i = 0; i < 6; i++) {
      const digitVal = Number(padded[i]);
      pushPattern(L_CODES[digitVal], false, i, false);
    }

    // Center guard: 01010
    pushPattern('01010', true, null, false);

    // Right 6 digits (indices 6..11, where 11 is check digit) using R-codes
    for (let i = 0; i < 6; i++) {
      const idx = i + 6;
      const digitVal = Number(padded[idx]);
      pushPattern(R_CODES[digitVal], false, idx, idx === 11);
    }
  }

  // End guard: 101
  pushPattern('101', true, null, false);

  return { modules, displayDigits: padded, isEan };
}

export interface DrawBarcodeOptions {
  digits: string;
  format: NumberFormat;
  status: ValidationStatus;
  mutatedIndices?: number[];
  showCheckHighlight?: boolean;
  labelTitle?: string;
}

/**
 * Draws a crisp, high-DPI retail barcode label onto an HTML5 canvas
 * suitable for mapping onto the 3D retail product box / hang-tag.
 */
export function drawBarcodeToCanvas(
  canvas: HTMLCanvasElement,
  options: DrawBarcodeOptions,
): void {
  const {
    digits,
    format,
    status,
    mutatedIndices = [],
    showCheckHighlight = true,
    labelTitle,
  } = options;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const mutatedSet = new Set(mutatedIndices);
  const effectiveFormat: NumberFormat = format === 'luhn' ? 'ean13' : format;
  const targetLen = effectiveFormat === 'ean13' ? 13 : 12;
  const cleanDigits = digits.replace(/\D/g, '');
  const { modules, displayDigits, isEan } = encodeBarcodeModules(cleanDigits, effectiveFormat);

  // Background label paper
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, w, h);

  // Subtle technical label border
  ctx.strokeStyle =
    status === 'valid'
      ? '#10b981'
      : status === 'invalid'
        ? '#ef4444'
        : '#94a3b8';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  // Top Header Strip on the retail label
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(16, 16, w - 32, 62);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 26px "JetBrains Mono", monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(
    labelTitle || (isEan ? 'GS1 // EAN-13 LAB SPEC' : 'UPC-A // RETAIL SPEC'),
    34,
    47,
  );

  // Status badge top-right
  const badgeText =
    status === 'valid'
      ? 'CHECKSUM VALID'
      : status === 'invalid'
        ? 'CHECKSUM ERROR'
        : status === 'calculated'
          ? 'CHECK DIGIT CALC'
          : 'PARTIAL INPUT';

  const badgeColor =
    status === 'valid'
      ? '#10b981'
      : status === 'invalid'
        ? '#ef4444'
        : '#f59e0b';

  ctx.fillStyle = badgeColor;
  ctx.font = 'bold 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(badgeText, w - 34, 47);

  // Barcode layout metrics (95 modules + quiet zones)
  const totalModules = modules.length; // 95
  const quietZoneLeft = 72;
  const quietZoneRight = 46;
  const drawWidth = w - quietZoneLeft - quietZoneRight;
  const moduleWidth = drawWidth / totalModules;

  const barTop = 104;
  const barBottomShort = h - 98;
  const barBottomGuard = h - 72;

  // Highlight backdrop for Check Digit bars & mutated bars
  for (let i = 0; i < modules.length; i++) {
    const m = modules[i];
    const x = quietZoneLeft + i * moduleWidth;
    if (m.digitIndex !== null && mutatedSet.has(m.digitIndex)) {
      ctx.fillStyle = 'rgba(244, 63, 94, 0.16)';
      ctx.fillRect(x, barTop - 8, moduleWidth + 0.6, barBottomShort - barTop + 56);
    } else if (showCheckHighlight && m.isCheckDigit) {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.18)';
      ctx.fillRect(x, barTop - 8, moduleWidth + 0.6, barBottomShort - barTop + 56);
    }
  }

  // Draw bars
  for (let i = 0; i < modules.length; i++) {
    const m = modules[i];
    if (m.bit !== '1') continue;

    const x = quietZoneLeft + i * moduleWidth;
    const barHeight = (m.isGuard ? barBottomGuard : barBottomShort) - barTop;

    if (m.digitIndex !== null && mutatedSet.has(m.digitIndex)) {
      ctx.fillStyle = '#e11d48';
    } else if (showCheckHighlight && m.isCheckDigit) {
      ctx.fillStyle = '#b45309'; // rich amber-gold bar contrast on white label
    } else {
      ctx.fillStyle = '#090d16';
    }

    ctx.fillRect(x, barTop, Math.ceil(moduleWidth), barHeight);
  }

  // Draw human-readable numerals under the barcode
  ctx.font = 'bold 42px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const textY = h - 52;

  // Map each digit index to its center x coordinate
  const digitBounds = new Map<number, { minX: number; maxX: number }>();
  for (let i = 0; i < modules.length; i++) {
    const idx = modules[i].digitIndex;
    if (idx === null) continue;
    const x = quietZoneLeft + i * moduleWidth;
    const prev = digitBounds.get(idx);
    if (!prev) {
      digitBounds.set(idx, { minX: x, maxX: x + moduleWidth });
    } else {
      prev.maxX = x + moduleWidth;
    }
  }

  // First digit outside left guard for EAN-13 (index 0)
  if (isEan) {
    const d0 = displayDigits[0];
    const isTyped = cleanDigits.length > 0;
    const isMut = mutatedSet.has(0);
    ctx.fillStyle = isMut ? '#e11d48' : isTyped ? '#0f172a' : '#94a3b8';
    ctx.fillText(d0, quietZoneLeft - 28, textY);
  }

  const startIdx = isEan ? 1 : 0;
  for (let idx = startIdx; idx < targetLen; idx++) {
    const bounds = digitBounds.get(idx);
    if (!bounds) continue;
    const centerX = (bounds.minX + bounds.maxX) / 2;
    const isCheck = idx === targetLen - 1;
    const isMut = mutatedSet.has(idx);
    const isTyped = idx < cleanDigits.length;

    if (isCheck && showCheckHighlight) {
      // Pill highlight for Check Digit
      ctx.fillStyle = isMut ? '#ffe4e6' : '#fef3c7';
      ctx.strokeStyle = isMut ? '#e11d48' : '#d97706';
      ctx.lineWidth = 3;
      const boxW = bounds.maxX - bounds.minX + 6;
      ctx.beginPath();
      ctx.roundRect(centerX - boxW / 2, textY - 24, boxW, 48, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isMut ? '#be123c' : '#b45309';
      ctx.fillText(isTyped ? displayDigits[idx] : '?', centerX, textY + 1);
    } else {
      if (isMut) {
        ctx.fillStyle = '#e11d48';
      } else {
        ctx.fillStyle = isTyped ? '#0f172a' : '#94a3b8';
      }
      ctx.fillText(isTyped ? displayDigits[idx] : '·', centerX, textY + 1);
    }
  }

  // Small CHK tag under check digit
  const chkBounds = digitBounds.get(targetLen - 1);
  if (chkBounds && showCheckHighlight) {
    const cx = (chkBounds.minX + chkBounds.maxX) / 2;
    ctx.fillStyle = '#b45309';
    ctx.font = 'bold 15px "JetBrains Mono", monospace';
    ctx.fillText('CHK', cx, h - 18);
  }
}
