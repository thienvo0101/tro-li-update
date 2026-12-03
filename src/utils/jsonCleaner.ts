import type { AnalysisResult, ContractWarning, RiskLevel } from '../types/contract';

/**
 * Làm sạch chuỗi phản hồi từ Gemini API:
 * - Loại bỏ Markdown code fences (```json, ```)
 * - Loại bỏ ký tự BOM và văn bản thừa ngoài khối JSON { ... }
 * - Chuyển đổi an toàn sang đối tượng AnalysisResult đã chuẩn hóa
 */
export function cleanJsonString(rawText: string): string {
  if (!rawText) return '';

  let cleaned = rawText.replace(/^\uFEFF/, '').trim();

  // Loại bỏ các cặp ```json ... ``` hoặc ``` ... ```
  cleaned = cleaned
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  // Nếu vẫn còn fence ở giữa văn bản dẫn nhập, ưu tiên lấy nội dung bên trong fence
  const fenceMatch = rawText.match(/```(?:json)?\s*([\s\S]*?)(?:```|$)/i);
  if (fenceMatch?.[1] && fenceMatch[1].includes('{')) {
    cleaned = fenceMatch[1].trim();
  }

  // Trích xuất khối JSON từ dấu '{' đầu tiên đến dấu '}' khớp cuối cùng
  const firstBrace = cleaned.indexOf('{');
  if (firstBrace !== -1) {
    let depth = 0;
    let inString = false;
    let escaped = false;
    let lastValidEnd = -1;

    for (let i = firstBrace; i < cleaned.length; i++) {
      const ch = cleaned[i];
      if (escaped) {
        escaped = false;
        continue;
      }
      if (ch === '\\' && inString) {
        escaped = true;
        continue;
      }
      if (ch === '"') {
        inString = !inString;
        continue;
      }
      if (!inString) {
        if (ch === '{') depth += 1;
        else if (ch === '}') {
          depth -= 1;
          if (depth === 0) {
            lastValidEnd = i;
            break;
          }
        }
      }
    }

    if (lastValidEnd !== -1) {
      cleaned = cleaned.slice(firstBrace, lastValidEnd + 1);
    } else {
      cleaned = cleaned.slice(firstBrace);
    }
  }

  // Loại bỏ dấu phẩy thừa trước ] hoặc } (trailing commas) nếu có
  cleaned = cleaned.replace(/,\s*([}\]])/g, '$1');

  return cleaned.trim();
}

function normalizeLevel(raw: unknown): RiskLevel {
  if (raw === 'red' || raw === 'yellow' || raw === 'green') return raw;
  return 'yellow';
}

function defaultCategoryForLevel(level: RiskLevel): string {
  if (level === 'red') return 'Trái quy định';
  if (level === 'green') return 'An toàn';
  return 'Bất lợi / Thiếu cân bằng';
}

function normalizeItems(items: unknown, prefix: string): ContractWarning[] {
  if (!Array.isArray(items)) return [];
  return items
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => {
      const level = normalizeLevel(item.level);
      const quote = typeof item.quote === 'string' ? item.quote.trim() : '';
      const explanation = typeof item.explanation === 'string' ? item.explanation.trim() : '';
      const legalBasis =
        typeof item.legalBasis === 'string' && item.legalBasis.trim()
          ? item.legalBasis.trim()
          : 'Chưa đủ căn cứ pháp lý đối chiếu';
      const questions = Array.isArray(item.negotiationQuestions)
        ? item.negotiationQuestions
            .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
            .map((q) => q.trim())
        : [];
      const pageNum =
        typeof item.sourcePage === 'number' && Number.isFinite(item.sourcePage) && item.sourcePage >= 1
          ? Math.floor(item.sourcePage)
          : 1;

      return {
        id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `${prefix}-${idx + 1}`,
        level,
        category:
          typeof item.category === 'string' && item.category.trim()
            ? item.category.trim()
            : defaultCategoryForLevel(level),
        quote,
        legalBasis,
        explanation,
        negotiationQuestions: questions,
        sourcePage: pageNum,
      };
    })
    .filter((item) => item.quote.length > 0 || item.explanation.length > 0);
}

export function parseAndNormalizeAnalysisJson(rawText: string): AnalysisResult {
  const cleaned = cleanJsonString(rawText);
  if (!cleaned) {
    throw new Error(
      'Phản hồi từ AI bị trống hoặc chưa hoàn tất. Vui lòng thử phân tích lại.'
    );
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    throw new Error(
      'Dữ liệu JSON từ AI không hợp lệ hoặc bị cắt ngang giữa chừng. Vui lòng thử phân tích lại.'
    );
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Cấu trúc JSON trả về không đúng định dạng mong đợi.');
  }

  const rawScore = typeof parsed.score === 'number' ? parsed.score : 50;
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));
  const summary =
    typeof parsed.summary === 'string' && parsed.summary.trim()
      ? parsed.summary.trim()
      : 'Đã hoàn tất đối chiếu hợp đồng theo phạm vi tham khảo của LegalGuard SV.';

  return {
    score,
    summary,
    warnings: normalizeItems(parsed.warnings, 'warning'),
    safeClauses: normalizeItems(parsed.safeClauses, 'safe'),
    insufficientBasis: normalizeItems(parsed.insufficientBasis, 'insufficient'),
  };
}
