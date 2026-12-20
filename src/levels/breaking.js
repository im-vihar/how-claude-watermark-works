// Section 4: Breaking it, paraphrase slider showing detection score dropping.

import { el } from '../lib/dom.js';
import { generateParagraph, scoreText, TEMPLATES } from '../lib/watermark.js';

// word-level synonyms for paraphrasing
const PARAPHRASE_MAP = {
  research: 'work',
  study: 'work',
  investigation: 'work',
  analysis: 'examination',
  shows: 'confirms',
  demonstrates: 'confirms',
  reveals: 'confirms',
  indicates: 'suggests',
  large: 'massive',
  big: 'massive',
  substantial: 'massive',
  significant: 'notable',
  language: 'linguistic',
  text: 'written',
  writing: 'written',
  models: 'architectures',
  systems: 'architectures',
  programs: 'architectures',
  produce: 'output',
  generate: 'output',
  create: 'output',
  write: 'output',
  looks: 'reads',
  appears: 'reads',
  seems: 'reads',
  very: 'extremely',
  quite: 'extremely',
  remarkably: 'really',
  extremely: 'very',
  similar: 'comparable',
  close: 'comparable',
  comparable: 'similar',
  alike: 'similar',
  human: 'real',
  person: 'real',
  people: 'real',
  method: 'process',
  technique: 'process',
  approach: 'process',
  system: 'process',
  works: 'proceeds',
  operates: 'proceeds',
  functions: 'proceeds',
  runs: 'proceeds',
  slightly: 'softly',
  subtly: 'softly',
  gently: 'softly',
  quietly: 'softly',
  changing: 'altering',
  adjusting: 'altering',
  modifying: 'altering',
  shifting: 'altering',
  words: 'vocabulary',
  terms: 'vocabulary',
  tokens: 'vocabulary',
  model: 'engine',
  AI: 'engine',
  program: 'engine',
  picks: 'employs',
  selects: 'employs',
  chooses: 'employs',
  uses: 'employs',
  several: 'numerous',
  multiple: 'numerous',
  many: 'numerous',
  various: 'numerous',
  options: 'possibilities',
  choices: 'possibilities',
  alternatives: 'possibilities',
  candidates: 'possibilities',
  would: 'might',
  could: 'might',
  work: 'do',
  fit: 'do',
  sound: 'do',
  read: 'do',
  equally: 'roughly',
  well: 'okay',
  fine: 'okay',
  naturally: 'okay',
  smoothly: 'okay',
  Detecting: 'Uncovering',
  Finding: 'Uncovering',
  Spotting: 'Uncovering',
  Identifying: 'Uncovering',
  watermark: 'imprint',
  signal: 'imprint',
  pattern: 'imprint',
  mark: 'imprint',
  requires: 'involves',
  needs: 'involves',
  takes: 'involves',
  demands: 'involves',
  counting: 'examining',
  tallying: 'examining',
  checking: 'examining',
  measuring: 'examining',
  fall: 'belong',
  land: 'belong',
  appear: 'belong',
  green: 'favored',
  favored: 'green',
  preferred: 'green',
  chosen: 'green',
  list: 'category',
  side: 'category',
  set: 'category',
  group: 'category',
  enough: 'ample',
  sufficient: 'ample',
  adequate: 'ample',
  content: 'material',
  be: 'reach',
  become: 'reach',
  statistically: 'numerically',
  mathematically: 'numerically',
  provably: 'numerically',
  meaningful: 'clear',
  confident: 'clear',
  certain: 'clear',
};

