(function () {
  "use strict";

  // RFC 4180 reader mirroring Python csv.reader defaults (comma, double quote, doubled quotes).
  function parseCsv(text) {
    var rows = [];
    var row = [];
    var field = "";
    var inQuotes = false;
    var i = 0;
    var n = text.length;
    if (n && text.charCodeAt(0) === 0xfeff) { i = 1; }
    while (i < n) {
      var ch = text[i];
      if (inQuotes) {
        if (ch === '"') {
          if (text[i + 1] === '"') { field += '"'; i += 2; continue; }
          inQuotes = false; i += 1; continue;
        }
        field += ch; i += 1; continue;
      }
      if (ch === '"' && field === "") { inQuotes = true; i += 1; continue; }
      if (ch === ",") { row.push(field); field = ""; i += 1; continue; }
      if (ch === "\r" || ch === "\n") {
        if (ch === "\r" && text[i + 1] === "\n") { i += 1; }
        row.push(field); field = "";
        rows.push(row); row = [];
        i += 1; continue;
      }
      field += ch; i += 1;
    }
    if (field !== "" || row.length) { row.push(field); rows.push(row); }
    return rows;
  }

  // Python csv.writer default quoting (QUOTE_MINIMAL) with CRLF rows.
  function csvField(value) {
    if (/[",\r\n]/.test(value)) {
      return '"' + value.replace(/"/g, '""') + '"';
    }
    return value;
  }

  function serializeCsv(rows) {
    if (!rows.length) { return ""; }
    return rows.map(function (row) {
      return row.map(csvField).join(",");
    }).join("\r\n") + "\r\n";
  }

  // Same rules as clean_rows() in clean_data.py: header kept as-is, strip every
  // cell, drop all-empty rows, optionally lowercase cells containing "@",
  // optionally drop exact duplicate rows after cleaning.
  function cleanRows(rows, dedupe, lowerEmails) {
    if (!rows.length) {
      return { header: null, out: [], blank: 0, dupes: 0 };
    }
    var header = rows[0];
    var out = [];
    var seen = Object.create(null);
    var blank = 0;
    var dupes = 0;
    for (var r = 1; r < rows.length; r++) {
      var cells = rows[r].map(function (c) { return c.trim(); });
      var isEmpty = true;
      for (var c = 0; c < cells.length; c++) {
        if (cells[c] !== "") { isEmpty = false; break; }
      }
      if (isEmpty) { blank += 1; continue; }
      if (lowerEmails) {
        cells = cells.map(function (v) { return v.indexOf("@") !== -1 ? v.toLowerCase() : v; });
      }
      if (dedupe) {
        var key = JSON.stringify(cells);
        if (seen[key]) { dupes += 1; continue; }
        seen[key] = true;
      }
      out.push(cells);
    }
    return { header: header, out: out, blank: blank, dupes: dupes };
  }

  var input = document.getElementById("demo-in");
  var output = document.getElementById("demo-out");
  var stats = document.getElementById("demo-stats");
  var runBtn = document.getElementById("demo-run");
  var copyBtn = document.getElementById("demo-copy");
  var dedupeBox = document.getElementById("demo-dedupe");
  var lowerBox = document.getElementById("demo-lower");
  if (!input || !output || !stats || !runBtn || !copyBtn || !dedupeBox || !lowerBox) {
    return;
  }

  var currentOutput = "";

  function run() {
    var rows = parseCsv(input.value);
    var result = cleanRows(rows, dedupeBox.checked, lowerBox.checked);
    var all = result.header ? [result.header].concat(result.out) : [];
    currentOutput = serializeCsv(all);
    output.value = currentOutput;
    if (!rows.length) {
      stats.textContent = "Paste a CSV to clean.";
      return;
    }
    var dropped = result.blank + result.dupes;
    stats.textContent = result.out.length + " data rows kept, " + dropped +
      " dropped (" + result.blank + " blank, " + result.dupes + " duplicate).";
  }

  runBtn.addEventListener("click", run);
  dedupeBox.addEventListener("change", run);
  lowerBox.addEventListener("change", run);
  input.addEventListener("input", run);

  copyBtn.addEventListener("click", async function () {
    if (!currentOutput) { return; }
    try {
      await navigator.clipboard.writeText(currentOutput);
      copyBtn.textContent = "Copied";
    } catch (e) {
      output.select();
      copyBtn.textContent = "Select & copy";
    }
    setTimeout(function () { copyBtn.textContent = "Copy output"; }, 1500);
  });

  run();

  // Test hook for the local verification flow; not used by the page UI.
  window.__csvDemo = { parseCsv: parseCsv, cleanRows: cleanRows, serializeCsv: serializeCsv };
})();
