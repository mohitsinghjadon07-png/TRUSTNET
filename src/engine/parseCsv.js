function splitCsvLine(line) {
  const cells = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"' && line[i + 1] === '"' && quoted) {
      current += '"'; i += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      cells.push(current.trim()); current = "";
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parseCsv(text) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim());
  if (lines.length < 2) throw new Error("The CSV needs a header and at least one data row.");
  const headers = splitCsvLine(lines[0]).map((header) => header.toLowerCase().trim());
  const required = ["timestamp", "username", "source_ip", "success"];
  const missing = required.filter((name) => !headers.includes(name));
  if (missing.length) throw new Error(`Missing required CSV columns: ${missing.join(", ")}`);
  return lines.slice(1).map((line, index) => {
    const values = splitCsvLine(line);
    const row = Object.fromEntries(headers.map((header, i) => [header, values[i] ?? ""]));
    return { ...row, id: String(index + 1), success: row.success };
  });
}
