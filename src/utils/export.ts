export type ExportRow = Record<string, string | number>;

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportCsv(rows: ExportRow[], filename: string) {
  if (rows.length === 0) return;

  const headers = Object.keys(rows[0]);
  const escapeCell = (value: string | number) => {
    const text = String(value);
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const csv = [
    headers.join(","),
    ...rows.map((row) => headers.map((header) => escapeCell(row[header])).join(",")),
  ].join("\n");

  downloadBlob(
    new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" }),
    filename,
  );
}

function escapeHtml(value: string | number) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function sheetToTable(sheetName: string, rows: ExportRow[]) {
  if (rows.length === 0) {
    return `<h2>${escapeHtml(sheetName)}</h2><p>无数据</p>`;
  }

  const headers = Object.keys(rows[0]);
  const headerHtml = headers.map((header) => `<th>${escapeHtml(header)}</th>`).join("");
  const bodyHtml = rows
    .map(
      (row) =>
        `<tr>${headers
          .map((header) => `<td>${escapeHtml(row[header] ?? "")}</td>`)
          .join("")}</tr>`,
    )
    .join("");

  return `<h2>${escapeHtml(sheetName)}</h2><table><thead><tr>${headerHtml}</tr></thead><tbody>${bodyHtml}</tbody></table>`;
}

export function exportExcel(sheets: Record<string, ExportRow[]>, filename: string) {
  const content = Object.entries(sheets)
    .map(([sheetName, rows]) => sheetToTable(sheetName, rows))
    .join("<br />");
  const html = `<!doctype html><html><head><meta charset="UTF-8" /><style>body{font-family:Arial,'Microsoft YaHei',sans-serif;}table{border-collapse:collapse;margin-bottom:24px;}th,td{border:1px solid #d0d7de;padding:8px 10px;text-align:left;}th{background:#f6f8fa;}</style></head><body>${content}</body></html>`;
  const safeFilename = filename.endsWith(".xls") ? filename : filename.replace(/\.[^.]+$/, ".xls");

  downloadBlob(
    new Blob([html], { type: "application/vnd.ms-excel;charset=utf-8;" }),
    safeFilename,
  );
}
