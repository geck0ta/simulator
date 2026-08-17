const fs = require("fs");
const p = "C:/Users/ayufa/AppData/Local/Temp/opencode/detect_out2.json";
let buf = fs.readFileSync(p);
let s = buf.toString("utf16le").replace(/^\uFEFF/, "").trim();
try {
  const j = JSON.parse(s);
  console.log("findings:", j.length);
  const bySeverity = {};
  j.forEach(x => { bySeverity[x.severity] = (bySeverity[x.severity] || 0) + 1; });
  console.log("by severity:", JSON.stringify(bySeverity));
  const byFile = {};
  j.forEach(x => {
    const f = x.file.split(/[\\]/).pop();
    byFile[f] = (byFile[f] || 0) + 1;
  });
  console.log("by file:", JSON.stringify(byFile));
  const errs = j.filter(x => x.severity === "error");
  if (errs.length) { console.log("ERRORS:"); errs.forEach(x => console.log(" -", x.antipattern, x.file.split(/[\\]/).pop())); }
} catch (e) {
  console.log("parse failed:", e.message);
  console.log("head:", JSON.stringify(s.slice(0, 120)));
}