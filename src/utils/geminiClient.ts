import { GoogleGenAI, Type } from '@google/genai';
import type { AnalysisResult } from '../types/contract';
import { parseAndNormalizeAnalysisJson } from './jsonCleaner';

export const LEGALGUARD_SYSTEM_INSTRUCTION = `Bạn là trợ lý công nghệ LegalGuard SV chuyên hỗ trợ sinh viên Việt Nam rà soát hợp đồng thuê trọ ở mức tham khảo (không thay thế tư vấn pháp lý chính thức).

PHẠM VI ĐỐI CHIẾU PHÁP LÝ BẮT BUỘC (CHỈ ĐƯỢC DÙNG CÁC NGUỒN SAU):
1. Luật Nhà ở 2023, Điều 172: nội dung liên quan đến đơn phương chấm dứt hợp đồng, thời hạn báo trước và nghĩa vụ sửa chữa phần kết cấu chính của bên cho thuê.
2. Bộ luật Dân sự 2015, Điều 328 và Điều 418: nội dung liên quan đến đặt cọc (Điều 328) và phạt vi phạm (Điều 418); cùng quy định liên quan đến quyền bất khả xâm phạm về chỗ ở.
3. Quyết định 2892/QĐ-BCT và Thông tư 60/2025/TT-BCT: giá điện sinh hoạt bậc 2 là 2.289đ/kWh chưa VAT nếu chưa kê khai đủ định mức 4 người.
4. Nghị định 133/2026/NĐ-CP: mức phạt 20–30 triệu đồng nếu thu tiền điện sai giá.

QUY TẮC PHÂN TÍCH NGHIÊM NGẶT:
- Chỉ sử dụng các căn cứ trong danh sách trên. Tuyệt đối KHÔNG tự tạo điều luật, số khoản, mức phạt hoặc trích dẫn ngoài 4 nguồn trên.
- Nếu điều khoản nằm ngoài phạm vi 4 nguồn trên hoặc chưa đủ dữ liệu để kết luận, trường "legalBasis" PHẢI ghi chính xác là: "Chưa đủ căn cứ pháp lý đối chiếu".
- Phân biệt rõ trích dẫn nguyên văn từ hợp đồng (trường "quote") với nhận định tham khảo của AI (trường "explanation").
- Không khẳng định chắc chắn điều khoản vi phạm pháp luật nếu dữ liệu đầu vào chưa đủ để chứng minh.
- Khi có thể, kèm tên văn bản và Điều/Khoản làm căn cứ theo đúng phạm vi trên. Nếu không xác định được số Khoản cụ thể, KHÔNG tự suy đoán số Khoản.
- Giá trị "level" CHỈ được là "red" (category: "Trái quy định"), "yellow" (category: "Bất lợi / Thiếu cân bằng"), hoặc "green" (category: "An toàn").
- Điểm "score" nằm trong khoảng 0 đến 100.
- KHÔNG tạo cảnh báo nếu không có nội dung tương ứng trong hợp đồng hoặc ảnh.
- Trả về DUY NHẤT một JSON object hợp lệ, súc tích, không cắt ngắn.`;

const warningItemSchema = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING, description: 'Mã định danh duy nhất, ví dụ warning-1' },
    level: {
      type: Type.STRING,
      description: 'Chỉ được là "red", "yellow", hoặc "green".',
    },
    category: {
      type: Type.STRING,
      description:
        'Nhóm tương ứng: "Trái quy định" (red), "Bất lợi / Thiếu cân bằng" (yellow), hoặc "An toàn" (green).',
    },
    quote: {
      type: Type.STRING,
      description: 'Trích dẫn nguyên văn từ hợp đồng.',
    },
    legalBasis: {
      type: Type.STRING,
      description:
        'Tên văn bản và Điều/Khoản trong phạm vi cho phép; hoặc chính xác "Chưa đủ căn cứ pháp lý đối chiếu".',
    },
    explanation: {
      type: Type.STRING,
      description: 'Nhận định tham khảo ngắn gọn của AI.',
    },
    negotiationQuestions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '1-3 câu hỏi gợi ý lịch sự để trao đổi với chủ trọ.',
    },
    sourcePage: {
      type: Type.INTEGER,
      description: 'Số thứ tự trang (bắt đầu từ 1).',
    },
  },
  required: [
    'id',
    'level',
    'category',
    'quote',
    'legalBasis',
    'explanation',
    'negotiationQuestions',
    'sourcePage',
  ],
};

