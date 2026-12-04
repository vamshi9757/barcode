import {
  Barcode,
  CheckSquare,
  CreditCard,
  FlaskConical,
  Hash,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { ErrorSimulatorPanel } from './components/ErrorSimulatorPanel';
import { ValidatorPanel } from './components/ValidatorPanel';
import { VisualArtifactPreview } from './components/VisualArtifactPreview';
import {
  analyzeInput,
  evaluateFullNumber,
  generateRandomValidNumber,
  SAMPLE_PRESETS,
  type InputMode,
  type NumberFormat,
  type SamplePreset,
} from './lib/checkDigits';
import {
  runFullStressTest,
  type MutationRecord,
  type StressTestReport,
} from './lib/errorSimulator';

const INITIAL_PRESET = SAMPLE_PRESETS[0];

export function App() {
  const [format, setFormat] = useState<NumberFormat>(INITIAL_PRESET.format);
  const [mode, setMode] = useState<InputMode>(INITIAL_PRESET.mode);
  const [rawInput, setRawInput] = useState<string>(INITIAL_PRESET.digits);
  const [activePresetId, setActivePresetId] = useState<string | null>(INITIAL_PRESET.id);

  // Baseline valid number used for the Error Simulator
  const [baselineByFormat, setBaselineByFormat] = useState<Record<NumberFormat, string>>({
    luhn: SAMPLE_PRESETS[0].digits,
    upca: SAMPLE_PRESETS[2].digits,
    ean13: SAMPLE_PRESETS[3].digits,
  });

  const [activeMutation, setActiveMutation] = useState<MutationRecord | null>(null);
  const [stressReport, setStressReport] = useState<StressTestReport | null>(() =>
    runFullStressTest(INITIAL_PRESET.digits, INITIAL_PRESET.format),
  );
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);

  const analysis = useMemo(
    () => analyzeInput(rawInput, format, mode),
    [rawInput, format, mode],
  );

  const activeBaseline = baselineByFormat[format];

  const handleFormatChange = (nextFormat: NumberFormat) => {
    setFormat(nextFormat);
    setMode('validate');
    setActivePresetId(null);
    setActiveMutation(null);
    setSelectedRecordId(null);

    const nextNumber = baselineByFormat[nextFormat];
    setRawInput(nextNumber);
    setStressReport(runFullStressTest(nextNumber, nextFormat));
  };

  const handleInputChange = (val: string) => {
    setRawInput(val);
    setActivePresetId(null);
    setActiveMutation(null);
    setSelectedRecordId(null);

    // If user typed a valid full number, promote it to the active baseline
    if (val.length >= 2) {
      const check = evaluateFullNumber(val, format);
      const meetsMin =
        format === 'luhn' ? val.length >= 13 : val.length === (format === 'upca' ? 12 : 13);
      if (meetsMin && check.isValid) {
        setBaselineByFormat((prev) => ({ ...prev, [format]: val }));
      }
    }
  };

  const handleLoadPreset = (preset: SamplePreset) => {
    setFormat(preset.format);
    setMode(preset.mode);
    setRawInput(preset.digits);
    setActivePresetId(preset.id);
    setActiveMutation(null);
    setSelectedRecordId(null);

    if (preset.mode === 'validate') {
      setBaselineByFormat((prev) => ({ ...prev, [preset.format]: preset.digits }));
      setStressReport(runFullStressTest(preset.digits, preset.format));
    }
  };

  const handleGenerateRandom = () => {
    const valid = generateRandomValidNumber(format);
    setMode('validate');
    setRawInput(valid);
    setActivePresetId(null);
    setActiveMutation(null);
    setSelectedRecordId(null);
    setBaselineByFormat((prev) => ({ ...prev, [format]: valid }));
    setStressReport(runFullStressTest(valid, format));
  };

  const handleAppendAndValidate = () => {
    if (!analysis.completedNumber) return;
    const completed = analysis.completedNumber;
    setMode('validate');
    setRawInput(completed);
    setActivePresetId(null);
    setActiveMutation(null);
    setSelectedRecordId(null);

    if (evaluateFullNumber(completed, format).isValid) {
      setBaselineByFormat((prev) => ({ ...prev, [format]: completed }));
      setStressReport(runFullStressTest(completed, format));
    }
  };

  const handleGenerateBaseline = () => {
    const valid = generateRandomValidNumber(format);
    setBaselineByFormat((prev) => ({ ...prev, [format]: valid }));
    setMode('validate');
    setRawInput(valid);
    setActivePresetId(null);
    setActiveMutation(null);
    setSelectedRecordId(null);
    setStressReport(runFullStressTest(valid, format));
  };

  const handleApplyMutation = (record: MutationRecord) => {
    setActiveMutation(record);
    setSelectedRecordId(record.id);
    setMode('validate');
    setRawInput(record.mutated);
    setActivePresetId(null);
  };

  const handleResetToBaseline = () => {
    setActiveMutation(null);
    setSelectedRecordId(null);
    setMode('validate');
    setRawInput(activeBaseline);
  };

  const handleRunStressTest = () => {
    const report = runFullStressTest(activeBaseline, format);
    setStressReport(report);
    setSelectedRecordId(null);
  };

  const handleInspectRecord = (record: MutationRecord) => {
    setSelectedRecordId(record.id);
    setActiveMutation(record);
    setMode('validate');
    setRawInput(record.mutated);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-[#FFFFFF]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#4F46E5] text-white shadow-xs">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-[#0F172A] sm:text-lg">
                  CheckDigit Lab
                </h1>
                <span className="hidden rounded-md border border-[#C7D2FE] bg-[#EEF2FF] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#4F46E5] sm:inline-block">
                  MOD-10 ENGINE
                </span>
              </div>
              <p className="text-xs text-[#475569]">
                Barcode &amp; Card Number Validator, Check-Digit Calculator &amp; Error Simulator
              </p>
            </div>
          </div>

          {/* Multi-Algorithm Switcher */}
          <nav
            aria-label="Algorithm selector"
            className="inline-flex flex-wrap gap-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1"
          >
            {(
              [
                { id: 'luhn', label: 'Luhn (Cards / IMEI)', icon: CreditCard },
                { id: 'upca', label: 'UPC-A (12)', icon: Barcode },
                { id: 'ean13', label: 'EAN-13 (13)', icon: Hash },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = format === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleFormatChange(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#4F46E5] text-white shadow-xs'
                      : 'text-[#475569] hover:bg-[#FFFFFF] hover:text-[#0F172A]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:px-6 sm:py-8">
        {/* One-Click Sample Presets Bar */}
        <section aria-label="Sample presets" className="card-elevated rounded-xl px-4 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
              <Sparkles className="h-3.5 w-3.5 text-[#4F46E5]" />
              Sample Presets:
            </span>
            {SAMPLE_PRESETS.map((preset) => {
              const isSelected = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleLoadPreset(preset)}
                  title={preset.description}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    isSelected
                      ? 'border-[#4F46E5] bg-[#EEF2FF] font-semibold text-[#4F46E5]'
                      : 'border-[#E2E8F0] bg-[#FFFFFF] text-[#475569] hover:border-[#CBD5E1] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                  }`}
                >
                  <span>{preset.label}</span>
                  <span className="rounded bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-[10px] text-[#475569]">
                    {preset.badge}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Section 1: Calculator & Validator */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#EEF2FF] font-mono text-xs font-bold text-[#4F46E5]">
              01
            </span>
            <h2 className="text-sm font-bold tracking-wide text-[#0F172A] uppercase">
              Calculator &amp; Validator
            </h2>
          </div>

          <ValidatorPanel
            format={format}
            mode={mode}
            rawInput={rawInput}
            analysis={analysis}
            onChangeMode={(nextMode) => {
              setMode(nextMode);
              setActivePresetId(null);
            }}
            onChangeInput={handleInputChange}
            onGenerateRandom={handleGenerateRandom}
            onAppendAndValidate={handleAppendAndValidate}
          />

          <VisualArtifactPreview
            analysis={analysis}
            highlightedIndices={activeMutation ? activeMutation.changedIndices : []}
          />
        </section>

        {/* Section 2: Error Simulation & Stress-Test Engine */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#EEF2FF] font-mono text-xs font-bold text-[#4F46E5]">
              02
            </span>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold tracking-wide text-[#0F172A] uppercase">
                Error Simulation &amp; Stress-Test Engine
              </h2>
              <FlaskConical className="h-4 w-4 text-[#4F46E5]" />
            </div>
          </div>

          <ErrorSimulatorPanel
            format={format}
            baselineNumber={activeBaseline}
            activeMutation={activeMutation}
            onGenerateBaseline={handleGenerateBaseline}
            onApplyMutation={handleApplyMutation}
            onResetToBaseline={handleResetToBaseline}
            onRunStressTest={handleRunStressTest}
          />
        </section>

        {/* Section 3: Detection Analytics Report */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#EEF2FF] font-mono text-xs font-bold text-[#4F46E5]">
              03
            </span>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold tracking-wide text-[#0F172A] uppercase">
                Detection Analytics Report
              </h2>
              <CheckSquare className="h-4 w-4 text-[#4F46E5]" />
            </div>
          </div>

          <AnalyticsDashboard
            report={stressReport}
            selectedRecordId={selectedRecordId}
            onInspectRecord={handleInspectRecord}
          />
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E2E8F0] bg-[#FFFFFF] py-5">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-[#475569] sm:px-6">
          <span>
            <strong className="font-semibold text-[#0F172A]">CheckDigit Lab</strong> — Educational Mod-10 Checksum Verification &amp; Fault-Analysis Workbench
          </span>
          <span className="font-mono text-[11px] text-[#64748B]">
            Luhn Mod-10 • GS1 UPC-A • GS1 EAN-13
          </span>
        </div>
      </footer>
    </div>
  );
}

export default App;
