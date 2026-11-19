// Représentations visuelles (SVG) pour comprendre avant de mémoriser :
// - cadres de 10 pour les petites additions,
// - "barres de dizaines" pour les grands nombres,
// - quadrillage de points pour les multiplications.

function svg(w, h, body, label) {
  return `<svg class="vis" viewBox="0 0 ${w} ${h}" width="${w}" role="img" aria-label="${label}">${body}</svg>`;
}

/** Deux cadres de 10 : a en couleur A, b en couleur B (montre bien le passage de la dizaine). */
export function tenFrames(a, b) {
  const total = a + b;
  const frames = Math.max(1, Math.ceil(total / 10));
  const cell = 30;
  const pad = 6;
  const gapF = 18;
  const fw = 5 * cell;
  const fh = 2 * cell;
  const W = frames * fw + (frames - 1) * gapF + pad * 2;
  const H = fh + pad * 2;
  let s = '';
  for (let f = 0; f < frames; f++) {
    const ox = pad + f * (fw + gapF);
    s += `<rect x="${ox}" y="${pad}" width="${fw}" height="${fh}" rx="8" class="frame"/>`;
    for (let i = 0; i < 10; i++) {
      const idx = f * 10 + i;
      const x = ox + (i % 5) * cell;
      const y = pad + Math.floor(i / 5) * cell;
      s += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" class="cell"/>`;
      if (idx < total) {
        s += `<circle cx="${x + cell / 2}" cy="${y + cell / 2}" r="${cell * 0.36}" class="${idx < a ? 'da' : 'db'} pop" style="animation-delay:${idx * 30}ms"/>`;
      }
    }
  }
  return svg(W, H, s, `${a} et ${b}`);
}

/** Colonnes de 10 cubes : dizaines de a, dizaines de b, puis unités qui se complètent. */
export function baseTen(a, b) {
  const u = 13;
  const gap = 5;
  const pad = 6;
  const cols = [];
  for (let i = 0; i < Math.floor(a / 10); i++) cols.push(Array(10).fill('da'));
  for (let i = 0; i < Math.floor(b / 10); i++) cols.push(Array(10).fill('db'));
  const units = [...Array(a % 10).fill('da'), ...Array(b % 10).fill('db')];
  for (let i = 0; i < units.length; i += 10) cols.push(units.slice(i, i + 10));
  const W = pad * 2 + cols.length * (u + gap) - gap;
  const H = pad * 2 + 10 * u;
  let s = '';
  let n = 0;
  cols.forEach((col, ci) => {
    const x = pad + ci * (u + gap);
    col.forEach((cls, i) => {
      const y = pad + (9 - i) * u;
      s += `<rect x="${x}" y="${y + 1}" width="${u - 1}" height="${u - 2}" rx="3" class="${cls} pop" style="animation-delay:${n++ * 12}ms"/>`;
    });
  });
  return svg(Math.max(W, 40), H, s, `${a} et ${b}`);
}

/** rows rangées de cols points (groupés par 5 pour être faciles à compter). */
export function dotArray(rows, cols) {
  const gap = 24;
  const group = 8;
  const pad = 14;
  const x = (j) => pad + j * gap + (j >= 5 ? group : 0);
  const y = (i) => pad + i * gap + (i >= 5 ? group : 0);
  const W = x(cols - 1) + pad;
  const H = y(rows - 1) + pad;
  let s = '';
  let n = 0;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      s += `<circle cx="${x(j)}" cy="${y(i)}" r="9" class="${i % 2 ? 'db' : 'da'} pop" style="animation-delay:${n++ * 15}ms"/>`;
    }
  }
  return svg(W, H, s, `${rows} rangées de ${cols}`) + `<div class="vis-caption">${rows} rangée${rows > 1 ? 's' : ''} de ${cols}</div>`;
}
