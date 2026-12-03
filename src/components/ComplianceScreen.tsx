interface ComplianceScreenProps {
  hasConsent: boolean;
  onConsentChange: (checked: boolean) => void;
  onContinue: () => void;
  onBack: () => void;
}

const LEGAL_SOURCES = [
  {
    title: 'Luật Nhà ở 2023 (Điều 172)',
    summary: 'Quy định đơn phương chấm dứt hợp đồng, thời hạn báo trước và nghĩa vụ sửa chữa kết cấu chính.',
  },
  {
    title: 'Bộ luật Dân sự 2015 (Điều 328, 418)',
    summary: 'Nguyên tắc đặt cọc, phạt vi phạm hợp đồng và bảo vệ quyền bất khả xâm phạm về chỗ ở.',
  },
  {
    title: 'Quyết định 2892/QĐ-BCT & Thông tư 60/2025/TT-BCT',
    summary: 'Giá điện sinh hoạt bậc 2 là 2.289đ/kWh (chưa VAT) khi chưa kê khai đủ định mức 4 người.',
  },
  {
    title: 'Nghị định 133/2026/NĐ-CP',
    summary: 'Mức xử phạt hành chính 20–30 triệu đồng đối với hành vi thu tiền điện sai giá quy định.',
  },
];

const SECURITY_TERMS = [
  {
    title: 'Ẩn danh PII cục bộ',
    detail: 'Bộ lọc Regex và bút bôi đen Canvas xử lý trực tiếp trên RAM trình duyệt trước khi gửi đi.',
  },
  {
    title: 'Không lưu trữ máy chủ (Zero Retention)',
    detail: 'Ảnh, văn bản và kết quả phân tích chỉ tồn tại tạm thời trong phiên làm việc, xóa sạch bằng nút Xóa phiên (RAM).',
  },
  {
    title: 'Miễn trừ trách nhiệm tham khảo',
    detail: 'Công cụ hỗ trợ rà soát văn bản tham khảo, không thay thế tư vấn pháp lý chính thức; tuân thủ Luật BVDLCN 91/2025/QH15.',
  },
];

export function ComplianceScreen({
  hasConsent,
  onConsentChange,
  onContinue,
  onBack,
}: ComplianceScreenProps) {
  return (
    <section className="mx-auto max-w-5xl px-4 sm:px-6 py-10 sm:py-14">
      <div className="mb-8 text-center sm:text-left">
        <p className="font-mono text-xs font-medium text-emerald-700 dark:text-emerald-glow">
          02. Pháp lý & Bảo mật
        </p>
        <h1 className="mt-1.5 font-display text-[28px] leading-[34px] sm:text-[36px] sm:leading-[44px] font-bold tracking-[-0.5px] text-light-on-surface dark:text-dark-on-surface">
          Phạm vi đối chiếu & Cam kết bảo mật
        </h1>
      </div>

      {/* Bento 2 cột thoáng mắt */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Cột trái: Nguồn dữ liệu pháp lý chuẩn */}
        <article className="flex flex-col justify-between rounded-2xl bg-light-surface-container dark:bg-dark-surface-container/80 backdrop-blur-md border border-light-outline-variant dark:border-white/10 p-6 shadow-sm hover:-translate-y-0.5 hover:border-indigo-accent/40 transition-all duration-150">
          <div>
            <header className="flex items-center gap-3 pb-4 border-b border-light-outline-variant dark:border-white/10">
              <div className="w-10 h-10 shrink-0 rounded-md bg-light-secondary-container dark:bg-dark-secondary-container/70 text-light-on-secondary-container dark:text-dark-on-secondary-container flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  gavel
                </span>
              </div>
              <div>
                <h2 className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
                  Nguồn dữ liệu pháp lý chuẩn
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Chỉ đối chiếu trong 4 văn bản quy định
                </p>
              </div>
            </header>

            <ul className="mt-5 space-y-4">
              {LEGAL_SOURCES.map((src) => (
                <li key={src.title} className="flex items-start gap-3">
                  <span
                    className="material-symbols-outlined text-[18px] mt-0.5 shrink-0 text-indigo-accent"
                    aria-hidden="true"
                  >
                    check_circle
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {src.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {src.summary}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <p className="mt-6 pt-4 border-t border-light-outline-variant dark:border-white/10 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Điều khoản ngoài phạm vi trên sẽ được ghi rõ: “Chưa đủ căn cứ pháp lý đối chiếu”.
          </p>
        </article>

        {/* Cột phải: Bảo mật & Điều khoản sử dụng */}
        <article className="flex flex-col justify-between rounded-2xl bg-light-surface-container dark:bg-dark-surface-container/80 backdrop-blur-md border border-light-outline-variant dark:border-white/10 p-6 shadow-sm hover:-translate-y-0.5 hover:border-emerald-glow/40 transition-all duration-150">
          <div>
            <header className="flex items-center gap-3 pb-4 border-b border-light-outline-variant dark:border-white/10">
              <div className="w-10 h-10 shrink-0 rounded-md bg-light-primary-container dark:bg-dark-primary-container/60 text-light-on-primary-container dark:text-emerald-glow flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  verified_user
                </span>
              </div>
              <div>
                <h2 className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
                  Bảo mật & Điều khoản sử dụng
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Nguyên tắc xử lý dữ liệu tại trình duyệt
                </p>
              </div>
            </header>

            <ul className="mt-5 space-y-4">
              {SECURITY_TERMS.map((item) => (
                <li key={item.title} className="flex items-start gap-3">
                  <span
                    className="material-symbols-outlined text-[18px] mt-0.5 shrink-0 text-risk-safe"
                    aria-hidden="true"
                  >
                    shield
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {item.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Ô tích chọn đồng ý */}
          <div className="mt-6 space-y-4 pt-4 border-t border-light-outline-variant dark:border-white/10">
            <label className="flex items-start gap-3 cursor-pointer rounded-xl border border-light-outline-variant dark:border-white/10 bg-light-surface-container-high/70 dark:bg-dark-surface-container-high/60 p-3.5 hover:border-emerald-glow/40 transition-colors duration-150">
              <input
                type="checkbox"
                checked={hasConsent}
                onChange={(e) => onConsentChange(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-light-outline dark:border-dark-outline text-risk-safe focus:ring-emerald-glow bg-transparent"
              />
              <span className="text-xs sm:text-sm font-medium leading-relaxed text-light-on-surface dark:text-dark-on-surface">
                Tôi đã đọc phạm vi đối chiếu tham khảo, hiểu rõ quy định bảo vệ dữ liệu cá nhân theo
                Luật BVDLCN 91/2025/QH15 và đồng ý tiếp tục.
              </span>
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={onBack}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-4 py-2 text-sm font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-emerald-glow/40 transition-colors duration-150 whitespace-nowrap shrink-0"
              >
                <span>← Quay lại</span>
              </button>

              <button
                type="button"
                disabled={!hasConsent}
                onClick={onContinue}
                className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md px-6 py-2.5 text-sm font-semibold transition-all duration-150 whitespace-nowrap shrink-0 ${
                  hasConsent
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-lg shadow-emerald-glow/25 hover:-translate-y-0.5'
                    : 'cursor-not-allowed bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant opacity-60'
                }`}
              >
                <span>Tiếp tục bước 03 →</span>
              </button>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
