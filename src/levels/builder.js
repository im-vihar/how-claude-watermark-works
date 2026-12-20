// Section 1: Sentence builder, pick between equal synonyms, see green/red lists.

import { el } from '../lib/dom.js';
import { splitGreenRed } from '../lib/watermark.js';

const STEPS = [
  {
    before: 'The',
    choices: ['research', 'study', 'investigation', 'analysis'],
    after: ' shows that AI can produce realistic text.',
  },
  {
    before: 'The research shows that AI can produce',
    choices: ['realistic', 'convincing', 'natural', 'lifelike'],
    after: ' text.',
  },
  {
    before: 'The research shows that AI can',
    choices: ['produce', 'generate', 'create', 'write'],
    after: ' realistic text.',
  },
  {
    before: 'A watermark',
    choices: ['slightly', 'subtly', 'gently', 'quietly'],
    after: ' pushes the AI toward green-list words.',
  },
  {
    before: 'A watermark slightly pushes the AI toward',
    choices: ['preferred', 'favored', 'chosen', 'green-list'],
    after: ' words.',
  },
];

export function mountBuilder(root) {
  let stepIdx = 0;
  let greenPicks = 0;

  const progressEl = el('p', { class: 'muted small' });
  const sentenceEl = el('div', { class: 'builder-sentence' });
  const choicesEl = el('div', { class: 'builder-choices' });
  const listsEl = el('div', { class: 'builder-lists' });
  const statusEl = el('p', { class: 'builder-status' });

  function renderStep() {
    const step = STEPS[stepIdx];
    progressEl.textContent = 'step ' + (stepIdx + 1) + ' of ' + STEPS.length;
    sentenceEl.textContent = step.before + ' ___' + step.after;

    // compute green/red split from context (the "before" text)
    const contextWords = step.before.toLowerCase().split(/\s+/);
    const context = contextWords.slice(-2).join(' ');
    const { green, red } = splitGreenRed(step.choices, context);

    choicesEl.replaceChildren();
    listsEl.replaceChildren();
    statusEl.textContent = 'Pick a word for the blank:';

    for (const word of step.choices) {
      const isGreen = green.includes(word);
      const btn = el(
        'button',
        {
          class: 'word-btn ' + (isGreen ? 'green' : 'red'),
          onclick: () => pickWord(word, isGreen),
        },
        word,
      );
      choicesEl.append(btn);
    }

    // show green/red lists
    const greenList = el('ul');
    for (const w of green) greenList.append(el('li', {}, w));
    const redList = el('ul');
    for (const w of red) redList.append(el('li', {}, w));

    listsEl.append(
      el(
        'div',
        {},
        el('span', { class: 'green-label' }, 'Green list'),
        el('span', { class: 'small muted' }, ' (the watermark leans toward these)'),
        greenList,
      ),
      el(
        'div',
        {},
        el('span', { class: 'red-label' }, 'Red list'),
        el('span', { class: 'small muted' }, ' (the watermark avoids these)'),
        redList,
      ),
    );
  }

  function pickWord(word, isGreen) {
    if (isGreen) greenPicks++;
    const step = STEPS[stepIdx];
    sentenceEl.textContent =
      step.before + ' ' + word + step.after;
    statusEl.innerHTML = isGreen
      ? '<span class="ok">That\'s a green-list word. A watermarked AI would lean toward this one.</span>'
      : '<span class="bad">That\'s a red-list word. A watermarked AI would avoid it if it could.</span>';

    // disable all buttons
    for (const btn of choicesEl.querySelectorAll('button')) {
      btn.disabled = true;
      if (btn.textContent === word) btn.classList.add('picked');
    }

    // show next button after a moment
    setTimeout(() => {
      if (stepIdx < STEPS.length - 1) {
        choicesEl.append(
          el(
            'button',
            {
              onclick: () => {
                stepIdx++;
                renderStep();
              },
            },
            'Next',
          ),
        );
      } else {
        progressEl.textContent = '';
        statusEl.innerHTML +=
          '<br><span class="muted">You picked ' + greenPicks + ' green-list words out of ' + STEPS.length + '. That\'s the whole idea. At every word, the watermark nudges toward green-list synonyms. The text reads the same either way.</span>';
      }
    }, 300);
  }

  const resetBtn = el(
    'button',
    {
      class: 'btn-secondary',
      onclick: () => {
        stepIdx = 0;
        greenPicks = 0;
        renderStep();
      },
    },
    'Again',
  );

  root.append(progressEl, sentenceEl, choicesEl, statusEl, listsEl, resetBtn);
  renderStep();
}
