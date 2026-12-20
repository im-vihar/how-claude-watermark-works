// Section 2: Watermark on/off, generate sample paragraphs and compare green-word counts.

import { el } from '../lib/dom.js';
import { generateParagraph, scoreText, TEMPLATES } from '../lib/watermark.js';

function renderWords(generated) {
  const span = el('span');
  for (let i = 0; i < generated.length; i++) {
    const w = generated[i];
    if (w.fixed) {
      span.append((i > 0 ? ' ' : '') + w.word);
    } else {
      const cls = w.green ? 'g' : 'r';
      if (i > 0) span.append(' ');
      span.append(el('span', { class: cls }, w.word));
    }
  }
  return span;
}

function makeBar(greenCount, total) {
  const gPct = total > 0 ? (greenCount / total) * 100 : 50;
  const rPct = 100 - gPct;
  return el(
    'div',
    { class: 'stat-bar' },
    el('div', { class: 'green-part', style: `width:${gPct}%` }),
    el('div', { class: 'red-part', style: `width:${rPct}%` }),
  );
}

export function mountToggle(root) {
  const leftText = el('div', { class: 'sample-text' });
  const leftBar = el('div');
  const leftStat = el('p', { class: 'stat-row' });

  const rightText = el('div', { class: 'sample-text' });
  const rightBar = el('div');
  const rightStat = el('p', { class: 'stat-row' });

  function generate() {
    // pick a random template
    const tmpl = TEMPLATES[Math.floor(Math.random() * TEMPLATES.length)];

    // generate without watermark
    const offWords = generateParagraph(tmpl, false);
    const offText = offWords.map((w) => w.word).join(' ');
    const offScore = scoreText(offText);

    leftText.replaceChildren(renderWords(offWords));
    leftBar.replaceChildren(makeBar(offScore.greenCount, offScore.total));
    leftStat.textContent = `${offScore.greenCount} green / ${offScore.total} total (${Math.round(offScore.fraction * 100)}%)`;

    // generate with watermark
    const onWords = generateParagraph(tmpl, true);
    const onText = onWords.map((w) => w.word).join(' ');
    const onScore = scoreText(onText);

    rightText.replaceChildren(renderWords(onWords));
    rightBar.replaceChildren(makeBar(onScore.greenCount, onScore.total));
    rightStat.textContent = `${onScore.greenCount} green / ${onScore.total} total (${Math.round(onScore.fraction * 100)}%)`;
  }

  const btn = el('button', { onclick: generate }, 'Generate new sample');

  root.append(
    el(
      'div',
      { class: 'toggle-wrap' },
      el(
        'div',
        { class: 'toggle-col' },
        el('h3', {}, 'Without watermark'),
        leftText,
        leftBar,
        leftStat,
      ),
      el(
        'div',
        { class: 'toggle-col' },
        el('h3', {}, 'With watermark'),
        rightText,
        rightBar,
        rightStat,
      ),
    ),
    el('p', { class: 'small muted' }, 'Green words are on the green list for that spot. Red ones are on the red list.'),
    btn,
  );

  generate();
}
