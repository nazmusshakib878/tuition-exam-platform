// Deterministic, rule-based MCQ & CSV parser (100% free, no external AI APIs).

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
const BN_TO_EN = { '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4', '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9' };
const OPT_LETTER_MAP = {
  a: 0, b: 1, c: 2, d: 3,
  A: 0, B: 1, C: 2, D: 3,
  'ক': 0, 'খ': 1, 'গ': 2, 'ঘ': 3,
};

export function toEnDigits(str) {
  return String(str).replace(/[০-৯]/g, ch => BN_TO_EN[ch] ?? ch);
}

export function toBnDigits(str) {
  return String(str).replace(/\d/g, d => BN_DIGITS[d] ?? d);
}

function parseOptionLetter(token) {
  if (!token) return null;
  const t = token.trim();
  return Object.prototype.hasOwnProperty.call(OPT_LETTER_MAP, t) ? OPT_LETTER_MAP[t] : null;
}

// Match question start:
// 1. / 1) / 01. / ১। / ১. / ১) / প্রশ্ন ১ / প্রশ্ন ১: / Question 1 / Question 1:
const Q_START_RE = /^\s*(?:(?:প্রশ্ন|Question)\s*([0-9০-৯]+)\s*[।.):\-]?|([0-9০-৯]+)\s*[।.)])\s*(.*)$/i;

// Match option start:
// A. / A) / a. / (A) / ক. / ক) / (ক) / ক।
const OPT_START_RE = /^\s*(?:\(([A-Da-dকখগঘ])\)|([A-Da-dকখগঘ])\s*[।.)])\s*(.*)$/;

// Match inline answer:
// Answer: A / Correct Answer: B / Ans: C / উত্তর: ক / সঠিক উত্তর: খ
const ANS_LINE_RE = /^\s*(?:Correct\s+Answer|Answer|Ans|সঠিক\s+উত্তর|উত্তর)\s*[:：\-]?\s*\(?([A-Da-dকখগঘ])\)?[।.)\s]*$/i;

export function parseAnswerKeyText(text) {
  const entries = [];
  const invalidTokens = [];
  if (!text || !text.trim()) return { entries, invalidTokens };

  // Split by newlines, commas, or semicolons
  const tokens = text.split(/[\r\n,;]+/).map(s => s.trim()).filter(Boolean);
  for (const tok of tokens) {
    // Support: ১-ক, 1-A, 1: A, 1. A, 1) A, 1 A
    const m = tok.match(/^([0-9০-৯]+)\s*[-–—:.)\s]+\s*\(?([A-Da-dকখগঘ])\)?[।.)\s]*$/);
    if (!m) {
      invalidTokens.push(tok);
      continue;
    }
    const qNum = parseInt(toEnDigits(m[1]), 10);
    const ansIdx = parseOptionLetter(m[2]);
    if (!Number.isFinite(qNum) || qNum <= 0 || ansIdx === null) {
      invalidTokens.push(tok);
      continue;
    }
    entries.push({ num: qNum, correct: ansIdx, raw: tok });
  }
  return { entries, invalidTokens };
}

