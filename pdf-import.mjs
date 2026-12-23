import { getDocument, GlobalWorkerOptions, OPS } from './vendor/pdf/pdf.min.mjs';

const pdfAssets = new URL('./vendor/pdf/', import.meta.url);
const ocrAssets = new URL('./vendor/ocr/', import.meta.url);
GlobalWorkerOptions.workerSrc = new URL('pdf.worker.min.mjs', pdfAssets).href;

const maxCanvasPixels = 5_000_000;
const wordHyphen = /[-‐‑\u00AD]/;
const closingPunctuation = /^[\s,.;:!?%)\]}»”’…]/;
const openingPunctuation = /[(\[{«„“‘]$/;
const ligatures = { 'ﬀ': 'ff', 'ﬁ': 'fi', 'ﬂ': 'fl', 'ﬃ': 'ffi', 'ﬄ': 'ffl', 'ﬅ': 'st', 'ﬆ': 'st' };

function isRotated(item) {
  const [a, b, c, d] = item.transform;
  return Math.abs(b) > Math.abs(a) || Math.abs(c) > Math.abs(d);
}

function sameTransform(a, b) {
  return a.transform.every((value, index) => Math.abs(value - b.transform[index]) < 0.01);
}

function isCollapsedChar(item) {
  return typeof item.str === 'string'
    && item.str.length === 1
    && !/\s/.test(item.str)
    && typeof item.width === 'number'
    && item.width < 0.01;
}

function isCollapsedSequenceStart(items, index) {
  if (!isCollapsedChar(items[index]) || !isCollapsedChar(items[index + 1])) return false;
  return sameTransform(items[index], items[index + 1]);
}

export function hasCollapsedRuns(items) {
  return items.some((_, index) => isCollapsedSequenceStart(items, index));
}

function splitJoinedWords(text) {
  return text.replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2');
}

function restoreSpaces(raw, hints) {
  const compact = raw.replace(/\s+/g, '');
  for (const hint of hints) {
    const value = hint.replace(/\s+/g, ' ').trim();
    if (value.replace(/\s+/g, '') === compact) return value;
  }
  return splitJoinedWords(raw);
}

function collapseBrokenRuns(items, hints) {
  const result = [];
  for (let index = 0; index < items.length; index += 1) {
    const first = items[index];
    if (!isCollapsedSequenceStart(items, index)) {
      result.push(first);
      continue;
    }
    let end = index + 1;
    while (
      end + 1 < items.length
      && isCollapsedChar(items[end + 1])
      && sameTransform(first, items[end + 1])
      && items[end + 1].fontName === first.fontName
    ) {
      end += 1;
    }
    const raw = items.slice(index, end + 1).map(item => item.str).join('');
    result.push({
      ...first,
      str: restoreSpaces(raw, hints),
      width: 0,
      hasEOL: items[end].hasEOL,
    });
    index = end;
  }
  return result;
}

function textGap(previous, item) {
  if (typeof previous.width !== 'number' || typeof item.width !== 'number') return null;
  const [a, b] = previous.transform;
  const length = Math.hypot(a, b);
  if (!length) return null;
  const ux = a / length;
  const uy = b / length;
  const endX = previous.transform[4] + ux * previous.width;
  const endY = previous.transform[5] + uy * previous.width;
  return (item.transform[4] - endX) * ux + (item.transform[5] - endY) * uy;
}

function needsSpace(line, item, previous, rotated) {
  const next = item.str;
  if (!line || !next) return false;
  if (/\s$/.test(line) || /^\s/.test(next)) return false;
  if (closingPunctuation.test(next) || openingPunctuation.test(line.slice(-1))) return false;
  if (wordHyphen.test(line.slice(-1))) return false;
  if (wordHyphen.test(next[0]) && /[\p{L}\p{N}]$/u.test(line)) return false;
  // Vertical/rotated text often arrives one letter per item; keep the word together.
  if (rotated && (next.length === 1 || previous?.str.length === 1)) return false;
  const gap = textGap(previous, item);
  if (gap === null) return true;
  const size = Math.hypot(previous.transform[0], previous.transform[1]) || 1;
  return gap > size * 0.15 || gap < -size;
}

export function normalizeExtractedText(text) {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[ﬀﬁﬂﬃﬄﬅﬆ]/g, char => ligatures[char])
    .replace(/[\u00A0\u202F\u2007\u2009]/g, ' ')
    .replace(/(\p{L})[ \t]*[-‐‑\u00AD][ \t]*\n[ \t]*(\p{L})/gu, '$1$2')
    .replace(/\u00AD/g, '')
    .replace(/[ \t]+([,.;:!?%)\]}»”’…])/g, '$1')
    .replace(/([(\[{«„“‘])[ \t]+/g, '$1')
    .split('\n')
    .map(line => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .normalize('NFC');
}

export function extractText(items, hints = []) {
  const lines = [];
  let line = '';
  let previous;
  let previousRotated = false;

  const flush = () => {
    if (line.trim()) lines.push(line.trim());
    line = '';
  };

  for (const item of collapseBrokenRuns(items, hints)) {
    if (typeof item.str !== 'string') continue;
    if (!item.str) {
      if (item.hasEOL) flush();
      continue;
    }
    const rotated = isRotated(item);
    const coordinate = rotated ? item.transform[4] : item.transform[5];
    const previousCoordinate = previous
      ? (previousRotated ? previous.transform[4] : previous.transform[5])
      : coordinate;

    if (previous && (rotated !== previousRotated || Math.abs(coordinate - previousCoordinate) > 2)) {
      flush();
    }
    if (line && needsSpace(line, item, previous, rotated)) line += ' ';
    line += item.str;
    if (!rotated && item.hasEOL) flush();
    previous = item;
    previousRotated = rotated;
  }
  flush();
  return normalizeExtractedText(lines.join('\n'));
}

async function showTextHints(page) {
  const operations = await page.getOperatorList();
  const hints = [];
  for (let index = 0; index < operations.fnArray.length; index += 1) {
    if (operations.fnArray[index] !== OPS.showText) continue;
    const glyphs = operations.argsArray[index]?.[0];
    if (!Array.isArray(glyphs)) continue;
    hints.push(glyphs.map(glyph => glyph?.unicode ?? '').join(''));
  }
  return hints;
}

function hasUsefulText(text) {
  const readable = text.match(/[\p{L}\p{N}]/gu)?.length ?? 0;
  const broken = text.match(/[\uFFFD\p{Co}]/gu)?.length ?? 0;
  return readable >= 16 && broken < readable / 4;
}

function loadOcr() {
  return new Promise((resolve, reject) => {
    if (globalThis.Tesseract) {
      resolve(globalThis.Tesseract);
      return;
    }
    const script = document.createElement('script');
    script.src = new URL('tesseract.min.js', ocrAssets).href;
    script.onload = () => resolve(globalThis.Tesseract);
    script.onerror = () => {
      script.remove();
      reject(new Error('Не удалось загрузить распознавание текста.'));
    };
    document.head.append(script);
  });
}

async function recognizePage(page, worker) {
  const original = page.getViewport({ scale: 1 });
  const scale = Math.min(3, Math.sqrt(maxCanvasPixels / (original.width * original.height)));
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(viewport.width));
  canvas.height = Math.max(1, Math.ceil(viewport.height));

  try {
    await page.render({ canvas, viewport, background: '#ffffff' }).promise;
    const { data } = await worker.recognize(canvas);
    return data.text.trim();
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export async function readPdf(file, { forceOcr = false, onProgress = () => {} } = {}) {
  if (file.size > 50 * 1024 * 1024) {
    throw new Error('Для обработки в браузере выберите PDF размером до 50 МБ.');
  }

  const task = getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    isEvalSupported: false,
    standardFontDataUrl: new URL('standard_fonts/', pdfAssets).href,
    wasmUrl: new URL('wasm/', pdfAssets).href,
  });
  const sections = [];
  const unreadable = [];
  let ocrPages = 0;
  let worker;
  let ocrUnavailable = false;

  try {
    const pdf = await task.promise;
    for (let number = 1; number <= pdf.numPages; number += 1) {
      const location = `Страница ${number} из ${pdf.numPages}`;
      onProgress(`${location}. Извлекаю текст.`);
      let page;
      let text = '';
      try {
        page = await pdf.getPage(number);
        if (!forceOcr) {
          const items = (await page.getTextContent()).items;
          let hints = [];
          if (hasCollapsedRuns(items)) {
            try {
              hints = await showTextHints(page);
            } catch {
              // Fall back to the conservative case-based word split.
            }
          }
          text = extractText(items, hints);
        }
      } catch {
        // Rendering can still succeed when a page's text layer is damaged.
      }

      if (page && (forceOcr || !hasUsefulText(text)) && !ocrUnavailable) {
        onProgress(`${location}. Распознаю изображение.`);
        try {
          if (!worker) {
            const tesseract = await loadOcr();
            worker = await tesseract.createWorker('rus+eng', 1, {
              workerPath: new URL('worker.min.js', ocrAssets).href,
              corePath: new URL('core/', ocrAssets).href,
              langPath: new URL('lang', ocrAssets).href,
              workerBlobURL: false,
            });
          }
          const recognized = await recognizePage(page, worker);
          if (recognized) {
            text = normalizeExtractedText(recognized);
            ocrPages += 1;
          }
        } catch {
          if (!worker) ocrUnavailable = true;
        }
      }

      if (!text.trim()) unreadable.push(number);
      sections.push(`[Страница PDF ${number}]\n${text || '[Текст страницы недоступен]'}`);
      page?.cleanup();
    }
    if (unreadable.length === pdf.numPages) {
      throw new Error(ocrUnavailable
        ? 'Не удалось запустить распознавание. Повторите попытку или выберите PDF с текстовым слоем.'
        : 'Не удалось прочитать текст PDF. Проверьте качество скана или вставьте текст вручную.');
    }
    return { text: sections.join('\n\n'), pages: pdf.numPages, ocrPages, unreadable };
  } catch (error) {
    if (error.name === 'PasswordException') {
      throw new Error('PDF защищён паролем. Откройте копию без пароля или вставьте текст вручную.');
    }
    if (error.name === 'InvalidPDFException') {
      throw new Error('Файл повреждён или не является PDF. Выберите другой файл.');
    }
    throw error;
  } finally {
    await Promise.allSettled([task.destroy(), worker?.terminate()]);
  }
}
