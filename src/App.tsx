import { useEffect, useState } from 'react';
import { MotionConfig, AnimatePresence, motion } from 'motion/react';
import { BrandScreen } from './components/BrandScreen';
import { ComplianceScreen } from './components/ComplianceScreen';
import { ContractInputScreen } from './components/ContractInputScreen';
import { Header } from './components/Header';
import { ResultsScreen } from './components/ResultsScreen';
import { DEMO_SAMPLES } from './data/demoContracts';
import { anonymizeContractText } from './utils/anonymizer';
import { buildDemoFallbackResult } from './utils/demoFallback';
import { analyzeContractWithGemini } from './utils/geminiClient';
import type {
  AnalysisResult,
  AnalyzedDocumentSource,
  AppStep,
  ContractPageImage,
  InputTab,
} from './types/contract';

export default function App() {
  // Mặc định Chế độ Tối theo thiết kế chuẩn (#090D16)
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');

  const [step, setStep] = useState<AppStep>('brand');
  const [hasConsent, setHasConsent] = useState(false);
  const [activeTab, setActiveTab] = useState<InputTab>('images');

  // Dữ liệu phiên chỉ lưu trong RAM (không lưu lâu dài)
  const [pages, setPages] = useState<ContractPageImage[]>([]);
  const [rawText, setRawText] = useState('');
  const [selectedDemoId, setSelectedDemoId] = useState(DEMO_SAMPLES[0].id);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [analyzedSource, setAnalyzedSource] = useState<AnalyzedDocumentSource | null>(null);
  const [ramToastVisible, setRamToastVisible] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleResetSession = () => {
    try {
      sessionStorage.clear();
    } catch {
      // Ignore storage access errors
    }
    setPages([]);
    setRawText('');
    setSelectedDemoId(DEMO_SAMPLES[0].id);
    setAnalysisResult(null);
    setAnalyzedSource(null);
    setErrorMessage(null);
    setIsAnalyzing(false);
    setHasConsent(false);
    setActiveTab('images');
    setStep('brand');
    window.scrollTo({ top: 0 });

    setRamToastVisible(true);
    window.setTimeout(() => {
      setRamToastVisible(false);
    }, 2400);
  };

  const handleAnalyzeImages = async () => {
    if (!hasConsent || pages.length === 0) return;
    setErrorMessage(null);
    setIsAnalyzing(true);

    const payloadImages = pages.map((p, index) => ({
      pageNumber: index + 1,
      dataUrl: p.redactedDataUrl,
    }));

    try {
      const result = await analyzeContractWithGemini({
        mode: 'images',
        images: payloadImages,
      });

      setAnalysisResult(result);
      setAnalyzedSource({
        mode: 'images',
        pages: payloadImages,
        title: `Ảnh hợp đồng (${payloadImages.length} trang đã bôi đen)`,
      });
      setStep('results');
      window.scrollTo({ top: 0 });
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Có lỗi khi phân tích ảnh hợp đồng.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAnalyzeText = async (redactedText: string, title?: string) => {
    if (!hasConsent) return;
    if (redactedText.trim().length < 20) {
      setErrorMessage('Nội dung hợp đồng quá ngắn. Vui lòng nhập đầy đủ văn bản để đối chiếu.');
      return;
    }

    setErrorMessage(null);
    setIsAnalyzing(true);

    try {
      const result = await analyzeContractWithGemini({
        mode: 'text',
        text: redactedText,
      });

      setAnalysisResult(result);
      setAnalyzedSource({
        mode: 'text',
        text: redactedText,
        title: title || 'Hợp đồng văn bản đã ẩn danh',
      });
      setStep('results');
      window.scrollTo({ top: 0 });
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Có lỗi khi phân tích văn bản hợp đồng.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRunDemoFallback = () => {
    if (activeTab === 'images' && pages.length > 0) {
      const payloadImages = pages.map((p, index) => ({
        pageNumber: index + 1,
        dataUrl: p.redactedDataUrl,
      }));
      setAnalysisResult(
        buildDemoFallbackResult(
          'Hợp đồng ảnh đang chạy ở chế độ mô phỏng dự phòng: kiểm tra tiền điện, tiền cọc và thời hạn báo trước.'
        )
      );
      setAnalyzedSource({
        mode: 'images',
        pages: payloadImages,
        title: `Ảnh hợp đồng (${payloadImages.length} trang · Chế độ Demo dự phòng)`,
      });
      setErrorMessage(null);
      setStep('results');
      window.scrollTo({ top: 0 });
      return;
    }

    const demoSample =
      DEMO_SAMPLES.find((s) => s.id === selectedDemoId) ?? DEMO_SAMPLES[0];
    const sourceText =
      activeTab === 'text' && rawText.trim().length >= 20
        ? anonymizeContractText(rawText).redactedText
        : anonymizeContractText(demoSample.content).redactedText;

    const title =
      activeTab === 'text' && rawText.trim().length >= 20
        ? 'Văn bản đã ẩn danh (Chế độ Demo dự phòng)'
        : `${demoSample.title} (Chế độ Demo dự phòng)`;

    setAnalysisResult(buildDemoFallbackResult(sourceText));
    setAnalyzedSource({
      mode: 'text',
      text: sourceText,
      title,
    });
    setErrorMessage(null);
    setStep('results');
    window.scrollTo({ top: 0 });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body transition-colors duration-150">
        <Header
          currentStep={step}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onResetSession={handleResetSession}
          onNavigateStep={(target) => {
            setErrorMessage(null);
            setStep(target);
            window.scrollTo({ top: 0 });
          }}
          hasConsent={hasConsent}
          hasResult={Boolean(analysisResult && analyzedSource)}
        />

        <main className="flex-1 flex flex-col">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
              className="flex-1 flex flex-col"
            >
              {step === 'brand' && (
                <BrandScreen
                  onStart={() => {
                    setStep('compliance');
                    window.scrollTo({ top: 0 });
                  }}
                />
              )}

              {step === 'compliance' && (
                <ComplianceScreen
                  hasConsent={hasConsent}
                  onConsentChange={setHasConsent}
                  onBack={() => {
                    setStep('brand');
                    window.scrollTo({ top: 0 });
                  }}
                  onContinue={() => {
                    if (hasConsent) {
                      setStep('input');
                      window.scrollTo({ top: 0 });
                    }
                  }}
                />
              )}

              {step === 'input' && (
                <ContractInputScreen
                  activeTab={activeTab}
                  onTabChange={(tab) => {
                    setErrorMessage(null);
                    setActiveTab(tab);
                  }}
                  pages={pages}
                  onPagesChange={setPages}
                  rawText={rawText}
                  onRawTextChange={setRawText}
                  selectedDemoId={selectedDemoId}
                  onSelectDemoId={setSelectedDemoId}
                  onAnalyzeImages={() => void handleAnalyzeImages()}
                  onAnalyzeText={(redacted, title) => void handleAnalyzeText(redacted, title)}
                  onRunDemoFallback={handleRunDemoFallback}
                  isAnalyzing={isAnalyzing}
                  errorMessage={errorMessage}
                />
              )}

              {step === 'results' && analysisResult && analyzedSource && (
                <ResultsScreen
                  result={analysisResult}
                  documentSource={analyzedSource}
                  onBackToInput={() => {
                    setStep('input');
                    window.scrollTo({ top: 0 });
                  }}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* RAM Clear Toast Feedback */}
        {ramToastVisible && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-xl bg-light-surface-container dark:bg-dark-surface-container-high border border-emerald-glow/40 shadow-lg font-label text-xs font-semibold text-light-on-surface dark:text-dark-on-surface"
          >
            <span className="material-symbols-outlined text-[18px] text-risk-safe" aria-hidden="true">
              check_circle
            </span>
            <span>Đã xóa sạch dữ liệu phiên khỏi RAM.</span>
          </div>
        )}

        <footer className="border-t border-light-outline-variant dark:border-white/10 bg-light-surface dark:bg-dark-surface px-4 py-4 text-center text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Contract assistant - Trợ lí hợp đồng · Công cụ hỗ trợ rà soát văn bản tham khảo, không thay thế tư vấn pháp lý chính thức.
        </footer>
      </div>
    </MotionConfig>
  );
}
