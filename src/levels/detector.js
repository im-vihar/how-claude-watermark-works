// Section 3: Detector, paste text, score how watermarked it looks.

import { el } from '../lib/dom.js';
import { scoreText, generateParagraph, TEMPLATES } from '../lib/watermark.js';

const SAMPLE_WATERMARKED = () => {
  const all = [];
  for (const tmpl of TEMPLATES) {
    const words = generateParagraph(tmpl, true);
    all.push(words.map((w) => w.word).join(' '));
  }
  return all.join(' ');
};

const SAMPLE_HUMAN =
  "I went to the store yesterday and bought some groceries. The weather was nice so I walked instead of driving. When I got home I made dinner and watched a movie. It was a pretty normal Tuesday evening to be honest. Nothing special happened but that's fine.";

function verdictFor(fraction, total) {
  if (total < 15) {
    return {
      label: 'Too short to tell',
      color: 'var(--muted)',
      explain:
        'Under about 15 words, chance alone could easily give you this ratio. The detector needs more text before it can say anything useful.',
    };
  }

  // z-score: how many standard deviations above 50%
  // under null hypothesis, each word is green with p=0.5
  const expected = total * 0.5;
  const greenCount = Math.round(fraction * total);
  const stddev = Math.sqrt(total * 0.5 * 0.5);
  const z = (greenCount - expected) / stddev;

  if (total < 50) {
    if (z > 2.0) {
      return {
        label: 'Maybe watermarked',
        color: 'var(--warn)',
        explain: `Green ratio is ${Math.round(fraction * 100)}% over ${total} words (z=${z.toFixed(1)}). That leans watermarked, but ${total} words is still pretty short. It could just be a fluke.`,
      };
    }
    return {
      label: 'Probably not watermarked',
      color: 'var(--muted)',
      explain: `Green ratio is ${Math.round(fraction * 100)}% over ${total} words (z=${z.toFixed(1)}). Not enough signal yet. With text this short, the detector can't be sure.`,
    };
  }

  // longer text
  if (z > 3.0) {
    return {
      label: 'Likely watermarked',
      color: 'var(--good)',
      explain: `Green ratio is ${Math.round(fraction * 100)}% over ${total} words (z=${z.toFixed(1)}). That's well above what chance would give you. The signal is strong.`,
    };
  }
  if (z > 1.5) {
    return {
      label: 'Weak signal',
      color: 'var(--warn)',
      explain: `Green ratio is ${Math.round(fraction * 100)}% over ${total} words (z=${z.toFixed(1)}). There's a lean toward green, but not enough to be confident about it.`,
    };
  }
  return {
    label: 'No watermark detected',
    color: 'var(--ink)',
    explain: `Green ratio is ${Math.round(fraction * 100)}% over ${total} words (z=${z.toFixed(1)}). Looks like normal text. Green and red are roughly balanced.`,
  };
}

export function mountDetector(root) {
  const textarea = el('textarea', {
    class: 'detect-input',
    placeholder: 'Paste some text here, or try a sample below...',
    oninput: () => analyze(),
  });

  const meterFill = el('div', { class: 'detect-meter-fill' });
  const meterLabel = el('span', { class: 'detect-meter-label' });
  const meter = el('div', { class: 'detect-meter' }, meterFill, meterLabel);

  const resultEl = el('div', { class: 'detect-result' });
  const explainEl = el('p', { class: 'detect-explain' });
  const wordCountEl = el('p', { class: 'detect-explain' });

  function analyze() {
    const text = textarea.value.trim();
    if (!text) {
      meterFill.style.width = '0%';
      meterFill.style.background = 'var(--tile-hover)';
      meterLabel.textContent = '';
      resultEl.textContent = '';
      explainEl.textContent = '';
      wordCountEl.textContent = '';
      return;
    }

    const score = scoreText(text);
    const pct = Math.round(score.fraction * 100);

    meterFill.style.width = pct + '%';
    meterFill.style.background =
      pct > 60 ? 'var(--good)' : pct > 45 ? 'var(--warn)' : 'var(--bad)';
    meterLabel.textContent = pct + '% green';

    const v = verdictFor(score.fraction, score.total);
    resultEl.textContent = v.label;
    resultEl.style.color = v.color;
    explainEl.textContent = v.explain;
    wordCountEl.textContent = `${score.total} words checked. (Real detectors need about 300 or more words to be reliable.)`;
  }

  const sampleBtns = el(
    'div',
    { class: 'detect-samples' },
    el(
      'button',
      {
        class: 'btn-secondary',
        onclick: () => {
          textarea.value = SAMPLE_WATERMARKED();
          analyze();
        },
      },
      'Try watermarked sample',
    ),
    el(
      'button',
      {
        class: 'btn-secondary',
        onclick: () => {
          textarea.value = SAMPLE_HUMAN;
          analyze();
        },
      },
      'Try human-written sample',
    ),
    el(
      'button',
      {
        class: 'btn-secondary',
        onclick: () => {
          // generate a short watermarked snippet to show unreliability
          const tmpl = TEMPLATES[0];
          const words = generateParagraph(tmpl, true);
          textarea.value = words.map((w) => w.word).join(' ');
          analyze();
        },
      },
      'Try short watermarked text',
    ),
  );

  root.append(textarea, sampleBtns, meter, resultEl, explainEl, wordCountEl);
}
