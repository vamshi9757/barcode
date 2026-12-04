import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Eye,
  Filter,
  Info,
  ShieldAlert,
  Timer,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  ErrorType,
  MutationRecord,
  StressTestReport,
} from '../lib/errorSimulator';

interface AnalyticsDashboardProps {
  report: StressTestReport | null;
  selectedRecordId: string | null;
  onInspectRecord: (record: MutationRecord) => void;
}

export function AnalyticsDashboard({
  report,
  selectedRecordId,
  onInspectRecord,
}: AnalyticsDashboardProps) {
  const [resultFilter, setResultFilter] = useState<'all' | 'missed' | 'caught'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | ErrorType>('all');
  const [maxRows, setMaxRows] = useState(100);

  const filteredRecords = useMemo(() => {
    if (!report) return [];
    return report.records.filter((r) => {
      if (resultFilter === 'missed' && r.caught) return false;
      if (resultFilter === 'caught' && !r.caught) return false;
      if (typeFilter !== 'all' && r.errorType !== typeFilter) return false;
      return true;
    });
  }, [report, resultFilter, typeFilter]);

  const highlightedSlip = useMemo(() => {
    if (!report) return null;
    if (selectedRecordId) {
      const selected = report.records.find((r) => r.id === selectedRecordId && !r.caught);
      if (selected) return selected;
    }
    return report.records.find((r) => !r.caught) ?? null;
  }, [report, selectedRecordId]);

  if (!report) {
    return (
      <div className="card-elevated rounded-xl border-dashed p-8 text-center">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4F46E5]">
          <BarChart3 className="h-5 w-5" />
        </div>
        <h3 className="text-sm font-bold text-[#0F172A]">
          Detection Analytics Report
        </h3>
        <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[#475569]">
          Click <strong className="text-[#4F46E5]">Simulate Typing Errors</strong> above to run an exhaustive stress test across single-digit substitutions, adjacent transpositions, twin errors, and jump transpositions.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="card-elevated rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#475569]">
            <span>Mutated Test Cases</span>
            <span className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#4F46E5]">
              <Timer className="h-3 w-3" />
              {report.durationMs} ms
            </span>
          </div>
          <div className="mt-2 font-mono text-2xl font-extrabold text-[#0F172A]">
            {report.totalTested.toLocaleString()}
          </div>
          <div className="mt-1 truncate text-[11px] text-[#475569]">
            Baseline: <span className="font-mono font-semibold text-[#0F172A]">{report.original}</span>
          </div>
        </div>

        <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#065F46]">
            <span>Errors Caught</span>
            <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-extrabold text-[#10B981]">
              {report.catchRate.toFixed(1)}%
            </span>
            <span className="font-mono text-xs font-medium text-[#047857]">
              ({report.caughtCount}/{report.totalTested})
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#D1FAE5]">
            <div
              className="h-full rounded-full bg-[#10B981] transition-all"
              style={{ width: `${report.catchRate}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#991B1B]">
            <span>Errors Missed (Slipped)</span>
            <ShieldAlert className="h-4 w-4 text-[#EF4444]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-extrabold text-[#EF4444]">
              {report.slipRate.toFixed(1)}%
            </span>
            <span className="font-mono text-xs font-medium text-[#B91C1C]">
              ({report.slippedCount} missed)
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#FEE2E2]">
            <div
              className="h-full rounded-full bg-[#EF4444] transition-all"
              style={{ width: `${report.slipRate}%` }}
            />
          </div>
        </div>
      </div>

      {/* Per-Error-Type Detection Matrix */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {report.byType.map((stat) => (
          <button
            key={stat.errorType}
            type="button"
            onClick={() =>
              setTypeFilter((prev) => (prev === stat.errorType ? 'all' : stat.errorType))
            }
            className={`card-elevated rounded-xl p-4 text-left transition ${
              typeFilter === stat.errorType
                ? 'border-[#4F46E5] ring-2 ring-[#4F46E5]/15'
                : 'hover:border-[#CBD5E1]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#0F172A]">{stat.shortLabel}</span>
              <span className="font-mono text-[11px] font-medium text-[#475569]">
                {stat.total} cases
              </span>
            </div>

            {stat.total === 0 ? (
              <div className="mt-2 text-xs text-[#64748B]">
                No twin pairs in baseline
              </div>
            ) : (
              <>
                <div className="mt-2 flex items-baseline justify-between font-mono">
                  <span
                    className={`text-sm font-bold ${
                      stat.slipped > 0 ? 'text-[#EF4444]' : 'text-[#10B981]'
                    }`}
                  >
                    {stat.catchRate.toFixed(0)}% caught
                  </span>
                  <span className="text-[11px] font-medium text-[#475569]">
                    {stat.slipped} missed
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                  <div
                    className={`h-full rounded-full ${
                      stat.slipped > 0 ? 'bg-[#EF4444]' : 'bg-[#10B981]'
                    }`}
                    style={{ width: `${stat.catchRate}%` }}
                  />
                </div>
                <p className="mt-2 text-[11px] leading-snug text-[#475569]">
                  {stat.summaryNote}
                </p>
              </>
            )}
          </button>
        ))}
      </div>

      {/* Highlighted Blind-Spot Educational Callout */}
      {highlightedSlip && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#991B1B] uppercase">
              <Info className="h-4 w-4 text-[#EF4444]" />
              Why This Error Slipped Through
            </div>
            <span className="rounded-md border border-[#FECACA] bg-[#FFFFFF] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#B91C1C]">
              {highlightedSlip.errorLabel} • {highlightedSlip.description}
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#7F1D1D]">
            {highlightedSlip.slipReason}
          </p>
        </div>
      )}

      {/* Filterable Test Case Summary Table */}
      <div className="card-elevated overflow-hidden rounded-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] bg-[#FFFFFF] px-5 py-4">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-[#4F46E5]" />
            <h3 className="text-sm font-bold text-[#0F172A]">
              Mutated Test Case Audit Log ({filteredRecords.length})
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Result Filter Pills */}
            <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 text-xs">
              {(
                [
                  { id: 'all', label: `All (${report.totalTested})` },
                  { id: 'missed', label: `Missed (${report.slippedCount})` },
                  { id: 'caught', label: `Caught (${report.caughtCount})` },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setResultFilter(f.id)}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    resultFilter === f.id
                      ? f.id === 'missed'
                        ? 'bg-[#EF4444] text-white'
                        : f.id === 'caught'
                          ? 'bg-[#10B981] text-white'
                          : 'bg-[#4F46E5] text-white'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Error Type Select */}
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | ErrorType)}
              className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium text-[#0F172A] focus:border-[#4F46E5] focus:outline-none"
            >
              <option value="all">All Error Types</option>
              <option value="single_sub">Single-Digit Substitution</option>
              <option value="adjacent_swap">Adjacent Transposition</option>
              <option value="twin_error">Twin Error</option>
              <option value="jump_swap">Jump Transposition</option>
            </select>
          </div>
        </div>

        <div className="max-h-[420px] overflow-x-auto overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 z-10 border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold tracking-wider text-[#475569] uppercase">
              <tr>
                <th className="px-4 py-3">Mutated Test Case</th>
                <th className="px-4 py-3">Error Introduced</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Educational Note</th>
                <th className="px-4 py-3 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] bg-[#FFFFFF]">
              {filteredRecords.slice(0, maxRows).map((rec) => {
                const isSelected = selectedRecordId === rec.id;
                return (
                  <tr
                    key={rec.id}
                    onClick={() => onInspectRecord(rec)}
                    className={`cursor-pointer transition hover:bg-[#F8FAFC] ${
                      isSelected ? 'bg-[#EEF2FF]/70' : ''
                    }`}
                  >
                    <td className="px-4 py-3 font-mono whitespace-nowrap">
                      <div className="text-[11px] text-[#64748B]">
                        {rec.original}
                      </div>
                      <div className="mt-0.5 text-sm font-semibold">
                        {rec.mutated.split('').map((ch, idx) => {
                          const changed = rec.changedIndices.includes(idx);
                          return (
                            <span
                              key={idx}
                              className={
                                changed
                                  ? 'rounded bg-[#FEF2F2] px-0.5 font-extrabold text-[#EF4444] ring-1 ring-[#EF4444]/60'
                                  : 'text-[#0F172A]'
                              }
                            >
                              {ch}
                            </span>
                          );
                        })}
                      </div>
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-semibold text-[#0F172A]">{rec.errorLabel}</div>
                      <div className="mt-0.5 font-mono text-[11px] text-[#475569]">
                        {rec.description}
                      </div>
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap">
                      {rec.caught ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-bold text-[#10B981]">
                          <CheckCircle2 className="h-3 w-3" />
                          CAUGHT
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-bold text-[#EF4444]">
                          <AlertTriangle className="h-3 w-3" />
                          MISSED
                        </span>
                      )}
                    </td>

                    <td className="max-w-md px-4 py-3 text-[11px] leading-relaxed text-[#475569]">
                      {rec.educationalNote}
                    </td>

                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onInspectRecord(rec);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-semibold text-[#0F172A] transition hover:border-[#4F46E5] hover:text-[#4F46E5]"
                      >
                        <Eye className="h-3 w-3" />
                        Inspect
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filteredRecords.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-xs text-[#64748B]">
                    No test cases match the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {filteredRecords.length > maxRows && (
          <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] py-3 text-center">
            <button
              type="button"
              onClick={() => setMaxRows((prev) => prev + 150)}
              className="rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-1.5 text-xs font-semibold text-[#0F172A] transition hover:border-[#4F46E5] hover:text-[#4F46E5]"
            >
              Show More ({filteredRecords.length - maxRows} remaining)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
