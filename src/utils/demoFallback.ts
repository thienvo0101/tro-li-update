import type { AnalysisResult, ContractWarning } from '../types/contract';

/**
 * Bộ phân tích mô phỏng dự phòng (chỉ dùng khi người dùng chọn chạy chế độ Demo dự phòng
 * trong trường hợp không có kết nối hoặc thiếu API key).
 */
export function buildDemoFallbackResult(textOrHint: string): AnalysisResult {
  const lower = textOrHint.toLowerCase();
  const warnings: ContractWarning[] = [];
  const safeClauses: ContractWarning[] = [];
  const insufficientBasis: ContractWarning[] = [];

  if (lower.includes('4.500') || lower.includes('4500')) {
    warnings.push({
      id: 'demo-warn-1',
      level: 'red',
      category: 'Trái quy định',
      quote: 'Tiền điện được Bên A thu thống nhất theo đồng hồ riêng với đơn giá 4.500đ/kWh',
      legalBasis: 'Quyết định 2892/QĐ-BCT, Thông tư 60/2025/TT-BCT và Nghị định 133/2026/NĐ-CP',
      explanation:
        'Giá điện sinh hoạt bậc 2 là 2.289đ/kWh (chưa VAT) nếu chưa kê khai đủ định mức 4 người. Mức thu 4.500đ/kWh cao hơn khung quy định và hành vi thu tiền điện sai giá có thể bị phạt 20–30 triệu đồng theo Nghị định 133/2026/NĐ-CP.',
      negotiationQuestions: [
        'Anh/chị cho em hỏi khu trọ mình đã đăng ký định mức điện sinh hoạt 4 người chưa ạ?',
        'Mình có thể tính tiền điện theo đúng hóa đơn điện lực và mức 2.289đ/kWh (chưa VAT) bậc 2 được không ạ?',
      ],
      sourcePage: 1,
    });
  }

  if (lower.includes('mất toàn bộ') || lower.includes('báo trước ít nhất 3 ngày') || lower.includes('48 giờ')) {
    warnings.push({
      id: 'demo-warn-2',
      level: 'red',
      category: 'Trái quy định',
      quote: 'nếu không báo trước đúng 3 ngày hoặc chuyển đi trước khi hết hạn hợp đồng thì Bên B mặc nhiên mất toàn bộ số tiền đặt cọc',
      legalBasis: 'Luật Nhà ở 2023, Điều 172 và Bộ luật Dân sự 2015, Điều 328',
      explanation:
        'Việc đơn phương chấm dứt hợp đồng thuê nhà ở cần tuân thủ thời hạn báo trước (thông lệ luật định 30 ngày) và thỏa thuận đặt cọc cần công bằng cho cả hai bên theo Điều 328 Bộ luật Dân sự 2015.',
      negotiationQuestions: [
        'Mình có thể thống nhất thời hạn báo trước là 30 ngày cho cả hai bên theo Điều 172 Luật Nhà ở 2023 để công bằng hơn được không ạ?',
        'Nếu chủ trọ lấy lại phòng trước hạn thì tiền cọc và bồi thường cọc sẽ xử lý như thế nào ạ?',
      ],
      sourcePage: 1,
    });
  }

  if (lower.includes('tự ý mở cửa') || lower.includes('vắng mặt')) {
    warnings.push({
      id: 'demo-warn-3',
      level: 'red',
      category: 'Trái quy định',
      quote: 'Bên A giữ 01 bộ chìa khóa dự phòng và có quyền tự ý mở cửa vào kiểm tra phòng trọ bất kỳ thời điểm nào kể cả khi Bên B vắng mặt',
      legalBasis: 'Bộ luật Dân sự 2015 (quyền bất khả xâm phạm về chỗ ở)',
      explanation:
        'Chỗ ở của người thuê được bảo vệ về quyền riêng tư và bất khả xâm phạm. Việc vào phòng kiểm tra cần báo trước và có sự đồng ý của người thuê, trừ tình huống khẩn cấp.',
      negotiationQuestions: [
        'Để bảo đảm riêng tư và an toàn tài sản, khi cần kiểm tra phòng anh/chị báo trước và vào khi có mặt em được không ạ?',
      ],
      sourcePage: 1,
    });
  }

  if (lower.includes('kết cấu chính') && (lower.includes('bên b tự chịu') || lower.includes('không chịu trách nhiệm'))) {
    warnings.push({
      id: 'demo-warn-4',
      level: 'red',
      category: 'Trái quy định',
      quote: 'Bên B tự chịu toàn bộ chi phí sửa chữa, khắc phục đối với mọi hư hỏng phát sinh tại phòng thuê, bao gồm cả phần kết cấu chính',
      legalBasis: 'Luật Nhà ở 2023, Điều 172',
      explanation:
        'Nghĩa vụ bảo trì, sửa chữa phần kết cấu chính (mái, trần, tường chịu lực, hệ thống âm tường) thuộc trách nhiệm của bên cho thuê nếu không do lỗi của người thuê.',
      negotiationQuestions: [
        'Các hư hỏng lớn về kết cấu như thấm dột trần, nứt tường hoặc ống âm tường không do em gây ra thì bên chủ nhà hỗ trợ sửa giúp em nhé?',
      ],
      sourcePage: 1,
    });
  }

  if (lower.includes('tự động gia hạn') || lower.includes('phạt vi phạm 500.000')) {
    warnings.push({
      id: 'demo-warn-5',
      level: 'yellow',
      category: 'Bất lợi / Thiếu cân bằng',
      quote: 'nếu Bên B không gửi văn bản từ chối tiếp tục thuê trước ngày hết hạn ít nhất 45 ngày thì hợp đồng này tự động gia hạn',
      legalBasis: 'Bộ luật Dân sự 2015, Điều 418',
      explanation:
        'Điều khoản tự động gia hạn ràng buộc thời gian báo trước dài (45 ngày) và mức phạt chậm trả cao dễ gây bất lợi cho sinh viên khi thay đổi lịch học hoặc thực tập.',
      negotiationQuestions: [
        'Mình có thể đổi điều khoản gia hạn thành hai bên xác nhận lại trước 15–30 ngày thay vì tự động gia hạn được không ạ?',
      ],
      sourcePage: 1,
    });
  }

  if (lower.includes('2.289')) {
    safeClauses.push({
      id: 'demo-safe-1',
      level: 'green',
      category: 'An toàn',
      quote: 'áp dụng mức 2.289đ/kWh chưa VAT ở bậc 2 nếu chưa kê khai đủ định mức 4 người',
      legalBasis: 'Quyết định 2892/QĐ-BCT và Thông tư 60/2025/TT-BCT',
      explanation:
        'Mức đơn giá điện tạm tính khớp với giá điện sinh hoạt bậc 2 chưa VAT khi chưa kê khai đủ định mức 4 người.',
      negotiationQuestions: [
        'Khi em chuyển đến ở ổn định, anh/chị hỗ trợ kê khai định mức người ở để áp dụng đúng bậc điện nhé ạ?',
      ],
      sourcePage: 1,
    });
  }

  if (lower.includes('30 ngày') && lower.includes('điều 172')) {
    safeClauses.push({
      id: 'demo-safe-2',
      level: 'green',
      category: 'An toàn',
      quote: 'bên đơn phương chấm dứt phải thông báo bằng văn bản cho bên kia biết trước ít nhất 30 ngày theo quy định tại Điều 172 Luật Nhà ở 2023',
      legalBasis: 'Luật Nhà ở 2023, Điều 172 và Bộ luật Dân sự 2015, Điều 328',
      explanation:
        'Điều khoản báo trước 30 ngày và hoàn trả/bồi thường cọc được ghi nhận cân bằng quyền lợi cho cả hai bên.',
      negotiationQuestions: [],
      sourcePage: 1,
    });
  }

  if (lower.includes('tiền nước') || lower.includes('tiền rác')) {
    insufficientBasis.push({
      id: 'demo-insuf-1',
      level: 'yellow',
      category: 'Bất lợi / Thiếu cân bằng',
      quote: 'Tiền nước sinh hoạt: 100.000 đồng/người/tháng; tiền rác và vệ sinh chung: 50.000 đồng/phòng/tháng',
      legalBasis: 'Chưa đủ căn cứ pháp lý đối chiếu',
      explanation:
        'Phí nước khoán và phí vệ sinh nằm ngoài 4 nguồn văn bản đối chiếu hiện tại nên hệ thống ghi nhận để bạn chủ động hỏi rõ cách tính.',
      negotiationQuestions: [
        'Tiền nước 100.000đ/người đã cố định trọn gói hay có phụ thu thêm chi phí gì khác không ạ?',
      ],
      sourcePage: 1,
    });
  }

  if (warnings.length === 0 && safeClauses.length === 0) {
    insufficientBasis.push({
      id: 'demo-insuf-default',
      level: 'yellow',
      category: 'Bất lợi / Thiếu cân bằng',
      quote: textOrHint.slice(0, 140).trim(),
      legalBasis: 'Chưa đủ căn cứ pháp lý đối chiếu',
      explanation:
        'Chế độ mô phỏng dự phòng chưa nhận diện được điều khoản khớp từ khóa trong 4 nguồn đối chiếu. Hãy cấu hình GEMINI_API_KEY để phân tích đầy đủ bằng AI.',
      negotiationQuestions: [
        'Anh/chị có thể giải thích rõ thêm về tiền cọc, thời hạn báo trước khi trả phòng và đơn giá điện nước không ạ?',
      ],
      sourcePage: 1,
    });
  }

  const redCount = warnings.filter((w) => w.level === 'red').length;
  const yellowCount = warnings.filter((w) => w.level === 'yellow').length;
  const score = Math.max(15, Math.min(95, 92 - redCount * 24 - yellowCount * 12));

  return {
    score,
    summary:
      'Kết quả từ chế độ phân tích mô phỏng dự phòng: đã rà soát các từ khóa chính về giá điện, tiền cọc, thời hạn báo trước và trách nhiệm sửa chữa theo phạm vi 2023–2026.',
    warnings,
    safeClauses,
    insufficientBasis,
  };
}
