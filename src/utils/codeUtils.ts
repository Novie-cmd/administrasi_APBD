export const cleanBudgetCode = (val: any): string => {
  if (val === undefined || val === null) return '';
  const str = String(val).trim();
  if (!str) return '';

  // 1. Check if format like Date(2001,0,8) (GViz date object)
  const m = str.match(/Date\((\d{4}),\s*(\d{1,2}),\s*(\d{1,2})\)/);
  if (m) {
    const year = parseInt(m[1], 10);
    const month = parseInt(m[2], 10) + 1;
    const day = parseInt(m[3], 10);
    const yrSuffix = String(year % 100).padStart(2, '0');
    return `${day}.${String(month).padStart(2, '0')}.${yrSuffix}`;
  }

  // 2. Check if English date string like "Mon Jan 08 2001" or "Fri Jan 05 2001"
  const months: Record<string, number> = {
    jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
    jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12
  };
  const m2 = str.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\s+(\d{1,2})\s+(\d{4})/i);
  if (m2) {
    const monStr = m2[1].toLowerCase();
    const day = parseInt(m2[2], 10);
    const year = parseInt(m2[3], 10);
    const month = months[monStr] || 1;
    const yrSuffix = String(year % 100).padStart(2, '0');
    return `${day}.${String(month).padStart(2, '0')}.${yrSuffix}`;
  }

  // 3. Normalize anomalous/stray codes from spreadsheet imports
  if (str === '5464806' || str === '5.464.806' || str === '8.01.00' || str === '08.01.00') {
    return '8.01.01';
  }
  if (str === '5.464.806.2.01.01') {
    return '8.01.01.1.06.0008';
  }
  if (str === '5.464.806.2.01') {
    return '8.01.01.1.06';
  }
  if (str === '8.01.0.00.0.00' || str === '08.01.0.00.0.00') {
    return '8.01.01.1.02.0001';
  }
  if (str === '8.01.0.00.0' || str === '08.01.0.00.0') {
    return '8.01.01.1.02';
  }

  // 4. Regex to extract budget codes like 5.1.02.01.01.0024, 8.01.01.1.02.0001, 8.01.01, 5.01.01, 08.01.01
  const match = str.match(/\b\d+(\.\d+)+\b/);
  let result = match ? match[0] : str;

  // 5. Normalize leading zero on first segment (e.g. "08.01..." -> "8.01...", "05.01..." -> "5.01...")
  if (result.startsWith('08.')) {
    result = '8.' + result.slice(3);
  } else if (result.startsWith('05.')) {
    result = '5.' + result.slice(3);
  }
  return result;
};

export const resolveCanonicalProgramCode = (val: any): string => {
  if (val === undefined || val === null) return '';
  let c = cleanBudgetCode(val).trim();
  if (!c) return '';
  if (
    c === '8.01.00' ||
    c === '08.01.00' ||
    c === '5464806' ||
    c === '5.464.806' ||
    c.startsWith('8.01.0.00') ||
    c.startsWith('08.01.0.00') ||
    c.startsWith('5.464.806')
  ) {
    return '8.01.01';
  }

  // Strip leading zero in first segment (e.g. 08. -> 8., 05. -> 5.)
  if (c.startsWith('08.')) {
    c = '8.' + c.slice(3);
  } else if (c.startsWith('05.')) {
    c = '5.' + c.slice(3);
  }

  // Map 5.01. to 8.01.
  if (c.startsWith('5.01.')) {
    c = c.replace('5.01.', '8.01.');
  }

  const parts = c.split('.');
  if (parts.length >= 3) {
    let p0 = parseInt(parts[0], 10);
    if (p0 === 5 || p0 === 8) p0 = 8;
    const p1 = String(parseInt(parts[1], 10)).padStart(2, '0');
    const p2 = String(parseInt(parts[2], 10)).padStart(2, '0');
    return `${p0}.${p1}.${p2}`;
  }
  return c;
};

export const resolveCanonicalSubCode = (val: any): string => {
  let c = cleanBudgetCode(val).trim();
  if (c === '5.464.806.2.01.01') return '8.01.01.1.06.0008';
  if (c === '8.01.0.00.0.00' || c === '8.01.0.00.0' || c === '08.01.0.00.0.00') return '8.01.01.1.02.0001';
  if (c.startsWith('08.')) c = '8.' + c.slice(3);
  if (c.startsWith('05.01.')) c = '8.01.' + c.slice(6);
  else if (c.startsWith('5.01.')) c = '8.01.' + c.slice(5);
  return c;
};

