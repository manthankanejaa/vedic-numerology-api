// /api/compute.js
export default async function handler(req, res) {
  try {
    if (req.method !== "POST") {
      res.setHeader("Allow", "POST");
      return res.status(405).json({ error: "Method not allowed. Use POST." });
    }
    const body = req.body || {};
    const dob = body.dob || body.date || body.birthDate;
    if (!dob || typeof dob !== "string") {
      return res
        .status(400)
        .json({ error: 'Missing dob. Provide "dob" as "YYYY-MM-DD".' });
    }

    const pad2 = (s) => String(s).padStart(2, "0");
    const parts = dob.split("-");
    let day, month, year;
    if (parts.length === 3) {
      [year, month, day] = parts;
    } else {
      const nums = dob.match(/\d+/g) || [];
      if (nums.length >= 3) [year, month, day] = nums.slice(0, 3);
      else
        return res
          .status(400)
          .json({ error: 'dob format not recognized. Use "YYYY-MM-DD".' });
    }
    day = pad2(Number(day));
    month = pad2(Number(month));
    year = String(year);

    // helpers
    const toDigits = (s) =>
      String(s)
        .split("")
        .map((d) => parseInt(d, 10));
    const sumDigits = (arr) =>
      arr.reduce((s, v) => s + (Number.isFinite(v) ? v : 0), 0);
    const reduceToSingle = (n) => {
      let s = Math.abs(Math.floor(n));
      while (s > 9)
        s = String(s)
          .split("")
          .reduce((a, d) => a + Number(d), 0);
      return s;
    };

    // --- Full (for destiny only) ---
    const digitsString = `${day}${month}${year}`; // DDMMYYYY
    const digitsArray = toDigits(digitsString);
    const digitsTotal = sumDigits(digitsArray);
    const digitsReduced = reduceToSingle(digitsTotal); // Destiny (uses century)

    // --- No-century base (for grids & yogas) ---
    const lastTwo = year.slice(-2);
    const digitsStringNoCentury = `${day}${month}${lastTwo}`; // DDMMYY
    const digitsArrayNoCentury = toDigits(digitsStringNoCentury);

    // base counts for no-century
    const cellsNoCentury = {};
    for (let i = 1; i <= 9; i++) cellsNoCentury[i] = 0;
    digitsArrayNoCentury.forEach((d) => {
      if (d >= 1 && d <= 9) cellsNoCentury[d] = (cellsNoCentury[d] || 0) + 1;
    });

    // compute basic (day reduced standard)
    const dayDigits = toDigits(day); // [d0,d1]
    const basicReduced = reduceToSingle(sumDigits(dayDigits)); // baseline basic

    // augmentation function (final rule)
    function augmentForGrid(baseCellsObj, dayStr, basic, destiny) {
      const out = JSON.parse(JSON.stringify(baseCellsObj));
      const d0 = parseInt(dayStr[0], 10);
      const d1 = parseInt(dayStr[1], 10);

      // CASE A: zero present in day (0X or X0) => DO NOT add Basic, only add Destiny
      if (d0 === 0 || d1 === 0) {
        if (destiny >= 1 && destiny <= 9)
          out[destiny] = (out[destiny] || 0) + 1;
        return out;
      }

      // CASE B: both day digits non-zero (XX)
      // Add Basic once (reduced d0+d1), DO NOT re-add day digits (they are in base already)
      if (basic >= 1 && basic <= 9) out[basic] = (out[basic] || 0) + 1;
      // Always add Destiny
      if (destiny >= 1 && destiny <= 9) out[destiny] = (out[destiny] || 0) + 1;
      return out;
    }

    const cellsNoCenturyWithBD = augmentForGrid(
      cellsNoCentury,
      day,
      basicReduced,
      digitsReduced
    );

    const gridDisplayNoCenturyWithBD = [
      [
        cellsNoCenturyWithBD[3],
        cellsNoCenturyWithBD[1],
        cellsNoCenturyWithBD[9],
      ],
      [
        cellsNoCenturyWithBD[6],
        cellsNoCenturyWithBD[7],
        cellsNoCenturyWithBD[5],
      ],
      [
        cellsNoCenturyWithBD[2],
        cellsNoCenturyWithBD[8],
        cellsNoCenturyWithBD[4],
      ],
    ];

    // Keep backwards-compatible full fields too (unchanged)
    // Also include metadata to prevent consumer mistakes
    const response = {
      // Full-year fields (destiny comes from these)
      digitsString,
      digitsArray,
      digitsTotal,
      digitsReduced, // DESTINY (from full YYYY)

      // Basic
      basicReduced, // day reduced baseline

      // No-century (authoritative for grids & yogas)
      digitsStringNoCentury,
      digitsArrayNoCentury,
      cellsNoCentury, // base counts from DDMMYY (use for raw checks)
      cellsNoCenturyWithBD, // USE THIS for yogas & grid-based rules (no-century + augmentation)
      gridDisplayNoCenturyWithBD, // 3x3 layout in your order (3 1 9 / 6 7 5 / 2 8 4)

      // helper/meta
      _meta: { day, month, year, dayDigits },
    };

    return res.status(200).json(response);
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .json({ error: "Internal server error", details: String(err) });
  }
}
