import { AlertTriangle, Camera, FileCode2, FileText } from 'lucide-react';
import type { ContractPageImage, InputTab } from '../types/contract';
import { DemoContractsTab } from './DemoContractsTab';
import { ImageRedactorTab } from './ImageRedactorTab';
import { TextAnonymizerTab } from './TextAnonymizerTab';

interface ContractInputScreenProps {
  activeTab: InputTab;
  onTabChange: (tab: InputTab) => void;
  pages: ContractPageImage[];
  onPagesChange: (pages: ContractPageImage[]) => void;
  rawText: string;
  onRawTextChange: (value: string) => void;
  selectedDemoId: string;
  onSelectDemoId: (id: string) => void;
  onAnalyzeImages: () => void;
  onAnalyzeText: (redactedText: string, title?: string) => void;
  onRunDemoFallback?: () => void;
  isAnalyzing: boolean;
  errorMessage: string | null;
}

const TABS: { key: InputTab; label: string; icon: typeof Camera }[] = [
  {
    key: 'images',
    label: 'Chụp Camera / Tải ảnh hợp đồng (Nhiều trang)',
    icon: Camera,
  },
  {
    key: 'text',
    label: 'Dán văn bản (Tự động ẩn danh Regex)',
    icon: FileCode2,
  },
  {
    key: 'demo',
    label: '3 Hợp đồng mẫu demo',
    icon: FileText,
  },
];

export function ContractInputScreen({
  activeTab,
  onTabChange,
  pages,
  onPagesChange,
  rawText,
  onRawTextChange,
  selectedDemoId,
  onSelectDemoId,
  onAnalyzeImages,
  onAnalyzeText,
  onRunDemoFallback,
  isAnalyzing,
  errorMessage,
}: ContractInputScreenProps) {
  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10">
      <div className="mb-6">
        <p className="font-mono text-xs font-medium text-emerald-700 dark:text-emerald-glow">
          03. Rà soát · Chuẩn bị tài liệu & Che thông tin nhạy cảm
        </p>
        <h1 className="mt-1 font-display text-[26px] leading-[32px] sm:text-[34px] sm:leading-[42px] font-bold tracking-[-0.5px] text-light-on-surface dark:text-dark-on-surface">
          Nhập hợp đồng thuê trọ để rà soát
        </h1>
        <p className="mt-1.5 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Chọn chụp/tải ảnh nhiều trang kèm cọ bôi đen bảo mật, dán văn bản để lọc Regex tự động,
          hoặc chạy thử với 3 hợp đồng mẫu có sẵn.
        </p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-risk-high/40 bg-light-error-container/80 dark:bg-dark-error-container/60 p-4 text-sm text-light-on-error-container dark:text-dark-on-error-container"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-risk-high" aria-hidden="true" />
            <div>
              <p className="font-semibold">Không thể hoàn tất phân tích</p>
              <p className="mt-0.5 text-xs leading-relaxed">{errorMessage}</p>
            </div>
          </div>

          {onRunDemoFallback && (
            <button
              type="button"
              onClick={onRunDemoFallback}
              className="inline-flex min-h-[40px] items-center justify-center rounded-md border border-risk-high/40 bg-light-surface-container dark:bg-dark-surface-container px-3.5 py-2 text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-emerald-glow/50 transition-colors whitespace-nowrap shrink-0"
            >
              Chạy chế độ Demo dự phòng →
            </button>
          )}
        </div>
      )}

      <div className="rounded-2xl border border-light-outline-variant dark:border-white/10 bg-light-surface-container dark:bg-dark-surface-container/80 backdrop-blur-md p-4 sm:p-6 shadow-sm">
        {/* Thanh chuyển 3 tab */}
        <div
          role="tablist"
          aria-label="Phương thức nhập hợp đồng"
          className="mb-6 grid grid-cols-1 gap-2 rounded-xl bg-light-surface-container-high dark:bg-dark-surface p-1.5 border border-light-outline-variant dark:border-white/10 md:grid-cols-3"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onTabChange(tab.key)}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-accent sm:text-sm ${
                  active
                    ? 'bg-light-primary-container dark:bg-dark-primary-container/70 text-light-on-primary-container dark:text-emerald-glow border border-emerald-glow/40 shadow-xs'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab === 'images' && (
          <ImageRedactorTab
            pages={pages}
            onPagesChange={onPagesChange}
            onAnalyzeImages={onAnalyzeImages}
            isAnalyzing={isAnalyzing}
          />
        )}

        {activeTab === 'text' && (
          <TextAnonymizerTab
            rawText={rawText}
            onRawTextChange={onRawTextChange}
            onAnalyzeText={(redacted) => onAnalyzeText(redacted, 'Hợp đồng văn bản đã ẩn danh')}
            isAnalyzing={isAnalyzing}
          />
        )}

        {activeTab === 'demo' && (
          <DemoContractsTab
            selectedSampleId={selectedDemoId}
            onSelectSample={onSelectDemoId}
            onAnalyzeDemo={(redacted, title) => onAnalyzeText(redacted, title)}
            isAnalyzing={isAnalyzing}
          />
        )}
      </div>
    </section>
  );
}
