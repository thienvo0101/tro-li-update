interface BrandScreenProps {
  onStart: () => void;
}

export function BrandScreen({ onStart }: BrandScreenProps) {
  return (
    <section className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-12 sm:py-16">
      <div className="max-w-5xl w-full flex flex-col items-center text-center gap-8">
        {/* Hero Block */}
        <div className="max-w-3xl flex flex-col items-center gap-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-light-primary-container/70 dark:bg-dark-primary-container/50 border border-emerald-glow/30 text-light-on-primary-container dark:text-emerald-glow font-label text-xs font-semibold">
            <span className="inline-block w-2 h-2 rounded-full bg-risk-safe" aria-hidden="true" />
            <span>Xử lý cục bộ trên trình duyệt • Zero Server Retention</span>
          </div>

          <h1 className="font-display text-[32px] leading-[38px] sm:text-[48px] sm:leading-[56px] font-extrabold tracking-[-0.5px] sm:tracking-[-1px] text-light-on-surface dark:text-dark-on-surface text-balance">
            Contract assistant - <br className="hidden sm:inline" />
            Trợ lí hợp đồng
          </h1>

          <p className="font-body text-base leading-6 text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-2xl text-pretty">
            Tự động ẩn danh CCCD, số điện thoại tại chỗ trước khi đối chiếu với hệ thống pháp luật
            Việt Nam 2023–2026.
          </p>
        </div>

        {/* Primary CTA */}
        <div>
          <button
            type="button"
            onClick={onStart}
            className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-sm font-semibold shadow-xl shadow-emerald-glow/25 hover:-translate-y-0.5 hover:shadow-emerald-glow/40 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-accent whitespace-nowrap shrink-0"
          >
            <span>Bắt đầu kiểm tra →</span>
          </button>
        </div>

        {/* 3 Compact Horizontal Bento Cards */}
        <section
          aria-label="Tính năng bảo mật cốt lõi"
          className="w-full grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch text-left mt-2"
        >
          <article className="h-full rounded-2xl bg-light-surface-container dark:bg-dark-surface-container/80 backdrop-blur-md border border-light-outline-variant dark:border-white/10 p-6 shadow-sm hover:-translate-y-0.5 hover:border-emerald-glow/40 transition-all duration-150">
            <header className="flex items-center gap-4 mb-2.5">
              <div className="w-10 h-10 shrink-0 rounded-md bg-light-primary-container dark:bg-dark-primary-container/60 text-light-on-primary-container dark:text-emerald-glow flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  visibility_off
                </span>
              </div>
              <h2 className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
                Ẩn danh PII tại chỗ
              </h2>
            </header>
            <p className="font-body text-sm leading-[22px] text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              Che mờ CCCD, SĐT và số tài khoản ngay trên RAM thiết bị trước khi phân tích.
            </p>
          </article>

          <article className="h-full rounded-2xl bg-light-surface-container dark:bg-dark-surface-container/80 backdrop-blur-md border border-light-outline-variant dark:border-white/10 p-6 shadow-sm hover:-translate-y-0.5 hover:border-indigo-accent/40 transition-all duration-150">
            <header className="flex items-center gap-4 mb-2.5">
              <div className="w-10 h-10 shrink-0 rounded-md bg-light-secondary-container dark:bg-dark-secondary-container/70 text-light-on-secondary-container dark:text-dark-on-secondary-container flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  gavel
                </span>
              </div>
              <h2 className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
                Kho luật chuẩn 2023–2026
              </h2>
            </header>
            <p className="font-body text-sm leading-[22px] text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              Đối chiếu trực tiếp Luật Nhà ở 2023, BLDS 2015, TT 60/2025 và NĐ 133/2026.
            </p>
          </article>

          <article className="h-full rounded-2xl bg-light-surface-container dark:bg-dark-surface-container/80 backdrop-blur-md border border-light-outline-variant dark:border-white/10 p-6 shadow-sm hover:-translate-y-0.5 hover:border-emerald-glow/40 transition-all duration-150">
            <header className="flex items-center gap-4 mb-2.5">
              <div className="w-10 h-10 shrink-0 rounded-md bg-light-primary-container dark:bg-dark-primary-container/60 text-light-on-primary-container dark:text-emerald-glow flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  photo_camera
                </span>
              </div>
              <h2 className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
                Quét Camera đa trang
              </h2>
            </header>
            <p className="font-body text-sm leading-[22px] text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              Chụp ảnh nhiều trang hợp đồng và dùng cọ bôi đen trực tiếp chữ ký nhạy cảm.
            </p>
          </article>
        </section>
      </div>
    </section>
  );
}
