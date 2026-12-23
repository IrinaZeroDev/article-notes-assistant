const quoteSections = [
  ['Цель и контекст', /^(?:аннотация|abstract|введение|цель(?:\s+и\s+задачи)?(?:\s+исследования)?|цели?\s+исследования|задачи?\s+исследования|постановка\s+(?:задачи|проблемы)|проблема(?:\s+и\s+актуальность)?|актуальность(?:\s+исследования)?|объект\s+и\s+предмет(?:\s+исследования)?|научная\s+новизна|introduction|background|objectives?|aims?)$/i],
  ['Методы и данные', /^(?:материалы\s+и\s+методы|методы?(?:\s+(?:и\s+материалы|исследования|обзора|анализа|сбора(?:\s+данных)?|обработки(?:\s+данных)?))?|методология(?:\s+(?:исследования|и\s+методы))?|методика(?:\s+исследования)?|данные(?:\s+и\s+материалы)?|участники|выборка|дизайн\s+исследования|материалы|экспериментальная\s+часть|materials\s+and\s+methods|methods?(?:\s+and\s+materials)?|methodology|data|participants|study\s+design|experiment)$/i],
  ['Результаты и выводы', /^(?:результаты?(?:\s+(?:исследования|и\s+их\s+обсуждение|и\s+обсуждение))?|обсуждение(?:\s+(?:результатов|и\s+результаты))?|выводы?(?:\s+(?:и\s+заключение|по\s+результатам(?:\s+исследования)?))?|заключение|results?(?:\s+and\s+discussion)?|discussion|findings|conclusions?)$/i],
  ['Ограничения', /^(?:ограничения?(?:\s+(?:исследования|подхода|метода|выборки))?(?:\s+и\s+перспективы)?|перспективы(?:\s+(?:исследования|дальнейших\s+исследований))?|limitations?(?:\s+of\s+the\s+study)?|study\s+limitations|future\s+work)$/i],
];

