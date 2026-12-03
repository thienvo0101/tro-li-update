import { useMemo } from 'react';
import { FileText, Loader2, Play } from 'lucide-react';
import { DEMO_SAMPLES } from '../data/demoContracts';
import { anonymizeContractText } from '../utils/anonymizer';

interface DemoContractsTabProps {
  selectedSampleId: string;
  onSelectSample: (sampleId: string) => void;
  onAnalyzeDemo: (redactedText: string, title: string) => void;
  isAnalyzing: boolean;
}

export function DemoContractsTab({
  selectedSampleId,
  onSelectSample,
  onAnalyzeDemo,
  isAnalyzing,
}: DemoContractsTabProps) {
  const activeSample =
    DEMO_SAMPLES.find((s) => s.id === selectedSampleId) ?? DEMO_SAMPLES[0];

  const { redactedText, stats } = useMemo(
    () => anonymizeContractText(activeSample.content),
    [activeSample.content]
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        {DEMO_SAMPLES.map((sample, index) => {
          const isActive = sample.id === activeSample.id;
          return (
            <button
              key={sample.id}
              type="button"
              onClick={() => onSelectSample(sample.id)}
              className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-accent ${
                isActive
                  ? 'border-emerald-glow/60 bg-light-primary-container/40 dark:bg-dark-primary-container/30 shadow-md shadow-emerald-glow/10'
                  : 'border-light-outline-variant dark:border-white/10 bg-light-surface-container dark:bg-dark-surface-container/60 hover:border-emerald-glow/40'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span className="font-mono font-semibold tabular-nums">
                    Mẫu 0{index + 1}
                  </span>
                  <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {sample.focusTag}
                  </span>
                </div>
                <h3 className="mt-2 font-title text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                  {sample.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {sample.subtitle}
                </p>
              </div>
              <p className="mt-4 text-xs font-semibold text-emerald-700 dark:text-emerald-glow">
                {isActive ? 'Đang xem nội dung mẫu' : 'Chọn nạp mẫu này →'}
              </p>
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border border-light-outline-variant dark:border-white/10 bg-light-surface-container-high/60 dark:bg-dark-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant dark:border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-emerald-700 dark:text-emerald-glow" aria-hidden="true" />
            <h4 className="font-title text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
              {activeSample.title}
            </h4>
          </div>
          <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            Đã tự động ẩn {stats.total} thông tin cá nhân mẫu
          </span>
        </div>

        <pre className="mt-3 max-h-[340px] overflow-y-auto whitespace-pre-wrap font-body text-sm leading-relaxed text-light-on-surface dark:text-dark-on-surface">
          {redactedText}
        </pre>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-light-outline-variant dark:border-white/10 pt-5">
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Dữ liệu demo được ẩn danh tự động qua bộ lọc Regex trước khi gọi Gemini AI phân tích.
        </p>
        <button
          type="button"
          disabled={isAnalyzing}
          onClick={() => onAnalyzeDemo(redactedText, activeSample.title)}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-md bg-light-primary dark:bg-dark-primary px-6 py-3 text-sm font-semibold text-light-on-primary dark:text-dark-on-primary shadow-lg shadow-emerald-glow/25 hover:-translate-y-0.5 transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Đang phân tích hợp đồng mẫu...</span>
            </>
          ) : (
            <>
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>Chạy thử phân tích mẫu này →</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
