import { getDocument, GlobalWorkerOptions } from './vendor/pdf/pdf.min.mjs';

const pdfAssets = new URL('./vendor/pdf/', import.meta.url);
const ocrAssets = new URL('./vendor/ocr/', import.meta.url);
GlobalWorkerOptions.workerSrc = new URL('pdf.worker.min.mjs', pdfAssets).href;

const maxCanvasPixels = 5_000_000;

function extractText(items) {
  const lines = [];
  let line = '';
  let previous;

  for (const item of items) {
    if (typeof item.str !== 'string') continue;
    if (previous && Math.abs(item.transform[5] - previous.transform[5]) > 2 && line.trim()) {
      lines.push(line.trim());
      line = '';
    }
    if (line && item.str && !/\s$/.test(line) && !/^\s|^[,.;:!?%)\]]/.test(item.str)) {
      line += ' ';
    }
    line += item.str;
    if (item.hasEOL && line.trim()) {
      lines.push(line.trim());
      line = '';
    }
    previous = item;
  }
  if (line.trim()) lines.push(line.trim());
  return lines.join('\n');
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
        if (!forceOcr) text = extractText((await page.getTextContent()).items);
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
            text = recognized;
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
