import { CheckCircle2, CreditCard, ScanBarcode, Smartphone, XCircle } from 'lucide-react';
import { encodeBarcodeModules } from '../lib/barcodeEncoder';
import {
  formatDisplayNumber,
  FORMAT_META,
  type AnalysisResult,
} from '../lib/checkDigits';

interface VisualArtifactPreviewProps {
  analysis: AnalysisResult;
  highlightedIndices?: number[];
}

function detectLuhnIssuer(digits: string): { label: string; isImei: boolean } {
  if (digits.length === 15 && (digits.startsWith('35') || digits.startsWith('86'))) {
    return { label: 'Device IMEI (15-digit)', isImei: true };
  }
  if (digits.startsWith('4')) return { label: 'Visa Network Pattern', isImei: false };
  if (/^5[1-5]/.test(digits) || /^2[2-7]/.test(digits)) {
    return { label: 'Mastercard Pattern', isImei: false };
  }
  if (/^3[47]/.test(digits)) return { label: 'American Express Pattern', isImei: false };
  if (digits.startsWith('6011') || digits.startsWith('65')) {
    return { label: 'Discover Pattern', isImei: false };
  }
  return { label: 'Payment Card / Luhn ID', isImei: false };
}

export function VisualArtifactPreview({
  analysis,
  highlightedIndices = [],
}: VisualArtifactPreviewProps) {
  const { format, digits, status, calculatedCheckDigit, hasFullLength } = analysis;
  const meta = FORMAT_META[format];
  const highlightSet = new Set(highlightedIndices);

  if (format === 'luhn') {
    const issuer = detectLuhnIssuer(digits);
    const displayDigits =
      !hasFullLength && calculatedCheckDigit !== null && digits.length > 0
        ? `${digits}${calculatedCheckDigit}`
        : digits;
    const formatted = displayDigits
      ? formatDisplayNumber(displayDigits, 'luhn')
      : '•••• •••• •••• ••••';

    const statusBadge =
      status === 'valid'
        ? {
            text: 'VALID LUHN',
            cls: 'bg-[#ECFDF5] text-[#10B981] border-[#A7F3D0]',
            icon: CheckCircle2,
          }
        : status === 'invalid'
          ? {
              text: 'INVALID CHECKSUM',
              cls: 'bg-[#FEF2F2] text-[#EF4444] border-[#FECACA]',
              icon: XCircle,
            }
          : status === 'calculated'
            ? {
                text: `APPENDED CHK: ${calculatedCheckDigit}`,
                cls: 'bg-[#EEF2FF] text-[#4F46E5] border-[#C7D2FE]',
                icon: CreditCard,
              }
            : {
                text: 'AWAITING DIGITS',
                cls: 'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0]',
                icon: CreditCard,
              };

    const Icon = statusBadge.icon;

    return (
      <div className="card-elevated rounded-xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {issuer.isImei ? (
              <Smartphone className="h-4 w-4 text-[#4F46E5]" />
            ) : (
              <CreditCard className="h-4 w-4 text-[#4F46E5]" />
            )}
            <span className="text-xs font-semibold tracking-wide text-[#0F172A] uppercase">
              Live Identifier Preview
            </span>
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusBadge.cls}`}
          >
            <Icon className="h-3 w-3" />
            {statusBadge.text}
          </span>
        </div>

        {/* Clean Stripe-style Card Specimen */}
        <div className="relative overflow-hidden rounded-xl border border-[#E2E8F0] bg-gradient-to-br from-[#F8FAFC] via-[#FFFFFF] to-[#EEF2FF]/70 p-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.35]"
            style={{
              backgroundImage:
                'radial-gradient(#CBD5E1 1px, transparent 1px)',
              backgroundSize: '16px 16px',
            }}
          />
          <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="text-[11px] font-medium text-[#475569]">
                {issuer.label}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-1 font-mono text-lg font-bold tracking-wider text-[#0F172A] sm:text-xl">
                {displayDigits ? (
                  displayDigits.split('').map((ch, idx) => {
                    const isLastCheck =
                      hasFullLength
                        ? idx === displayDigits.length - 1
                        : calculatedCheckDigit !== null && idx === displayDigits.length - 1;
                    const isMutated = highlightSet.has(idx);
                    const needsSpace = idx > 0 && idx % 4 === 0;
                    return (
                      <span key={idx} className={needsSpace ? 'ml-2' : ''}>
                        <span
                          className={`inline-block rounded px-0.5 transition ${
                            isMutated
                              ? 'bg-[#FEF2F2] text-[#EF4444] ring-1 ring-[#EF4444]'
                              : isLastCheck
                                ? 'bg-[#EEF2FF] text-[#4F46E5] ring-1 ring-[#4F46E5]/35'
                                : ''
                          }`}
                        >
                          {ch}
                        </span>
                      </span>
                    );
                  })
                ) : (
                  <span className="text-[#94A3B8]">{formatted}</span>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-4 border-t border-[#E2E8F0] pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5">
              <div>
                <div className="text-[10px] font-semibold tracking-wider text-[#475569] uppercase">
                  Check Digit
                </div>
                <div className="mt-0.5 font-mono text-xl font-bold text-[#4F46E5]">
                  {hasFullLength
                    ? analysis.actualCheckDigit
                    : calculatedCheckDigit ?? '—'}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold tracking-wider text-[#475569] uppercase">
                  Length
                </div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-[#0F172A]">
                  {digits.length} digits
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // UPC-A / EAN-13 Live Vector SVG Barcode
  const effectiveDigits =
    !hasFullLength && calculatedCheckDigit !== null && digits.length > 0
      ? `${digits}${calculatedCheckDigit}`
      : digits;
  const { modules, displayDigits, isEan } = encodeBarcodeModules(effectiveDigits, format);
  const targetLen = meta.fullLength;
  const quietLeft = isEan ? 10 : 6;
  const totalWidth = modules.length + quietLeft + 6;

  return (
    <div className="card-elevated rounded-xl p-5">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ScanBarcode className="h-4 w-4 text-[#4F46E5]" />
          <span className="text-xs font-semibold tracking-wide text-[#0F172A] uppercase">
            Live {meta.shortName} Vector Barcode
          </span>
        </div>
        <span className="font-mono text-[11px] font-medium text-[#475569]">
          95 GS1 Modules • Indigo = Check Digit
        </span>
      </div>

      <div className="flex flex-col items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-4">
        <svg
          viewBox={`0 0 ${totalWidth} 44`}
          className="h-28 w-full max-w-md"
          role="img"
          aria-label={`${meta.shortName} barcode representation for ${displayDigits}`}
        >
          {modules.map((m, idx) => {
            if (m.bit !== '1') return null;
            const isMut = m.digitIndex !== null && highlightSet.has(m.digitIndex);
            const barColor = isMut
              ? '#EF4444'
              : m.isCheckDigit
                ? '#4F46E5'
                : '#0F172A';
            const barH = m.isGuard ? 34 : 29;
            return (
              <rect
                key={idx}
                x={quietLeft + idx}
                y={2}
                width={1.02}
                height={barH}
                fill={barColor}
              />
            );
          })}
          {/* Human-readable digits */}
          {isEan && (
            <text
              x={quietLeft - 4}
              y={40}
              textAnchor="middle"
              fontSize="6"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="700"
              fill={digits.length > 0 ? '#0F172A' : '#94A3B8'}
            >
              {displayDigits[0]}
            </text>
          )}
          <text
            x={quietLeft + modules.length / 2}
            y={40}
            textAnchor="middle"
            fontSize="5.4"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="600"
            letterSpacing="1.2"
            fill={digits.length > 0 ? '#0F172A' : '#94A3B8'}
          >
            {isEan
              ? `${displayDigits.slice(1, 7)}  ${displayDigits.slice(7, 13)}`
              : `${displayDigits.slice(0, 6)}  ${displayDigits.slice(6, 12)}`}
          </text>
        </svg>

        <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5 font-mono text-xs">
          {displayDigits.split('').map((ch, idx) => {
            const isCheck = idx === targetLen - 1;
            const isMut = highlightSet.has(idx);
            const isEntered = idx < effectiveDigits.length;
            return (
              <span
                key={idx}
                className={`inline-flex h-6 w-5 items-center justify-center rounded text-xs font-bold ${
                  isMut
                    ? 'bg-[#FEF2F2] text-[#EF4444] ring-1 ring-[#EF4444]'
                    : isCheck
                      ? 'bg-[#EEF2FF] text-[#4F46E5] ring-1 ring-[#4F46E5]/40'
                      : isEntered
                        ? 'bg-[#F8FAFC] text-[#0F172A]'
                        : 'text-[#94A3B8]'
                }`}
              >
                {isEntered ? ch : '·'}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
