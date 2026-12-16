const quoteSections = [
  ['Цель и контекст', /^(аннотация|введение|цель и задачи|цель исследования|abstract|background|introduction|objectives?)$/i],
  ['Методы и данные', /^(материалы и методы|методы( исследования)?|методология|данные|участники|выборка|дизайн исследования|materials and methods|methods?( and materials)?|methodology|data|participants|study design)$/i],
  ['Результаты и выводы', /^(результаты( исследования)?|обсуждение( результатов)?|выводы|заключение|results?( and discussion)?|discussion|findings|conclusions?)$/i],
  ['Ограничения', /^(ограничения( исследования| подхода| метода)?|limitations?|study limitations)$/i],
];

const quoteSignals = [
  /(?:цель\s+(?:исследован|работ|стать)|в статье\s+(?:исследу|рассматрива)|гипотез|aim of|objective|purpose of|hypothes)/i,
  /(?:выборк|корпус|датасет|использова(?:ли|н)|сгенерирован|собран[аыо]|обуча(?:ли|лась)|набор данных|процедур|методик|dataset|participants|we used|we trained|sample size)/i,
  /(?:результат|показал[аио]?|выявил[аио]?|установлен|составил[аио]?|достиг[лаи]?|точност[ьи]|macro.?f1|findings|results?|showed|achieved|accuracy)/i,
  /(?:ограничени[еяям]\s+(?:исследован|эксперимент|метод|подход|выборк)|(?:выборк|исследован|эксперимент|оценк)\S*\s+(?:был[аио]?\s+)?ограничен|ограниченная выборка|малая выборка|(?:доверительн\S+ интервал|внешн\S+ валидаци|независим\S+ тест|контрольн\S+ групп).{0,55}(?:нет|отсутств|не\s+(?:привед|рассчит|провод|оцени))|(?:отсутствует|не проводилась)\s+(?:внешняя|независимая)\s+(?:валидация|проверка)|нельзя\s+(?:обобщ|перенос)|обобщаемость.{0,30}ограничен|study (?:is limited|limitations)|limited (?:sample|generalizability)|(?:no|lack of) (?:external validation|confidence intervals|control group)|cannot be generalized)/i,
];

const quoteList = /^\s*(?:[•●◦▪‣∙·]\s*|[-–—]\s+|(?:\d+|[a-zа-яё]|[ivxlcdm]+)[.)]\s+|\((?:\d+|[a-zа-яё])\)\s+)/i;
const quotePage = /^\[Страница PDF (\d+)\]$/;
const quoteMetadata = /^(?:(?:УДК|UDC|DOI|ISSN|ISBN)\b|(?:УДК|ББК)(?:\s|:)|https?:\/\/|www\.|~\s*\d+\s*~$|[—–-]\s*\d+\s*[—–-]$|(?:ключевые слова|keywords)\s*[:.]|синтетический учебный материал|(?:actual problems of science|international scientific and|practical conference)\b)/i;
const referencesTitle = /^(?:литература|список\s+(?:литературы|источников)|библиография|references|bibliography)\s*[:.]?$/i;
const quoteSentences = new Intl.Segmenter('ru', { granularity: 'sentence' });

