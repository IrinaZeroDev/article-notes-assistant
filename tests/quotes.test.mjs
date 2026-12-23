import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../quotes-v2.js', import.meta.url), 'utf8');
const context = vm.createContext({ Intl });
vm.runInContext(source, context, { filename: 'quotes-v2.js' });

const collect = (text, detail = 'Расширенный') => context.collectQuotes(text, detail)
  .map(([, content]) => content)
  .join('\n\n');

test('collectQuotes пропускает шапку статьи до «Аннотация»', () => {
  const article = `[Страница PDF 1]
5 Intellectual Technologies on Transport. 2026. No. 2
Методы анализа корпоративных документов
Иванов Иван Иванович
— студент бакалавриата 4-го курса направления 09.03.01
Научные интересы: информационные системы. E-mail: ivanov@example.ru
Аннотация
В статье исследуется применение LLM для анализа корпоративной документации. Цель исследования — оценить точность методов.
Материалы и методы
Использовали выборку из 120 документов и набор данных для обучения.
Результаты
Точность метода составила 0,87.`;

  const result = collect(article);
  assert.match(result, /В статье исследуется/);
  assert.match(result, /Использовали выборку/);
  assert.doesNotMatch(result, /Иванов|Научные интересы|E-mail|09\.03\.01/);
});

test('collectQuotes поддерживает Abstract и inline-аннотацию', () => {
  const article = `Title
Author Name
Abstract: This paper studies a classification method for short texts.
Materials and Methods
We used a dataset of 100 texts.`;

  const result = collect(article);
  assert.match(result, /This paper studies/);
  assert.match(result, /We used a dataset/);
  assert.doesNotMatch(result, /Author Name/);
});

test('collectQuotes отсекает шапку и без «Аннотации», начиная с «Введения»', () => {
  const article = `Название статьи
Иванов Иван
Введение
В статье исследуется новый метод анализа данных.
Материалы и методы
Использовали выборку из 100 наблюдений.`;

  const result = collect(article);
  assert.match(result, /В статье исследуется/);
  assert.match(result, /Использовали выборку/);
  assert.doesNotMatch(result, /Иванов/);
});

test('collectQuotes не теряет текст без заголовков разделов', () => {
  const article = 'В статье исследуется влияние нагрузки на точность модели. Использовали выборку из 100 наблюдений. Результаты показали рост точности.';
  const result = collect(article);
  assert.ok(result.length > 0);
  assert.match(result, /влияние нагрузки/);
});

test('collectQuotes не берёт в цитаты сведения об авторах после аннотации', () => {
  const article = `Аннотация
В статье исследуется метод классификации текстов.
Материалы и методы
Использовали выборку из 100 текстов.

Иванов Иван — студент бакалавриата. E-mail: ivanov@example.ru
Петров Пётр — доцент кафедры информатики. Научные интересы: машинное обучение.`;

  const result = collect(article);
  assert.match(result, /Использовали выборку/);
  assert.doesNotMatch(result, /Иванов|Петров|E-mail|Научные интересы/);
});

test('collectQuotes убирает повторяющиеся колонтитулы страниц', () => {
  const article = `[Страница PDF 1]
6 Интеллектуальные технологии на транспорте. 2026. № 2
Информационная безопасность и защита данных
В статье исследуется применение RAG-архитектуры для проверки корпоративных документов. Цель исследования — оценить точность извлечения обязательных полей.
[Страница PDF 2]
7 Интеллектуальные технологии на транспорте. 2026. № 2
Информационная безопасность и защита данных
Использовали выборку из 120 документов и набор данных для обучения модели. Результаты показали точность 0,87.`;

  const result = collect(article);
  assert.match(result, /применение RAG-архитектуры/);
  assert.match(result, /Использовали выборку/);
  assert.doesNotMatch(result, /Интеллектуальные технологии на транспорте|Информационная безопасность и защита данных/);
});

