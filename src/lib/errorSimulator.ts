import {
  evaluateFullNumber,
  luhnTransform,
  type NumberFormat,
} from './checkDigits';

export type ErrorType =
  | 'single_sub'
  | 'adjacent_swap'
  | 'twin_error'
  | 'jump_swap';

export const ERROR_TYPE_LABELS: Record<ErrorType, string> = {
  single_sub: 'Single-Digit Substitution',
  adjacent_swap: 'Adjacent Transposition',
  twin_error: 'Twin Error (aa → bb)',
  jump_swap: 'Jump Transposition (aXb → bXa)',
};

export const ERROR_TYPE_SHORT: Record<ErrorType, string> = {
  single_sub: 'Single Sub',
  adjacent_swap: 'Adjacent Swap',
  twin_error: 'Twin Error',
  jump_swap: 'Jump Swap',
};

export interface MutationRecord {
  id: string;
  original: string;
  mutated: string;
  changedIndices: number[];
  errorType: ErrorType;
  errorLabel: string;
  description: string;
  caught: boolean; // true = validator caught error (invalid), false = slipped through (missed!)
  sumBefore: number;
  sumAfter: number;
  modAfter: number;
  educationalNote: string;
  slipReason: string | null;
}

export interface ErrorTypeStats {
  errorType: ErrorType;
  label: string;
  shortLabel: string;
  total: number;
  caught: number;
  slipped: number;
  catchRate: number;
  summaryNote: string;
}

export interface StressTestReport {
  original: string;
  format: NumberFormat;
  durationMs: number;
  totalTested: number;
  caughtCount: number;
  slippedCount: number;
  catchRate: number;
  slipRate: number;
  byType: ErrorTypeStats[];
  records: MutationRecord[];
}

function getLuhnWeightAt(index: number, length: number): 1 | 2 {
  const posFromRight = length - 1 - index;
  return posFromRight % 2 === 1 ? 2 : 1;
}

function getBarcodeWeightAt(index: number, format: 'ean13' | 'upca'): 1 | 3 {
  if (format === 'ean13') {
    return index % 2 === 0 ? 1 : 3;
  }
  return index % 2 === 0 ? 3 : 1;
}

function getWeightAt(index: number, length: number, format: NumberFormat): number {
  return format === 'luhn'
    ? getLuhnWeightAt(index, length)
    : getBarcodeWeightAt(index, format);
}

/**
 * Generates an educational explanation for every test case (whether caught or missed).
 */
