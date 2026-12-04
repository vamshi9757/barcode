export type NumberFormat = 'luhn' | 'upca' | 'ean13';
export type InputMode = 'validate' | 'calculate';

export interface FormatMeta {
  id: NumberFormat;
  name: string;
  shortName: string;
  algorithmName: string;
  useCases: string;
  payloadLength: number;
  fullLength: number;
  minValidateLength: number;
  maxLength: number;
  weightPatternLabel: string;
  description: string;
}

export const FORMAT_META: Record<NumberFormat, FormatMeta> = {
  luhn: {
    id: 'luhn',
    name: 'Luhn Algorithm (Mod-10)',
    shortName: 'Luhn',
    algorithmName: 'Luhn Mod-10 (Cards & IMEI)',
    useCases: 'Credit/Debit Cards (13–19 digits) & IMEI (15 digits)',
    payloadLength: 15,
    fullLength: 16,
    minValidateLength: 13,
    maxLength: 19,
    weightPatternLabel: 'Right-to-left: ×1 (check), ×2 (fold >9), ×1, ×2…',
    description:
      'Doubles every second digit from right to left (subtracting 9 if the product exceeds 9). Valid when total sum mod 10 = 0.',
  },
  upca: {
    id: 'upca',
    name: 'UPC-A Barcode',
    shortName: 'UPC-A',
    algorithmName: 'GS1 UPC-A Mod-10 (3-1 Weights)',
    useCases: 'North American Retail Barcodes (12 digits)',
    payloadLength: 11,
    fullLength: 12,
    minValidateLength: 12,
    maxLength: 12,
    weightPatternLabel: 'Left-to-right: ×3, ×1, ×3, ×1… (check digit ×1)',
    description:
      'Multiplies the 11 payload digits by alternating weights of 3 and 1 from left to right. Check digit completes the sum to a multiple of 10.',
  },
  ean13: {
    id: 'ean13',
    name: 'EAN-13 Barcode',
    shortName: 'EAN-13',
    algorithmName: 'GS1 EAN-13 Mod-10 (1-3 Weights)',
    useCases: 'Global Retail & ISBN-13 Barcodes (13 digits)',
    payloadLength: 12,
    fullLength: 13,
    minValidateLength: 13,
    maxLength: 13,
    weightPatternLabel: 'Left-to-right: ×1, ×3, ×1, ×3… (check digit ×1)',
    description:
      'Multiplies the 12 payload digits by alternating weights of 1 and 3 from left to right. Check digit completes the sum to a multiple of 10.',
  },
};

export interface SamplePreset {
  id: string;
  label: string;
  badge: string;
  format: NumberFormat;
  mode: InputMode;
  digits: string;
  description: string;
}

export interface MathStep {
  index: number;
  positionFromLeft: number;
  positionFromRight: number;
  digit: number;
  weight: number;
  rawProduct: number;
  folded: boolean;
  contribution: number;
  isCheckDigit: boolean;
}

export type ValidationStatus =
  | 'valid'
  | 'invalid'
  | 'calculated'
  | 'incomplete';

export interface AnalysisResult {
  format: NumberFormat;
  mode: InputMode;
  digits: string;
  status: ValidationStatus;
  isValid: boolean;
  hasFullLength: boolean;
  calculatedCheckDigit: number | null;
  expectedCheckDigitForFull: number | null;
  actualCheckDigit: number | null;
  completedNumber: string | null;
  totalSum: number;
  mod10Remainder: number;
  steps: MathStep[];
  summaryFormula: string;
  guidanceMessage: string | null;
}

export function sanitizeDigits(input: string): string {
  return input.replace(/\D/g, '');
}