export const cleanDateValue = (val: any): string => {
  if (val === undefined || val === null) return '';
  const str = String(val).trim();
  if (!str) return '';

  // GViz Date format: Date(2025,0,2)
  const m = str.match(/Date\((\d{4}),\s*(\d{1,2}),\s*(\d{1,2})\)/);
  if (m) {
    const year = parseInt(m[1], 10);
    const month = String(parseInt(m[2], 10) + 1).padStart(2, '0');
    const day = String(parseInt(m[3], 10)).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // Full date string format: Thu Jan 02 2025 ...
  const months: Record<string, number> = {
    jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
    jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12
  };
  const m2 = str.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\s+(\d{1,2})\s+(\d{4})/i);
  if (m2) {
    const monStr = m2[1].toLowerCase();
    const day = String(parseInt(m2[2], 10)).padStart(2, '0');
    const year = m2[3];
    const month = String(months[monStr] || 1).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  return str;
};

export const extractCode = (val: any): string => {
  return cleanBudgetCode(val);
};

export const normalizeCode = (val: any): string => {
  return extractCode(val).trim().toLowerCase();
};

/**
 * Normalizes dot-separated numerical codes by trimming leading zeroes on each segment.
 * This ensures 4-digit codes from TA 2025 (e.g. 5.1.05.01.01.0001, 5.1.02.01.01.0040)
 * match identically with 5-digit codes from TA 2026 (e.g. 5.1.05.01.01.00001, 5.1.02.01.01.00040).
 */
export const normalizeSegmentCode = (val: any): string => {
  const code = extractCode(val).trim().toLowerCase();
  if (!code) return '';
  if (/^\d+(\.\d+)+$/.test(code)) {
    return code
      .split('.')
      .map(part => parseInt(part, 10).toString())
      .join('.');
  }
  return code;
};

/**
 * Checks equality between two budget codes, supporting both exact string match
 * and cross-year digit format variations (4-digit 2025 vs 5-digit 2026).
 */
export const isCodeEqual = (a: any, b: any): boolean => {
  if (!a || !b) return false;
  const rawA = normalizeCode(a);
  const rawB = normalizeCode(b);
  if (rawA === rawB) return true;
  return normalizeSegmentCode(rawA) === normalizeSegmentCode(rawB);
};

/**
 * Checks whether a budget/expenditure account is classified as Belanja Hibah based on:
 * 1. Specific Hibah codes such as:
 *    - 5.1.02.01.001.00040 / 5.1.02.01.01.00040 / 5.1.02.01.01.0040 / 5.1.02.01.001.0040 (Belanja Barang yang Diserahkan kepada Masyarakat/Pihak Ketiga)
 * 2. Standard Hibah account prefixes: 5.1.05, 5.1.5, 5.4
 * 3. Text in namaBelanja or jenisBelanja containing 'hibah', 'diserahkan', 'barang yang diserahkan'
 */
export const isHibahAccount = (
  kodeBelanja?: string | null,
  namaBelanja?: string | null,
  jenisBelanja?: string | null
): boolean => {
  const kb = (kodeBelanja || '').trim();
  const nb = (namaBelanja || '').toLowerCase();
  const jb = (jenisBelanja || '').toLowerCase();

  // Normalized segment check for 5.1.02.01.001.00040 (5.1.2.1.1.40 or 5.1.2.1.0.40)
  const normSeg = normalizeSegmentCode(kb);
  const isTargetHibahCode =
    normSeg === '5.1.2.1.1.40' ||
    normSeg === '5.1.2.1.0.40' ||
    isCodeEqual(kb, '5.1.02.01.001.00040') ||
    isCodeEqual(kb, '5.1.02.01.01.00040') ||
    isCodeEqual(kb, '5.1.02.01.01.0040') ||
    isCodeEqual(kb, '5.1.02.01.001.0040') ||
    isCodeEqual(kb, '5.1.02.01.0001.00040') ||
    kb.startsWith('5.1.02.01.001.00040') ||
    kb.startsWith('5.1.02.01.01.00040') ||
    kb.startsWith('5.1.02.01.01.0040') ||
    kb.startsWith('5.1.02.01.001.0040');

  const isTextMatch =
    nb.includes('hibah') ||
    jb.includes('hibah') ||
    nb.includes('diserahkan') ||
    nb.includes('barang yang diserahkan') ||
    (nb.includes('barang') && (nb.includes('masyarakat') || nb.includes('pihak ketiga')));

  return (
    isTargetHibahCode ||
    kb.startsWith('5.1.05') ||
    kb.startsWith('5.1.5') ||
    kb.startsWith('5.4') ||
    isTextMatch
  );
};

/**
 * Formats a budget expenditure code according to fiscal year specifications:
 * - TA 2026 and above: 5 digits for the final sub-object segment (e.g. 5.1.05.01.01.00001, 5.1.02.01.01.00040)
 * - TA 2025 and earlier: 4 digits for the final sub-object segment (e.g. 5.1.05.01.01.0001, 5.1.02.01.01.0040)
 */
export const formatKodeBelanjaByYear = (val: any, tahun?: number): string => {
  const code = extractCode(val);
  if (!code) return String(val || '');
  const parts = code.split('.');
  if (parts.length >= 6) {
    const targetDigits = (tahun && Number(tahun) >= 2026) ? 5 : 4;
    const lastIdx = parts.length - 1;
    const num = parseInt(parts[lastIdx], 10);
    if (!isNaN(num)) {
      parts[lastIdx] = String(num).padStart(targetDigits, '0');
    }
    return parts.join('.');
  }
  return code;
};

export const findRowValueByKeys = (
  row: Record<string, any>,
  targetKeys: string[],
  isCodeField: boolean = false
): string => {
  if (!row) return '';
  const rowKeys = Object.keys(row);

  const isDescriptionHeader = (header: string): boolean => {
    const h = header.toLowerCase();
    return (
      h.includes('nama') ||
      h.includes('uraian') ||
      h.includes('rincian') ||
      h.includes('deskripsi') ||
      h.includes('keterangan')
    );
  };

  // 1. First Pass: Exact match
  for (const targetKey of targetKeys) {
    const cleanTarget = targetKey.toLowerCase().replace(/[\s_\-()/.:]/g, '');
    for (const rKey of rowKeys) {
      if (!rKey) continue;
      const cleanR = rKey.trim().toLowerCase().replace(/[\s_\-()/.:]/g, '');
      if (cleanR === cleanTarget) {
        if (isCodeField && isDescriptionHeader(rKey)) continue;
        const val = row[rKey];
        if (val !== undefined && val !== null && String(val).trim() !== '') {
          return String(val).trim();
        }
      }
    }
  }

  // 2. Second Pass: Substring match (includes)
  for (const targetKey of targetKeys) {
    const cleanTarget = targetKey.toLowerCase().replace(/[\s_\-()/.:]/g, '');
    for (const rKey of rowKeys) {
      if (!rKey) continue;
      const cleanR = rKey.trim().toLowerCase().replace(/[\s_\-()/.:]/g, '');
      if (cleanR.includes(cleanTarget)) {
        if (isCodeField && isDescriptionHeader(rKey)) continue;
        const val = row[rKey];
        if (val !== undefined && val !== null && String(val).trim() !== '') {
          return String(val).trim();
        }
      }
    }
  }

  return '';
};

export const parseNumber = (val: any): number => {
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  if (val === undefined || val === null) return 0;
  let s = String(val).trim();
  if (!s) return 0;

  // 1. Strip currency prefix first (Rp, Rp., IDR, IDR.)
  s = s.replace(/^(rp|idr)\.?\s*/i, '').trim();
  if (!s) return 0;

  // 2. Ignore document numbers, dates, or non-numeric text containing letters, slashes, or colons
  if (/[a-z]/i.test(s) || s.includes('/') || s.includes(':')) {
    return 0;
  }

  let isNegative = false;
  if (s.startsWith('(') && s.endsWith(')')) {
    isNegative = true;
    s = s.substring(1, s.length - 1).trim();
  } else if (s.startsWith('-')) {
    isNegative = true;
    s = s.substring(1).trim();
  }

  s = s.replace(/\s+/g, '');
  if (!s) return 0;

  // Ignore dates like 2026-02-10
  if (s.includes('-')) return 0;

  // Ignore budget codes like 5.01.01 or 5.01.01.2.01.01 or 5.1.02.01.01.0024
  if (/^\d+(\.\d+){2,}$/.test(s)) {
    const dotParts = s.split('.');
    const isCurrencyThousand = dotParts.slice(1).every(p => p.length === 3);
    if (!isCurrencyThousand) {
      return 0;
    }
  }

  if (s.includes('.') && s.includes(',')) {
    if (s.lastIndexOf('.') < s.lastIndexOf(',')) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else {
      s = s.replace(/,/g, '');
    }
  } else if (s.includes('.')) {
    const parts = s.split('.');
    if (parts.length > 2) {
      s = s.replace(/\./g, '');
    } else if (parts.length === 2 && parts[1].length === 3) {
      s = s.replace(/\./g, '');
    }
  } else if (s.includes(',')) {
    const parts = s.split(',');
    if (parts.length > 2) {
      s = s.replace(/,/g, '');
    } else if (parts.length === 2) {
      if (parts[1].length === 3) {
        s = s.replace(/,/g, '');
      } else {
        s = s.replace(',', '.');
      }
    }
  }

  const num = parseFloat(s);
  if (isNaN(num)) return 0;
  return isNegative ? -num : num;
};

export const isValidKodeSub = (val: any): boolean => {
  if (val === undefined || val === null) return false;
  const str = String(val).trim().toLowerCase();
  if (!str) return false;
  if (
    str.includes('sub kegiatan') ||
    str.includes('kode sub') ||
    str.includes('uraian') ||
    str.includes('rekening') ||
    str.includes('jumlah') ||
    str.includes('total') ||
    str.includes('sisa')
  ) {
    return false;
  }
  const code = extractCode(val);
  if (!code) return false;
  // Must match budget sub-activity pattern (e.g. 5.01.01.2.01.01 or 5.01.01.2.01 or 5.01.01)
  return /^\d+(\.\d+){2,}$/.test(code);
};

export const ROMAN_MONTH_MAP: Record<string, number> = {
  i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6,
  vii: 7, viii: 8, ix: 9, x: 10, xi: 11, xii: 12
};

export const INDO_MONTH_MAP: Record<string, number> = {
  januari: 1, january: 1, jan: 1,
  februari: 2, february: 2, febr: 2, feb: 2,
  maret: 3, march: 3, mar: 3,
  april: 4, apr: 4,
  mei: 5, may: 5,
  juni: 6, june: 6, jun: 6,
  juli: 7, july: 7, jul: 7,
  agustus: 8, august: 8, agt: 8, ags: 8, agu: 8, aug: 8,
  september: 9, sept: 9, sep: 9,
  oktober: 10, october: 10, okt: 10, oct: 10,
  november: 11, nop: 11, nov: 11, nvb: 11,
  desember: 12, december: 12, des: 12, dec: 12
};

// Sort month names longest-first so full names match before 3-letter abbreviations
const SORTED_INDO_MONTH_ENTRIES: [string, number][] = Object.entries(INDO_MONTH_MAP).sort(
  (a, b) => b[0].length - a[0].length
);

const isBudgetCodeLike = (str: string): boolean => {
  return /^\d+(\.\d+){3,}$/.test(str.trim());
};

export const parseMonthValue = (val: any): number => {
  if (val === undefined || val === null || val === '') return 0;
  if (typeof val === 'number') {
    if (val >= 1 && val <= 12) return Math.floor(val);
    if (val > 30000 && val < 70000) {
      const d = new Date(Math.round((val - 25569) * 86400 * 1000));
      return d.getUTCMonth() + 1;
    }
    return 0;
  }
  if (val instanceof Date && !isNaN(val.getTime())) {
    return val.getMonth() + 1;
  }
  const rawStr = String(val).trim().toLowerCase();
  if (!rawStr) return 0;

  // Clean prefixes like 'bulan', 'bln', 'periode', 'ke-', 'b'
  const clean = rawStr.replace(/^(bulan|bln|periode|ke|b)\s*[-:]*\s*/i, '').trim();

  // Pure digits 1-12
  if (/^(0?[1-9]|1[0-2])$/.test(clean)) {
    return parseInt(clean, 10);
  }

  // Roman numerals alone
  if (ROMAN_MONTH_MAP[clean]) {
    return ROMAN_MONTH_MAP[clean];
  }

  // Indonesian / English month names (strict non-letter boundaries so words like 'desa', 'deskripsi', 'pagu' never match)
  for (const [mName, mNum] of SORTED_INDO_MONTH_ENTRIES) {
    const reg = new RegExp('(^|[^a-z])' + mName + '($|[^a-z])', 'i');
    if (reg.test(clean) || (mName.length >= 4 && clean.includes(mName))) {
      return mNum;
    }
  }

  return 0;
};

export const extractMonthFromText = (text: any): number => {
  if (!text) return 0;
  const str = String(text).toLowerCase();

  // 1. Indonesian / English month names (strict non-letter boundaries)
  for (const [mName, mNum] of SORTED_INDO_MONTH_ENTRIES) {
    const reg = new RegExp('(^|[^a-z])' + mName + '($|[^a-z])', 'i');
    if (reg.test(str)) {
      return mNum;
    }
  }

  // 2. Roman numerals in slash/dash pattern (e.g. /V/, /XI/, -XII-)
  const romanMatch = str.match(/[\/\-\.](i|ii|iii|iv|v|vi|vii|viii|ix|x|xi|xii)[\/\-\.]/i);
  if (romanMatch && ROMAN_MONTH_MAP[romanMatch[1].toLowerCase()]) {
    return ROMAN_MONTH_MAP[romanMatch[1].toLowerCase()];
  }

  // 3. 'bulan 05' or 'bln-5' or 'bulan 11'
  const bulanNumMatch = str.match(/(?:bulan|bln|periode)\s*[-:]*\s*(0?[1-9]|1[0-2])(?![0-9])/i);
  if (bulanNumMatch) {
    return parseInt(bulanNumMatch[1], 10);
  }

  return 0;
};

export const parseExcelDate = (
  val: any,
  fallbackYear: number,
  explicitMonth?: number
): { isoDate: string; month: number; year: number; isFallback?: boolean } => {
  const targetYear = fallbackYear || 2025;
  const targetExplicitMonth =
    explicitMonth && explicitMonth >= 1 && explicitMonth <= 12
      ? Math.floor(explicitMonth)
      : 0;

  if (val === undefined || val === null || val === '') {
    const m = targetExplicitMonth || 1;
    return {
      isoDate: `${targetYear}-${String(m).padStart(2, '0')}-15`,
      month: m,
      year: targetYear,
      isFallback: true
    };
  }

  // 1. JS Date object — NEVER override its actual month with explicitMonth
  if (val instanceof Date && !isNaN(val.getTime())) {
    const y = val.getFullYear() || targetYear;
    const m = val.getMonth() + 1;
    const d = val.getDate() || 15;
    const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    return { isoDate: iso, month: m, year: y, isFallback: false };
  }

  // 2. Pure Numeric values
  if (typeof val === 'number') {
    if (val >= 1 && val <= 12) {
      const m = Math.floor(val);
      return {
        isoDate: `${targetYear}-${String(m).padStart(2, '0')}-15`,
        month: m,
        year: targetYear,
        isFallback: false
      };
    }
    // Excel Serial Number (e.g. 30000 to 70000) — NEVER override its actual month with explicitMonth
    if (val > 30000 && val < 70000) {
      const jsDate = new Date(Math.round((val - 25569) * 86400 * 1000));
      if (!isNaN(jsDate.getTime())) {
        const y = jsDate.getUTCFullYear() || targetYear;
        const m = jsDate.getUTCMonth() + 1;
        const d = jsDate.getUTCDate() || 15;
        const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        return { isoDate: iso, month: m, year: y, isFallback: false };
      }
    }
  }

  const rawStr = String(val).trim();
  const lowerStr = rawStr.toLowerCase();
  if (!lowerStr) {
    const m = targetExplicitMonth || 1;
    return {
      isoDate: `${targetYear}-${String(m).padStart(2, '0')}-15`,
      month: m,
      year: targetYear,
      isFallback: true
    };
  }

  // Guard: budget/account codes (e.g. 8.01.01.1.02.0001, 5.1.02.01.01.0024) are never dates
  if (isBudgetCodeLike(lowerStr)) {
    const m = targetExplicitMonth || 1;
    return {
      isoDate: `${targetYear}-${String(m).padStart(2, '0')}-15`,
      month: m,
      year: targetYear,
      isFallback: true
    };
  }

  // 2b. Numeric Excel Serial Number passed as string (e.g. "46048")
  if (/^\d{5}(\.\d+)?$/.test(lowerStr)) {
    const serial = parseFloat(lowerStr);
    if (serial > 30000 && serial < 70000) {
      const jsDate = new Date(Math.round((serial - 25569) * 86400 * 1000));
      if (!isNaN(jsDate.getTime())) {
        const y = jsDate.getUTCFullYear() || targetYear;
        const m = jsDate.getUTCMonth() + 1;
        const d = jsDate.getUTCDate() || 15;
        const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        return { isoDate: iso, month: m, year: y, isFallback: false };
      }
    }
  }

  // 3. Pure month digits: '1' to '12' or '01' to '12'
  if (/^(0?[1-9]|1[0-2])$/.test(lowerStr)) {
    const m = parseInt(lowerStr, 10);
    return {
      isoDate: `${targetYear}-${String(m).padStart(2, '0')}-15`,
      month: m,
      year: targetYear,
      isFallback: false
    };
  }

  // 4. Roman numerals alone
  if (ROMAN_MONTH_MAP[lowerStr]) {
    const m = ROMAN_MONTH_MAP[lowerStr];
    return {
      isoDate: `${targetYear}-${String(m).padStart(2, '0')}-15`,
      month: m,
      year: targetYear,
      isFallback: false
    };
  }

  // 5. YYYY-MM-DD or YYYY/MM/DD or YYYY.MM.DD (with optional time)
  const ymdMatch = lowerStr.match(/^(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})(?![\d.])/);
  if (ymdMatch) {
    const y = parseInt(ymdMatch[1], 10) || targetYear;
    const m = parseInt(ymdMatch[2], 10);
    const d = parseInt(ymdMatch[3], 10);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      return { isoDate: iso, month: m, year: y, isFallback: false };
    }
  }

  // 6. DD-MM-YYYY or DD/MM/YYYY or DD.MM.YYYY (with optional time)
  const dmyMatch = lowerStr.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})(?![\d.])/);
  if (dmyMatch) {
    const p1 = parseInt(dmyMatch[1], 10);
    const p2 = parseInt(dmyMatch[2], 10);
    const y = parseInt(dmyMatch[3], 10) || targetYear;

    let d = p1;
    let m = p2;
    if (p1 <= 12 && p2 > 12) {
      m = p1;
      d = p2;
    }

    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      return { isoDate: iso, month: m, year: y, isFallback: false };
    }
  }

  // 7. DD/MM/YY (two digit year)
  const dmyShortMatch = lowerStr.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2})(?![\d.])/);
  if (dmyShortMatch) {
    const p1 = parseInt(dmyShortMatch[1], 10);
    const p2 = parseInt(dmyShortMatch[2], 10);
    const rawY = parseInt(dmyShortMatch[3], 10);
    const y = rawY < 50 ? 2000 + rawY : 1900 + rawY;

    let d = p1;
    let m = p2;
    if (p1 <= 12 && p2 > 12) {
      m = p1;
      d = p2;
    }

    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      return { isoDate: iso, month: m, year: y, isFallback: false };
    }
  }

  // 8. Month-Year: MM/YYYY or MM-YYYY
  const myMatch = lowerStr.match(/^(\d{1,2})[\/\-\.](\d{4})(?![\d.])/);
  if (myMatch) {
    const m = parseInt(myMatch[1], 10);
    const y = parseInt(myMatch[2], 10) || targetYear;
    if (m >= 1 && m <= 12) {
      return {
        isoDate: `${y}-${String(m).padStart(2, '0')}-15`,
        month: m,
        year: y,
        isFallback: false
      };
    }
  }

  // 9. Match Indonesian/English month names (e.g., "26 Januari 2026", "Desember 2025", "26-Jan-2026", "26Jan2026")
  for (const [mName, mNum] of SORTED_INDO_MONTH_ENTRIES) {
    const reg = new RegExp('(^|[^a-z])' + mName + '($|[^a-z])', 'i');
    if (reg.test(lowerStr) || (mName.length >= 4 && lowerStr.includes(mName))) {
      const m = mNum;
      const beforeMatch = lowerStr.split(mName)[0] || '';
      const afterMatch = lowerStr.split(mName).slice(1).join(mName) || '';
      const digits = lowerStr.match(/\d+/g) || [];
      let year = targetYear;
      let yearFound = false;
      let day = 0;

      // Prefer 4-digit year first
      for (const numStr of digits) {
        const n = parseInt(numStr, 10);
        if (n >= 2000 && n <= 2050 && !yearFound) {
          year = n;
          yearFound = true;
        }
      }

      // Check day right before month name (e.g. "26 Januari 2026")
      const dayBefore = beforeMatch.match(/(\d{1,2})\D*$/);
      if (dayBefore) {
        const n = parseInt(dayBefore[1], 10);
        if (n >= 1 && n <= 31) day = n;
      }

      // Check day right after month name (e.g. "Jan 26, 2026")
      if (!day) {
        const dayAfter = afterMatch.match(/^\D*(\d{1,2})(?!\d)/);
        if (dayAfter) {
          const n = parseInt(dayAfter[1], 10);
          if (n >= 1 && n <= 31) day = n;
        }
      }

      // Handle 2-digit year right after month name (e.g. "26-Jan-26")
      if (!yearFound) {
        const shortYearAfter = afterMatch.match(/[\s\-\/.]+(\d{2})(?!\d)/);
        if (shortYearAfter) {
          const rawY = parseInt(shortYearAfter[1], 10);
          year = rawY < 50 ? 2000 + rawY : 1900 + rawY;
          yearFound = true;
        }
      }

      const finalDay = day >= 1 && day <= 31 ? day : 15;
      const iso = `${year}-${String(m).padStart(2, '0')}-${String(finalDay).padStart(2, '0')}`;
      return { isoDate: iso, month: m, year, isFallback: false };
    }
  }

  // 10. Standard JS Date fallback
  const d = new Date(rawStr);
  if (!isNaN(d.getTime())) {
    const y = d.getFullYear() || targetYear;
    const m = d.getMonth() + 1;
    const dayVal = d.getDate() || 15;
    const iso = `${y}-${String(m).padStart(2, '0')}-${String(dayVal).padStart(2, '0')}`;
    return { isoDate: iso, month: m, year: y, isFallback: false };
  }

  const mFallback = targetExplicitMonth || 1;
  return {
    isoDate: `${targetYear}-${String(mFallback).padStart(2, '0')}-15`,
    month: mFallback,
    year: targetYear,
    isFallback: true
  };
};