export function parseMcqText(rawText, mode = 'inline', answerKeyText = '') {
  const normalized = (rawText || '').replace(/\r\n?/g, '\n');
  const lines = normalized.split('\n');

  const questions = [];
  let current = null;
  let lastTarget = null; // 'question' | 'option'

  const pushCurrent = () => {
    if (!current) return;
    current.text = current.text.trim();
    current.options = current.options.map(o => o.trim());
    questions.push(current);
    current = null;
    lastTarget = null;
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    // 1. Check inline answer line first
    const ansMatch = trimmed.match(ANS_LINE_RE);
    if (ansMatch && current) {
      const idx = parseOptionLetter(ansMatch[1]);
      if (idx !== null) {
        current.correct = idx;
      }
      lastTarget = null;
      continue;
    }

    // 1b. Explicitly keep Roman-numeral statements (i., ii., iii., iv.) as part of question text
    if (current && /^(?:i{1,3}|iv|v)\s*[.)।]/i.test(trimmed)) {
      if (lastTarget === 'question' || lastTarget === null) {
        current.text = current.text ? `${current.text}\n${trimmed}` : trimmed;
        lastTarget = 'question';
        continue;
      }
    }

    // 2. Check option line
    const optMatch = trimmed.match(OPT_START_RE);
    if (optMatch && current) {
      const letter = optMatch[1] || optMatch[2];
      const optIdx = parseOptionLetter(letter);
      const optText = (optMatch[3] || '').trim();
      if (optIdx !== null) {
        current.options[optIdx] = current.options[optIdx]
          ? `${current.options[optIdx]} ${optText}`.trim()
          : optText;
        current.seenOptions.add(optIdx);
        lastTarget = optIdx;
        continue;
      }
    }

    // 3. Check question start line
    const qMatch = trimmed.match(Q_START_RE);
    if (qMatch) {
      pushCurrent();
      const numStr = qMatch[1] || qMatch[2];
      const qNum = parseInt(toEnDigits(numStr), 10);
      const qBody = (qMatch[3] || '').trim();
      current = {
        num: Number.isFinite(qNum) ? qNum : questions.length + 1,
        text: qBody,
        options: ['', '', '', ''],
        seenOptions: new Set(),
        correct: null,
      };
      lastTarget = 'question';
      continue;
    }

    // 4. Continuation line (multiline question or multiline option)
    if (current) {
      if (lastTarget === 'question') {
        current.text = current.text ? `${current.text}\n${trimmed}` : trimmed;
      } else if (typeof lastTarget === 'number') {
        current.options[lastTarget] = current.options[lastTarget]
          ? `${current.options[lastTarget]} ${trimmed}`.trim()
          : trimmed;
      }
    }
  }
  pushCurrent();

  // Mode B: Separate Answer Key
  let keyMeta = { entries: [], invalidTokens: [], duplicateKeys: [], unmatchedKeys: [] };
  if (mode === 'key') {
    const parsedKey = parseAnswerKeyText(answerKeyText);
    keyMeta.entries = parsedKey.entries;
    keyMeta.invalidTokens = parsedKey.invalidTokens;

    const keyMap = new Map();
    const dupSet = new Set();
    for (const entry of parsedKey.entries) {
      if (keyMap.has(entry.num)) {
        dupSet.add(entry.num);
      } else {
        keyMap.set(entry.num, entry.correct);
      }
    }
    keyMeta.duplicateKeys = Array.from(dupSet);

    const qNums = new Set(questions.map(q => q.num));
    for (const entry of parsedKey.entries) {
      if (!qNums.has(entry.num)) {
        keyMeta.unmatchedKeys.push(entry.num);
      }
    }

    for (const q of questions) {
      if (keyMap.has(q.num) && !dupSet.has(q.num)) {
        q.correct = keyMap.get(q.num);
      } else {
        q.correct = null;
      }
    }
  } else if (mode === 'none') {
    for (const q of questions) {
      q.correct = null;
    }
  }

  // Clean internal helper property before returning
  const cleanQuestions = questions.map(({ seenOptions, ...rest }) => rest);
  return { questions: cleanQuestions, keyMeta };
}