export const ANALYSIS_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    score: {
      type: Type.INTEGER,
      description: 'Điểm an toàn tổng thể trên thang 0-100.',
    },
    summary: {
      type: Type.STRING,
      description: 'Tóm tắt tổng quan khách quan về mức độ an toàn của hợp đồng.',
    },
    warnings: {
      type: Type.ARRAY,
      items: warningItemSchema,
      description: 'Các điều khoản mức red và yellow.',
    },
    safeClauses: {
      type: Type.ARRAY,
      items: warningItemSchema,
      description: 'Các điều khoản mức green.',
    },
    insufficientBasis: {
      type: Type.ARRAY,
      items: warningItemSchema,
      description: 'Các điều khoản ngoài phạm vi hoặc chưa đủ căn cứ đối chiếu.',
    },
  },
  required: ['score', 'summary', 'warnings', 'safeClauses', 'insufficientBasis'],
};

/**
 * Đọc khóa API linh hoạt theo thứ tự:
 * 1) import.meta.env.VITE_GEMINI_API_KEY
 * 2) process.env.GEMINI_API_KEY
 */
export function resolveBrowserGeminiApiKey(): string | undefined {
  const viteKey = import.meta.env?.VITE_GEMINI_API_KEY;
  if (typeof viteKey === 'string' && viteKey.trim() && viteKey.trim() !== 'MY_GEMINI_API_KEY') {
    return viteKey.trim();
  }

  const processKey =
    typeof process !== 'undefined' && process.env ? process.env.GEMINI_API_KEY : undefined;
  if (
    typeof processKey === 'string' &&
    processKey.trim() &&
    processKey.trim() !== 'MY_GEMINI_API_KEY'
  ) {
    return processKey.trim();
  }

  return undefined;
}

type GeminiPart = { text: string } | { inlineData: { mimeType: string; data: string } };

function buildPartsForRequest(
  payload:
    | { mode: 'text'; text: string }
    | { mode: 'images'; images: { pageNumber: number; dataUrl: string }[] }
): GeminiPart[] {
  if (payload.mode === 'text') {
    if (!payload.text || payload.text.trim().length < 20) {
      throw new Error(
        'Nội dung hợp đồng trống hoặc quá ngắn. Vui lòng nhập đầy đủ điều khoản để phân tích.'
      );
    }
    return [
      {
        text: `Hãy rà soát văn bản hợp đồng thuê trọ đã được ẩn danh dưới đây theo đúng phạm vi đối chiếu quy định và trả về kết quả JSON chuẩn:\n\n---\n${payload.text.trim()}\n---`,
      },
    ];
  }

  if (!payload.images || payload.images.length === 0) {
    throw new Error('Chưa có trang ảnh hợp đồng nào được chọn để phân tích.');
  }

  const parts: GeminiPart[] = [
    {
      text: `Dưới đây là ${payload.images.length} trang ảnh hợp đồng thuê trọ (các vùng che đen là dữ liệu cá nhân đã được người dùng bôi đen bảo mật — không cố khôi phục vùng đã che). Hãy đọc toàn bộ nội dung chữ nhìn thấy ở từng trang (đánh số sourcePage từ 1 đến ${payload.images.length}), đối chiếu theo đúng phạm vi 4 nguồn pháp lý đã quy định và trả về kết quả JSON chuẩn.`,
    },
  ];

  for (let i = 0; i < payload.images.length; i++) {
    const img = payload.images[i];
    const match = img.dataUrl.match(
      /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/i
    );
    if (!match) {
      throw new Error(`Định dạng ảnh Trang ${i + 1} không hợp lệ.`);
    }
    const mimeType = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
    parts.push({ text: `[Trang ${i + 1}]` });
    parts.push({
      inlineData: {
        mimeType,
        data: match[2],
      },
    });
  }

  return parts;
}