export const sanitizeRealisasiItem = (r: any, fallbackYear: number = 2025): any => {
  const rowThn =
    Number(r.tahun) ||
    (r.tanggal ? parseInt(String(r.tanggal).split('-')[0], 10) : 0) ||
    fallbackYear;

  let finalMonth = Number(r.bulan);
  if (isNaN(finalMonth) || finalMonth < 1 || finalMonth > 12) {
    if (r.tanggal) {
      const parsed = parseExcelDate(r.tanggal, rowThn);
      finalMonth = parsed.month;
    } else {
      finalMonth =
        extractMonthFromText(r.uraian || '') ||
        extractMonthFromText(r.noSP2D || '') ||
        1;
    }
  }

  let finalTanggal = r.tanggal;
  if (!finalTanggal || !/^\d{4}-\d{2}-\d{2}$/.test(String(finalTanggal))) {
    const parsed = parseExcelDate(finalTanggal || finalMonth, rowThn, finalMonth);
    finalTanggal = parsed.isoDate;
  }

  return {
    ...r,
    id: r.id || `REAL-${rowThn}-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    tahun: rowThn,
    bulan: finalMonth,
    tanggal: finalTanggal,
    nilai: Number(r.nilai) || 0
  };
};

export const sanitizeRealisasiList = (list: any[], fallbackYear: number = 2025): any[] => {
  if (!Array.isArray(list)) return [];
  return list.map(item => sanitizeRealisasiItem(item, fallbackYear));
};

export const makeRealisasiCompositeKey = (
  sp2d: string,
  kodeBelanja: string,
  kodeSub: string,
  nilai: number,
  uraian: string,
  tahun?: number
): string => {
  const cleanSp2d = (sp2d || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const cleanBel = extractCode(kodeBelanja).toLowerCase();
  const cleanSub = extractCode(kodeSub).toLowerCase();
  const cleanUraian = (uraian || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const cleanNilai = Number(nilai) || 0;
  const thn = tahun ? String(tahun) : '';
  return `${thn}|${cleanSp2d}|${cleanBel}|${cleanSub}|${cleanNilai}|${cleanUraian}`;
};

export const deriveCodesFromSub = (subCodeRaw: string) => {
  const clean = extractCode(subCodeRaw) || '5.01.01.2.01.01';
  const parts = clean.split('.');

  let prog = '5.01.01';
  let keg = '5.01.01.2.01';
  let sub = clean;

  if (parts.length >= 6) {
    prog = parts.slice(0, 3).join('.');
    keg = parts.slice(0, 5).join('.');
    sub = parts.slice(0, 6).join('.');
  } else if (parts.length >= 5) {
    prog = parts.slice(0, 3).join('.');
    keg = parts.slice(0, 5).join('.');
    sub = keg + '.01';
  } else if (parts.length >= 3) {
    prog = parts.slice(0, 3).join('.');
    keg = prog + '.2.01';
    sub = keg + '.01';
  }

  return { prog, keg, sub };
};

export const parseRealisasiFromExcelData = (
  sheet2D: any[][],
  sheetJson: any[],
  selectedTahun: number
) => {
  const results: {
    rowNum: number;
    tahun: number;
    kodeProgram: string;
    kodeKegiatan: string;
    kodeSub: string;
    namaSub: string;
    kodeBelanja: string;
    namaBelanja: string;
    noSP2D: string;
    noSPM: string;
    nilai: number;
    uraian: string;
    rekanan: string;
    keterangan: string;
    tanggal: string;
    bulan: number;
  }[] = [];

  // Sticky Context Variables for hierarchical/grouped Excel sheets
  let activeSubCode = '5.01.01.2.01.01';
  let activeSubName = 'Penyusunan Dokumen Perencanaan dan Evaluasi Kinerja Perangkat Daerah';
  let activeBelCode = '5.1.02.01.01.0024';
  let activeBelName = 'Belanja Alat/Bahan untuk Kegiatan Kantor-Alat Tulis Kantor';

  if (sheet2D && sheet2D.length > 0) {
    // 1. Detect dynamic column headers if present in top 25 rows
    let colSP2D = -1;
    let colSPM = -1;
    let colTanggal = -1;
    let colBulan = -1;
    let colSubCode = -1;
    let colSubName = -1;
    let colBelCode = -1;
    let colBelName = -1;
    let colNilai = -1;
    let colUraian = -1;
    let colRekanan = -1;
    let colKet = -1;
    let colTahun = -1;
    let headerRowIndex = -1;

    for (let r = 0; r < Math.min(sheet2D.length, 25); r++) {
      const row = sheet2D[r];
      if (!row || row.length === 0) continue;
      let matchedHeaders = 0;

      row.forEach((cell, cIdx) => {
        const rawText = String(cell || '').trim().toLowerCase();
        const text = rawText.replace(/[\s_\-()/.:]/g, '');
        if (!text) return;

        if (
          text.includes('tanggalsp2d') ||
          text.includes('tglsp2d') ||
          text.includes('tglcair') ||
          text.includes('tanggalcair') ||
          text.includes('tanggaldokumen') ||
          text.includes('tgldok') ||
          text.includes('tanggalspm') ||
          text.includes('tglspm') ||
          text.includes('tanggal') ||
          text.includes('tgl') ||
          text.includes('date')
        ) {
          if (colTanggal === -1 || text.includes('sp2d') || text.includes('cair')) {
            colTanggal = cIdx;
          }
          matchedHeaders++;
        } else if (
          text.includes('nilairealisasi') ||
          text.includes('nilaisp2d') ||
          text.includes('realisasisp2d') ||
          text.includes('jumlahsp2d') ||
          text.includes('realisasi(rp)') ||
          text.includes('realisasisumberdana') ||
          text.includes('realisasi') ||
          text.includes('nilai(rp)') ||
          text.includes('jumlah') ||
          text.includes('total') ||
          text.includes('cair') ||
          text.includes('nominal') ||
          text === 'nilai' ||
          text === 'rupiah' ||
          text === 'rp'
        ) {
          // Prioritize explicitly matched realisasi header
          if (colNilai === -1 || text.includes('realisasi') || text.includes('sp2d')) {
            colNilai = cIdx;
          }
          matchedHeaders++;
        } else if (text.includes('sp2d') || text.includes('nosp2d') || text.includes('nomorsp2d')) {
          colSP2D = cIdx;
          matchedHeaders++;
        } else if (text.includes('spm') || text.includes('nospm') || text.includes('nomorspm')) {
          colSPM = cIdx;
          matchedHeaders++;
        } else if (
          (text.includes('bulan') ||
            text.includes('bln') ||
            text.includes('periode') ||
            text === 'm' ||
            text === 'mon' ||
            text === 'month') &&
          !text.includes('uraian') &&
          !text.includes('keterangan') &&
          !text.includes('deskripsi')
        ) {
          colBulan = cIdx;
          matchedHeaders++;
        } else if (
          (text.includes('subkegiatan') || text.includes('kodesub') || text.includes('subkeg')) &&
          (text.includes('kode') || !text.includes('nama'))
        ) {
          colSubCode = cIdx;
          matchedHeaders++;
        } else if (
          text.includes('namasub') ||
          (text.includes('subkegiatan') && text.includes('nama'))
        ) {
          colSubName = cIdx;
          matchedHeaders++;
        } else if (
          (text.includes('belanja') || text.includes('rekening') || text.includes('koderek')) &&
          (text.includes('kode') || !text.includes('nama'))
        ) {
          colBelCode = cIdx;
          matchedHeaders++;
        } else if (
          text.includes('namabelanja') ||
          text.includes('namarekening') ||
          text.includes('uraianbelanja')
        ) {
          colBelName = cIdx;
          matchedHeaders++;
        } else if (
          text.includes('uraian') ||
          text.includes('keperluan') ||
          text.includes('keterangan') ||
          text.includes('deskripsi')
        ) {
          colUraian = cIdx;
          matchedHeaders++;
        } else if (
          text.includes('rekanan') ||
          text.includes('penyedia') ||
          text.includes('penerima') ||
          text.includes('pihakketiga') ||
          text.includes('perusahaan')
        ) {
          colRekanan = cIdx;
          matchedHeaders++;
        } else if (text.includes('tahun') || text.includes('thn') || text.includes('ta')) {
          colTahun = cIdx;
          matchedHeaders++;
        }
      });

      if (matchedHeaders >= 3) {
        headerRowIndex = r;
        break;
      }
    }

    const startRow = headerRowIndex >= 0 ? headerRowIndex + 1 : 0;

    for (let idx = startRow; idx < sheet2D.length; idx++) {
      const row = sheet2D[idx];
      if (!row || row.length === 0) continue;

      // Check if this row is a summary / total / heading header row
      const rowTextLower = row.map(cell => String(cell || '').toLowerCase()).join(' ');
      const isSummaryRow =
        rowTextLower.includes('jumlah realisasi') ||
        rowTextLower.includes('sub total') ||
        rowTextLower.includes('subtotal') ||
        rowTextLower.includes('grand total') ||
        rowTextLower.includes('total sp2d') ||
        rowTextLower.includes('sisa pagu');

      // Check if row has explicit SP2D number
      let rowSp2d = '';
      if (colSP2D >= 0 && row[colSP2D] && String(row[colSP2D]).trim()) {
        rowSp2d = String(row[colSP2D]).trim();
      } else if (row[41] && String(row[41]).trim()) {
        rowSp2d = String(row[41]).trim();
      } else {
        // Search across row cells for SP2D pattern
        for (let c = 0; c < row.length; c++) {
          const strCell = String(row[c] || '').trim();
          if (strCell && (strCell.toLowerCase().includes('sp2d') || strCell.includes('/SP2D/') || strCell.includes('/sp2d/'))) {
            rowSp2d = strCell;
            break;
          }
        }
      }

      // If it is a summary row without an explicit SP2D number, skip it to prevent double counting
      if (isSummaryRow && !rowSp2d) {
        continue;
      }

      // 1. Detect / update Kode Sub Kegiatan
      let rowSubCode = '';
      let rowSubName = '';

      if (colSubCode >= 0 && isValidKodeSub(row[colSubCode])) {
        rowSubCode = extractCode(row[colSubCode]);
        rowSubName = colSubName >= 0 ? String(row[colSubName] || '').trim() : String(row[colSubCode + 1] || '').trim();
      } else if (isValidKodeSub(row[16])) {
        rowSubCode = extractCode(row[16]);
        rowSubName = String(row[17] || '').trim();
      } else if (isValidKodeSub(row[12])) {
        rowSubCode = extractCode(row[12]);
        rowSubName = String(row[13] || '').trim();
      } else {
        // Search across all columns
        for (let c = 0; c < row.length; c++) {
          if (isValidKodeSub(row[c])) {
            rowSubCode = extractCode(row[c]);
            rowSubName = String(row[c + 1] || '').trim();
            break;
          }
        }
      }

      if (rowSubCode) {
        activeSubCode = rowSubCode;
        if (rowSubName) activeSubName = rowSubName;
      }

      // 2. Detect / update Kode Belanja
      let rowBelCode = '';
      let rowBelName = '';

      if (colBelCode >= 0 && row[colBelCode] && extractCode(row[colBelCode]) && /^\d+(\.\d+){4,}$/.test(extractCode(row[colBelCode]))) {
        rowBelCode = extractCode(row[colBelCode]);
        rowBelName = colBelName >= 0 ? String(row[colBelName] || '').trim() : String(row[colBelCode + 1] || '').trim();
      } else if (row[18] && extractCode(row[18]) && /^\d+(\.\d+){4,}$/.test(extractCode(row[18]))) {
        rowBelCode = extractCode(row[18]);
        rowBelName = String(row[19] || '').trim();
      } else {
        for (let c = 0; c < row.length; c++) {
          const cand = extractCode(row[c]);
          if (cand && /^\d+(\.\d+){4,}$/.test(cand)) {
            rowBelCode = cand;
            rowBelName = String(row[c + 1] || row[19] || '').trim();
            break;
          }
        }
      }

      if (rowBelCode) {
        activeBelCode = rowBelCode;
        if (rowBelName) activeBelName = rowBelName;
      }

      // 3. Extract Nilai Realisasi (Rp)
      let nilaiVal = 0;

      // Prioritas 1: Kolom hasil deteksi header jika ada
      if (colNilai >= 0 && row[colNilai] !== undefined && row[colNilai] !== null && String(row[colNilai]).trim() !== '') {
        const cand = parseNumber(row[colNilai]);
        if (cand > 0 && cand !== selectedTahun && cand !== 2024 && cand !== 2025 && cand !== 2026 && cand !== 2027) {
          nilaiVal = cand;
        }
      }

      // Prioritas 2: Kolom AA (Index 26 pada SIPD NTB standar)
      if (nilaiVal === 0 && row[26] !== undefined && row[26] !== null && String(row[26]).trim() !== '') {
        const candAA = parseNumber(row[26]);
        if (candAA > 0 && candAA !== selectedTahun && candAA !== 2024 && candAA !== 2025 && candAA !== 2026 && candAA !== 2027) {
          nilaiVal = candAA;
        }
      }

      // Prioritas 3: Kolom T (index 19) atau kolom terdekat
      if (nilaiVal === 0 && row[19] !== undefined) {
        const cand19 = parseNumber(row[19]);
        if (cand19 > 0 && cand19 !== selectedTahun && cand19 !== 2024 && cand19 !== 2025 && cand19 !== 2026 && cand19 !== 2027) {
          nilaiVal = cand19;
        }
      }

      // Prioritas 4: Scan common currency columns
      if (nilaiVal === 0) {
        for (const cIdx of [25, 27, 28, 24, 20, 21, 22, 23, 29, 30, 18, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 33]) {
          if (cIdx < row.length && row[cIdx] !== undefined) {
            const cand = parseNumber(row[cIdx]);
            if (cand > 0 && cand !== selectedTahun && cand !== 2024 && cand !== 2025 && cand !== 2026 && cand !== 2027) {
              nilaiVal = cand;
              break;
            }
          }
        }
      }

      // Prioritas 5: Fallback scan all columns
      if (nilaiVal === 0) {
        for (let c = 0; c < row.length; c++) {
          const cand = parseNumber(row[c]);
          if (cand > 0 && cand !== selectedTahun && cand !== 2024 && cand !== 2025 && cand !== 2026 && cand !== 2027) {
            if (cand < 31 && c <= 2) continue; // avoid row number or day
            nilaiVal = cand;
            break;
          }
        }
      }

      // Skip row if no valid positive realisasi value
      if (nilaiVal <= 0) continue;

      // 4. Extract Metadata
      const namaSub = rowSubName || activeSubName || `Sub Kegiatan ${activeSubCode}`;
      const namaBel = rowBelName || activeBelName || `Belanja ${activeBelCode}`;

      let uraianVal = '';
      if (colUraian >= 0 && row[colUraian]) {
        uraianVal = String(row[colUraian]).trim();
      } else {
        uraianVal = String(row[25] || row[24] || '').trim();
      }

      let rekananVal = '';
      if (colRekanan >= 0 && row[colRekanan]) {
        rekananVal = String(row[colRekanan]).trim();
      } else {
        rekananVal = String(row[29] || '').trim();
      }

      let ketVal = String(row[30] || '').trim();

      let spmVal = '';
      if (colSPM >= 0 && row[colSPM]) {
        spmVal = String(row[colSPM]).trim();
      } else {
        spmVal = String(row[40] || '').trim();
      }
      if (!spmVal) {
        for (let c = 0; c < row.length; c++) {
          const strCell = String(row[c] || '').trim();
          if (strCell && (strCell.toLowerCase().includes('spm') || strCell.includes('/SPM/') || strCell.includes('/spm/'))) {
            spmVal = strCell;
            break;
          }
        }
      }

      // 5. Month & Date Detection — ALWAYS trust the actual date cell over text heuristics
      let explicitMonth = 0;
      if (colBulan >= 0 && row[colBulan] !== undefined && row[colBulan] !== null && String(row[colBulan]).trim()) {
        explicitMonth = parseMonthValue(row[colBulan]);
      }

      const skipColsForDateScan = new Set(
        [colNilai, colSP2D, colSPM, colUraian, colRekanan, colSubCode, colSubName, colBelCode, colBelName, 19, 26, 44].filter(
          c => c >= 0
        )
      );

      let tglRaw: any = null;
      if (colTanggal >= 0 && row[colTanggal] !== undefined && row[colTanggal] !== null && String(row[colTanggal]).trim()) {
        tglRaw = row[colTanggal];
      } else {
        // In standard SIPD layout: AQ (col 42) is Tanggal SP2D, AN (col 39) is Tanggal SPM, AO (col 40), etc. (EXCLUDE Column AS / index 44)
        const candCols = [42, 39, 40, 41, 43, 38, 37, 27, 28, 1, 2, 3];
        for (const c of candCols) {
          if (skipColsForDateScan.has(c)) continue;
          if (row[c] !== undefined && row[c] !== null && String(row[c]).trim()) {
            const p = parseExcelDate(row[c], selectedTahun);
            if (!p.isFallback) {
              tglRaw = row[c];
              break;
            }
          }
        }

        // If still not found, scan remaining columns strictly for real date patterns (never prose/uraian/budget codes)
        if (!tglRaw) {
          for (let c = 0; c < row.length; c++) {
            if (skipColsForDateScan.has(c)) continue;
            const cellVal = row[c];
            if (cellVal === undefined || cellVal === null) continue;
            if (cellVal instanceof Date && !isNaN(cellVal.getTime())) {
              tglRaw = cellVal;
              break;
            }
            if (typeof cellVal === 'number' && cellVal > 30000 && cellVal < 70000) {
              tglRaw = cellVal;
              break;
            }
            const strC = String(cellVal).trim();
            if (!strC || strC.length > 35 || isBudgetCodeLike(strC)) continue;
            // Skip pure small numbers like row numbers or month digits during unguided scan
            if (/^\d{1,4}$/.test(strC)) continue;
            if (strC.includes('-') || strC.includes('/') || strC.includes('.') || /[a-zA-Z]/.test(strC)) {
              const testDate = parseExcelDate(cellVal, selectedTahun);
              if (!testDate.isFallback) {
                tglRaw = cellVal;
                break;
              }
            }
          }
        }
      }

      const parsedDate = parseExcelDate(tglRaw, selectedTahun);
      let finalIsoDate = parsedDate.isoDate;
      let finalMonth = parsedDate.month;

      // Only fall back to colBulan or uraian/SP2D text heuristics if the date cell was empty/unparseable
      if (parsedDate.isFallback) {
        const fallbackMonth =
          explicitMonth ||
          extractMonthFromText(uraianVal) ||
          extractMonthFromText(rowSp2d) ||
          1;
        finalMonth = fallbackMonth;
        finalIsoDate = `${selectedTahun}-${String(finalMonth).padStart(2, '0')}-15`;
      }

      const { prog, keg, sub } = deriveCodesFromSub(rowSubCode || activeSubCode);
      const bel = rowBelCode || activeBelCode || '5.1.02.01.01.0024';
      const yearToUse = selectedTahun; // Always bind to the active budget year so it shows up immediately

      results.push({
        rowNum: idx + 1,
        tahun: yearToUse,
        kodeProgram: prog,
        kodeKegiatan: keg,
        kodeSub: sub,
        namaSub: namaSub,
        kodeBelanja: bel,
        namaBelanja: namaBel,
        noSP2D: rowSp2d || `SP2D-${yearToUse}-${idx + 1}`,
        noSPM: spmVal || (rowSp2d ? rowSp2d.replace('SP2D', 'SPM') : `SPM-${yearToUse}-${idx + 1}`),
        nilai: nilaiVal,
        uraian: uraianVal || 'Realisasi Keuangan',
        rekanan: rekananVal || 'PT Bank NTB Syariah',
        keterangan: ketVal,
        tanggal: finalIsoDate,
        bulan: finalMonth
      });
    }
  }

  // Fallback to sheetJson if sheet2D is empty or yielded no rows
  if (results.length === 0 && sheetJson) {
    sheetJson.forEach((row, idx) => {
      const thn = selectedTahun;

      const progRaw = findRowValueByKeys(row, ['kodeprogram', 'kodeprog', 'program'], true);
      const kegRaw = findRowValueByKeys(row, ['kodekegiatan', 'kodekeg', 'kegiatan'], true);
      const subRaw = findRowValueByKeys(row, ['kodesubkegiatan', 'kodesub', 'subkegiatan', 'sub'], true);
      const belRaw = findRowValueByKeys(row, ['kodebelanja', 'koderekening', 'rekening', 'kode', 'belanja'], true);

      const { prog, keg, sub } = deriveCodesFromSub(subRaw || kegRaw || progRaw || activeSubCode);
      const finalProg = extractCode(progRaw) || prog;
      const finalKeg = extractCode(kegRaw) || keg;
      const finalSub = extractCode(subRaw) || sub || activeSubCode;
      const bel = extractCode(belRaw) || activeBelCode || '5.1.02.01.01.0024';

      const namaSub = findRowValueByKeys(row, ['namasubkegiatan', 'namasub', 'subkegiatan']) || activeSubName;
      const namaBel = findRowValueByKeys(row, ['namabelanja', 'uraianbelanja', 'namarekening', 'rekening']) || activeBelName;
      const sp2dVal = findRowValueByKeys(row, ['nosp2d', 'sp2d', 'nomorsp2d', 'nomorsp2dls', 'nobukti', 'nomorbukti']);
      const spmVal = findRowValueByKeys(row, ['nospm', 'spm', 'nomorspm']);
      const nilaiRaw = findRowValueByKeys(row, ['nilairealisasi', 'nilai', 'realisasi', 'jumlah', 'nilaisp2d', 'total', 'debet', 'kredit']);
      const nilaiVal = parseNumber(nilaiRaw);

      if (nilaiVal <= 0) return;

      const uraianVal = findRowValueByKeys(row, ['uraian', 'keterangan', 'uraianrealisasi', 'rincian', 'keperluan', 'deskripsi']);
      const rekananVal = findRowValueByKeys(row, ['penyedia', 'rekanan', 'penerima', 'namarekanan', 'pihakketiga', 'perusahaan']);
      const ketVal = findRowValueByKeys(row, ['keterangan', 'ket', 'catatan']);

      const bulanRaw = findRowValueByKeys(row, ['bulan', 'bln', 'periode', 'month', 'bulanke', 'bulanrealisasi']);
      let explicitMonth = parseMonthValue(bulanRaw);
      const tglRaw = findRowValueByKeys(row, ['tanggal', 'tgl', 'tanggalsp2d', 'tglsp2d', 'tgl_sp2d', 'tglspm']);

      const parsedDate = parseExcelDate(tglRaw || bulanRaw, thn);
      let finalIsoDate = parsedDate.isoDate;
      let finalMonth = parsedDate.month;

      if (parsedDate.isFallback) {
        const fallbackMonth =
          explicitMonth ||
          extractMonthFromText(uraianVal) ||
          extractMonthFromText(sp2dVal) ||
          1;
        finalMonth = fallbackMonth;
        finalIsoDate = `${thn}-${String(finalMonth).padStart(2, '0')}-15`;
      }

      results.push({
        rowNum: idx + 1,
        tahun: thn,
        kodeProgram: finalProg,
        kodeKegiatan: finalKeg,
        kodeSub: finalSub,
        namaSub,
        kodeBelanja: bel,
        namaBelanja: namaBel,
        noSP2D: sp2dVal || `SP2D-${thn}-${idx + 1}`,
        noSPM: spmVal || (sp2dVal ? sp2dVal.replace('SP2D', 'SPM') : `SPM-${thn}-${idx + 1}`),
        nilai: nilaiVal,
        uraian: uraianVal || 'Realisasi Keuangan',
        rekanan: rekananVal || 'PT Bank NTB Syariah',
        keterangan: ketVal,
        tanggal: finalIsoDate,
        bulan: finalMonth
      });
    });
  }

  return results;
};