export function buildEducationalNote(
  original: string,
  mutated: string,
  changedIndices: number[],
  errorType: ErrorType,
  format: NumberFormat,
  caught: boolean,
  sumBefore: number,
  sumAfter: number,
  modAfter: number,
): string {
  const delta = sumAfter - sumBefore;

  if (!caught) {
    if (errorType === 'jump_swap' && changedIndices.length === 2) {
      const [i, j] = changedIndices;
      const a = original[i];
      const b = original[j];
      const w = getWeightAt(i, original.length, format);
      return (
        `Jump transposition (${a}_${b} → ${b}_${a} at pos ${i + 1} & ${j + 1}) swaps digits 2 slots apart. ` +
        `Because weights alternate every 2 positions (${format === 'luhn' ? '1, 2, 1, 2…' : '1, 3, 1, 3…'}), both positions share weight ×${w}, leaving ΔSum = 0 (mod 10).`
      );
    }

    if (errorType === 'adjacent_swap' && changedIndices.length === 2) {
      const [i, j] = changedIndices;
      const a = Number(original[i]);
      const b = Number(original[j]);

      if (format === 'luhn') {
        const wA = getLuhnWeightAt(i, original.length);
        const wB = getLuhnWeightAt(j, original.length);
        const before = luhnTransform(a, wA).val + luhnTransform(b, wB).val;
        const after = luhnTransform(b, wA).val + luhnTransform(a, wB).val;
        return (
          `Famous Luhn blind spot (${a}${b} ↔ ${b}${a}): Under Luhn, f(0)=0 and f(9)=2×9−9=9 regardless of weight (×1 or ×2). ` +
          `Swapping 0 and 9 preserves the pair contribution (${before} → ${after}, Δ = 0 mod 10).`
        );
      }

      const wA = getBarcodeWeightAt(i, format);
      const wB = getBarcodeWeightAt(j, format);
      const diff = Math.abs(a - b);
      return (
        `Famous GS1 Mod-10 blind spot (${a}${b} ↔ ${b}${a}): Adjacent weights are ×${wA} and ×${wB}. ` +
        `Swapping shifts the sum by ±2·|${a} − ${b}| = ±2×${diff} = ±10 ≡ 0 (mod 10), so any pair with |a−b|=5 slips through.`
      );
    }

    if (errorType === 'twin_error' && changedIndices.length === 2) {
      const [i, j] = changedIndices;
      const a = Number(original[i]);
      const b = Number(mutated[i]);

      if (format === 'luhn') {
        const wA = getLuhnWeightAt(i, original.length);
        const wB = getLuhnWeightAt(j, original.length);
        const before = luhnTransform(a, wA).val + luhnTransform(a, wB).val;
        const after = luhnTransform(b, wA).val + luhnTransform(b, wB).val;
        return (
          `Luhn twin blind spot (${a}${a} → ${b}${b}): Adjacent pair weights are (1, 2). ` +
          `${a}+f(${a})=${before} and ${b}+f(${b})=${after}; their difference is ${after - before} ≡ 0 (mod 10).`
        );
      }

      return (
        `GS1 twin blind spot (${a}${a} → ${b}${b}): Adjacent weights sum to 1+3=4. ` +
        `Shifting both by 5 changes the sum by 4×(${b}−${a}) = ${4 * (b - a)} ≡ 0 (mod 10).`
      );
    }

    return `Weighted sum changed by ${delta} ≡ 0 (mod 10), leaving the check digit valid.`;
  }

  // Caught explanations
  if (errorType === 'single_sub') {
    const idx = changedIndices[0];
    const w = getWeightAt(idx, original.length, format);
    return `Pos ${idx + 1} has weight ×${w}; changing ${original[idx]} → ${mutated[idx]} shifts the sum by ${delta >= 0 ? `+${delta}` : delta} (mod 10 = ${modAfter} ≠ 0). Single-digit errors are 100% caught.`;
  }

  if (errorType === 'adjacent_swap') {
    const [i, j] = changedIndices;
    const wA = getWeightAt(i, original.length, format);
    const wB = getWeightAt(j, original.length, format);
    return `Weights differ (×${wA} vs ×${wB}), so swapping ${original[i]}${original[j]} → ${mutated[i]}${mutated[j]} shifts the sum by ${delta >= 0 ? `+${delta}` : delta} (mod 10 = ${modAfter} ≠ 0).`;
  }

  if (errorType === 'twin_error') {
    return `Mutating ${original[changedIndices[0]]}${original[changedIndices[1]]} → ${mutated[changedIndices[0]]}${mutated[changedIndices[1]]} shifts total sum by ${delta >= 0 ? `+${delta}` : delta} (mod 10 = ${modAfter} ≠ 0).`;
  }

  return `Total sum shifted by ${delta >= 0 ? `+${delta}` : delta} (mod 10 = ${modAfter} ≠ 0).`;
}

export function createMutationRecord(
  original: string,
  mutated: string,
  changedIndices: number[],
  errorType: ErrorType,
  description: string,
  format: NumberFormat,
  idPrefix = 'mut',
): MutationRecord {
  const beforeEval = evaluateFullNumber(original, format);
  const afterEval = evaluateFullNumber(mutated, format);
  const caught = !afterEval.isValid;
  const educationalNote = buildEducationalNote(
    original,
    mutated,
    changedIndices,
    errorType,
    format,
    caught,
    beforeEval.totalSum,
    afterEval.totalSum,
    afterEval.mod10Remainder,
  );

  return {
    id: `${idPrefix}-${errorType}-${changedIndices.join('_')}-${mutated}`,
    original,
    mutated,
    changedIndices,
    errorType,
    errorLabel: ERROR_TYPE_LABELS[errorType],
    description,
    caught,
    sumBefore: beforeEval.totalSum,
    sumAfter: afterEval.totalSum,
    modAfter: afterEval.mod10Remainder,
    educationalNote,
    slipReason: caught ? null : educationalNote,
  };
}

