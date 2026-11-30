// src/utils/vietqr.js
// Tiện ích tạo chuỗi VietQR động (EMVCo TLV + CRC-16/CCITT-FALSE)
// Giúp khi khách hàng quét QR bằng app Ngân hàng hoặc MoMo, số tiền và nội dung được điền tự động.

/**
 * Tính mã kiểm tra CRC-16/CCITT-FALSE (4 ký tự hex in hoa) theo chuẩn EMVCo.
 */
export function crc16CcittFalse(input) {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i += 1) {
    crc ^= input.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j += 1) {
      crc = (crc & 0x8000) !== 0 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/**
 * Format một thẻ TLV (Tag - Length - Value) chuẩn EMVCo.
 */
export function formatEmvTag(tag, value) {
  const strVal = String(value ?? '');
  const len = String(strVal.length).padStart(2, '0');
  return `${tag}${len}${strVal}`;
}

/**
 * Phân tách chuỗi EMVCo TLV thành danh sách [{ tag, value }] giữ nguyên thứ tự gốc.
 */
export function parseEmvTags(payload) {
  const tags = [];
  if (!payload || typeof payload !== 'string') return tags;

  let index = 0;
  while (index + 4 <= payload.length) {
    const tag = payload.slice(index, index + 2);
    const len = parseInt(payload.slice(index + 2, index + 4), 10);
    if (Number.isNaN(len) || len < 0 || index + 4 + len > payload.length) {
      break;
    }
    const value = payload.slice(index + 4, index + 4 + len);
    tags.push({ tag, value });
    index += 4 + len;
  }
  return tags;
}

/**
 * Chuẩn hóa nội dung chuyển khoản thành ASCII không dấu, an toàn cho app ngân hàng.
 */
export function sanitizeTransferNote(text, maxLength = 50) {
  if (!text) return '';
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9\s\-_]/g, '')
    .trim()
    .slice(0, maxLength);
}

/**
 * Tạo chuỗi VietQR động có sẵn số tiền (`Tag 54`) và nội dung (`Tag 62 -> 08`)
 * dựa trên chuỗi VietQR tĩnh gốc (`basePayload`) hoặc cấu hình ngân hàng.
 */
export function buildDynamicVietQr({
  basePayload = '',
  bankBin = '',
  accountNo = '',
  amount = 0,
  description = '',
}) {
  const cleanAmount = Math.max(0, Math.round(Number(amount) || 0));
  const cleanDesc = sanitizeTransferNote(description, 50);

  let tags = parseEmvTags(basePayload).filter((t) => t.tag !== '63');

  // Nếu chưa có basePayload hợp lệ nhưng có bankBin + accountNo -> dựng chuẩn NAPAS VietQR
  if (tags.length === 0 && bankBin && accountNo) {
    const acquirerInfo =
      formatEmvTag('00', bankBin) + formatEmvTag('01', accountNo);
    const merchantAccount =
      formatEmvTag('00', 'A000000727') +
      formatEmvTag('01', acquirerInfo) +
      formatEmvTag('02', 'QRIBFTTA');

    tags = [
      { tag: '00', value: '01' },
      { tag: '01', value: cleanAmount > 0 ? '12' : '11' },
      { tag: '38', value: merchantAccount },
      { tag: '53', value: '704' },
      { tag: '58', value: 'VN' },
    ];
  }

  if (tags.length === 0) return '';

  const upsertTag = (tagId, value) => {
    const idx = tags.findIndex((t) => t.tag === tagId);
    if (idx >= 0) {
      tags[idx] = { tag: tagId, value };
    } else {
      tags.push({ tag: tagId, value });
    }
  };

  // Tag 01: 12 = Dynamic QR (tự động điền số tiền), 11 = Static QR
  upsertTag('01', cleanAmount > 0 ? '12' : '11');

  // Tag 54: Số tiền giao dịch (VNĐ)
  if (cleanAmount > 0) {
    upsertTag('54', String(cleanAmount));
  } else {
    tags = tags.filter((t) => t.tag !== '54');
  }

  // Tag 62: Dữ liệu bổ sung (giữ nguyên các sub-tag có sẵn như 05, 06 của MoMo và thêm 08 = nội dung CK)
  if (cleanDesc) {
    const existing62 = tags.find((t) => t.tag === '62');
    const subTags = existing62 ? parseEmvTags(existing62.value) : [];
    const subIdx = subTags.findIndex((st) => st.tag === '08');
    if (subIdx >= 0) {
      subTags[subIdx] = { tag: '08', value: cleanDesc };
    } else {
      subTags.push({ tag: '08', value: cleanDesc });
    }
    const merged62 = subTags.map((st) => formatEmvTag(st.tag, st.value)).join('');
    upsertTag('62', merged62);
  }

  // Sắp xếp theo thứ tự tag EMVCo tăng dần để tương thích tối đa với mọi app ngân hàng & ví điện tử
  tags.sort((a, b) => a.tag.localeCompare(b.tag));

  const body = tags.map((t) => formatEmvTag(t.tag, t.value)).join('') + '6304';
  return body + crc16CcittFalse(body);
}
