import { useMemo } from 'react';
import { EyeOff, Loader2, ShieldCheck, Trash2 } from 'lucide-react';
import { anonymizeContractText } from '../utils/anonymizer';

interface TextAnonymizerTabProps {
  rawText: string;
  onRawTextChange: (value: string) => void;
  onAnalyzeText: (redactedText: string) => void;
  isAnalyzing: boolean;
}

function renderHighlightedPreview(redactedText: string) {
  const parts = redactedText.split(/(\[THONG_TIN_AN\])/g);
  return parts.map((part, idx) => {
    if (part === '[THONG_TIN_AN]') {
      return (
        <span
          key={idx}
          className="mx-0.5 inline-block rounded-sm bg-light-primary-container dark:bg-dark-primary-container/80 border border-emerald-glow/30 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-light-on-primary-container dark:text-emerald-glow"
        >
          [THONG_TIN_AN]
        </span>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function TextAnonymizerTab({
  rawText,
  onRawTextChange,
  onAnalyzeText,
  isAnalyzing,
}: TextAnonymizerTabProps) {
  const { redactedText, stats } = useMemo(() => anonymizeContractText(rawText), [rawText]);
  const canAnalyze = redactedText.trim().length >= 20 && !isAnalyzing;

  return (
    <div className="space-y-6">
      {/* Thống kê số lượng thông tin đã che */}
      <div className="rounded-xl border border-light-outline-variant dark:border-white/10 bg-light-surface-container-high/70 dark:bg-dark-surface-container-high/50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
            <ShieldCheck className="h-4 w-4 text-emerald-700 dark:text-emerald-glow" aria-hidden="true" />
            <span>Bộ lọc Regex ẩn danh tự động ngay trên trình duyệt</span>
          </div>
          <span className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-glow tabular-nums">
            Tổng đã che: {stats.total} mục
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-md border border-light-outline-variant dark:border-white/10 bg-light-surface-container dark:bg-dark-surface-container px-3 py-2">
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">Họ tên</p>
            <p className="mt-0.5 font-mono text-lg font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {stats.names}
            </p>
          </div>
          <div className="rounded-md border border-light-outline-variant dark:border-white/10 bg-light-surface-container dark:bg-dark-surface-container px-3 py-2">
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">Số CCCD (12 số)</p>
            <p className="mt-0.5 font-mono text-lg font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {stats.cccd}
            </p>
          </div>
          <div className="rounded-md border border-light-outline-variant dark:border-white/10 bg-light-surface-container dark:bg-dark-surface-container px-3 py-2">
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">Số điện thoại (10 số)</p>
            <p className="mt-0.5 font-mono text-lg font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {stats.phones}
            </p>
          </div>
          <div className="rounded-md border border-light-outline-variant dark:border-white/10 bg-light-surface-container dark:bg-dark-surface-container px-3 py-2">
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">Số tài khoản</p>
            <p className="mt-0.5 font-mono text-lg font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {stats.bankAccounts}
            </p>
          </div>
        </div>
      </div>

      {/* Khu vực dán văn bản và xem trước bản ẩn danh */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col">
          <div className="mb-2 flex items-center justify-between">
            <label
              htmlFor="raw-contract-input"
              className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface"
            >
              1. Dán nội dung hợp đồng gốc (chỉ lưu tạm trên RAM)
            </label>
            {rawText && (
              <button
                type="button"
                onClick={() => onRawTextChange('')}
                className="inline-flex items-center gap-1 text-xs font-medium text-risk-high hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Xóa nội dung</span>
              </button>
            )}
          </div>
          <textarea
            id="raw-contract-input"
            value={rawText}
            onChange={(e) => onRawTextChange(e.target.value)}
            rows={14}
            placeholder="Dán toàn bộ văn bản hợp đồng thuê trọ tại đây (ví dụ: Bên A: Ông Nguyễn Văn A, CCCD: 079099001122, SĐT: 0901234567, STK: 190345678910...)..."
            className="w-full flex-1 rounded-xl border border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface p-4 text-sm leading-relaxed text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/60 dark:placeholder:text-dark-on-surface-variant/60 focus:border-emerald-glow focus:outline-none"
          />
        </div>

        <div className="flex flex-col">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
              <EyeOff className="h-4 w-4 text-emerald-700 dark:text-emerald-glow" aria-hidden="true" />
              <span>2. Bản xem trước đã ẩn danh (dữ liệu thực tế gửi AI)</span>
            </span>
          </div>
          <div className="min-h-[320px] max-h-[380px] flex-1 overflow-y-auto whitespace-pre-wrap rounded-xl border border-light-outline-variant dark:border-white/10 bg-light-surface-container-high/60 dark:bg-dark-surface p-4 text-sm leading-relaxed text-light-on-surface dark:text-dark-on-surface">
            {redactedText.trim() ? (
              renderHighlightedPreview(redactedText)
            ) : (
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Bản đã ẩn danh với các thẻ <code className="font-mono">[THONG_TIN_AN]</code> sẽ hiển
                thị tại đây để bạn kiểm tra trước khi bấm phân tích.
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-light-outline-variant dark:border-white/10 pt-5">
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Cam kết: Hệ thống chỉ gửi bản văn bản đã thay thế <code className="font-mono">[THONG_TIN_AN]</code>,
          tuyệt đối không gửi văn bản gốc chưa ẩn danh.
        </p>
        <button
          type="button"
          disabled={!canAnalyze}
          onClick={() => onAnalyzeText(redactedText)}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-md bg-light-primary dark:bg-dark-primary px-6 py-3 text-sm font-semibold text-light-on-primary dark:text-dark-on-primary shadow-lg shadow-emerald-glow/25 hover:-translate-y-0.5 transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 whitespace-nowrap shrink-0"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Đang phân tích bản đã ẩn danh...</span>
            </>
          ) : (
            <span>Phân tích bản đã ẩn danh →</span>
          )}
        </button>
      </div>
    </div>
  );
}
