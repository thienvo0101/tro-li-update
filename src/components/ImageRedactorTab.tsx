import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Eraser,
  EyeOff,
  ImagePlus,
  Loader2,
  Paintbrush,
  RotateCcw,
  Smartphone,
  Trash2,
  VideoOff,
} from 'lucide-react';
import type { ContractPageImage, RedactionStroke } from '../types/contract';

interface ImageRedactorTabProps {
  pages: ContractPageImage[];
  onPagesChange: (pages: ContractPageImage[]) => void;
  onAnalyzeImages: () => void;
  isAnalyzing: boolean;
}

const BRUSH_SIZES = [
  { label: 'Nhỏ', value: 0.018 },
  { label: 'Vừa', value: 0.032 },
  { label: 'Lớn', value: 0.055 },
];

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Không thể tải dữ liệu ảnh.'));
    img.src = src;
  });
}

async function normalizeUploadedImage(file: File): Promise<{
  dataUrl: string;
  width: number;
  height: number;
}> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh.'));
    reader.readAsDataURL(file);
  });

  const img = await loadImageElement(rawUrl);
  const maxDim = 1600;
  let targetW = img.naturalWidth || 1200;
  let targetH = img.naturalHeight || 1600;

  if (targetW > maxDim || targetH > maxDim) {
    const ratio = Math.min(maxDim / targetW, maxDim / targetH);
    targetW = Math.round(targetW * ratio);
    targetH = Math.round(targetH * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { dataUrl: rawUrl, width: targetW, height: targetH };
  ctx.drawImage(img, 0, 0, targetW, targetH);
  return {
    dataUrl: canvas.toDataURL('image/jpeg', 0.88),
    width: targetW,
    height: targetH,
  };
}

async function renderRedactedDataUrl(
  originalDataUrl: string,
  width: number,
  height: number,
  strokes: RedactionStroke[]
): Promise<string> {
  if (strokes.length === 0) return originalDataUrl;
  const img = await loadImageElement(originalDataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return originalDataUrl;

  ctx.drawImage(img, 0, 0, width, height);
  ctx.fillStyle = '#000000';
  ctx.strokeStyle = '#000000';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const stroke of strokes) {
    if (stroke.points.length === 0) continue;
    const strokePx = Math.max(6, stroke.lineWidth * Math.min(width, height));
    ctx.lineWidth = strokePx;
    if (stroke.points.length === 1) {
      const pt = stroke.points[0];
      ctx.beginPath();
      ctx.arc(pt.x * width, pt.y * height, strokePx / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x * width, stroke.points[0].y * height);
      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i].x * width, stroke.points[i].y * height);
      }
      ctx.stroke();
    }
  }

  return canvas.toDataURL('image/jpeg', 0.88);
}