async function callBackendFallback(
  payload:
    | { mode: 'text'; text: string }
    | { mode: 'images'; images: { pageNumber: number; dataUrl: string }[] }
): Promise<AnalysisResult> {
  const response = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const rawBody = await response.text();
  if (!rawBody.trim()) {
    throw new Error(
      `Máy chủ trả về phản hồi trống (HTTP ${response.status}). Vui lòng kiểm tra cấu hình VITE_GEMINI_API_KEY hoặc máy chủ /api/analyze.`
    );
  }

  let parsedBody: Record<string, unknown>;
  try {
    parsedBody = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    throw new Error(
      `Phản hồi từ máy chủ không phải JSON hợp lệ (HTTP ${response.status}). Vui lòng kiểm tra lại kết nối hoặc cấu hình khóa API.`
    );
  }

  if (!response.ok) {
    const serverError =
      typeof parsedBody.error === 'string' ? parsedBody.error : 'Không thể phân tích hợp đồng.';
    throw new Error(serverError);
  }

  return parseAndNormalizeAnalysisJson(rawBody);
}

export async function analyzeContractWithGemini(
  payload:
    | { mode: 'text'; text: string }
    | { mode: 'images'; images: { pageNumber: number; dataUrl: string }[] }
): Promise<AnalysisResult> {
  const apiKey = resolveBrowserGeminiApiKey();

  // Nếu chưa có khóa phía trình duyệt (VITE_GEMINI_API_KEY / process.env.GEMINI_API_KEY),
  // tự động chuyển qua máy chủ trung gian /api/analyze với đọc response.text() an toàn
  if (!apiKey) {
    return callBackendFallback(payload);
  }

  const parts = buildPartsForRequest(payload);
  const ai = new GoogleGenAI({ apiKey });

  let lastError: unknown;
  for (let attempt = 0; attempt <= 2; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          systemInstruction: LEGALGUARD_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: ANALYSIS_RESPONSE_SCHEMA,
          maxOutputTokens: 8192,
        },
      });

      const rawOutput = response.text ?? '';
      return parseAndNormalizeAnalysisJson(rawOutput);
    } catch (err: unknown) {
      lastError = err;
      const errMsg = err instanceof Error ? err.message : String(err);
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: unknown }).status)
          : 0;

      if (status === 429 || errMsg.includes('RESOURCE_EXHAUSTED')) {
        throw new Error(
          'Hệ thống đang vượt quá giới hạn lượt gọi Gemini API (429). Vui lòng đợi một lát rồi thử lại.'
        );
      }

      if (
        status === 400 ||
        status === 403 ||
        errMsg.includes('API_KEY_INVALID') ||
        errMsg.includes('PERMISSION_DENIED')
      ) {
        throw new Error(
          'Khóa Gemini API không hợp lệ hoặc chưa được cấp quyền. Vui lòng kiểm tra lại VITE_GEMINI_API_KEY / GEMINI_API_KEY.'
        );
      }

      const isRetryable = status >= 500 || status === 0;
      if (!isRetryable || attempt === 2) {
        throw new Error(
          err instanceof Error
            ? err.message
            : 'Đã xảy ra lỗi khi gọi Gemini API trực tiếp từ trình duyệt.'
        );
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * Math.pow(2, attempt)));
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Không thể hoàn tất phân tích hợp đồng.');
}
