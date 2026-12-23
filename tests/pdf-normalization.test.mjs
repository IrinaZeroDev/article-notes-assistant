import test from 'node:test';
import assert from 'node:assert/strict';
import { extractText, normalizeExtractedText } from '../pdf-import.mjs';

const horizontal = (str, x, y, extra = {}) => ({
  str,
  transform: [1, 0, 0, 1, x, y],
  ...extra,
});

test('normalizeExtractedText склеивает переносы слов', () => {
  assert.equal(normalizeExtractedText('корпо -\nративных'), 'корпоративных');
  assert.equal(normalizeExtractedText('корпо-\nративных'), 'корпоративных');
  assert.equal(normalizeExtractedText('informa-\ntion'), 'information');
  assert.equal(normalizeExtractedText('корпо\u00AD\nративных'), 'корпоративных');
  assert.equal(normalizeExtractedText('корпо\u00ADративных'), 'корпоративных');
});

test('normalizeExtractedText не склеивает обычные строки', () => {
  assert.equal(normalizeExtractedText('слово\nдругое'), 'слово\nдругое');
});

test('normalizeExtractedText нормализует пробелы, лигатуры и пунктуацию', () => {
  assert.equal(normalizeExtractedText('ﬁle\u00A0 name ,  test'), 'file name, test');
  assert.equal(normalizeExtractedText('слово\u200B\n\n\n\nдругое'), 'слово\n\nдругое');
  assert.equal(normalizeExtractedText('( пример )'), '(пример)');
});

test('extractText не добавляет пробелы вокруг дефиса, разбитого на части', () => {
  const text = extractText([
    horizontal('корпо', 10, 100),
    horizontal('-', 42, 100),
    horizontal('ративных', 48, 100, { hasEOL: true }),
  ]);
  assert.equal(text, 'корпо-ративных');
});

test('extractText переносит слово с дефисом на новую строку и склеивает его', () => {
  const text = extractText([
    horizontal('корпо', 10, 100),
    horizontal('-', 42, 100, { hasEOL: true }),
    horizontal('ративных', 10, 82, { hasEOL: true }),
  ]);
  assert.equal(text, 'корпоративных');
});

test('extractText собирает повёрнутый текст в строку, а не по буквам', () => {
  const items = [horizontal('Header', 50, 700, { hasEOL: true })];
  [...'Information'].forEach((char, index) => {
    items.push({
      str: char,
      transform: [0, 1, -1, 0, 40, 690 - index * 10],
    });
  });
  assert.equal(extractText(items), 'Header\nInformation');
});

test('extractText склеивает рассыпанный заголовок и восстанавливает пробелы из подсказок', () => {
  const title = 'Information Security and Data Protection';
  const items = [horizontal('Header', 50, 820, { hasEOL: true, width: 30 })];
  [...title.replace(/ /g, '')].forEach((char, index, chars) => {
    items.push({
      str: char,
      transform: [10, 0, 0, 10, 42.52, 796.3],
      width: 0,
      fontName: 'g_d0_f1',
      hasEOL: index < chars.length - 1,
    });
  });
  items.push({ str: '', transform: [10, 0, 0, 10, 42.52, 796.3], width: 0, hasEOL: true });
  items.push(horizontal('Next line', 50, 760, { hasEOL: true, width: 45 }));

  assert.equal(extractText(items, ['', title, 'Next line']), `Header\n${title}\nNext line`);
});

test('extractText без подсказок разделяет слова в рассыпанном заголовке по регистру', () => {
  const items = [...'InformationSecurityDataProtection'].map((char, index, chars) => ({
    str: char,
    transform: [10, 0, 0, 10, 42.52, 796.3],
    width: 0,
    fontName: 'g_d0_f1',
    hasEOL: index < chars.length - 1,
  }));
  items.push({ str: '', transform: [10, 0, 0, 10, 42.52, 796.3], width: 0, hasEOL: true });

  assert.equal(extractText(items), 'Information Security Data Protection');
});

test('extractText не добавляет пробел внутри слова, разбитого на части', () => {
  const text = extractText([
    { ...horizontal('к', 42.52, 768.71, { width: 8.34 }) },
    { ...horizontal('лючевые', 50.51, 768.71, { width: 44.62, hasEOL: true }) },
  ]);
  assert.equal(text, 'ключевые');
});

test('extractText добавляет пробел при заметном разрыве между словами', () => {
  const text = extractText([
    horizontal('слово', 10, 100, { width: 30 }),
    horizontal('другое', 45, 100, { width: 30, hasEOL: true }),
  ]);
  assert.equal(text, 'слово другое');
});