const quoteSignals = [
  {
    strong: /(?:цель(?:ю)?\s+(?:(?:данной|настоящей|данного|настоящего|этой|этого)\s+)?(?:исследован|работ|стать|обзор|статьи|проект|является)|цель\s*[—–:-]|задач[аи]\s*(?:исследован|работ|—|–|-|:)|гипотез|aim of|purpose of|objective|hypothes|(?:в\s+(?:данной\s+|настоящей\s+|этой\s+)?(?:статье|работе|обзоре)|работа|статья)\s+(?:исследу|рассматрива|предлага|описыва|анализир|посвящена|направлена)|исследуется|рассматривается|посвящена|направлен[аоы]?\s+на|проблема\s+(?:исследован|заключается)|актуальность|научная\s+новизна)/iu,
    weak: /(?:проблем|противореч|недостат|ограниченност|однако|требует|не позволяет|затруднен|вопрос|контекст|подход|не\s+изучен|не\s+исследован|пробел)/iu,
    boost: /(?:цель|задач|гипотез|aim|objective|purpose|hypothes)/iu,
  },
  {
    strong: /(?:выборк|корпус|датасет|набор\s+данных|данн(?:ые|ых|ым|ыми)(?![\p{L}])|испытуем|участник|сгенерирован|собран[аыо]?|стратифицирован|разбиени[ея]|обучающ|тестов\S*\s+(?:выборк|набор|корпус)|обуча(?:ли|лась|ющий)|тестировани|анкет|опрос|интервью|эксперимент|методик|методолог|процедур|измерял|оценивал|использова(?:ли|н[аы]?|лся)|применя(?:ли|лся)|реализован|архитектур|алгоритм|классификатор|dataset|participants|we used|we trained|sample size|methodolog|experiment)/iu,
    weak: /(?:метод|подход|инструмент|условия|метрик|критери(?:й|и|ев|ям|ями)\s+(?:оценк|включен|исключен|отбор|сравнен)|переменн|шкал|замер|тест|обучени|валидац|анализ|обработк|модел|прототип)/iu,
    boost: /(?:выборк|корпус|датасет|набор данных|испытуем|участник|сгенерирован|стратифицирован|разбиени|опрос|интервью|эксперимент|методик|реализован|dataset|participants|we used)/iu,
  },
  {
    strong: /(?:результат(?:ы|ов|ам|ами|ах)?(?![\p{L}])|показал[аио]?|показан[аоы]?|выявил[аио]?|выявлен[аоы]?|установлен[аоы]?|составил[аио]?|достиг(?:ла|ли|нут[аоы]?)?|продемонстрировал[аио]?|продемонстрирован[аоы]?|подтверд(?:ил|ила|ило|или|илась|ился|ена|ен[оаы]?)?|поддержан[аоы]?|опроверг|снизил[аио]?|увеличил[аио]?|сократил[аио]?|улучшил[аио]?|ухудшил[аио]?|дал[аио]?\s+(?:наибольш|наименьш|лучш|худш)|наибольш|наименьш|(?:выше|ниже|лучше|хуже)(?![\p{L}])|ошибк[иа]?(?![\p{L}]).{0,60}(?:концентр|связан|возник|состав)|(?:точность|полнота|macro.?f1|f1|accuracy|precision|recall|задержк[а-яё]*|время отклика)(?![\p{L}]).{0,40}(?:составил|достиг|равн|показал|снизил|вырос|увелич|уменьш)|findings|results?|showed|achieved|outperform|improved)/iu,
    weak: /(?:вывод|заключени|следовательн|таким образом|это позволяет|это показывает|свидетельств|сравнени|различи|преимуществ|эффективн|производительност|задержк|время отклика|macro.?f1|f1|точность|полнота|accuracy)/iu,
    boost: /(?:показал|выявил|установлен|составил|достиг|продемонстрировал|подтверд|поддержан|снизил|увеличил|сократил|наибольш|наименьш|(?:выше|ниже|лучше|хуже)(?![\p{L}])|showed|achieved|outperform)/iu,
  },
  {
    strong: /(?:ограничени[еяям]\s+(?:исследован|эксперимент|метод|подход|выборк)|(?:выборк|исследован|эксперимент|оценк)\S*\s+(?:был[аио]?\s+)?ограничен|ограниченная выборка|малая выборка|(?:доверительн\S+ интервал|внешн\S+ валидаци|независим\S+ тест|контрольн\S+ групп).{0,55}(?:нет|отсутств|не\s+(?:привед|рассчит|провод|оцени))|(?:отсутствует|не проводилась)\s+(?:внешняя|независимая)\s+(?:валидация|проверка)|нельзя\s+(?:обобщ|перенос)|обобщаемость.{0,30}ограничен|study (?:is limited|limitations)|limited (?:sample|generalizability)|(?:no|lack of) (?:external validation|confidence intervals|control group)|cannot be generalized|дальнейш(?:ая|ие|их|ее|ую|ей)\s+(?:работ|исследован|изучен)|будущ(?:ая|ие|их|ее|ую|ей)\s+(?:работ|исследован|изучен)|перспектив(?:ы|а|ных)?\s+(?:дальнейш|исследован|работ)|следующ(?:ий|им|его|ая)\s+(?:шаг|этап|исследован)|в\s+дальнейшем|future\s+(?:work|research|studies))/i,
    weak: /(?:недостат|пробел|перспектив|дальнейш|будущ|ограничен|не\s+рассмотрен|не\s+учитыва|за\s+рамками|планиру|предстоит)/i,
    boost: /(?:ограничен|limitation|дальнейш|будущ|future\s+work|следующ\S*\s+шаг)/i,
  },
];

const futureWork = /(?:дальнейш(?:ая|ие|их|ее|ую|ей)\s+(?:работ|исследован|изучен)|будущ(?:ая|ие|их|ее|ую|ей)\s+(?:работ|исследован|изучен)|перспектив(?:ы|а|ных)?\s+(?:дальнейш|исследован|работ)|следующ(?:ий|им|его|ая)\s+(?:шаг|этап|исследован)|в\s+дальнейшем|future\s+(?:work|research|studies))/i;

