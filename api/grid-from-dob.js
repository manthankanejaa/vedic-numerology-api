/* api/grid-from-dob.js */
export default async function handler(req, res) {
  try {
    if (req.method !== "POST") {
      res.setHeader("Allow", "POST");
      return res.status(405).json({ error: "Use POST with { \"dob\": \"YYYY-MM-DD\" }" });
    }
    const body = req.body || {};
    const dob = (body.dob || body.date || body.birthDate);
    if (!dob || typeof dob !== "string") return res.status(400).json({ error: "Missing dob. Provide \"dob\" as \"YYYY-MM-DD\"." });

    const pad2 = s => String(s).padStart(2, "0");
    const parts = dob.split("-");
    let day, month, year;
    if (parts.length === 3) {
      [year, month, day] = parts;
    } else {
      const nums = dob.match(/\d+/g) || [];
      if (nums.length >= 3) [year, month, day] = nums.slice(0,3);
      else return res.status(400).json({ error: "dob format not recognized. Use \"YYYY-MM-DD\"." });
    }
    day = pad2(Number(day)); month = pad2(Number(month)); year = String(year);

    const toDigits = s => String(s).split("").map(d => parseInt(d,10));
    const sumDigits = arr => arr.reduce((s,v) => s + (Number.isFinite(v)?v:0), 0);
    const reduceToSingle = n => { let s = Math.abs(Math.floor(n)); while (s > 9) s = String(s).split("").reduce((a,d)=>a+Number(d),0); return s; };

    const digitsString = `${day}${month}${year}`;
    const digitsArray = toDigits(digitsString);
    const digitsTotal = sumDigits(digitsArray);
    const digitsReduced = reduceToSingle(digitsTotal);

    const lastTwo = year.slice(-2);
    const digitsStringNoCentury = `${day}${month}${lastTwo}`;
    const digitsArrayNoCentury = toDigits(digitsStringNoCentury);
    const cellsNoCentury = {}; for (let i=1;i<=9;i++) cellsNoCentury[i]=0;
    digitsArrayNoCentury.forEach(d => { if (d>=1 && d<=9) cellsNoCentury[d] = (cellsNoCentury[d]||0)+1; });

    const dayDigits = toDigits(day);
    const basicReduced = reduceToSingle(sumDigits(dayDigits));

    function augmentForGrid(baseCellsObj, dayStr, basic, destiny) {
      const out = JSON.parse(JSON.stringify(baseCellsObj));
      const d0 = parseInt(dayStr[0], 10);
      const d1 = parseInt(dayStr[1], 10);
      if (d0 === 0 || d1 === 0) {
        if (destiny >=1 && destiny <=9) out[destiny] = (out[destiny]||0) + 1;
        return out;
      }
      if (basic >=1 && basic <=9) out[basic] = (out[basic]||0) + 1;
      if (destiny >=1 && destiny <=9) out[destiny] = (out[destiny]||0) + 1;
      return out;
    }

    const cellsNoCenturyWithBD = augmentForGrid(cellsNoCentury, day, basicReduced, digitsReduced);
    const encodedCells = Object.keys(cellsNoCenturyWithBD).map(k => `${k}:${cellsNoCenturyWithBD[k]}`).join(",");

    // local uploaded asset path (kept as provided)
    const uploadedGridPath = "/mnt/data/e7b6a41b-b0b2-453e-b4ae-003e7c525e07.png";
    const gridApiUrl = `${getBaseUrl(req)}/api/grid?cells=${encodeURIComponent(encodedCells)}`;

    const response = {
      success: true,
      dob,
      numerology: {
        digitsString,
        digitsArray,
        digitsTotal,
        digitsReduced,
        basicReduced,
        digitsStringNoCentury,
        digitsArrayNoCentury,
        cellsNoCentury,
        cellsNoCenturyWithBD
      },
      imageUrl: uploadedGridPath,
      gridApiUrl
    };

    return res.status(200).json(response);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: String(err) });
  }
}

function getBaseUrl(req) {
  const host = req.headers['x-forwarded-host'] || req.headers['host'];
  const proto = (req.headers['x-forwarded-proto'] || 'http');
  if (!host) return '';
  return `${proto}://${host}`;
}