export function mountBreaking(root) {
  // generate a watermarked paragraph from all templates combined
  let originalWords = [];
  for (const tmpl of TEMPLATES) {
    originalWords = originalWords.concat(generateParagraph(tmpl, true));
  }

  const totalSwappable = originalWords.filter((w) => !w.fixed).length;

  const textEl = el('div', { class: 'para-text' });
  const statsEl = el('div', { class: 'para-stats' });
  const resultEl = el('div', { class: 'detect-result' });
  const explainEl = el('p', { class: 'detect-explain' });

  function update(paraphraseLevel) {
    // paraphraseLevel is 0 to 100, meaning what % of non-fixed words to swap
    const swapCount = Math.round((paraphraseLevel / 100) * totalSwappable);
    // pick which non-fixed indices to swap
    const nonFixedIndices = [];
    originalWords.forEach((w, i) => {
      if (!w.fixed) nonFixedIndices.push(i);
    });

    // deterministically pick the first N to swap
    const toSwap = new Set(nonFixedIndices.slice(0, swapCount));

    const displayWords = originalWords.map((w, i) => {
      if (toSwap.has(i)) {
        const replacement = PARAPHRASE_MAP[w.word] || PARAPHRASE_MAP[w.word.toLowerCase()];
        if (replacement) {
          return { ...w, word: replacement, swapped: true };
        }
      }
      return { ...w, swapped: false };
    });

    // render
    const spans = [];
    for (let i = 0; i < displayWords.length; i++) {
      const w = displayWords[i];
      if (i > 0) spans.push(' ');
      if (w.swapped) {
        spans.push(el('span', { class: 'changed' }, originalWords[i].word));
        spans.push(' ');
        spans.push(el('span', { class: 'g' }, w.word));
      } else if (!w.fixed && w.green) {
        spans.push(el('span', { class: 'g' }, w.word));
      } else {
        spans.push(w.word);
      }
    }
    textEl.replaceChildren(...spans);

    // score the paraphrased text
    const fullText = displayWords.map((w) => w.word).join(' ');
    const score = scoreText(fullText);
    const pct = Math.round(score.fraction * 100);

    statsEl.replaceChildren(
      el('span', {}, `Green: ${score.greenCount}/${score.total} (${pct}%)`),
      el('span', {}, `Words swapped: ${swapCount}/${totalSwappable}`),
    );

    // compute z-score
    const expected = score.total * 0.5;
    const stddev = Math.sqrt(score.total * 0.5 * 0.5);
    const z = (score.greenCount - expected) / stddev;

    if (z > 3.0) {
      resultEl.textContent = 'Still detectable';
      resultEl.style.color = 'var(--good)';
      explainEl.textContent = `z-score: ${z.toFixed(1)}. The signal is still strong enough to detect.`;
    } else if (z > 1.5) {
      resultEl.textContent = 'Signal weakening';
      resultEl.style.color = 'var(--warn)';
      explainEl.textContent = `z-score: ${z.toFixed(1)}. The paraphrasing is wearing down the green-word bias. It's getting harder to call.`;
    } else {
      resultEl.textContent = 'Watermark destroyed';
      resultEl.style.color = 'var(--bad)';
      explainEl.textContent = `z-score: ${z.toFixed(1)}. The swapped words broke the pattern. The detector can't tell anymore.`;
    }
  }

  const slider = el('input', {
    type: 'range',
    min: '0',
    max: '100',
    value: '0',
    oninput: (e) => update(Number(e.target.value)),
  });

  const sliderLabel = el('label', {}, 'Paraphrase amount');
  const sliderEnds = el('div', { class: 'slider-ends' },
    el('span', {}, 'none'),
    el('span', {}, 'all swapped'),
  );

  root.append(
    el('div', { class: 'slider-wrap' }, sliderLabel, slider, sliderEnds),
    el('p', { class: 'sim-label' }, 'Crossed-out = original, highlighted = replacement'),
    textEl,
    statsEl,
    resultEl,
    explainEl,
    el(
      'button',
      {
        onclick: () => {
          // regenerate
          originalWords = [];
          for (const tmpl of TEMPLATES) {
            originalWords = originalWords.concat(generateParagraph(tmpl, true));
          }
          slider.value = '0';
          update(0);
        },
      },
      'Generate new text',
    ),
  );

  update(0);
}