const quoteList = /^\s*(?:[•●◦▪‣∙·]\s*|[-–—]\s+|(?:\d+|[a-zа-яё]|[ivxlcdm]+)[.)]\s+|\((?:\d+|[a-zа-яё])\)\s+)/i;
const quotePage = /^\[Страница PDF (\d+)\]$/;
const quoteMetadata = /^(?:(?:УДК|UDC|ББК|DOI|ISSN|ISBN)(?![\p{L}])|(?:УДК|ББК)(?:\s|:)|https?:\/\/|www\.|[\w.+-]+@[\w.-]+\.[a-z]{2,}\s*$|~\s*\d+\s*~$|[—–-]\s*\d+\s*[—–-]$|(?:ключевые слова|keywords)\s*[:.]|(?:e-?mail|научные интересы|orcid|scopus|researcherid|spin-код|author id|конфликт интересов|финансирование|вклад авторов|для цитирования|как цитировать|научный руководитель|авторы?|соавторы?|copyright|лицензия|creative commons)\s*[:.]|(?:сведения об авторах|информация об авторах|об авторах|author information|about the authors)\s*[:.]?|синтетический учебный материал|(?:actual problems of science|international scientific and|practical conference)(?![\p{L}]))/iu;
const quoteNoise = /^(?:(?:©|\(c\)\s*\d{4})|(?:\d{4}\s*[;.,]\s*\d+(?:\s*\(\d+\))?)|(?:\d+(?:\.\d+)+\s*[—–-]\s+)|(?:\d+\s*[—–-]\s*\d+)|(?:т\.|vol\.?)\s*\d+\s*[,.;]|(?:№|no\.?)\s*\d+(?:\s*\(\d+\))?\s*$|(?:(?:рис\.?|рисунок|fig\.?|figure|табл\.?|таблица|table|listing|листинг)\s*\d+(?:\.\d+)*\s*[.:]\s*)|(?:(?:получен[ао]?|поступил[ао]?|принят[ао]?|received|accepted|published)(?![\p{L}]).{0,80}\d{4})|(?:e-?issn|edn|jel)(?![\p{L}])|(?:\d{1,5})$)/iu;
const quoteCode = /^(?:(?:public|private|protected|static|final|abstract|synchronized|return|const|let|var|function|def|class|import|package|using|include|if|else|for|while|switch|case|break|continue|try|catch|finally|throw|new|await|async)\b|[{}();]+$|\/\/|\/\*|\*\/|#include\b|@\w+)/;
const quoteTableSeparator = /^\s*\|?\s*:?-{2,}/;
const referencesTitle = /^(?:литература|список\s+(?:литературы|использованной\s+литературы|использованных\s+источников|источников)|библиографи(?:я|ческий\s+список)|references|bibliography|works\s+cited|благодарности|acknowledg(?:e)?ments?|конфликт\s+интересов|финансирование|ключевые\s+слова|keywords|сведения\s+об\s+авторах|информация\s+об\s+авторах|об\s+авторах|author\s+information|about\s+the\s+authors)\s*[:.]?$/i;
const frontMatterClue = /(?:@|https?:\/\/|www\.|(?:УДК|ББК|UDC|DOI|ISSN|ISBN|ORCID|Scopus|ResearcherID|SPIN|РИНЦ)(?![\p{L}])|(?:ключевые слова|keywords)\s*[:.]|(?:университет|институт|академия|кафедр|факультет|департамент|university|institute|department|faculty)|(?:студент|магистрант|аспирант|кандидат|доктор|доцент|профессор|преподаватель|научный сотрудник)|(?:научные интересы|author contributions|конфликт интересов|финансирование))/iu;
const quoteInlineMetadata = /[\w.+-]+@[\w.-]+\.[a-z]{2,}|научные\s+интересы|(?:orcid|scopus|researcherid|spin-код)\s*[:.]?\s*[\w-]{4,}/i;
const authorRole = /^(?:(?:[А-ЯЁA-Z][\p{L}’'.-]+(?:\s+[А-ЯЁA-Z][\p{L}’'.-]*){0,3}(?:\s+[А-ЯЁA-Z]\.(?:\s*[А-ЯЁA-Z]\.)?)?)\s*[—–,-]\s*|[—–-]\s*)(?:(?:старший|ведущий|младший|главный)\s+)?(?:студент|магистрант|аспирант|соискатель|кандидат|доктор|доцент|профессор|преподаватель|научный\s+сотрудник|ассистент|инженер|специалист|lecturer|researcher|professor|ph\.?\s?d\.?|student)(?![\p{L}])/iu;
const quoteGarbage = /^(?:(?:©|\(c\)\s*\d{4})|(?:e-?issn|issn|isbn|doi|удк|ббк|udc|edn|jel)(?![\p{L}])|https?:\/\/|www\.|[\w.+-]+@|(?:рис\.?|рисунок|fig\.?|figure|табл\.?|таблица|table|listing|листинг)\s*\d+(?:\.\d+)*\s*[.:]|(?:получен[ао]?|поступил[ао]?|принят[ао]?|received|accepted|published)(?![\p{L}])|(?:для цитирования|как цитировать)(?![\p{L}])|(?:ключевые слова|keywords)\s*[:.]|\d{4}\s*[;.,]\s*\d|^(?:т\.|vol\.?)\s*\d+\s*[,.;]|^(?:№|no\.?)\s*\d+)/iu;
const quoteSentences = new Intl.Segmenter('ru', { granularity: 'sentence' });
const ruleCategoryById = {
  R07: 0, R08: 0, R09: 0, R10: 0, R11: 0,
  R12: 1, R13: 1, R14: 1, R15: 1, R16: 1, R17: 1, R18: 1, R19: 1, R20: 1, R23: 1,
  R21: 2, R22: 2, R25: 2, R26: 2, R27: 2, R29: 2, R30: 2,
  R24: 3, R28: 3,
};
// Stems that are too common in ordinary academic prose ("в данной работе", "базовый метод", "исходный код").
const ambiguousRuleStems = new Set(['данн', 'базов', 'исход', 'цел']);
const hintPatterns = new Map();

