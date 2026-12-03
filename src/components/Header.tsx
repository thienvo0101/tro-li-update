import type { AppStep } from '../types/contract';

interface HeaderProps {
  currentStep: AppStep;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onResetSession: () => void;
  onNavigateStep: (step: AppStep) => void;
  hasConsent: boolean;
  hasResult: boolean;
}

const STEP_ITEMS: { key: AppStep; label: string }[] = [
  { key: 'brand', label: '01. Khởi đầu' },
  { key: 'compliance', label: '02. Pháp lý & Bảo mật' },
  { key: 'input', label: '03. Rà soát' },
  { key: 'results', label: '04. Kết quả' },
];

export function Header({
  currentStep,
  theme,
  onToggleTheme,
  onResetSession,
  onNavigateStep,
  hasConsent,
  hasResult,
}: HeaderProps) {
  const canJumpTo = (step: AppStep): boolean => {
    if (step === 'brand' || step === 'compliance') return true;
    if (step === 'input') return hasConsent;
    if (step === 'results') return hasConsent && hasResult;
    return false;
  };

  return (
    <header className="sticky top-0 z-50 w-full backdrop-blur-xl bg-light-surface/85 dark:bg-dark-surface/85 border-b border-light-outline-variant dark:border-white/10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onNavigateStep('brand')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-accent"
        >
          <div className="w-10 h-10 rounded-md bg-light-primary-container dark:bg-dark-primary-container/60 border border-emerald-glow/40 flex items-center justify-center shadow-md shadow-emerald-glow/15">
            <span
              className="material-symbols-outlined text-[22px] text-light-on-primary-container dark:text-emerald-glow"
              style={{ fontVariationSettings: "'FILL' 1" }}
              aria-hidden="true"
            >
              verified_user
            </span>
          </div>
          <span className="font-title text-[15px] sm:text-[16px] font-semibold text-light-on-surface dark:text-dark-on-surface tracking-tight">
            Contract assistant - Trợ lí hợp đồng
          </span>
        </button>

        {/* 4-Step Pill Progress Indicator */}
        <nav
          aria-label="Tiến trình kiểm tra hợp đồng"
          className="hidden lg:flex items-center gap-1 p-1 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container border border-light-outline-variant dark:border-white/10"
        >
          {STEP_ITEMS.map((item, idx) => {
            const isActive = currentStep === item.key;
            const enabled = canJumpTo(item.key);
            return (
              <div key={item.key} className="flex items-center gap-1">
                {idx > 0 && (
                  <span
                    className="material-symbols-outlined text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    aria-hidden="true"
                  >
                    chevron_right
                  </span>
                )}
                <button
                  type="button"
                  disabled={!enabled}
                  onClick={() => enabled && onNavigateStep(item.key)}
                  className={`inline-flex items-center px-3 py-1.5 rounded-full font-label text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-accent ${
                    isActive
                      ? 'bg-light-primary-container dark:bg-dark-primary-container/70 text-light-on-primary-container dark:text-emerald-glow border border-emerald-glow/40'
                      : enabled
                        ? 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                        : 'cursor-not-allowed text-light-on-surface-variant/50 dark:text-dark-on-surface-variant/40'
                  }`}
                >
                  {item.label}
                </button>
              </div>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Chuyển đổi giao diện Sáng / Tối"
            title={theme === 'dark' ? 'Chuyển sang chế độ Sáng' : 'Chuyển sang chế độ Tối'}
            className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-surface-container dark:bg-dark-surface-container/80 border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface hover:border-emerald-glow/50 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-accent shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {theme === 'dark' ? 'light_mode' : 'dark_mode'}
            </span>
          </button>

          <button
            type="button"
            onClick={onResetSession}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 min-h-[40px] rounded-md bg-light-error-container dark:bg-dark-error-container/70 border border-risk-high/30 text-light-on-error-container dark:text-dark-on-error-container font-label text-xs font-semibold hover:bg-risk-high/20 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-risk-high whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              delete_sweep
            </span>
            <span>Xóa phiên (RAM)</span>
          </button>
        </div>
      </div>
    </header>
  );
}