export function formatDisplayNumber(digits: string, format: NumberFormat): string {
  if (!digits) return '';
  if (format === 'luhn') {
    if (digits.length === 15 && digits.startsWith('35')) {
      // IMEI grouping: AA-BBBBBB-CCCCCC-D
      return `${digits.slice(0, 2)} ${digits.slice(2, 8)} ${digits.slice(8, 14)} ${digits.slice(14)}`;
    }
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  }
  if (format === 'ean13') {
    if (digits.length <= 1) return digits;
    if (digits.length <= 7) return `${digits.slice(0, 1)} ${digits.slice(1)}`;
    return `${digits.slice(0, 1)} ${digits.slice(1, 7)} ${digits.slice(7)}`;
  }
  // upca
  if (digits.length <= 1) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 1)} ${digits.slice(1)}`;
  if (digits.length <= 11) {
    return `${digits.slice(0, 1)} ${digits.slice(1, 6)} ${digits.slice(6)}`;
  }
  return `${digits.slice(0, 1)} ${digits.slice(1, 6)} ${digits.slice(6, 11)} ${digits.slice(11)}`;
}

export function luhnTransform(digit: number, weight: 1 | 2): { raw: number; folded: boolean; val: number } {
  const raw = digit * weight;
  if (weight === 2 && raw > 9) {
    return { raw, folded: true, val: raw - 9 };
  }
  return { raw, folded: false, val: raw };
}

/**
 * Computes the check digit for a payload (without check digit).
 */
export function computeCheckDigit(payloadDigits: string, format: NumberFormat): number {
  const clean = sanitizeDigits(payloadDigits);
  if (!clean) return 0;

  let sum = 0;
  const n = clean.length;

  if (format === 'luhn') {
    for (let i = 0; i < n; i++) {
      const idx = n - 1 - i;
      const d = Number(clean[idx]);
      const weight: 1 | 2 = i % 2 === 0 ? 2 : 1;
      sum += luhnTransform(d, weight).val;
    }
  } else if (format === 'ean13') {
    for (let i = 0; i < n; i++) {
      const d = Number(clean[i]);
      const weight = i % 2 === 0 ? 1 : 3;
      sum += d * weight;
    }
  } else {
    for (let i = 0; i < n; i++) {
      const d = Number(clean[i]);
      const weight = i % 2 === 0 ? 3 : 1;
      sum += d * weight;
    }
  }

  return (10 - (sum % 10)) % 10;
}

/**
 * Evaluates a full number (including its final check digit) and returns step-by-step math.
 */
export function evaluateFullNumber(fullDigits: string, format: NumberFormat): {
  isValid: boolean;
  totalSum: number;
  mod10Remainder: number;
  expectedCheckDigit: number;
  actualCheckDigit: number;
  steps: MathStep[];
} {
  const n = fullDigits.length;
  const steps: MathStep[] = [];
  let totalSum = 0;

  for (let i = 0; i < n; i++) {
    const d = Number(fullDigits[i]);
    const posFromRight = n - 1 - i;
    const isCheckDigit = i === n - 1;

    let weight = 1;
    let rawProduct = d;
    let folded = false;
    let contribution = d;

    if (format === 'luhn') {
      const w: 1 | 2 = posFromRight % 2 === 1 ? 2 : 1;
      weight = w;
      const t = luhnTransform(d, w);
      rawProduct = t.raw;
      folded = t.folded;
      contribution = t.val;
    } else if (format === 'ean13') {
      weight = i % 2 === 0 ? 1 : 3;
      rawProduct = d * weight;
      contribution = rawProduct;
    } else {
      weight = i % 2 === 0 ? 3 : 1;
      rawProduct = d * weight;
      contribution = rawProduct;
    }

    totalSum += contribution;
    steps.push({
      index: i,
      positionFromLeft: i + 1,
      positionFromRight: posFromRight + 1,
      digit: d,
      weight,
      rawProduct,
      folded,
      contribution,
      isCheckDigit,
    });
  }

  const mod10Remainder = totalSum % 10;
  const actualCheckDigit = n > 0 ? Number(fullDigits[n - 1]) : 0;
  const expectedCheckDigit = n > 1 ? computeCheckDigit(fullDigits.slice(0, -1), format) : 0;

  return {
    isValid: n >= 2 && mod10Remainder === 0,
    totalSum,
    mod10Remainder,
    expectedCheckDigit,
    actualCheckDigit,
    steps,
  };
}

function evaluatePayloadSteps(payload: string, format: NumberFormat): {
  totalSum: number;
  mod10Remainder: number;
  steps: MathStep[];
} {
  const n = payload.length;
  const steps: MathStep[] = [];
  let totalSum = 0;

  for (let i = 0; i < n; i++) {
    const d = Number(payload[i]);
    const posFromRight = n - 1 - i;

    let weight = 1;
    let rawProduct = d;
    let folded = false;
    let contribution = d;

    if (format === 'luhn') {
      const w: 1 | 2 = posFromRight % 2 === 0 ? 2 : 1;
      weight = w;
      const t = luhnTransform(d, w);
      rawProduct = t.raw;
      folded = t.folded;
      contribution = t.val;
    } else if (format === 'ean13') {
      weight = i % 2 === 0 ? 1 : 3;
      rawProduct = d * weight;
      contribution = rawProduct;
    } else {
      weight = i % 2 === 0 ? 3 : 1;
      rawProduct = d * weight;
      contribution = rawProduct;
    }

    totalSum += contribution;
    steps.push({
      index: i,
      positionFromLeft: i + 1,
      positionFromRight: posFromRight + 2,
      digit: d,
      weight,
      rawProduct,
      folded,
      contribution,
      isCheckDigit: false,
    });
  }

  return {
    totalSum,
    mod10Remainder: totalSum % 10,
    steps,
  };
}

/**
 * Analyzes user input in explicit Validator or Calculator mode.
 */
export function analyzeInput(
  rawInput: string,
  format: NumberFormat,
  mode: InputMode,
): AnalysisResult {
  const meta = FORMAT_META[format];
  const maxAllowed = mode === 'calculate' && format !== 'luhn' ? meta.payloadLength : meta.maxLength;
  const digits = sanitizeDigits(rawInput).slice(0, maxAllowed);
  const len = digits.length;

  if (len === 0) {
    return {
      format,
      mode,
      digits: '',
      status: 'incomplete',
      isValid: false,
      hasFullLength: false,
      calculatedCheckDigit: null,
      expectedCheckDigitForFull: null,
      actualCheckDigit: null,
      completedNumber: null,
      totalSum: 0,
      mod10Remainder: 0,
      steps: [],
      summaryFormula: 'Enter digits or load a preset above to inspect weights and modulo-10 math.',
      guidanceMessage: null,
    };
  }

  if (mode === 'calculate') {
    const payloadEval = evaluatePayloadSteps(digits, format);
    const nextCheck = computeCheckDigit(digits, format);
    const completedNumber = `${digits}${nextCheck}`;

    const isExpectedBarcodeLen = format === 'luhn' ? len >= 12 : len === meta.payloadLength;
    const guidanceMessage =
      format !== 'luhn' && len < meta.payloadLength
        ? `Partial payload (${len}/${meta.payloadLength} digits). Enter ${meta.payloadLength - len} more digit${meta.payloadLength - len === 1 ? '' : 's'} for a standard ${meta.shortName} payload — live check digit is shown below.`
        : null;

    return {
      format,
      mode,
      digits,
      status: isExpectedBarcodeLen ? 'calculated' : 'incomplete',
      isValid: false,
      hasFullLength: false,
      calculatedCheckDigit: nextCheck,
      expectedCheckDigitForFull: nextCheck,
      actualCheckDigit: null,
      completedNumber,
      totalSum: payloadEval.totalSum,
      mod10Remainder: payloadEval.mod10Remainder,
      steps: payloadEval.steps,
      summaryFormula: `Payload Sum = ${payloadEval.totalSum} → (10 − (${payloadEval.totalSum} mod 10)) mod 10 = ${nextCheck}`,
      guidanceMessage,
    };
  }

  // Validator Mode
  const meetsMinimum =
    format === 'luhn' ? len >= meta.minValidateLength : len === meta.fullLength;

  if (!meetsMinimum) {
    const payloadEval = evaluatePayloadSteps(digits, format);
    const nextCheck = computeCheckDigit(digits, format);
    const needed = format === 'luhn' ? meta.minValidateLength - len : meta.fullLength - len;
    return {
      format,
      mode,
      digits,
      status: 'incomplete',
      isValid: false,
      hasFullLength: false,
      calculatedCheckDigit: nextCheck,
      expectedCheckDigitForFull: nextCheck,
      actualCheckDigit: null,
      completedNumber: `${digits}${nextCheck}`,
      totalSum: payloadEval.totalSum,
      mod10Remainder: payloadEval.mod10Remainder,
      steps: payloadEval.steps,
      summaryFormula: `Need ${needed} more digit${needed === 1 ? '' : 's'} to validate as full ${meta.shortName}, or switch to Calculator Mode to append check digit ${nextCheck}.`,
      guidanceMessage:
        len === meta.payloadLength
          ? `You entered ${len} digits (a ${meta.shortName} payload without check digit). Switch to Calculator Mode or append ${nextCheck} to complete it.`
          : `Enter ${meta.fullLength} digits to validate a complete ${meta.shortName} number.`,
    };
  }

  const evalRes = evaluateFullNumber(digits, format);
  return {
    format,
    mode,
    digits,
    status: evalRes.isValid ? 'valid' : 'invalid',
    isValid: evalRes.isValid,
    hasFullLength: true,
    calculatedCheckDigit: evalRes.expectedCheckDigit,
    expectedCheckDigitForFull: evalRes.expectedCheckDigit,
    actualCheckDigit: evalRes.actualCheckDigit,
    completedNumber: digits,
    totalSum: evalRes.totalSum,
    mod10Remainder: evalRes.mod10Remainder,
    steps: evalRes.steps,
    summaryFormula: evalRes.isValid
      ? `Total Sum = ${evalRes.totalSum} → ${evalRes.totalSum} mod 10 = 0 (Valid)`
      : `Total Sum = ${evalRes.totalSum} → ${evalRes.totalSum} mod 10 = ${evalRes.mod10Remainder} ≠ 0 (Expected Check Digit: ${evalRes.expectedCheckDigit})`,
    guidanceMessage: null,
  };
}

export function generateRandomValidNumber(format: NumberFormat): string {
  const randDigit = () => Math.floor(Math.random() * 10).toString();

  if (format === 'luhn') {
    const prefixes = ['4532', '4916', '5425', '5217', '6011', '4024'];
    let payload = prefixes[Math.floor(Math.random() * prefixes.length)];
    while (payload.length < 15) {
      payload += randDigit();
    }
    return `${payload}${computeCheckDigit(payload, 'luhn')}`;
  }

  if (format === 'ean13') {
    const prefixes = ['400', '500', '890', '075', '301', '490'];
    let payload = prefixes[Math.floor(Math.random() * prefixes.length)];
    while (payload.length < 12) {
      payload += randDigit();
    }
    return `${payload}${computeCheckDigit(payload, 'ean13')}`;
  }

  const prefixes = ['036', '071', '614', '725', '885'];
  let payload = prefixes[Math.floor(Math.random() * prefixes.length)];
  while (payload.length < 11) {
    payload += randDigit();
  }
  return `${payload}${computeCheckDigit(payload, 'upca')}`;
}

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'valid-card',
    label: 'Load Valid Test Card',
    badge: '16-digit Luhn',
    format: 'luhn',
    mode: 'validate',
    digits: (() => {
      const payload = '453209221483036';
      return `${payload}${computeCheckDigit(payload, 'luhn')}`;
    })(),
    description: 'Valid 16-digit Visa-pattern card containing 09 & twin 22 for blind-spot testing.',
  },
  {
    id: 'valid-imei',
    label: 'Load Valid IMEI',
    badge: '15-digit Luhn',
    format: 'luhn',
    mode: 'validate',
    digits: (() => {
      const payload = '35693803564380';
      return `${payload}${computeCheckDigit(payload, 'luhn')}`;
    })(),
    description: 'Valid 15-digit mobile device IMEI validated with Luhn Mod-10.',
  },
  {
    id: 'valid-upca',
    label: 'Load Valid UPC Barcode',
    badge: '12-digit UPC-A',
    format: 'upca',
    mode: 'validate',
    digits: (() => {
      const payload = '03627441805';
      return `${payload}${computeCheckDigit(payload, 'upca')}`;
    })(),
    description: 'Valid 12-digit retail UPC-A barcode containing |2−7|=5 & twin 44.',
  },
  {
    id: 'valid-ean13',
    label: 'Load Valid EAN-13',
    badge: '13-digit EAN-13',
    format: 'ean13',
    mode: 'validate',
    digits: (() => {
      const payload = '400163327841';
      return `${payload}${computeCheckDigit(payload, 'ean13')}`;
    })(),
    description: 'Valid 13-digit international EAN-13 barcode with 1-3 alternating weights.',
  },
  {
    id: 'partial-card',
    label: 'Partial Card (Calc Mode)',
    badge: '15 → 16 digits',
    format: 'luhn',
    mode: 'calculate',
    digits: '453201511283036',
    description: '15-digit card payload missing its final check digit.',
  },
];