function quoteHeading(value) {
  const clean = value.replace(/^(?:#{1,6}\s+|§\s*\d+(?:\.\d+)*\.?\s+|\d+(?:\.\d+)*\.?\s+)/, '').trim();
  const division = clean.match(/^([^:]+):\s*(.*)$/);
  const title = (division?.[1] ?? clean).replace(/\.$/, '').trim();
  const section = quoteSections.findIndex(([, rule]) => rule.test(title));
  if (section >= 0) return { section, inline: division?.[2] ?? '', abstract: /^(аннотация|abstract)$/i.test(title) };
  if (referencesTitle.test(clean)) return { section: -1, inline: '', references: true };
  if (/^(?:#{1,6}\s+|§\s*\d)/.test(value)) return { section: -1, inline: '' };
  return null;
}

function readQuoteBlocks(text) {
  const lines = text.split(/\r\n?|\n/);
  const isPdf = lines.some(line => quotePage.test(line.trim()));
  const firstHeading = lines.findIndex(line => quoteHeading(line.trim())?.section === 0);
  const start = isPdf && firstHeading > 0 && lines.slice(0, firstHeading).some(line => quoteMetadata.test(line.trim()))
    ? firstHeading : 0;
  let page = '';
  let section = -1;
  let inAbstract = false;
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
      if (inAbstract) {
        section = -1;
        inAbstract = false;
      }
    }
    if (index < start || marker || quoteMetadata.test(value)) continue;
    if (!value || value === '[Текст страницы недоступен]') {
      block = undefined;
      continue;
    }
    const heading = quoteHeading(value);
    if (heading) {
      block = undefined;
      section = heading.section;
      inAbstract = !!heading.abstract;
      inReferences = !!heading.references;
      line = heading.inline;
      if (!line) continue;
    }
    if (inReferences) continue;

    const table = value.startsWith('|') || (value.match(/\|/g)?.length ?? 0) >= 2;
    const listed = quoteList.test(line);
    if (listed && block?.kind === 'paragraph' && block.lines.at(-1).text.endsWith(':')) block.kind = 'list';
    const kind = table ? 'table' : (listed || block?.kind === 'list') ? 'list' : 'paragraph';
    if (block?.kind !== kind) {
      block = { kind, page, section, lines: [] };
      blocks.push(block);
    }
    block.lines.push({ text: line, number: index + 1 });
  }
  return blocks;
}

function quotePassages(block) {
  if (block.kind !== 'paragraph') {
    return [{ text: block.lines.map(line => line.text).join('\n'), start: block.lines[0].number, end: block.lines.at(-1).number }];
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
    passages.push({ text: source.slice(index, index + segment.length).trim(), start, end: block.lines[last].number });
  }
  return passages;
}

function rankQuote(passage, block) {
  if (block.kind === 'table') return { category: 4, score: 2 };
  const strengths = quoteSignals.map(rule => rule.test(passage.text));
  // A limitation of the study requires an explicit claim or an actual limitations section.
  if (block.section === 3 || strengths[3]) return { category: 3, score: strengths[3] ? 8 : 3 };
  let category = block.section;
  if (category < 0 || !strengths[category]) {
    category = [2, 1, 0].find(index => strengths[index]) ?? category;
  }
  const measured = /\d+(?:[.,]\d+| ?%|\s+(?:мс|пациент|участник|participants?))/i.test(passage.text);
  const score = category < 0 ? 0 : (strengths[category] ? 4 : 1)
    + (category === block.section ? 2 : 0) + (measured && category > 0 ? 3 : 0);
  return { category, score };
}

function collectQuotes(text, detail = 'Стандартный') {
  const titles = [...quoteSections.map(([title]) => title), 'Табличные данные'];
  const groups = titles.map(() => []);
  const limit = { 'Экспресс': 1, 'Стандартный': 2, 'Расширенный': 4 }[detail] ?? 2;
  let fallback;
  for (const block of readQuoteBlocks(text)) {
    for (const passage of quotePassages(block)) {
      if (!passage.text) continue;
      const { category, score } = rankQuote(passage, block);
      const range = passage.start === passage.end ? 'строка ' + passage.start : 'строки ' + passage.start + '–' + passage.end;
      const location = block.page ? 'Страница PDF ' + block.page + ', ' + range : range[0].toUpperCase() + range.slice(1);
      const entry = { ...passage, score, quote: location + '\n' + passage.text };
      fallback ??= entry;
      if (category >= 0) groups[category].push(entry);
    }
  }

  const excerpts = [];
  for (const [category, candidates] of groups.entries()) {
    if (!candidates.length) continue;
    const ranked = candidates.sort((a, b) => b.score - a.score || a.start - b.start);
    const selected = ranked.slice(0, limit).sort((a, b) => a.start - b.start);
    excerpts.push([titles[category], selected.map(({ quote }) => quote).join('\n\n')]);
  }
  return excerpts.length || !fallback ? excerpts : [['Обзор', fallback.quote]];
}
