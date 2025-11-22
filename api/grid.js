/* api/grid.js */
export default async function handler(req, res) {
  try {
    const input = req.method === 'POST' ? (req.body || {}) : (req.query || {});
    const cells = input.cells || null;
    const gridIn = input.gridDisplay || null;
    const layout = [[3,1,9],[6,7,5],[2,8,4]];
    let gridDisplay;
    if (Array.isArray(gridIn) && gridIn.length === 3) {
      gridDisplay = gridIn;
    } else if (cells && typeof cells === 'object') {
      gridDisplay = layout.map(row => row.map(d => Number(cells[String(d)] || 0)));
    } else if (typeof input.cells === 'string' && input.cells.includes(':')) {
      const pairs = input.cells.split(',').map(p => p.trim());
      const obj = {};
      pairs.forEach(p => { const [k,v] = p.split(':'); if (k && v) obj[k] = Number(v); });
      gridDisplay = layout.map(row => row.map(d => Number(obj[String(d)] || 0)));
    } else {
      return res.status(400).json({ error: 'Provide gridDisplay (3x3 array) or cells (object or encoded "1:3,2:2...").' });
    }

    const cardW = 900, cardH = 360, margin = 24, headerH = 56;
    const gridTop = margin + headerH + 12;
    const innerW = cardW - margin*2;
    const innerH = cardH - margin*2 - headerH;
    const gridW = innerW * 0.86;
    const gridH = innerH - 24;
    const gridLeft = (cardW - gridW) / 2;
    const cellW = gridW / 3;
    const cellH = gridH / 3;
    const escape = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const repeatedDigits = (digit, count) => { if (!count || count <= 0) return ''; const cap = Math.min(count, 4); return String(digit).repeat(cap); };

    let svg = '<?xml version="1.0" encoding="utf-8"?>\n';
    svg += `<svg xmlns="http://www.w3.org/2000/svg" width="${cardW}" height="${cardH}" viewBox="0 0 ${cardW} ${cardH}" role="img" aria-label="Numerology grid card">\n`;
    svg += `<defs><filter id="f1" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="6" stdDeviation="12" flood-color="#000" flood-opacity="0.12"/></filter></defs>\n`;
    svg += `<rect x="${margin}" y="${margin}" rx="10" ry="10" width="${cardW - margin*2}" height="${cardH - margin*2}" fill="#ffffff" stroke="#e6e6e6" stroke-width="1" filter="url(#f1)"/>`;
    const headerX = margin; const headerY = margin; const headerWidth = cardW - margin*2;
    svg += `<rect x="${headerX}" y="${headerY}" width="${headerWidth}" height="${headerH}" rx="8" fill="#138116"/>`;
    svg += `<text x="${cardW/2}" y="${headerY + headerH/2 + 7}" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="20" fill="#ffffff" text-anchor="middle">NATAL</text>`;
    svg += `<g transform="translate(${gridLeft}, ${gridTop})">`;
    svg += `<rect x="0" y="0" width="${gridW}" height="${gridH}" fill="transparent" stroke="#dcd0ff" stroke-width="1" rx="6" />`;

    for (let i = 1; i <= 2; i++) {
      const x = i * cellW; svg += `<line x1="${x}" y1="0" x2="${x}" y2="${gridH}" stroke="#ece8f8" stroke-width="1"/>`;
      const y = i * cellH; svg += `<line x1="0" y1="${y}" x2="${gridW}" y2="${y}" stroke="#ece8f8" stroke-width="1"/>`;
    }

    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const count = Number(gridDisplay[r][c] || 0);
        const digit = layout[r][c];
        const rx = c * cellW; const ry = r * cellH;
        svg += `<text x="${rx + 10}" y="${ry + 18}" font-family="Arial" font-size="12" fill="#9ea0a5">${escape(digit)}</text>`;
        const text = repeatedDigits(digit, count);
        if (text.length > 0) {
          const cx = rx + cellW/2; const cy = ry + cellH/2 + 6;
          svg += `<text x="${cx}" y="${cy}" font-family="Georgia, serif" font-size="${Math.round(cellH*0.36)}" fill="#333333" text-anchor="middle" font-weight="700">${escape(text)}</text>`;
        }
      }
    }

    svg += `</g>`;
    svg += `<text x="${cardW - margin - 6}" y="${cardH - margin - 6}" font-family="Arial" font-size="11" fill="#999" text-anchor="end">Trikal Darshan</text>`;
    svg += `</svg>`;

    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).send(svg);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: String(err) });
  }
}