function stemRuleWord(word) {
  const value = word.toLowerCase().replace(/ё/g, 'е').replace(/(?:иями|ями|ами|иях|ях|иям|ям|ого|его|ому|ему|ыми|ими|ией|ой|ей|ая|яя|ое|ее|ые|ие|ых|их|ую|юю|ый|ий|ов|ев|ам|ах|ом|ем|а|я|ы|и|у|ю|е|о|ь|й)$/u, '');
  return value.length >= 3 ? value : word.toLowerCase();
}

function parseExtractionRuleHints(csvText) {
  const hints = [[], [], [], []];
  if (typeof csvText !== 'string') return hints;
  const lines = csvText.replace(/^\uFEFF/, '').split(/\r?\n/).filter(line => line.trim());
  const header = (lines.shift() || '').split(';').map(value => value.trim());
  const idIndex = header.indexOf('rule_id');
  const elementIndex = header.indexOf('element');
  if (idIndex < 0 || elementIndex < 0) return hints;
  const seen = new Set();
  for (const line of lines) {
    const cells = line.split(';');
    const category = ruleCategoryById[cells[idIndex]?.trim()];
    if (category === undefined) continue;
    const element = (cells[elementIndex] || '').toLowerCase().replace(/ё/g, 'е');
    for (const word of element.match(/[\p{L}]{3,}/gu) || []) {
      const term = stemRuleWord(word);
      if (term.length < 3 || ambiguousRuleStems.has(term)) continue;
      const key = `${category}:${term}`;
      if (seen.has(key)) continue;
      seen.add(key);
      hints[category].push(term);
    }
  }
  return hints;
}

