// Excel and PDF files built in the browser from exactly the columns shown on screen.
// The libraries are loaded on first use to keep them out of the initial download.

const fileName = (title, extension) => `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${extension}`;

export async function exportExcel({ title, headers, rows }) {
  const { default: writeXlsxFile } = await import('write-excel-file/browser');
  const data = [
    headers.map((value) => ({ value, fontWeight: 'bold' })),
    ...rows.map((row) => row.map((value) => (typeof value === 'number' ? { value, type: Number } : { value, type: String }))),
  ];
  const columns = headers.map((h, i) => ({ width: Math.min(60, Math.max(h.length, ...rows.map((r) => String(r[i]).length)) + 2) }));
  await writeXlsxFile(data, { columns }).toFile(fileName(title, 'xlsx'));
}

export async function exportPdf({ title, headers, rows }) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const doc = new jsPDF({ orientation: headers.length > 5 ? 'landscape' : 'portrait' });
  doc.text(title, 14, 14);
  autoTable(doc, {
    head: [headers],
    body: rows.map((r) => r.map(String)),
    startY: 20,
    styles: { fontSize: 8, overflow: 'linebreak' },
    headStyles: { fillColor: [36, 87, 167] },
  });
  doc.save(fileName(title, 'pdf'));
}
