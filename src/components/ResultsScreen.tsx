import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  HelpCircle,
} from 'lucide-react';
import type {
  AnalysisResult,
  AnalyzedDocumentSource,
  ContractWarning,
  RiskLevel,
} from '../types/contract';

interface ResultsScreenProps {
  result: AnalysisResult;
  documentSource: AnalyzedDocumentSource;
  onBackToInput: () => void;
}

type FilterKey = 'all' | 'red' | 'yellow' | 'green';
type MobilePane = 'warnings' | 'document';

interface TextSegment {
  text: string;
  item?: ContractWarning;
}

function getLevelMeta(level: RiskLevel) {
  if (level === 'red') {
    return {
      label: 'Rủi ro cao · Trái quy định',
      shortLabel: 'Rủi ro cao',
      icon: AlertOctagon,
      badgeClass:
        'bg-light-error-container dark:bg-dark-error-container/70 text-light-on-error-container dark:text-dark-on-error-container border border-risk-high/35',
      cardBorder: 'border-risk-high/30 dark:border-risk-high/30',
      activeCard:
        'border-risk-high bg-light-error-container/30 dark:bg-dark-error-container/35 shadow-md shadow-risk-high/10',
      textColor: 'text-risk-high',
      markClass:
        'bg-risk-high/20 text-light-on-surface dark:bg-risk-high/25 dark:text-dark-on-surface border-b-2 border-risk-high rounded-sm px-1',
      markActiveClass:
        'bg-risk-high text-white rounded-sm px-1.5 py-0.5 ring-2 ring-risk-high/50',
    };
  }
  if (level === 'green') {
    return {
      label: 'An toàn',
      shortLabel: 'An toàn',
      icon: CheckCircle2,
      badgeClass:
        'bg-light-primary-container dark:bg-dark-primary-container/70 text-light-on-primary-container dark:text-emerald-glow border border-risk-safe/35',
      cardBorder: 'border-risk-safe/30 dark:border-risk-safe/25',
      activeCard:
        'border-risk-safe bg-light-primary-container/30 dark:bg-dark-primary-container/30 shadow-md shadow-risk-safe/10',
      textColor: 'text-risk-safe',
      markClass:
        'bg-risk-safe/15 text-light-on-surface dark:bg-risk-safe/20 dark:text-dark-on-surface border-b-2 border-risk-safe rounded-sm px-1',
      markActiveClass:
        'bg-risk-safe text-dark-on-primary rounded-sm px-1.5 py-0.5 ring-2 ring-risk-safe/50',
    };
  }
  return {
    label: 'Bất lợi / Trung bình',
    shortLabel: 'Bất lợi',
    icon: AlertTriangle,
    badgeClass:
      'bg-light-warning-container dark:bg-dark-warning-container/70 text-light-on-warning-container dark:text-dark-on-warning-container border border-risk-medium/35',
    cardBorder: 'border-risk-medium/30 dark:border-risk-medium/30',
    activeCard:
      'border-risk-medium bg-light-warning-container/30 dark:bg-dark-warning-container/35 shadow-md shadow-risk-medium/10',
    textColor: 'text-risk-medium',
    markClass:
      'bg-risk-medium/20 text-light-on-surface dark:bg-risk-medium/25 dark:text-dark-on-surface border-b-2 border-risk-medium rounded-sm px-1',
    markActiveClass:
      'bg-risk-medium text-dark-on-warning rounded-sm px-1.5 py-0.5 ring-2 ring-risk-medium/50',
  };
}

function getScoreAssessment(score: number) {
  if (score >= 80) {
    return {
      label: 'Mức độ an toàn cao',
      textClass: 'text-risk-safe',
      barClass: 'bg-risk-safe',
      glowClass: 'shadow-emerald-glow/20 border-risk-safe/40',
    };
  }
  if (score >= 50) {
    return {
      label: 'Cần trao đổi & làm rõ',
      textClass: 'text-risk-medium',
      barClass: 'bg-risk-medium',
      glowClass: 'shadow-risk-medium/15 border-risk-medium/40',
    };
  }
  return {
    label: 'Nhiều điều khoản rủi ro cao',
    textClass: 'text-risk-high',
    barClass: 'bg-risk-high',
    glowClass: 'shadow-risk-high/20 border-risk-high/40',
  };
}