function quoteHeading(value) {
  const clean = value.replace(/^(?:#{1,6}\s+|§\s*\d+(?:\.\d+)*\.?\s+|\d+(?:\.\d+)*\.?\s+|(?:глава|раздел|часть)\s+\d+(?:\.\d+)*\.?\s+|[ivxlcdm]+\.\s+)/i, '').trim();
  const inlineAnnotation = clean.match(/^(аннотация|abstract)\s*[.:—–-]\s*(.+)$/i);
  if (inlineAnnotation) return { section: 0, inline: inlineAnnotation[2], abstract: true };
  const division = clean.match(/^([^:]+):\s*(.*)$/);
  const title = (division?.[1] ?? clean).replace(/\.$/, '').trim();
  const section = quoteSections.findIndex(([, rule]) => rule.test(title));
  if (section >= 0) return { section, inline: division?.[2] ?? '', abstract: /^(аннотация|abstract)$/i.test(title) };
  if (referencesTitle.test(title) || referencesTitle.test(clean)) return { section: -1, inline: '', references: true };
  if (/^(?:#{1,6}\s+|§\s*\d)/.test(value)) return { section: -1, inline: division?.[2] ?? '' };
  return null;
}

function looksLikeFrontMatter(lines) {
  const content = lines.map(line => line.trim()).filter(value => value
    && !quotePage.test(value)
    && !quoteMetadata.test(value)
    && !quoteInlineMetadata.test(value)
    && !quoteNoise.test(value)
    && !authorRole.test(value));
  if (!content.length) return true;
  if (content.some(line => frontMatterClue.test(line))) return true;
  return content.length <= 20 && content.every(line => line.length <= 120);
}

function findQuoteStart(lines) {
  const abstract = lines.findIndex(line => {
    const value = line.trim();
    return value && !quotePage.test(value) && quoteHeading(value)?.abstract;
  });
  if (abstract >= 0) return abstract;

  const firstHeading = lines.findIndex(line => {
    const value = line.trim();
    return value && !quotePage.test(value) && (quoteHeading(value)?.section ?? -1) >= 0;
  });
  if (firstHeading > 0 && looksLikeFrontMatter(lines.slice(0, firstHeading))) return firstHeading;
  return 0;
}

function isAuthorBlock(block) {
  const lines = block.lines.map(line => line.text.trim()).filter(Boolean);
  if (!lines.length) return false;
  const roles = lines.filter(line => authorRole.test(line)).length;
  return roles >= 2 && roles >= lines.length / 2;
}

function isCodeLine(value) {
  if (quoteCode.test(value)) return true;
  const compact = value.replace(/\s+/g, '');
  const symbols = compact.match(/[{}();=<>\[\]]/g)?.length ?? 0;
  return compact.length > 0 && symbols / compact.length > 0.18;
}

function isNoiseLine(value) {
  return quoteMetadata.test(value)
    || quoteInlineMetadata.test(value)
    || quoteNoise.test(value)
    || authorRole.test(value)
    || isCodeLine(value);
}

function looksLikeTableRow(value) {
  const withoutDouble = value.replace(/\|\|/g, '');
  const pipes = withoutDouble.match(/\|/g)?.length ?? 0;
  if (pipes < 2) return false;
  const cells = withoutDouble.split('|').map(cell => cell.trim()).filter(Boolean);
  return cells.length >= 3;
}

function runningLineKey(value) {
  return value.trim()
    .replace(/^\d+\s+/, '')
    .replace(/\s+\d+$/, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function findRunningPageLines(lines) {
  const starts = [];
  for (let index = 0; index < lines.length; index += 1) {
    if (quotePage.test(lines[index].trim())) starts.push(index + 1);
  }
  if (starts.length < 2) return new Set();

  const candidates = new Map();
  starts.forEach((start, pageIndex) => {
    const end = starts[pageIndex + 1] ?? lines.length;
    const content = [];
    for (let index = start; index < end; index += 1) {
      if (lines[index].trim()) content.push(index);
    }
    const edge = [...content.slice(0, 4), ...content.slice(-4)];
    for (const index of edge) {
      const value = lines[index].trim();
      if (!value || value.length > 120 || quotePage.test(value) || value === '[Текст страницы недоступен]') continue;
      const key = runningLineKey(value);
      if (!/[\p{L}]/u.test(key)) continue;
      if (!candidates.has(key)) candidates.set(key, { pages: new Set(), indices: [] });
      const entry = candidates.get(key);
      entry.pages.add(pageIndex);
      entry.indices.push(index);
    }
  });

  const ignored = new Set();
  for (const entry of candidates.values()) {
    if (entry.pages.size < 2) continue;
    for (const index of entry.indices) ignored.add(index);
  }
  return ignored;
}

function readQuoteBlocks(text) {
  const lines = text.split(/\r\n?|\n/);
  const start = findQuoteStart(lines);
  const runningLines = findRunningPageLines(lines);
  let page = '';
  let section = -1;
  let abstract = false;
  let inReferences = false;
  let block;
  const blocks = [];

  for (let index = 0; index < lines.length; index += 1) {
    let line = lines[index].trimEnd();
    const value = line.trimStart();
    const marker = value.match(quotePage);
    if (marker) {
      block = undefined;
      page = marker[1];
      if (abstract) {
        section = -1;
        abstract = false;
      }
    }
    if (index < start || marker || runningLines.has(index)) continue;
    if (isNoiseLine(value)) {
      block = undefined;
      continue;
    }
    if (!value || value === '[Текст страницы недоступен]') {
      block = undefined;
      continue;
    }
    const heading = quoteHeading(value);
    if (heading) {
      block = undefined;
      section = heading.section;
      abstract = !!heading.abstract;
      inReferences = !!heading.references;
      line = heading.inline;
      if (!line) continue;
    }
    if (inReferences) continue;

    const table = looksLikeTableRow(value);
    if (table && quoteTableSeparator.test(value)) continue;
    const listed = quoteList.test(line);
    if (listed && block?.kind === 'paragraph' && block.lines.at(-1).text.endsWith(':')) block.kind = 'list';
    const kind = table ? 'table' : (listed || block?.kind === 'list') ? 'list' : 'paragraph';
    if (block?.kind !== kind) {
      block = { kind, page, section, abstract, lines: [] };
      blocks.push(block);
    }
    block.lines.push({ text: line, number: index + 1 });
  }
  return blocks;
}

function quotePassages(block) {
  if (block.kind !== 'paragraph') {
    return [{ text: block.lines.map(line => line.text).join('\n'), start: block.lines[0].number, end: block.lines.at(-1).number, offset: 0 }];
  }
  const lines = block.lines.map(line => line.text.trim());
  let offset = 0;
  const ends = lines.map(line => (offset += line.length + 1));
  const source = lines.join(' ');
  // Preserve common abbreviations in the boundary detector without altering the quotation.
  const boundaryText = source.replace(/(?:рис\.|табл\.|т\.\s?[едп]\.|и\sт\.\s?[дп]\.|et al\.|e\.g\.|i\.e\.|Fig\.)/gi,
    token => token.replaceAll('.', '․'));
  const passages = [];
  let lineIndex = 0;
  for (const { index, segment } of quoteSentences.segment(boundaryText)) {
    while (lineIndex + 1 < ends.length && index >= ends[lineIndex]) lineIndex += 1;
    const start = block.lines[lineIndex].number;
    let last = lineIndex;
    while (last + 1 < ends.length && index + segment.trimEnd().length > ends[last]) last += 1;
    passages.push({ text: source.slice(index, index + segment.length).trim(), start, end: block.lines[last].number, offset: index });
  }
  return passages;
}

function isUsefulTable(block) {
  if (block.lines.length < 2) return false;
  const rows = block.lines.filter(({ text }) => looksLikeTableRow(text));
  if (rows.length < 2) return false;
  return rows.some(({ text }) => /\p{L}/u.test(text)) && rows.some(({ text }) => /\d/.test(text));
}

function isUsefulPassage(passage, block) {
  if (block.kind === 'table') return true;
  const clean = passage.text.trim();
  if (clean.length < 20 || quoteGarbage.test(clean) || quoteCode.test(clean)) return false;
  const letters = clean.match(/\p{L}/gu)?.length ?? 0;
  const digits = clean.match(/\d/g)?.length ?? 0;
  const words = clean.split(/\s+/).filter(word => /\p{L}/u.test(word)).length;
  const visible = clean.replace(/\s+/g, '').length;
  if (letters < 20 || words < 3 || letters / visible < 0.35 || digits > letters) return false;
  return !/^[{\[\]()\d\s.,;:—–\-+/=<>%|]+$/.test(clean);
}

function ruleHintHit(ruleHints, category, lowerText) {
  const terms = ruleHints?.[category];
  if (!Array.isArray(terms) || !terms.length) return false;
  return terms.some(term => {
    let pattern = hintPatterns.get(term);
    if (!pattern) {
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      pattern = new RegExp(`(?:^|[^\\p{L}])${escaped}`, 'u');
      hintPatterns.set(term, pattern);
    }
    return pattern.test(lowerText);
  });
}

function rankQuote(passage, block, ruleHints) {
  if (block.kind === 'table') return { category: 4, score: 2 };
  const text = passage.text;
  const lower = text.toLowerCase().replace(/ё/g, 'е');
  const strong = quoteSignals.map(rule => rule.strong.test(text));
  const weak = quoteSignals.map(rule => rule.weak.test(text));
  const hint = quoteSignals.map((_, index) => ruleHintHit(ruleHints, index, lower));

  // Limitations and future work may be stated inside discussion or conclusion.
  if (block.section === 3 || strong[3]) {
    const score = (strong[3] ? 8 : 3)
      + (block.section === 3 ? 4 : 0)
      + (hint[3] ? 1 : 0)
      + (quoteSignals[3].boost.test(text) ? 2 : 0)
      + (futureWork.test(text) ? 2 : 0);
    return { category: 3, score };
  }

  let category;
  const mixedSection = block.abstract || block.section < 0;
  if (!mixedSection) {
    category = block.section;
  } else {
    // Results, then the paper's stated aim, then methods: generic method words must not steal an aim sentence.
    const strongCategory = [2, 0, 1].find(index => strong[index]);
    if (strongCategory !== undefined) category = strongCategory;
    else if (block.section === 0) category = 0;
    else {
      const candidates = [2, 1, 0].map(index => ({
        index,
        weight: (weak[index] ? 1 : 0) + (hint[index] ? 1 : 0),
      }));
      candidates.sort((a, b) => b.weight - a.weight || [2, 1, 0].indexOf(a.index) - [2, 1, 0].indexOf(b.index));
      category = candidates[0].weight > 0 ? candidates[0].index : -1;
    }
  }

  if (category < 0) return { category, score: 0 };
  let score = strong[category] ? 8 : (weak[category] || hint[category]) ? 4 : 2;
  if (category === block.section) score += 4;
  if (quoteSignals[category].boost.test(text)) score += 3;
  if (hint[category]) score += 1;

  const words = text.split(/\s+/).filter(Boolean).length;
  if (words >= 8) score += 2;
  if (text.length >= 90) score += 1;
  if (words < 5) score -= 2;
  const hasNumber = /\d+(?:[.,]\d+)?\s*(?:%|мс|с|сек|мин|пациент|участник|текст|документ|наблюден|запис|изображен|строк|слов|токен|лет|года|тыс|млн)?/i.test(text);
  if ((category === 1 || category === 2) && hasNumber) score += 2;
  return { category, score };
}

function dedupeKey(value) {
  return value.toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function collectQuotes(text, detail = 'Стандартный', ruleHints = null) {
  const titles = [...quoteSections.map(([title]) => title), 'Табличные данные'];
  const limit = { 'Экспресс': 1, 'Стандартный': 2, 'Расширенный': 4 }[detail] ?? 2;
  const candidates = [];
  let order = 0;

  for (const block of readQuoteBlocks(text)) {
    if (isAuthorBlock(block)) continue;
    if (block.kind === 'table' && !isUsefulTable(block)) continue;
    for (const passage of quotePassages(block)) {
      if (!isUsefulPassage(passage, block)) continue;
      const { category, score } = rankQuote(passage, block, ruleHints);
      const range = passage.start === passage.end ? 'строка ' + passage.start : 'строки ' + passage.start + '–' + passage.end;
      const location = block.page ? 'Страница PDF ' + block.page + ', ' + range : range[0].toUpperCase() + range.slice(1);
      candidates.push({ ...passage, category, score, order: order++, quote: location + '\n' + passage.text });
    }
  }

  // Identical sentences can appear in both abstract and body; keep the best-scored copy.
  const unique = new Map();
  for (const entry of candidates) {
    const key = dedupeKey(entry.text);
    if (!key) continue;
    const previous = unique.get(key);
    if (!previous || entry.score > previous.score) unique.set(key, entry);
  }

  const groups = titles.map(() => []);
  let fallback;
  for (const entry of unique.values()) {
    if (!fallback || entry.score > fallback.score) fallback = entry;
    if (entry.category >= 0) groups[entry.category].push(entry);
  }

  const excerpts = [];
  for (const [category, list] of groups.entries()) {
    if (!list.length) continue;
    const ranked = list.sort((a, b) => b.score - a.score || a.start - b.start || a.order - b.order);
    const selected = ranked.slice(0, limit).sort((a, b) => a.start - b.start || a.order - b.order);
    excerpts.push([titles[category], selected.map(({ quote }) => quote).join('\n\n')]);
  }
  return excerpts.length || !fallback ? excerpts : [['Обзор', fallback.quote]];
}
