import {
  AlertOctagon,
  ArrowLeftRight,
  CheckCircle2,
  Dices,
  Fingerprint,
  Info,
  Play,
  RotateCcw,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { FORMAT_META, formatDisplayNumber, type NumberFormat } from '../lib/checkDigits';
import {
  injectAdjacentSwap,
  injectJumpSwap,
  injectSingleSubstitution,
  injectTwinError,
  isFamousAdjacentBlindSpot,
  type ErrorType,
  type MutationRecord,
} from '../lib/errorSimulator';

interface ErrorSimulatorPanelProps {
  format: NumberFormat;
  baselineNumber: string;
  activeMutation: MutationRecord | null;
  onGenerateBaseline: () => void;
  onApplyMutation: (record: MutationRecord) => void;
  onResetToBaseline: () => void;
  onRunStressTest: () => void;
}

export function ErrorSimulatorPanel({
  format,
  baselineNumber,
  activeMutation,
  onGenerateBaseline,
  onApplyMutation,
  onResetToBaseline,
  onRunStressTest,
}: ErrorSimulatorPanelProps) {
  const [faultTab, setFaultTab] = useState<ErrorType>('adjacent_swap');
  const [selectedIndex, setSelectedIndex] = useState<number>(0);

  const safeSelectedIndex = Math.min(selectedIndex, Math.max(0, baselineNumber.length - 1));

  const twinPairs = useMemo(() => {
    const indices: number[] = [];
    for (let i = 0; i < baselineNumber.length - 1; i++) {
      if (baselineNumber[i] === baselineNumber[i + 1]) {
        indices.push(i);
      }
    }
    return indices;
  }, [baselineNumber]);

  const adjacentBlindSpots = useMemo(() => {
    const spots: number[] = [];
    for (let i = 0; i < baselineNumber.length - 1; i++) {
      if (isFamousAdjacentBlindSpot(baselineNumber, i, format)) {
        spots.push(i);
      }
    }
    return spots;
  }, [baselineNumber, format]);

  const triggerRandomSingle = () => {
    const idx = Math.floor(Math.random() * baselineNumber.length);
    const cur = Number(baselineNumber[idx]);
    const next = (cur + 1 + Math.floor(Math.random() * 9)) % 10;
    onApplyMutation(injectSingleSubstitution(baselineNumber, idx, next, format));
  };

  return (
    <div className="space-y-5">
      {/* Stress-Test Header Card */}
      <div className="card-elevated rounded-xl p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[#EEF2FF] px-2 py-0.5 text-[11px] font-bold tracking-wide text-[#4F46E5] uppercase">
                Valid Baseline ({FORMAT_META[format].shortName})
              </span>
              {adjacentBlindSpots.length > 0 && (
                <span className="inline-flex items-center gap-1 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-semibold text-[#EF4444]">
                  <Sparkles className="h-3 w-3" />
                  Contains Blind-Spot Pair
                </span>
              )}
            </div>
            <div className="mt-2 font-mono text-lg font-bold tracking-wider text-[#0F172A] sm:text-xl">
              {formatDisplayNumber(baselineNumber, format)}
            </div>
            <p className="mt-1 text-xs text-[#475569]">
              Automatically mutates this valid number across all 4 human typing-error classes and logs which mistakes are caught or missed.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onGenerateBaseline}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#0F172A] transition hover:border-[#CBD5E1] hover:bg-[#F8FAFC]"
            >
              <Dices className="h-3.5 w-3.5 text-[#4F46E5]" />
              New Valid Baseline
            </button>
            {activeMutation && (
              <button
                type="button"
                onClick={onResetToBaseline}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#475569] transition hover:bg-[#F8FAFC] hover:text-[#0F172A]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={onRunStressTest}
              className="inline-flex items-center gap-2 rounded-lg bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#4338CA] active:scale-[0.99]"
            >
              <Zap className="h-4 w-4" />
              Simulate Typing Errors
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Single-Mutation Playground */}
      <div className="card-elevated rounded-xl p-5 sm:p-6">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#0F172A]">
              Interactive Fault Injection Workbench
            </h3>
            <p className="mt-0.5 text-xs text-[#475569]">
              Test an individual human typing error and inspect the live checksum response.
            </p>
          </div>

          <div className="inline-flex shrink-0 flex-wrap gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1">
            {(
              [
                { id: 'single_sub', label: 'Single Sub' },
                { id: 'adjacent_swap', label: 'Adjacent Swap' },
                { id: 'twin_error', label: 'Twin Error' },
                { id: 'jump_swap', label: 'Jump Swap' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFaultTab(tab.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  faultTab === tab.id
                    ? 'bg-[#4F46E5] text-white shadow-2xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab 1: Single-Digit Substitution */}
        {faultTab === 'single_sub' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
              <span>1. Select a digit position to alter:</span>
              <button
                type="button"
                onClick={triggerRandomSingle}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-2.5 py-1 text-xs font-semibold text-[#0F172A] hover:border-[#4F46E5]/40 hover:text-[#4F46E5]"
              >
                <Play className="h-3 w-3 text-[#4F46E5]" />
                Random Substitution
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {baselineNumber.split('').map((ch, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  className={`flex h-11 w-9 flex-col items-center justify-center rounded-lg border font-mono text-sm font-bold transition ${
                    safeSelectedIndex === idx
                      ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5] ring-2 ring-[#4F46E5]/20'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:border-[#CBD5E1]'
                  }`}
                >
                  <span className="text-[9px] font-medium text-[#64748B]">{idx + 1}</span>
                  <span>{ch}</span>
                </button>
              ))}
            </div>
            <div className="text-xs text-[#475569]">
              2. Replace digit{' '}
              <strong className="font-mono text-[#0F172A]">
                #{safeSelectedIndex + 1} ({baselineNumber[safeSelectedIndex]})
              </strong>{' '}
              with:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => {
                const isOriginal = Number(baselineNumber[safeSelectedIndex]) === d;
                return (
                  <button
                    key={d}
                    type="button"
                    disabled={isOriginal}
                    onClick={() =>
                      onApplyMutation(
                        injectSingleSubstitution(baselineNumber, safeSelectedIndex, d, format),
                      )
                    }
                    className={`h-9 w-9 rounded-lg border font-mono text-sm font-bold transition ${
                      isOriginal
                        ? 'cursor-not-allowed border-[#E2E8F0] bg-[#F1F5F9] text-[#94A3B8]'
                        : 'border-[#CBD5E1] bg-[#FFFFFF] text-[#0F172A] hover:border-[#4F46E5] hover:bg-[#EEF2FF] hover:text-[#4F46E5]'
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 2: Adjacent Transposition */}
        {faultTab === 'adjacent_swap' && (
          <div className="space-y-3">
            <p className="text-xs text-[#475569]">
              Click any neighboring pair to swap them (e.g., <code className="font-mono text-[#0F172A]">45 → 54</code>). Pairs marked{' '}
              <span className="rounded bg-[#FEF2F2] px-1.5 py-0.5 font-semibold text-[#EF4444]">
                BLIND SPOT
              </span>{' '}
              are mathematical loopholes ({format === 'luhn' ? '09 ↔ 90' : '|a − b| = 5'}) that slip through undetected.
            </p>
            <div className="flex flex-wrap gap-2">
              {baselineNumber
                .slice(0, -1)
                .split('')
                .map((_, idx) => {
                  const a = baselineNumber[idx];
                  const b = baselineNumber[idx + 1];
                  const identical = a === b;
                  const isBlindSpot = isFamousAdjacentBlindSpot(baselineNumber, idx, format);
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={identical}
                      onClick={() =>
                        onApplyMutation(injectAdjacentSwap(baselineNumber, idx, format))
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 font-mono text-xs font-semibold transition ${
                        identical
                          ? 'cursor-not-allowed border-[#E2E8F0] bg-[#F8FAFC] text-[#94A3B8]'
                          : isBlindSpot
                            ? 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] hover:border-[#EF4444]'
                            : 'border-[#E2E8F0] bg-[#FFFFFF] text-[#0F172A] hover:border-[#4F46E5] hover:bg-[#EEF2FF]/60'
                      }`}
                    >
                      <span className="text-[10px] text-[#64748B]">#{idx + 1}-{idx + 2}</span>
                      <span>
                        {a}
                        {b}
                      </span>
                      <ArrowLeftRight className="h-3 w-3 opacity-70" />
                      <span>
                        {b}
                        {a}
                      </span>
                      {isBlindSpot && (
                        <span className="ml-1 rounded bg-[#EF4444] px-1.5 py-0.5 text-[9px] font-bold text-white">
                          BLIND SPOT
                        </span>
                      )}
                    </button>
                  );
                })}
            </div>
          </div>
        )}

        {/* Tab 3: Twin Error */}
        {faultTab === 'twin_error' && (
          <div className="space-y-3">
            {twinPairs.length === 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-4 text-xs text-[#475569]">
                <span>
                  The current number has no identical adjacent digits (like <code className="font-mono text-[#0F172A]">22</code> or <code className="font-mono text-[#0F172A]">44</code>) for a twin-error mutation.
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-[#4F46E5]">
                  <Fingerprint className="h-3.5 w-3.5" />
                  Use &ldquo;Load Valid Test Card&rdquo; or &ldquo;Load Valid UPC Barcode&rdquo; above
                </span>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-[#475569]">
                  Change both identical adjacent digits (<code className="font-mono text-[#0F172A]">aa → bb</code>). In Luhn,{' '}
                  <code className="font-mono font-semibold text-[#EF4444]">22 ↔ 55</code>,{' '}
                  <code className="font-mono font-semibold text-[#EF4444]">33 ↔ 66</code>, and{' '}
                  <code className="font-mono font-semibold text-[#EF4444]">44 ↔ 77</code> slip through; in UPC/EAN,{' '}
                  <code className="font-mono font-semibold text-[#EF4444]">|b − a| = 5</code> slips through.
                </p>
                {twinPairs.map((pairIdx) => {
                  const origDigit = Number(baselineNumber[pairIdx]);
                  return (
                    <div
                      key={pairIdx}
                      className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5"
                    >
                      <div className="mb-2 text-xs text-[#475569]">
                        Twin pair at Pos #{pairIdx + 1}–{pairIdx + 2}:{' '}
                        <strong className="font-mono text-[#0F172A]">
                          {origDigit}
                          {origDigit}
                        </strong>{' '}
                        → mutate both to:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
                          <button
                            key={d}
                            type="button"
                            disabled={d === origDigit}
                            onClick={() =>
                              onApplyMutation(
                                injectTwinError(baselineNumber, pairIdx, d, format),
                              )
                            }
                            className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-bold transition ${
                              d === origDigit
                                ? 'cursor-not-allowed border-[#E2E8F0] bg-[#F1F5F9] text-[#94A3B8]'
                                : 'border-[#CBD5E1] bg-[#FFFFFF] text-[#0F172A] hover:border-[#4F46E5] hover:bg-[#EEF2FF] hover:text-[#4F46E5]'
                            }`}
                          >
                            {d}
                            {d}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Jump Transposition */}
        {faultTab === 'jump_swap' && (
          <div className="space-y-3">
            <p className="text-xs text-[#475569]">
              Swap two digits separated by one middle digit (<code className="font-mono text-[#0F172A]">123 → 321</code>). Because weights alternate every 2 digits,{' '}
              <strong className="text-[#EF4444]">100% of jump swaps slip past Mod-10 checksums</strong>.
            </p>
            <div className="flex flex-wrap gap-2">
              {baselineNumber
                .slice(0, -2)
                .split('')
                .map((_, idx) => {
                  const a = baselineNumber[idx];
                  const mid = baselineNumber[idx + 1];
                  const b = baselineNumber[idx + 2];
                  const identical = a === b;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={identical}
                      onClick={() =>
                        onApplyMutation(injectJumpSwap(baselineNumber, idx, format))
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 font-mono text-xs font-semibold transition ${
                        identical
                          ? 'cursor-not-allowed border-[#E2E8F0] bg-[#F8FAFC] text-[#94A3B8]'
                          : 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] hover:border-[#EF4444]'
                      }`}
                    >
                      <span className="text-[10px] text-[#64748B]">
                        #{idx + 1}↔{idx + 3}
                      </span>
                      <span>
                        {a}
                        {mid}
                        {b} → {b}
                        {mid}
                        {a}
                      </span>
                    </button>
                  );
                })}
            </div>
          </div>
        )}

        {/* Live Single-Mutation Outcome Banner */}
        {activeMutation && (
          <div
            className={`mt-5 rounded-xl border p-4 ${
              activeMutation.caught
                ? 'border-[#A7F3D0] bg-[#ECFDF5]'
                : 'border-[#FECACA] bg-[#FEF2F2]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                {activeMutation.caught ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#10B981]" />
                ) : (
                  <AlertOctagon className="h-5 w-5 shrink-0 text-[#EF4444]" />
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase ${
                        activeMutation.caught
                          ? 'bg-[#10B981] text-white'
                          : 'bg-[#EF4444] text-white'
                      }`}
                    >
                      {activeMutation.caught ? 'CAUGHT' : 'MISSED (FALSE POSITIVE)'}
                    </span>
                    <span className="text-xs font-semibold text-[#0F172A]">
                      {activeMutation.errorLabel} • {activeMutation.description}
                    </span>
                  </div>
                </div>
              </div>

              <div className="font-mono text-xs text-[#475569]">
                Sum: {activeMutation.sumBefore} →{' '}
                <strong className="text-[#0F172A]">{activeMutation.sumAfter}</strong> (mod 10 ={' '}
                <strong className="text-[#0F172A]">{activeMutation.modAfter}</strong>)
              </div>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-3 font-mono text-sm sm:grid-cols-2">
              <div>
                <span className="mr-2 text-[10px] font-semibold tracking-wider text-[#64748B] uppercase">
                  Original:
                </span>
                <span className="tracking-wider text-[#475569]">
                  {activeMutation.original}
                </span>
              </div>
              <div>
                <span className="mr-2 text-[10px] font-semibold tracking-wider text-[#64748B] uppercase">
                  Mutated:
                </span>
                <span className="tracking-wider">
                  {activeMutation.mutated.split('').map((ch, idx) => {
                    const changed = activeMutation.changedIndices.includes(idx);
                    return (
                      <span
                        key={idx}
                        className={
                          changed
                            ? 'rounded bg-[#FEF2F2] px-0.5 font-extrabold text-[#EF4444] ring-1 ring-[#EF4444]'
                            : 'text-[#0F172A]'
                        }
                      >
                        {ch}
                      </span>
                    );
                  })}
                </span>
              </div>
            </div>

            <div className="mt-3 flex items-start gap-2 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF]/90 p-3 text-xs leading-relaxed text-[#475569]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#4F46E5]" />
              <div>
                <span className="font-semibold text-[#0F172A]">Math Insight: </span>
                {activeMutation.educationalNote}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