export function ImageRedactorTab({
  pages,
  onPagesChange,
  onAnalyzeImages,
  isAnalyzing,
}: ImageRedactorTabProps) {
  const [selectedPageId, setSelectedPageId] = useState<string | null>(null);
  const [isBrushActive, setIsBrushActive] = useState(true);
  const [brushSize, setBrushSize] = useState(BRUSH_SIZES[1].value);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isProcessingFiles, setIsProcessingFiles] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeStrokeRef = useRef<RedactionStroke | null>(null);
  const isDrawingRef = useRef(false);

  const selectedPage =
    pages.find((p) => p.id === selectedPageId) ?? (pages.length > 0 ? pages[0] : null);

  useEffect(() => {
    if (pages.length > 0 && !pages.some((p) => p.id === selectedPageId)) {
      setSelectedPageId(pages[0].id);
    } else if (pages.length === 0) {
      setSelectedPageId(null);
    }
  }, [pages, selectedPageId]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  }, []);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        'Trình duyệt không hỗ trợ mở camera trực tiếp. Hãy dùng nút “Chụp ảnh (Camera gốc)” hoặc “Tải nhiều ảnh”.'
      );
      return;
    }
    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1600 } },
          audio: false,
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      streamRef.current = stream;
      setCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      });
    } catch {
      setCameraError(
        'Không thể mở camera trực tiếp. Hãy dùng nút “Chụp ảnh (Camera gốc)” cho điện thoại hoặc “Tải nhiều ảnh”.'
      );
    }
  };

  const captureFromCamera = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const maxDim = 1600;
    let targetW = video.videoWidth;
    let targetH = video.videoHeight;
    if (targetW > maxDim || targetH > maxDim) {
      const ratio = Math.min(maxDim / targetW, maxDim / targetH);
      targetW = Math.round(targetW * ratio);
      targetH = Math.round(targetH * ratio);
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, targetW, targetH);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    const newPage: ContractPageImage = {
      id: `page-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: `Ảnh chụp trang ${pages.length + 1}`,
      originalDataUrl: dataUrl,
      redactedDataUrl: dataUrl,
      strokes: [],
      width: targetW,
      height: targetH,
    };

    const next = [...pages, newPage];
    onPagesChange(next);
    setSelectedPageId(newPage.id);
  };

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadError(null);
    setIsProcessingFiles(true);

    try {
      const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
      if (files.length === 0) {
        setUploadError('Vui lòng chỉ chọn các tệp hình ảnh (JPG, PNG, WEBP).');
        return;
      }

      const added: ContractPageImage[] = [];
      for (const file of files) {
        if (pages.length + added.length >= 12) {
          setUploadError('Tối đa 12 trang ảnh trong một lần rà soát.');
          break;
        }
        const normalized = await normalizeUploadedImage(file);
        added.push({
          id: `page-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name || `Ảnh trang ${pages.length + added.length + 1}`,
          originalDataUrl: normalized.dataUrl,
          redactedDataUrl: normalized.dataUrl,
          strokes: [],
          width: normalized.width,
          height: normalized.height,
        });
      }

      if (added.length > 0) {
        const next = [...pages, ...added];
        onPagesChange(next);
        setSelectedPageId(added[0].id);
      }
    } catch {
      setUploadError('Có lỗi khi đọc một số tệp ảnh. Vui lòng thử lại với ảnh JPG/PNG hợp lệ.');
    } finally {
      setIsProcessingFiles(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (nativeCameraInputRef.current) nativeCameraInputRef.current.value = '';
    }
  };

  const drawCanvas = useCallback(
    async (page: ContractPageImage | null, extraStroke?: RedactionStroke | null) => {
      const canvas = canvasRef.current;
      if (!canvas || !page) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const img = await loadImageElement(page.originalDataUrl);
      canvas.width = page.width;
      canvas.height = page.height;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const allStrokes = extraStroke ? [...page.strokes, extraStroke] : page.strokes;
      ctx.fillStyle = '#000000';
      ctx.strokeStyle = '#000000';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (const stroke of allStrokes) {
        if (stroke.points.length === 0) continue;
        const strokePx = Math.max(6, stroke.lineWidth * Math.min(canvas.width, canvas.height));
        ctx.lineWidth = strokePx;
        if (stroke.points.length === 1) {
          const pt = stroke.points[0];
          ctx.beginPath();
          ctx.arc(pt.x * canvas.width, pt.y * canvas.height, strokePx / 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(stroke.points[0].x * canvas.width, stroke.points[0].y * canvas.height);
          for (let i = 1; i < stroke.points.length; i++) {
            ctx.lineTo(stroke.points[i].x * canvas.width, stroke.points[i].y * canvas.height);
          }
          ctx.stroke();
        }
      }
    },
    []
  );

  useEffect(() => {
    void drawCanvas(selectedPage);
  }, [selectedPage, drawCanvas]);

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isBrushActive || !selectedPage) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    const pt = getNormalizedPoint(e);
    activeStrokeRef.current = { points: [pt], lineWidth: brushSize };
    void drawCanvas(selectedPage, activeStrokeRef.current);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !isBrushActive || !selectedPage || !activeStrokeRef.current) {
      return;
    }
    const pt = getNormalizedPoint(e);
    activeStrokeRef.current.points.push(pt);
    void drawCanvas(selectedPage, activeStrokeRef.current);
  };

  const commitActiveStroke = async () => {
    if (!isDrawingRef.current || !selectedPage || !activeStrokeRef.current) return;
    isDrawingRef.current = false;
    const newStroke = activeStrokeRef.current;
    activeStrokeRef.current = null;

    const updatedStrokes = [...selectedPage.strokes, newStroke];
    const redactedDataUrl = await renderRedactedDataUrl(
      selectedPage.originalDataUrl,
      selectedPage.width,
      selectedPage.height,
      updatedStrokes
    );

    onPagesChange(
      pages.map((p) =>
        p.id === selectedPage.id ? { ...p, strokes: updatedStrokes, redactedDataUrl } : p
      )
    );
  };

  const handleUndoStroke = async () => {
    if (!selectedPage || selectedPage.strokes.length === 0) return;
    const updatedStrokes = selectedPage.strokes.slice(0, -1);
    const redactedDataUrl = await renderRedactedDataUrl(
      selectedPage.originalDataUrl,
      selectedPage.width,
      selectedPage.height,
      updatedStrokes
    );
    onPagesChange(
      pages.map((p) =>
        p.id === selectedPage.id ? { ...p, strokes: updatedStrokes, redactedDataUrl } : p
      )
    );
  };

  const handleClearStrokes = () => {
    if (!selectedPage || selectedPage.strokes.length === 0) return;
    onPagesChange(
      pages.map((p) =>
        p.id === selectedPage.id
          ? { ...p, strokes: [], redactedDataUrl: p.originalDataUrl }
          : p
      )
    );
  };

  const movePage = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= pages.length) return;
    const copy = [...pages];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    onPagesChange(copy);
  };

  const deletePage = (id: string) => {
    const next = pages.filter((p) => p.id !== id);
    onPagesChange(next);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-light-outline-variant dark:border-white/10 bg-light-surface-container-high/70 dark:bg-dark-surface-container-high/60 p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          {!cameraOpen ? (
            <button
              type="button"
              onClick={startCamera}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-light-primary dark:bg-dark-primary px-4 py-2 text-sm font-semibold text-light-on-primary dark:text-dark-on-primary shadow-md shadow-emerald-glow/20 hover:-translate-y-0.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-accent whitespace-nowrap shrink-0"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>Mở camera chụp nhiều trang</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopCamera}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-4 py-2 text-sm font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-emerald-glow/40 transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              <VideoOff className="h-4 w-4" aria-hidden="true" />
              <span>Đóng camera</span>
            </button>
          )}

          {/* Nút chụp ảnh gốc dự phòng cho điện thoại */}
          <input
            ref={nativeCameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => handleFilesSelected(e.target.files)}
            className="hidden"
          />
          <button
            type="button"
            disabled={isProcessingFiles}
            onClick={() => nativeCameraInputRef.current?.click()}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-4 py-2 text-sm font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-emerald-glow/40 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            <Smartphone className="h-4 w-4 text-emerald-600 dark:text-emerald-glow" aria-hidden="true" />
            <span>Chụp ảnh (Camera gốc)</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => handleFilesSelected(e.target.files)}
            className="hidden"
          />
          <button
            type="button"
            disabled={isProcessingFiles}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container px-4 py-2 text-sm font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-indigo-accent/40 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-accent whitespace-nowrap shrink-0"
          >
            {isProcessingFiles ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <ImagePlus className="h-4 w-4 text-indigo-accent" aria-hidden="true" />
            )}
            <span>Tải nhiều ảnh cùng lúc</span>
          </button>
        </div>

        <p className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
          Đã nạp: {pages.length}/12 trang
        </p>
      </div>

      {cameraError && (
        <div
          role="alert"
          className="rounded-xl border border-risk-medium/40 bg-light-warning-container/70 dark:bg-dark-warning-container/50 px-4 py-3 text-xs font-medium text-light-on-warning-container dark:text-dark-on-warning-container"
        >
          {cameraError}
        </div>
      )}

      {uploadError && (
        <div
          role="alert"
          className="rounded-xl border border-risk-high/40 bg-light-error-container/80 dark:bg-dark-error-container/60 px-4 py-3 text-xs font-medium text-light-on-error-container dark:text-dark-on-error-container"
        >
          {uploadError}
        </div>
      )}

      {cameraOpen && (
        <div className="overflow-hidden rounded-2xl border border-light-outline dark:border-white/15 bg-black">
          <div className="relative aspect-[4/3] max-h-[420px] w-full bg-black">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="h-full w-full object-contain"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 bg-dark-surface-container px-4 py-3 text-white border-t border-white/10">
            <p className="text-xs text-dark-on-surface-variant">
              Đưa từng trang hợp đồng vào khung hình rõ nét rồi bấm chụp liên tiếp.
            </p>
            <button
              type="button"
              onClick={captureFromCamera}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-dark-primary px-5 py-2 text-sm font-semibold text-dark-on-primary hover:-translate-y-0.5 transition-transform duration-150 whitespace-nowrap shrink-0"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>Chụp Trang {pages.length + 1}</span>
            </button>
          </div>
        </div>
      )}

      {pages.length === 0 ? (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void handleFilesSelected(e.dataTransfer.files);
          }}
          className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-light-outline dark:border-white/15 bg-light-surface-container-high/40 dark:bg-dark-surface-container/40 px-6 py-14 text-center"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-md border border-light-outline-variant dark:border-white/10 bg-light-surface-container dark:bg-dark-surface-container text-emerald-700 dark:text-emerald-glow">
            <ImagePlus className="h-6 w-6" aria-hidden="true" />
          </div>
          <h3 className="mt-4 font-title text-base font-bold text-light-on-surface dark:text-dark-on-surface">
            Chưa có ảnh hợp đồng nào
          </h3>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Kéo thả nhiều ảnh hợp đồng vào đây, nhấn “Tải nhiều ảnh cùng lúc” hoặc mở camera để chụp
            liên tiếp. Hệ thống tự động đánh số Trang 1, Trang 2...
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Danh sách thu nhỏ các trang */}
          <div className="lg:col-span-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                Thứ tự các trang ({pages.length})
              </h3>
              <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Chọn trang để bôi đen
              </span>
            </div>

            <div className="max-h-[540px] space-y-2.5 overflow-y-auto pr-1">
              {pages.map((page, index) => {
                const isSelected = selectedPage?.id === page.id;
                return (
                  <div
                    key={page.id}
                    className={`flex items-center gap-3 rounded-xl border p-2.5 transition-all duration-150 ${
                      isSelected
                        ? 'border-emerald-glow/60 bg-light-primary-container/40 dark:bg-dark-primary-container/30'
                        : 'border-light-outline-variant dark:border-white/10 bg-light-surface-container dark:bg-dark-surface-container/60 hover:border-emerald-glow/30'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedPageId(page.id)}
                      className="flex flex-1 items-center gap-3 text-left min-w-0"
                    >
                      <img
                        src={page.redactedDataUrl}
                        alt={`Trang ${index + 1}`}
                        referrerPolicy="no-referrer"
                        className="h-16 w-12 shrink-0 rounded-md border border-light-outline-variant dark:border-white/10 object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-title text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                          Trang {index + 1}
                        </p>
                        <p className="truncate text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {page.name}
                        </p>
                        <p className="mt-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-glow tabular-nums">
                          {page.strokes.length > 0
                            ? `Đã bôi đen ${page.strokes.length} vùng`
                            : 'Chưa bôi đen thông tin'}
                        </p>
                      </div>
                    </button>

                    <div className="flex flex-col gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => movePage(index, -1)}
                        aria-label={`Chuyển Trang ${index + 1} lên trên`}
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-light-outline-variant dark:border-white/10 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-emerald-glow/40 disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={index === pages.length - 1}
                        onClick={() => movePage(index, 1)}
                        aria-label={`Chuyển Trang ${index + 1} xuống dưới`}
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-light-outline-variant dark:border-white/10 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-emerald-glow/40 disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => deletePage(page.id)}
                      aria-label={`Xóa Trang ${index + 1}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-risk-high hover:bg-risk-high/10"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Khu vực xem trước & Bút bôi đen bảo mật */}
          <div className="lg:col-span-8 flex flex-col rounded-2xl border border-light-outline-variant dark:border-white/10 bg-light-surface-container dark:bg-dark-surface-container/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-light-outline-variant dark:border-white/10 pb-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsBrushActive(!isBrushActive)}
                  className={`inline-flex min-h-[40px] items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 ${
                    isBrushActive
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'border border-light-outline dark:border-dark-outline bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface'
                  }`}
                >
                  <Paintbrush className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Bút bôi đen bảo mật: {isBrushActive ? 'Đang bật' : 'Đang tắt'}</span>
                </button>

                <div className="flex items-center gap-1 rounded-md border border-light-outline-variant dark:border-white/10 bg-light-surface-container-high dark:bg-dark-surface-container-high p-1">
                  {BRUSH_SIZES.map((sz) => (
                    <button
                      key={sz.label}
                      type="button"
                      onClick={() => setBrushSize(sz.value)}
                      className={`rounded-sm px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        brushSize === sz.value
                          ? 'bg-light-surface-container dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface shadow-xs'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                      }`}
                    >
                      {sz.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!selectedPage || selectedPage.strokes.length === 0}
                  onClick={handleUndoStroke}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-light-outline dark:border-dark-outline px-3 py-1.5 text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:border-emerald-glow/40 disabled:opacity-40 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Hoàn tác</span>
                </button>
                <button
                  type="button"
                  disabled={!selectedPage || selectedPage.strokes.length === 0}
                  onClick={handleClearStrokes}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-light-outline dark:border-dark-outline px-3 py-1.5 text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:border-risk-high/40 disabled:opacity-40 whitespace-nowrap shrink-0"
                >
                  <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Xóa hết nét che</span>
                </button>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <EyeOff className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-glow" aria-hidden="true" />
              <span>
                Kéo chuột hoặc ngón tay trực tiếp lên ảnh để bôi đen CCCD, số điện thoại, chữ ký và
                tài khoản ngân hàng. Chỉ ảnh đã bôi đen được gửi đi phân tích.
              </span>
            </div>

            <div className="mt-3 flex flex-1 items-center justify-center overflow-auto rounded-xl border border-light-outline-variant dark:border-white/10 bg-light-surface-container-high dark:bg-dark-surface p-3">
              {selectedPage && (
                <canvas
                  ref={canvasRef}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={() => void commitActiveStroke()}
                  onPointerCancel={() => void commitActiveStroke()}
                  style={{ touchAction: isBrushActive ? 'none' : 'auto' }}
                  className={`max-h-[520px] max-w-full rounded-md shadow-sm ${
                    isBrushActive ? 'cursor-crosshair' : 'cursor-default'
                  }`}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {pages.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-light-outline-variant dark:border-white/10 pt-5">
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Hệ thống sẽ gửi đồng thời toàn bộ {pages.length} trang ảnh đã bôi đen để đối chiếu.
          </p>
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={onAnalyzeImages}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-md bg-light-primary dark:bg-dark-primary px-6 py-3 text-sm font-semibold text-light-on-primary dark:text-dark-on-primary shadow-lg shadow-emerald-glow/25 hover:-translate-y-0.5 transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Đang phân tích {pages.length} trang...</span>
              </>
            ) : (
              <span>Phân tích {pages.length} trang hợp đồng →</span>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