test('collectQuotes не включает годы, выпуски, страницы и УДК в цитаты', () => {
  const article = `[Страница PDF 1]
Аннотация
В статье исследуется применение LLM для анализа корпоративных документов. Цель исследования — оценить точность извлечения полей.
2026; 5(2)
2064
— 12 —
УДК 004.8
Введение
2026; 5(2)
2064
12
В работе рассматривается задача проверки документов.
Материалы и методы
Использовали выборку из 120 документов. Результаты показали точность 0,87.`;

  const result = collect(article);
  assert.match(result, /В статье исследуется/);
  assert.match(result, /В работе рассматривается/);
  assert.match(result, /Использовали выборку/);
  assert.doesNotMatch(result, /2026; 5\(2\)|2064|УДК|— 12 —/);
});

test('collectQuotes отдаёт приоритет явному разделу, а не случайному слову', () => {
  const article = `Аннотация
В статье исследуется метод классификации.
Материалы и методы
Для оценки результатов использовали выборку из 120 документов. Обучение проводили на 840 текстах.
Результаты
Точность метода составила 0,87, что выше базовой линии.`;

  const groups = Object.fromEntries(context.collectQuotes(article, 'Расширенный'));
  assert.match(groups['Методы и данные'], /Для оценки результатов/);
  assert.doesNotMatch(groups['Результаты и выводы'], /Для оценки результатов/);
  assert.match(groups['Результаты и выводы'], /Точность метода составила/);
});

test('collectQuotes не относит цель статьи к методам из-за слова «данных»', () => {
  const article = `Аннотация
В статье исследуется применение LLM для анализа корпоративных данных. Цель исследования — оценить точность извлечения полей.
Материалы и методы
Использовали набор данных из 120 документов.`;

  const groups = Object.fromEntries(context.collectQuotes(article, 'Расширенный'));
  assert.match(groups['Цель и контекст'], /В статье исследуется/);
  assert.doesNotMatch(groups['Методы и данные'], /В статье исследуется/);
});

test('collectQuotes относит дальнейшую работу к ограничениям, а не к методам', () => {
  const article = `Аннотация
В статье предложена концептуальная модель.
Обсуждение
Авторы предлагают модель как проектный шаблон для прототипа. Дальнейшая работа — разработка прототипа и оценка понятности объяснений.`;

  const groups = Object.fromEntries(context.collectQuotes(article, 'Расширенный'));
  assert.match(groups['Результаты и выводы'], /Авторы предлагают/);
  assert.match(groups['Ограничения'], /Дальнейшая работа/);
  assert.doesNotMatch(groups['Методы и данные'] ?? '', /Авторы предлагают|Дальнейшая работа/);
});

test('collectQuotes отфильтровывает строку автора без тире', () => {
  const article = `Аннотация
В статье исследуется метод классификации текстов.
Материалы и методы
Использовали выборку из 100 текстов.
Иванов Иван, студент магистратуры кафедры информатики`;

  const result = collect(article);
  assert.match(result, /Использовали выборку/);
  assert.doesNotMatch(result, /Иванов/);
});

test('collectQuotes пропускает раздел ключевых слов', () => {
  const article = `Аннотация
В статье исследуется метод классификации.
Ключевые слова
результаты, методы, выборка, точность
Материалы и методы
Использовали выборку из 100 текстов.`;

  const result = collect(article);
  assert.match(result, /Использовали выборку/);
  assert.doesNotMatch(result, /результаты, методы, выборка/);
});

test('collectQuotes не дублирует одинаковое предложение из аннотации и текста', () => {
  const sentence = 'В статье исследуется применение LLM для анализа корпоративных документов.';
  const article = `Аннотация
${sentence}
Введение
${sentence}
Материалы и методы
Использовали выборку из 100 документов.`;

  const result = collect(article);
  assert.equal(result.split(sentence).length - 1, 1);
});

test('parseExtractionRuleHints читает CSV и не добавляет неоднозначные основы', () => {
  const csv = fs.readFileSync(new URL('../extraction_rules.csv', import.meta.url), 'utf8');
  const hints = context.parseExtractionRuleHints(csv);
  assert.equal(hints.length, 4);
  assert.ok(hints[0].includes('проблем'));
  assert.ok(hints[1].includes('выборк'));
  assert.ok(hints[3].includes('ограничени'));
  assert.ok(!hints[1].includes('данн'));
  assert.ok(!hints[0].includes('цел'));
  const result = context.collectQuotes('Материалы и методы\nИспользовали выборку из 100 текстов.', 'Стандартный', hints);
  assert.match(result.map(([, content]) => content).join('\n'), /Использовали выборку/);
});