export function injectSingleSubstitution(
  original: string,
  index: number,
  newDigit: number,
  format: NumberFormat,
): MutationRecord {
  const chars = original.split('');
  const oldDigit = chars[index];
  chars[index] = String(newDigit);
  const mutated = chars.join('');
  return createMutationRecord(
    original,
    mutated,
    [index],
    'single_sub',
    `Pos ${index + 1}: ${oldDigit} → ${newDigit}`,
    format,
    'manual',
  );
}

export function injectAdjacentSwap(
  original: string,
  index: number,
  format: NumberFormat,
): MutationRecord {
  const chars = original.split('');
  const a = chars[index];
  const b = chars[index + 1];
  chars[index] = b;
  chars[index + 1] = a;
  const mutated = chars.join('');
  return createMutationRecord(
    original,
    mutated,
    [index, index + 1],
    'adjacent_swap',
    `Pos ${index + 1}–${index + 2}: ${a}${b} → ${b}${a}`,
    format,
    'manual',
  );
}

export function injectJumpSwap(
  original: string,
  index: number,
  format: NumberFormat,
): MutationRecord {
  const chars = original.split('');
  const a = chars[index];
  const mid = chars[index + 1];
  const b = chars[index + 2];
  chars[index] = b;
  chars[index + 2] = a;
  const mutated = chars.join('');
  return createMutationRecord(
    original,
    mutated,
    [index, index + 2],
    'jump_swap',
    `Pos ${index + 1}↔${index + 3}: ${a}${mid}${b} → ${b}${mid}${a}`,
    format,
    'manual',
  );
}

export function injectTwinError(
  original: string,
  index: number,
  newDigit: number,
  format: NumberFormat,
): MutationRecord {
  const chars = original.split('');
  const a = chars[index];
  const b = chars[index + 1];
  chars[index] = String(newDigit);
  chars[index + 1] = String(newDigit);
  const mutated = chars.join('');
  return createMutationRecord(
    original,
    mutated,
    [index, index + 1],
    'twin_error',
    `Pos ${index + 1}–${index + 2}: ${a}${b} → ${newDigit}${newDigit}`,
    format,
    'manual',
  );
}

function getCategorySummaryNote(errorType: ErrorType, format: NumberFormat): string {
  if (errorType === 'single_sub') {
    return format === 'luhn'
      ? 'Weights ×1 and folded ×2 are both bijections on 0–9.'
      : 'Both ×1 and ×3 are coprime to 10 (gcd=1), guaranteeing 100% detection.';
  }
  if (errorType === 'adjacent_swap') {
    return format === 'luhn'
      ? 'Catches almost all swaps except famous 09 ↔ 90 blind spots.'
      : 'Misses swaps where |a − b| = 5 (2×5 = 10 ≡ 0 mod 10).';
  }
  if (errorType === 'twin_error') {
    return format === 'luhn'
      ? 'Misses 22↔55, 33↔66, and 44↔77 where pair sums match mod 10.'
      : 'Misses aa → bb whenever |b − a| = 5 (4×5 = 20 ≡ 0 mod 10).';
  }
  return '0% caught: alternating weights give identical multipliers 2 positions apart.';
}

/**
 * Generates ALL possible single-digit substitutions, adjacent swaps, twin errors,
 * and jump transpositions on the given valid number.
 */