function findQuoteRange(
  fullText: string,
  quote: string
): { start: number; end: number } | null {
  const cleanQuote = quote.trim();
  if (!cleanQuote || cleanQuote.length < 6) return null;

  const exactIdx = fullText.indexOf(cleanQuote);
  if (exactIdx !== -1) {
    return { start: exactIdx, end: exactIdx + cleanQuote.length };
  }

  const lowerFull = fullText.toLowerCase();
  const lowerQuote = cleanQuote.toLowerCase();
  const ciIdx = lowerFull.indexOf(lowerQuote);
  if (ciIdx !== -1) {
    return { start: ciIdx, end: ciIdx + cleanQuote.length };
  }

  const words = cleanQuote.split(/\s+/).filter(Boolean);
  if (words.length >= 4) {
    const snippet = words.slice(0, Math.min(6, words.length)).join('\\s+');
    try {
      const regex = new RegExp(
        snippet.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\\s\+/g, '\\s+'),
        'i'
      );
      const match = regex.exec(fullText);
      if (match) {
        return {
          start: match.index,
          end: Math.min(fullText.length, match.index + cleanQuote.length),
        };
      }
    } catch {
      return null;
    }
  }

  return null;
}

function buildHighlightedSegments(text: string, items: ContractWarning[]): TextSegment[] {
  if (!text) return [];
  const matches: { start: number; end: number; item: ContractWarning }[] = [];

  for (const item of items) {
    const range = findQuoteRange(text, item.quote);
    if (range) {
      matches.push({ ...range, item });
    }
  }

  matches.sort((a, b) => a.start - b.start || b.end - a.end);
  const nonOverlapping: typeof matches = [];
  let cursor = 0;
  for (const m of matches) {
    if (m.start >= cursor) {
      nonOverlapping.push(m);
      cursor = m.end;
    }
  }

  const segments: TextSegment[] = [];
  let lastIndex = 0;
  for (const m of nonOverlapping) {
    if (m.start > lastIndex) {
      segments.push({ text: text.slice(lastIndex, m.start) });
    }
    segments.push({ text: text.slice(m.start, m.end), item: m.item });
    lastIndex = m.end;
  }
  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex) });
  }

  return segments;
}

