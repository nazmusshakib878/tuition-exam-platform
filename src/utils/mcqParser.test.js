import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseMcqText,
  parseCsvQuestions,
  validateQuestionSet,
} from './mcqParser.js';

function make25BengaliInline() {
  return Array.from({ length: 25 }, (_, i) => {
    const bnNum = String(i + 1).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
    return `${bnNum}। প্রশ্ন ${bnNum} এর উত্তর কী?\nক. প্রথম\nখ. দ্বিতীয়\nগ. তৃতীয়\nঘ. চতুর্থ\nউত্তর: ক`;
  }).join('\n\n');
}

function make25EnglishInline() {
  return Array.from({ length: 25 }, (_, i) => {
    return `${i + 1}. Question ${i + 1}?\nA. Opt 1\nB. Opt 2\nC. Opt 3\nD. Opt 4\nAnswer: B`;
  }).join('\n\n');
}

test('parses 25 Bengali MCQ questions with inline answers and validates ready', () => {
  const { questions } = parseMcqText(make25BengaliInline(), 'inline');
  assert.equal(questions.length, 25);
  assert.equal(questions[0].correct, 0);
  const v = validateQuestionSet(questions, null, 25);
  assert.equal(v.ready, true);
  assert.equal(v.validCount, 25);
});

test('parses 25 English MCQ questions with inline answers', () => {
  const { questions } = parseMcqText(make25EnglishInline(), 'inline');
  assert.equal(questions.length, 25);
  assert.equal(questions[0].correct, 1);
  const v = validateQuestionSet(questions, null, 25);
  assert.equal(v.ready, true);
});

test('parses mixed Bengali/English, multiline questions, math, binary/octal/hex', () => {
  const text = `প্রশ্ন ১: নিচের বাইনারি সংখ্যাটি যোগ করো:
(1010)₂ + (0101)₂ = ?
(ক) (1111)₂
(খ) (1011)₂
(গ) (1100)₂
(ঘ) (1001)₂
সঠিক উত্তর: ক

Question 2: Convert hexadecimal 1A to decimal and octal:
a. 26, 32
b. 25, 31
c. 27, 33
d. 24, 30
Ans: A`;
  const { questions } = parseMcqText(text, 'inline');
  assert.equal(questions.length, 2);
  assert.match(questions[0].text, /\(1010\)₂ \+ \(0101\)₂ = \?/);
  assert.equal(questions[0].options[0], '(1111)₂');
  assert.equal(questions[0].correct, 0);
  assert.equal(questions[1].correct, 0);
});

test('Mode B: separate answer key (Bengali & English) matches and detects invalid/duplicate/unmatched', () => {
  const qText = `১। প্রথম প্রশ্ন?\nক. ক১\nখ. খ১\nগ. গ১\nঘ. ঘ১\n\n2) Second?\nA) A2\nB) B2\nC) C2\nD) D2`;
  const keyText = `১-ক, 2-D`;
  const { questions, keyMeta } = parseMcqText(qText, 'key', keyText);
  assert.equal(questions[0].correct, 0);
  assert.equal(questions[1].correct, 3);
  assert.equal(keyMeta.invalidTokens.length, 0);

  const bad = parseMcqText(qText, 'key', `1-A\n1-B\n9-C\nbadtoken`);
  assert.deepEqual(bad.keyMeta.duplicateKeys, [1]);
  assert.deepEqual(bad.keyMeta.unmatchedKeys, [9]);
  assert.deepEqual(bad.keyMeta.invalidTokens, ['badtoken']);
});

test('Mode C: without answer key sets correct to null and fails validation until selected', () => {
  const { questions } = parseMcqText(make25EnglishInline(), 'none');
  assert.equal(questions.every(q => q.correct === null), true);
  const v = validateQuestionSet(questions, null, 25);
  assert.equal(v.ready, false);
  assert.equal(v.missingAnswers, 25);
});

test('detects missing options, duplicate question numbers, and < 25 questions', () => {
  const text = `1. Q1?\nA. a\nB. b\nAnswer: A\n\n1. Q1?\nA. a\nB. b\nC. c\nD. d\nAnswer: A`;
  const { questions } = parseMcqText(text, 'inline');
  const v = validateQuestionSet(questions, null, 25);
  assert.equal(v.ready, false);
  assert.equal(v.missingOptions, 1);
  assert.equal(v.perQuestion[0].issues.some(i => i.includes('ডুপ্লিকেট প্রশ্ন নম্বর')), true);
});

test('parses CSV template format', () => {
  const csv = `question,option_a,option_b,option_c,option_d,correct_answer\n"What is 2+2?","3","4","5","6","B"`;
  const qs = parseCsvQuestions(csv);
  assert.equal(qs.length, 1);
  assert.equal(qs[0].text, 'What is 2+2?');
  assert.equal(qs[0].correct, 1);
});

test('parses Bengali multi-statement question with Roman numerals i, ii, iii as ONE question', () => {
  const text = `১। নিচের তথ্যগুলো লক্ষ্য করো:

i. Information Sharing
ii. Software Sharing
iii. Hardware Sharing

নিচের কোনটি সঠিক?

ক. i ও ii
খ. i ও iii
গ. ii ও iii
ঘ. i, ii ও iii`;
  const { questions } = parseMcqText(text, 'none');
  assert.equal(questions.length, 1);
  assert.match(questions[0].text, /i\. Information Sharing/);
  assert.match(questions[0].text, /iii\. Hardware Sharing/);
  assert.match(questions[0].text, /নিচের কোনটি সঠিক\?/);
  assert.deepEqual(questions[0].options, ['i ও ii', 'i ও iii', 'ii ও iii', 'i, ii ও iii']);
  const v = validateQuestionSet(questions, null, 25);
  assert.equal(v.perQuestion[0].statusLabel, 'Missing Answer');
});
