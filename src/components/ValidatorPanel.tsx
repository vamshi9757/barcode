import {
  AlertCircle,
  Calculator,
  Check,
  CheckCircle2,
  Copy,
  Dices,
  Eraser,
  ShieldCheck,
  Wand2,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import {
  FORMAT_META,
  formatDisplayNumber,
  type AnalysisResult,
  type InputMode,
  type NumberFormat,
} from '../lib/checkDigits';

interface ValidatorPanelProps {
  format: NumberFormat;
  mode: InputMode;
  rawInput: string;
  analysis: AnalysisResult;
  onChangeMode: (mode: InputMode) => void;
  onChangeInput: (val: string) => void;
  onGenerateRandom: () => void;
  onAppendAndValidate: () => void;
}

export function ValidatorPanel({
  format,
  mode,
  rawInput,
  analysis,
  onChangeMode,
  onChangeInput,
  onGenerateRandom,
  onAppendAndValidate,
}: ValidatorPanelProps) {
  const meta = FORMAT_META[format];
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const textToCopy = analysis.completedNumber || analysis.digits;
    if (!textToCopy) return;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  const maxInputLen =
    mode === 'calculate' && format !== 'luhn' ? meta.payloadLength : meta.maxLength;
  const targetDenominator =
    mode === 'calculate' ? meta.payloadLength : meta.fullLength;

  const statusConfig = {
    valid: {
      label: 'VALID CHECKSUM',
      sub: `Verified with ${meta.algorithmName} — Total sum is divisible by 10 (remainder 0).`,
      containerClass: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]',
      badgeClass: 'bg-[#10B981] text-white',
      icon: CheckCircle2,
      iconColor: 'text-[#10B981]',
    },
    invalid: {
      label: 'INVALID CHECKSUM',
      sub: `Remainder is ${analysis.mod10Remainder} (≠ 0). Actual check digit is ${analysis.actualCheckDigit}, expected ${analysis.expectedCheckDigitForFull}.`,
      containerClass: 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]',
      badgeClass: 'bg-[#EF4444] text-white',
      icon: XCircle,
      iconColor: 'text-[#EF4444]',
    },
    calculated: {
      label: 'CHECK DIGIT COMPUTED',
      sub: `Computed missing check digit: ${analysis.calculatedCheckDigit} → Complete number: ${formatDisplayNumber(analysis.completedNumber ?? '', format)}`,
      containerClass: 'border-[#C7D2FE] bg-[#EEF2FF] text-[#312E81]',
      badgeClass: 'bg-[#4F46E5] text-white',
      icon: Calculator,
      iconColor: 'text-[#4F46E5]',
    },
    incomplete: {
      label: mode === 'calculate' ? 'ENTERING PARTIAL PAYLOAD' : 'INCOMPLETE NUMBER',
      sub:
        analysis.guidanceMessage ??
        `Enter digits to ${mode === 'calculate' ? 'calculate the missing check digit' : 'verify the full checksum'}.`,
      containerClass: 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]',
      badgeClass: 'bg-[#64748B] text-white',
      icon: AlertCircle,
      iconColor: 'text-[#64748B]',
    },
  }[analysis.status];

  const StatusIcon = statusConfig.icon;

  return (
    <div className="space-y-5">
      {/* Input & Mode Card */}
      <div className="card-elevated rounded-xl p-5 sm:p-6">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold whitespace-nowrap text-[#0F172A]">
                {meta.name}
              </h2>
              <span className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 font-mono text-[11px] font-medium whitespace-nowrap text-[#475569]">
                {meta.useCases}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#475569]">
              {meta.description}
            </p>
          </div>

          {/* Mode Toggle: Validate Full vs Calculate Check Digit */}
          <div className="inline-flex shrink-0 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1">
            <button
              type="button"
              onClick={() => onChangeMode('validate')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                mode === 'validate'
                  ? 'bg-[#4F46E5] text-white shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Validate Full
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('calculate')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                mode === 'calculate'
                  ? 'bg-[#4F46E5] text-white shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <Calculator className="h-3.5 w-3.5" />
              Compute Check Digit
            </button>
          </div>
        </div>

        {/* Monospace Input Row */}
        <div className="relative">
          <input
            type="text"
            inputMode="numeric"
            aria-label="Number input"
            value={rawInput}
            maxLength={maxInputLen + 6}
            onChange={(e) =>
              onChangeInput(e.target.value.replace(/\D/g, '').slice(0, maxInputLen))
            }
            placeholder={
              mode === 'calculate'
                ? `Enter ${meta.payloadLength}-digit payload (without check digit) to compute & append check digit...`
                : `Enter full ${meta.fullLength}-digit number to validate...`
            }
            className="w-full rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] py-3.5 pr-40 pl-4 font-mono text-lg font-semibold tracking-widest text-[#0F172A] shadow-2xs transition placeholder:font-sans placeholder:text-xs placeholder:font-normal placeholder:tracking-normal placeholder:text-[#94A3B8] focus:border-[#4F46E5] focus:ring-3 focus:ring-[#4F46E5]/15 focus:outline-none"
          />
          <div className="absolute top-1/2 right-2.5 flex -translate-y-1/2 items-center gap-1.5">
            <span className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 font-mono text-xs font-medium text-[#475569]">
              {analysis.digits.length}/{targetDenominator}
            </span>
            {analysis.digits.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="rounded-md border border-[#E2E8F0] bg-[#FFFFFF] p-1.5 text-[#475569] transition hover:border-[#CBD5E1] hover:text-[#0F172A]"
                  title="Copy number"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-[#10B981]" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeInput('')}
                  className="rounded-md border border-[#E2E8F0] bg-[#FFFFFF] p-1.5 text-[#475569] transition hover:border-[#CBD5E1] hover:text-[#0F172A]"
                  title="Clear input"
                >
                  <Eraser className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Formatted Preview + Quick Generator */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-[#475569]">
            <span>Formatted:</span>
            <span className="rounded bg-[#F1F5F9] px-2 py-0.5 font-mono font-semibold text-[#0F172A]">
              {analysis.digits ? formatDisplayNumber(analysis.digits, format) : '—'}
            </span>
          </div>

          <button
            type="button"
            onClick={onGenerateRandom}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#0F172A] transition hover:border-[#4F46E5]/40 hover:bg-[#EEF2FF]/60 hover:text-[#4F46E5]"
          >
            <Dices className="h-3.5 w-3.5 text-[#4F46E5]" />
            Generate Random Valid {meta.shortName}
          </button>
        </div>

        {/* Status Banner */}
        <div
          className={`mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 ${statusConfig.containerClass}`}
        >
          <div className="flex items-start gap-3">
            <StatusIcon className={`mt-0.5 h-5 w-5 shrink-0 ${statusConfig.iconColor}`} />
            <div>
              <div className="flex items-center gap-2">
                <span
                  className={`rounded px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase ${statusConfig.badgeClass}`}
                >
                  {statusConfig.label}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed font-medium">{statusConfig.sub}</p>
            </div>
          </div>

          {/* Action CTA based on state */}
          {mode === 'calculate' && analysis.calculatedCheckDigit !== null && analysis.digits.length > 0 && (
            <button
              type="button"
              onClick={onAppendAndValidate}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#4338CA]"
            >
              <Wand2 className="h-3.5 w-3.5" />
              Append &amp; Validate ({analysis.calculatedCheckDigit})
            </button>
          )}

          {mode === 'validate' &&
            analysis.status === 'invalid' &&
            analysis.expectedCheckDigitForFull !== null && (
              <button
                type="button"
                onClick={() =>
                  onChangeInput(
                    `${analysis.digits.slice(0, -1)}${analysis.expectedCheckDigitForFull}`,
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#EF4444]/40 bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#EF4444] transition hover:bg-[#FEF2F2]"
              >
                <Wand2 className="h-3.5 w-3.5" />
                Fix Check Digit → {analysis.expectedCheckDigitForFull}
              </button>
            )}

          {mode === 'validate' &&
            analysis.status === 'incomplete' &&
            analysis.digits.length === meta.payloadLength && (
              <button
                type="button"
                onClick={() => onChangeMode('calculate')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#4338CA]"
              >
                <Calculator className="h-3.5 w-3.5" />
                Compute Missing Digit
              </button>
            )}
        </div>
      </div>

      {/* Step-by-Step Visual Math Breakdown */}
      <div className="card-elevated rounded-xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#0F172A]">
              Step-by-Step Weight &amp; Modulo-10 Breakdown
            </h3>
            <p className="mt-0.5 text-xs text-[#475569]">
              {meta.weightPatternLabel}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C7D2FE] bg-[#EEF2FF] px-2.5 py-0.5 text-[#4F46E5]">
              <span className="h-2 w-2 rounded-full bg-[#4F46E5]" />
              Weighted (×2 / ×3)
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[#047857]">
              <span className="h-2 w-2 rounded-full bg-[#10B981]" />
              Check Digit
            </span>
          </div>
        </div>

        {analysis.steps.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] py-10 text-center text-xs text-[#475569]">
            Enter digits above or click a sample preset to inspect every digit’s weight, folding rule, and modulo-10 sum.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto pb-2">
              <div className="inline-flex min-w-full gap-1.5">
                {analysis.steps.map((step) => {
                  const isWeighted = step.weight > 1;
                  return (
                    <div
                      key={step.index}
                      className={`flex min-w-[38px] flex-1 flex-col items-center rounded-xl border px-1.5 py-2.5 text-center transition ${
                        step.isCheckDigit
                          ? analysis.isValid
                            ? 'border-[#10B981] bg-[#ECFDF5]'
                            : 'border-[#EF4444] bg-[#FEF2F2]'
                          : isWeighted
                            ? 'border-[#C7D2FE] bg-[#EEF2FF]/70'
                            : 'border-[#E2E8F0] bg-[#F8FAFC]'
                      }`}
                    >
                      <span className="font-mono text-[10px] font-medium text-[#64748B]">
                        #{step.positionFromLeft}
                      </span>

                      <span
                        className={`mt-1 font-mono text-lg font-bold ${
                          step.isCheckDigit
                            ? analysis.isValid
                              ? 'text-[#059669]'
                              : 'text-[#DC2626]'
                            : 'text-[#0F172A]'
                        }`}
                      >
                        {step.digit}
                      </span>

                      <span
                        className={`mt-1.5 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                          isWeighted
                            ? 'bg-[#4F46E5] text-white'
                            : 'border border-[#E2E8F0] bg-[#FFFFFF] text-[#475569]'
                        }`}
                      >
                        ×{step.weight}
                      </span>

                      <div className="mt-2 font-mono text-[11px] text-[#475569]">
                        {step.folded ? (
                          <span
                            title={`${step.rawProduct} > 9 → ${step.rawProduct} − 9 = ${step.contribution}`}
                            className="inline-flex flex-col items-center leading-tight"
                          >
                            <span className="text-[10px] text-[#64748B] line-through">
                              {step.rawProduct}
                            </span>
                            <strong className="font-bold text-[#4F46E5]">
                              {step.contribution}
                            </strong>
                          </span>
                        ) : (
                          <strong className="font-bold text-[#0F172A]">
                            {step.contribution}
                          </strong>
                        )}
                      </div>

                      {step.isCheckDigit && (
                        <span
                          className={`mt-1.5 text-[9px] font-bold tracking-wider uppercase ${
                            analysis.isValid ? 'text-[#059669]' : 'text-[#DC2626]'
                          }`}
                        >
                          CHK
                        </span>
                      )}
                    </div>
                  );
                })}

                {/* Computed Check Digit Ghost Slot in Calculate Mode / Incomplete */}
                {!analysis.hasFullLength && analysis.calculatedCheckDigit !== null && (
                  <div className="flex min-w-[58px] flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#4F46E5] bg-[#EEF2FF] px-2 py-2.5 text-center">
                    <span className="font-mono text-[10px] font-bold text-[#4F46E5]">
                      NEXT
                    </span>
                    <span className="mt-1 font-mono text-lg font-extrabold text-[#4F46E5]">
                      {analysis.calculatedCheckDigit}
                    </span>
                    <span className="mt-1.5 rounded bg-[#4F46E5] px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
                      CHK
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Modulo-10 Summary Equation Bar */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 font-mono text-xs">
              <div className="flex flex-wrap items-center gap-2 text-[#0F172A]">
                <span className="text-[#475569]">Weighted Sum:</span>
                <span className="rounded bg-[#FFFFFF] px-2 py-0.5 font-bold text-[#4F46E5] ring-1 ring-[#E2E8F0]">
                  Σ = {analysis.totalSum}
                </span>
                <span className="text-[#94A3B8]">•</span>
                <span className="text-[#475569]">Mod 10:</span>
                <span
                  className={`rounded px-2 py-0.5 font-bold ${
                    analysis.hasFullLength
                      ? analysis.mod10Remainder === 0
                        ? 'bg-[#ECFDF5] text-[#10B981] ring-1 ring-[#A7F3D0]'
                        : 'bg-[#FEF2F2] text-[#EF4444] ring-1 ring-[#FECACA]'
                      : 'bg-[#EEF2FF] text-[#4F46E5] ring-1 ring-[#C7D2FE]'
                  }`}
                >
                  {analysis.totalSum} mod 10 = {analysis.mod10Remainder}
                </span>
              </div>

              <div className="font-sans text-xs font-medium">
                {analysis.hasFullLength ? (
                  analysis.isValid ? (
                    <span className="text-[#10B981]">
                      ✓ Remainder 0 → Checksum Valid
                    </span>
                  ) : (
                    <span className="text-[#EF4444]">
                      ✗ Remainder {analysis.mod10Remainder} ≠ 0 (Need check digit{' '}
                      <strong className="font-mono">{analysis.expectedCheckDigitForFull}</strong>)
                    </span>
                  )
                ) : (
                  <span className="text-[#4F46E5]">
                    (10 − {analysis.mod10Remainder}) mod 10 ={' '}
                    <strong className="font-mono">
                      Check Digit {analysis.calculatedCheckDigit}
                    </strong>
                  </span>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