export function ResultsScreen({
  result,
  documentSource,
  onBackToInput,
}: ResultsScreenProps) {
  const allItems = useMemo<ContractWarning[]>(() => {
    const combined = [
      ...result.warnings,
      ...result.insufficientBasis,
      ...result.safeClauses,
    ];
    const seen = new Set<string>();
    return combined.map((item, index) => {
      let id = item.id || `clause-${index + 1}`;
      if (seen.has(id)) id = `${id}-${index + 1}`;
      seen.add(id);
      return { ...item, id };
    });
  }, [result]);

  const [filter, setFilter] = useState<FilterKey>('all');
  const [selectedId, setSelectedId] = useState<string | null>(() =>
    allItems.length > 0 ? allItems[0].id : null
  );
  const [mobilePane, setMobilePane] = useState<MobilePane>('warnings');
  const [copyToast, setCopyToast] = useState<string | null>(null);
  const [animatedScore, setAnimatedScore] = useState<number>(0);

  const highlightRefs = useRef<Record<string, HTMLElement | null>>({});
  const pageRefs = useRef<Record<number, HTMLDivElement | null>>({});

  // Hiệu ứng chạy số mượt mà cho Điểm an toàn (/100)
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setAnimatedScore(result.score);
      return;
    }

    let rafId = 0;
    const duration = 700;
    const startTime = performance.now();
    const target = result.score;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedScore(Math.round(eased * target));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [result.score]);

  useEffect(() => {
    if (allItems.length > 0 && !allItems.some((item) => item.id === selectedId)) {
      setSelectedId(allItems[0].id);
    }
  }, [allItems, selectedId]);

  const counts = useMemo(() => {
    return {
      all: allItems.length,
      red: allItems.filter((i) => i.level === 'red').length,
      yellow: allItems.filter((i) => i.level === 'yellow').length,
      green: allItems.filter((i) => i.level === 'green').length,
    };
  }, [allItems]);

  const filteredItems = useMemo(() => {
    if (filter === 'all') return allItems;
    return allItems.filter((item) => item.level === filter);
  }, [allItems, filter]);

  const selectedItem =
    allItems.find((i) => i.id === selectedId) ?? filteredItems[0] ?? null;

  const textSegments = useMemo(() => {
    if (documentSource.mode !== 'text' || !documentSource.text) return [];
    return buildHighlightedSegments(documentSource.text, allItems);
  }, [documentSource, allItems]);

  const scrollToSourceSegment = (item: ContractWarning) => {
    setSelectedId(item.id);
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = prefersReduced ? 'auto' : 'smooth';

    requestAnimationFrame(() => {
      if (documentSource.mode === 'text') {
        const el = highlightRefs.current[item.id];
        if (el) {
          el.scrollIntoView({ behavior, block: 'center' });
        }
      } else if (item.sourcePage) {
        const pageEl = pageRefs.current[item.sourcePage];
        if (pageEl) {
          pageEl.scrollIntoView({ behavior, block: 'nearest' });
        }
      }
    });
  };

  const handleCopyQuestions = async (questions: string[]) => {
    if (questions.length === 0) return;
    const formatted = questions.map((q, idx) => `${idx + 1}. ${q}`).join('\n');
    try {
      await navigator.clipboard.writeText(formatted);
      setCopyToast('Đã sao chép gợi ý đàm phán vào khay nhớ tạm.');
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = formatted;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopyToast('Đã sao chép gợi ý đàm phán.');
    }
    window.setTimeout(() => setCopyToast(null), 2600);
  };

  const scoreMeta = getScoreAssessment(result.score);

  const renderDocumentPane = () => (
    <div className="flex h-full flex-col rounded-2xl border border-light-outline-variant dark:border-white/10 bg-light-surface-container dark:bg-dark-surface-container/80 backdrop-blur-md shadow-sm">
      <div className="flex items-center justify-between border-b border-light-outline-variant dark:border-white/10 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-emerald-700 dark:text-emerald-glow" aria-hidden="true" />
          <h2 className="font-title text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
            Văn bản hợp đồng đối chiếu
          </h2>
        </div>
        <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {documentSource.mode === 'text'
            ? 'Bản đã ẩn danh'
            : `${documentSource.pages?.length ?? 0} trang ảnh`}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-5 lg:max-h-[720px]">
        {documentSource.mode === 'text' ? (
          <div className="whitespace-pre-wrap text-sm leading-[24px] text-light-on-surface dark:text-dark-on-surface">
            {textSegments.map((seg, idx) => {
              if (!seg.item) return <span key={idx}>{seg.text}</span>;
              const meta = getLevelMeta(seg.item.level);
              const isActive = selectedItem?.id === seg.item.id;
              return (
                <mark
                  key={`${seg.item.id}-${idx}`}
                  ref={(el) => {
                    if (seg.item) highlightRefs.current[seg.item.id] = el;
                  }}
                  onClick={() => setSelectedId(seg.item!.id)}
                  className={`cursor-pointer transition-colors duration-150 ${
                    isActive ? meta.markActiveClass : meta.markClass
                  }`}
                >
                  {seg.text}
                </mark>
              );
            })}
          </div>
        ) : (
          <div className="space-y-4">
            {(documentSource.pages ?? []).map((page) => {
              const isHighlightedPage = selectedItem?.sourcePage === page.pageNumber;
              return (
                <div
                  key={page.pageNumber}
                  ref={(el) => {
                    pageRefs.current[page.pageNumber] = el;
                  }}
                  className={`overflow-hidden rounded-xl border p-2.5 transition-all duration-150 ${
                    isHighlightedPage
                      ? 'border-emerald-glow bg-light-primary-container/25 dark:bg-dark-primary-container/25 ring-2 ring-emerald-glow/25'
                      : 'border-light-outline-variant dark:border-white/10 bg-light-surface-container-high/50 dark:bg-dark-surface'
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between px-1 text-xs">
                    <span className="font-mono font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      Trang {page.pageNumber}
                    </span>
                    {isHighlightedPage && (
                      <span className="font-semibold text-emerald-700 dark:text-emerald-glow">
                        Đang xem điều khoản tại trang này
                      </span>
                    )}
                  </div>
                  <img
                    src={page.dataUrl}
                    alt={`Hợp đồng Trang ${page.pageNumber}`}
                    referrerPolicy="no-referrer"
                    className="w-full rounded-md border border-light-outline-variant dark:border-white/10 object-contain"
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  const renderWarningsPane = () => (
    <div className="flex h-full flex-col rounded-2xl border border-light-outline-variant dark:border-white/10 bg-light-surface-container dark:bg-dark-surface-container/80 backdrop-blur-md shadow-sm">
      <div className="border-b border-light-outline-variant dark:border-white/10 p-4 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-title text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
            Chi tiết phát hiện & Gợi ý đàm phán ({counts.all})
          </h2>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: 'all', label: `Tất cả (${counts.all})` },
                { key: 'red', label: `Rủi ro cao (${counts.red})` },
                { key: 'yellow', label: `Bất lợi (${counts.yellow})` },
                { key: 'green', label: `An toàn (${counts.green})` },
              ] as { key: FilterKey; label: string }[]
            ).map((btn) => (
              <button
                key={btn.key}
                type="button"
                onClick={() => setFilter(btn.key)}
                className={`min-h-[34px] rounded-full px-3 py-1 text-xs font-semibold transition-colors duration-150 tabular-nums whitespace-nowrap ${
                  filter === btn.key
                    ? 'bg-light-primary-container dark:bg-dark-primary-container/70 text-light-on-primary-container dark:text-emerald-glow border border-emerald-glow/40'
                    : 'bg-light-surface-container-high dark:bg-dark-surface text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface border border-light-outline-variant dark:border-white/10'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5 lg:max-h-[720px]">
        {filteredItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-light-outline dark:border-white/15 px-4 py-12 text-center">
            <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
              Không có điều khoản nào thuộc nhóm đang chọn
            </p>
            <p className="mt-1 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Chọn “Tất cả” để xem đầy đủ các phát hiện từ hợp đồng.
            </p>
          </div>
        ) : (
          filteredItems.map((item) => {
            const meta = getLevelMeta(item.level);
            const Icon = meta.icon;
            const isSelected = selectedItem?.id === item.id;

            return (
              <article
                key={item.id}
                onClick={() => scrollToSourceSegment(item)}
                className={`cursor-pointer rounded-2xl border p-4 sm:p-5 transition-all duration-150 hover:-translate-y-0.5 ${
                  isSelected
                    ? meta.activeCard
                    : `${meta.cardBorder} bg-light-surface-container dark:bg-dark-surface/70 hover:border-emerald-glow/40`
                }`}
              >
                {/* Header thẻ: Huy hiệu mức độ + Trang */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${meta.badgeClass}`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{meta.label}</span>
                  </span>

                  {item.sourcePage && (
                    <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      Trang {item.sourcePage}
                    </span>
                  )}
                </div>

                {/* Trích dẫn nguyên văn */}
                {item.quote && (
                  <blockquote className="mt-3 rounded-xl border border-light-outline-variant dark:border-white/10 bg-light-surface-container-high/60 dark:bg-dark-surface-container/70 px-3.5 py-2.5 text-xs italic leading-relaxed text-light-on-surface dark:text-dark-on-surface">
                    “{item.quote}”
                  </blockquote>
                )}

                {/* Nổi bật Điều/Khoản luật căn cứ */}
                <div className="mt-3 flex items-start gap-2 rounded-md border border-indigo-accent/30 bg-light-secondary-container/50 dark:bg-dark-secondary-container/50 px-3 py-2">
                  <BookOpen
                    className="mt-0.5 h-4 w-4 shrink-0 text-light-secondary dark:text-dark-on-secondary-container"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <span className="block text-[11px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Căn cứ pháp lý đối chiếu
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-light-on-secondary-container dark:text-dark-on-secondary-container">
                      {item.legalBasis}
                    </span>
                  </div>
                </div>

                {/* Giải thích ngắn gọn */}
                <p className="mt-3 text-xs sm:text-sm leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {item.explanation}
                </p>

                {/* Khung Gợi ý đàm phán với chủ trọ + Sao chép nhanh */}
                {item.negotiationQuestions.length > 0 && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="mt-4 rounded-xl border border-emerald-glow/30 bg-light-primary-container/35 dark:bg-dark-primary-container/30 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-light-on-primary-container dark:text-emerald-glow">
                        <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Gợi ý đàm phán với chủ trọ</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleCopyQuestions(item.negotiationQuestions)}
                        className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md bg-light-primary dark:bg-dark-primary px-3 py-1 text-xs font-semibold text-light-on-primary dark:text-dark-on-primary hover:-translate-y-0.5 transition-transform duration-150 whitespace-nowrap shrink-0"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Sao chép nhanh</span>
                      </button>
                    </div>

                    <ul className="mt-2.5 space-y-2">
                      {item.negotiationQuestions.map((q, qIdx) => (
                        <li
                          key={qIdx}
                          className="flex items-start gap-2 rounded-md border border-light-outline-variant dark:border-white/10 bg-light-surface-container dark:bg-dark-surface/80 p-2.5 text-xs leading-relaxed text-light-on-surface dark:text-dark-on-surface"
                        >
                          <span className="font-mono font-bold text-emerald-700 dark:text-emerald-glow tabular-nums">
                            0{qIdx + 1}.
                          </span>
                          <span className="flex-1">{q}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 py-6 sm:py-8">
      {/* Toast sao chép */}
      {copyToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl bg-light-surface-container dark:bg-dark-surface-container-high border border-emerald-glow/40 px-4 py-3 text-xs font-semibold text-light-on-surface dark:text-dark-on-surface shadow-lg"
        >
          <Check className="h-4 w-4 text-risk-safe" aria-hidden="true" />
          <span>{copyToast}</span>
        </div>
      )}

      {/* Phía trên: Thẻ Điểm an toàn (/100) với hiệu ứng chạy số mượt mà & tóm tắt */}
      <div className="mb-6 rounded-2xl border border-light-outline-variant dark:border-white/10 bg-light-surface-container dark:bg-dark-surface-container/80 backdrop-blur-md p-5 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-light-outline-variant dark:border-white/10 pb-4">
          <div>
            <p className="font-mono text-xs text-emerald-700 dark:text-emerald-glow">
              04. Kết quả phân tích · {documentSource.title || 'Hợp đồng thuê trọ'}
            </p>
            <h1 className="mt-1 font-display text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface">
              Báo cáo đối chiếu rủi ro hợp đồng
            </h1>
          </div>

          <button
            type="button"
            onClick={onBackToInput}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface px-4 py-2 text-xs sm:text-sm font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-emerald-glow/40 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Rà soát hợp đồng khác</span>
          </button>
        </div>

        <div className="mt-5 grid gap-6 md:grid-cols-12 md:items-center">
          <div
            className={`md:col-span-4 rounded-2xl border bg-light-surface-container-high/60 dark:bg-dark-surface p-5 shadow-md ${scoreMeta.glowClass}`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Điểm an toàn
              </span>
              <span className={`text-xs font-bold ${scoreMeta.textClass}`}>
                {scoreMeta.label}
              </span>
            </div>

            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-mono text-5xl font-extrabold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {animatedScore}
              </span>
              <span className="font-mono text-base font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                / 100
              </span>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-light-outline-variant dark:bg-dark-surface-container-high">
              <div
                className={`h-full rounded-full transition-all duration-700 ease-out ${scoreMeta.barClass}`}
                style={{ width: `${animatedScore}%` }}
              />
            </div>
          </div>

          <div className="md:col-span-8 space-y-3">
            <h2 className="font-title text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
              Tóm tắt các phát hiện quan trọng
            </h2>
            <p className="text-sm leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {result.summary}
            </p>
            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 text-risk-high tabular-nums">
                <span className="w-2 h-2 rounded-full bg-risk-high" aria-hidden="true" />
                Rủi ro cao: {counts.red}
              </span>
              <span className="inline-flex items-center gap-1.5 text-risk-medium tabular-nums">
                <span className="w-2 h-2 rounded-full bg-risk-medium" aria-hidden="true" />
                Bất lợi: {counts.yellow}
              </span>
              <span className="inline-flex items-center gap-1.5 text-risk-safe tabular-nums">
                <span className="w-2 h-2 rounded-full bg-risk-safe" aria-hidden="true" />
                An toàn: {counts.green}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bộ chuyển tab trên điện thoại */}
      <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl bg-light-surface-container-high dark:bg-dark-surface-container p-1 border border-light-outline-variant dark:border-white/10 lg:hidden">
        <button
          type="button"
          onClick={() => setMobilePane('warnings')}
          className={`min-h-[44px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
            mobilePane === 'warnings'
              ? 'bg-light-primary-container dark:bg-dark-primary-container/70 text-light-on-primary-container dark:text-emerald-glow'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          Cảnh báo & Gợi ý ({counts.all})
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('document')}
          className={`min-h-[44px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
            mobilePane === 'document'
              ? 'bg-light-primary-container dark:bg-dark-primary-container/70 text-light-on-primary-container dark:text-emerald-glow'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          Văn bản hợp đồng
        </button>
      </div>

      {/* Phía dưới: Chia 2 cột (Trái: Văn bản tô sáng Đỏ/Vàng; Phải: Thẻ cảnh báo + Luật căn cứ + Gợi ý đàm phán) */}
      <div className="grid gap-6 lg:grid-cols-12 items-stretch">
        <div className={`lg:col-span-6 ${mobilePane === 'document' ? 'block' : 'hidden lg:block'}`}>
          {renderDocumentPane()}
        </div>

        <div className={`lg:col-span-6 ${mobilePane === 'warnings' ? 'block' : 'hidden lg:block'}`}>
          {renderWarningsPane()}
        </div>
      </div>
    </section>
  );
}