export function runFullStressTest(
  original: string,
  format: NumberFormat,
): StressTestReport {
  const start = performance.now();
  const records: MutationRecord[] = [];
  const n = original.length;

  // 1. All single-digit substitutions (9 * n)
  for (let i = 0; i < n; i++) {
    const origDigit = Number(original[i]);
    for (let d = 0; d <= 9; d++) {
      if (d === origDigit) continue;
      const chars = original.split('');
      chars[i] = String(d);
      records.push(
        createMutationRecord(
          original,
          chars.join(''),
          [i],
          'single_sub',
          `Pos ${i + 1}: ${origDigit} → ${d}`,
          format,
          `st-${records.length}`,
        ),
      );
    }
  }

  // 2. All adjacent transpositions (where d[i] != d[i+1])
  for (let i = 0; i < n - 1; i++) {
    if (original[i] === original[i + 1]) continue;
    const chars = original.split('');
    const a = chars[i];
    const b = chars[i + 1];
    chars[i] = b;
    chars[i + 1] = a;
    records.push(
      createMutationRecord(
        original,
        chars.join(''),
        [i, i + 1],
        'adjacent_swap',
        `Pos ${i + 1}–${i + 2}: ${a}${b} → ${b}${a}`,
        format,
        `st-${records.length}`,
      ),
    );
  }

  // 3. All twin errors (for any identical adjacent pair aa -> bb)
  for (let i = 0; i < n - 1; i++) {
    if (original[i] !== original[i + 1]) continue;
    const a = Number(original[i]);
    for (let d = 0; d <= 9; d++) {
      if (d === a) continue;
      const chars = original.split('');
      chars[i] = String(d);
      chars[i + 1] = String(d);
      records.push(
        createMutationRecord(
          original,
          chars.join(''),
          [i, i + 1],
          'twin_error',
          `Pos ${i + 1}–${i + 2}: ${a}${a} → ${d}${d}`,
          format,
          `st-${records.length}`,
        ),
      );
    }
  }

  // 4. All jump transpositions (where d[i] != d[i+2])
  for (let i = 0; i < n - 2; i++) {
    if (original[i] === original[i + 2]) continue;
    const chars = original.split('');
    const a = chars[i];
    const mid = chars[indexMid(i)];
    const b = chars[i + 2];
    chars[i] = b;
    chars[i + 2] = a;
    records.push(
      createMutationRecord(
        original,
        chars.join(''),
        [i, i + 2],
        'jump_swap',
        `Pos ${i + 1}↔${i + 3}: ${a}${mid}${b} → ${b}${mid}${a}`,
        format,
        `st-${records.length}`,
      ),
    );
  }

  const durationMs = Math.max(0.1, Number((performance.now() - start).toFixed(2)));
  const totalTested = records.length;
  const caughtCount = records.filter((r) => r.caught).length;
  const slippedCount = totalTested - caughtCount;

  const types: ErrorType[] = ['single_sub', 'adjacent_swap', 'twin_error', 'jump_swap'];
  const byType: ErrorTypeStats[] = types.map((t) => {
    const subset = records.filter((r) => r.errorType === t);
    const caught = subset.filter((r) => r.caught).length;
    const total = subset.length;
    return {
      errorType: t,
      label: ERROR_TYPE_LABELS[t],
      shortLabel: ERROR_TYPE_SHORT[t],
      total,
      caught,
      slipped: total - caught,
      catchRate: total > 0 ? (caught / total) * 100 : 100,
      summaryNote: getCategorySummaryNote(t, format),
    };
  });

  return {
    original,
    format,
    durationMs,
    totalTested,
    caughtCount,
    slippedCount,
    catchRate: totalTested > 0 ? (caughtCount / totalTested) * 100 : 100,
    slipRate: totalTested > 0 ? (slippedCount / totalTested) * 100 : 0,
    byType,
    records,
  };
}

function indexMid(i: number): number {
  return i + 1;
}

export function isFamousAdjacentBlindSpot(
  digits: string,
  index: number,
  format: NumberFormat,
): boolean {
  if (index < 0 || index >= digits.length - 1) return false;
  const a = Number(digits[index]);
  const b = Number(digits[index + 1]);
  if (a === b) return false;
  if (format === 'luhn') {
    return (a === 0 && b === 9) || (a === 9 && b === 0);
  }
  return Math.abs(a - b) === 5;
}