export function parseCsvQuestions(csvText) {
  const normalized = (csvText || '').replace(/\r\n?/g, '\n').trim();
  if (!normalized) return [];

  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    const next = normalized[i + 1];
    if (ch === '"') {
      if (inQuotes && next === '"') {
        cell += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n' && !inQuotes) {
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);

  if (!rows.length) return [];

  // Skip header if first row looks like header
  const first = rows[0].map(c => c.toLowerCase());
  const startIdx = first[0]?.includes('question') ? 1 : 0;

  const questions = [];
  for (let i = startIdx; i < rows.length; i++) {
    const cols = rows[i];
    const text = (cols[0] || '').trim();
    const options = [
      (cols[1] || '').trim(),
      (cols[2] || '').trim(),
      (cols[3] || '').trim(),
      (cols[4] || '').trim(),
    ];
    const ansRaw = (cols[5] || '').trim();
    const correct = parseOptionLetter(ansRaw);
    questions.push({
      num: questions.length + 1,
      text,
      options,
      correct,
    });
  }
  return questions;
}

export function validateQuestionSet(questions, keyMeta = null, requiredCount = 25) {
  const perQuestion = [];
  const numCounts = new Map();
  const textCounts = new Map();

  for (const q of questions) {
    numCounts.set(q.num, (numCounts.get(q.num) || 0) + 1);
    const normText = (q.text || '').trim().toLowerCase();
    if (normText) textCounts.set(normText, (textCounts.get(normText) || 0) + 1);
  }

  let validCount = 0;
  let missingAnswers = 0;
  let missingOptions = 0;

  questions.forEach((q, idx) => {
    const issues = [];
    const label = `প্রশ্ন ${q.num ?? idx + 1}`;

    if (!q.text || !q.text.trim()) {
      issues.push(`${label}: প্রশ্নের লেখা খালি।`);
    }
    const emptyOpts = (q.options || []).filter(o => !o || !o.trim()).length;
    if (!Array.isArray(q.options) || q.options.length !== 4 || emptyOpts > 0) {
      missingOptions++;
      issues.push(`${label}: ৪টি অপশন সম্পূর্ণ নয় (${4 - emptyOpts}/৪টি আছে)।`);
    }
    if (q.correct === null || q.correct === undefined || q.correct < 0 || q.correct > 3) {
      missingAnswers++;
      issues.push(`${label}: সঠিক উত্তর নির্বাচন করা হয়নি।`);
    } else if (!q.options?.[q.correct]?.trim()) {
      issues.push(`${label}: নির্বাচিত সঠিক উত্তরটি খালি অপশনে রয়েছে।`);
    }

    if (numCounts.get(q.num) > 1) {
      issues.push(`${label}: ডুপ্লিকেট প্রশ্ন নম্বর (${q.num})।`);
    }
    const normText = (q.text || '').trim().toLowerCase();
    if (normText && textCounts.get(normText) > 1) {
      issues.push(`${label}: একই প্রশ্ন একাধিকবার এসেছে।`);
    }

    let statusLabel = 'Valid';
    if (!q.text || !q.text.trim() || numCounts.get(q.num) > 1 || (normText && textCounts.get(normText) > 1)) {
      statusLabel = 'Invalid Question';
    } else if (!Array.isArray(q.options) || q.options.length !== 4 || emptyOpts > 0) {
      statusLabel = 'Missing Options';
    } else if (q.correct === null || q.correct === undefined || q.correct < 0 || q.correct > 3 || !q.options?.[q.correct]?.trim()) {
      statusLabel = 'Missing Answer';
    }

    if (issues.length === 0) validCount++;
    perQuestion.push({ index: idx, num: q.num, valid: issues.length === 0, statusLabel, issues });
  });

  const globalErrors = [];
  if (questions.length !== requiredCount) {
    globalErrors.push(`মোট ${requiredCount}টি প্রশ্ন প্রয়োজন (বর্তমানে ${questions.length}টি আছে)।`);
  }
  if (keyMeta) {
    if (keyMeta.invalidTokens?.length) {
      globalErrors.push(`Answer Key-তে ভুল ফরম্যাট: ${keyMeta.invalidTokens.join(', ')}`);
    }
    if (keyMeta.duplicateKeys?.length) {
      globalErrors.push(`Answer Key-তে ডুপ্লিকেট নম্বর: ${keyMeta.duplicateKeys.join(', ')}`);
    }
    if (keyMeta.unmatchedKeys?.length) {
      globalErrors.push(`Answer Key-তে অতিরিক্ত নম্বর (প্রশ্ন নেই): ${keyMeta.unmatchedKeys.join(', ')}`);
    }
  }

  const issuesCount = questions.length - validCount;
  const ready = questions.length === requiredCount && issuesCount === 0 && globalErrors.length === 0;

  return {
    total: questions.length,
    requiredCount,
    validCount,
    issuesCount,
    missingAnswers,
    missingOptions,
    globalErrors,
    perQuestion,
    ready,
  };
}

export const SAMPLE_INLINE_TEXT = `১। কম্পিউটারের জনক কে?
ক. চার্লস ব্যাবেজ
খ. বিল গেটস
গ. অ্যালান টুরিং
ঘ. স্টিভ জবস
উত্তর: ক

2. What is the binary of decimal 10?
A. 1001
B. 1010
C. 1100
D. 1011
Answer: B`;

export const SAMPLE_CSV_TEMPLATE = `question,option_a,option_b,option_c,option_d,correct_answer
"কম্পিউটারের জনক কে?","চার্লস ব্যাবেজ","বিল গেটস","অ্যালান টুরিং","স্টিভ জবস","A"
"What is 15 + 27?","40","42","44","48","B"`;
