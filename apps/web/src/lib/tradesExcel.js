import { pnlOf, pctOf, round2 } from './trades.js';

const MONEY = '#,##0.00 €;[Red]-#,##0.00 €';
const PCT = '0.00%;[Red]-0.00%';

/** Builds and downloads an .xlsx with every trade plus a monthly summary sheet. */
export async function downloadTradesExcel(trades, filename = 'trades.xlsx') {
  const { default: ExcelJS } = await import('exceljs');
  const wb = new ExcelJS.Workbook();
  const sorted = [...trades].sort((a, b) => a.closeDate.localeCompare(b.closeDate));

  const ws = wb.addWorksheet('Operacions', { views: [{ state: 'frozen', ySplit: 1 }] });
  ws.columns = [
    { header: 'Data', width: 12 }, { header: 'Actiu', width: 18 }, { header: 'Tipus', width: 9 },
    { header: 'Invertit (€)', width: 14 }, { header: 'Recuperat (€)', width: 14 },
    { header: 'Guany (€)', width: 13 }, { header: 'Rendiment (%)', width: 14 }, { header: 'Notes', width: 30 },
  ];
  for (const t of sorted) {
    ws.addRow([new Date(`${t.closeDate}T12:00:00`), t.asset, t.type || '', Number(t.invested), Number(t.received), pnlOf(t), pctOf(t) / 100, t.notes || '']);
  }
  ws.getRow(1).font = { bold: true };
  ws.getColumn(1).numFmt = 'dd/mm/yyyy';
  [4, 5, 6].forEach((c) => { ws.getColumn(c).numFmt = MONEY; });
  ws.getColumn(7).numFmt = PCT;
  ws.autoFilter = { from: 'A1', to: 'H1' };

  const months = new Map();
  for (const t of sorted) {
    const k = t.closeDate.slice(0, 7);
    const m = months.get(k) ?? { count: 0, invested: 0, pnl: 0 };
    m.count += 1; m.invested += Number(t.invested); m.pnl += pnlOf(t);
    months.set(k, m);
  }
  const ws2 = wb.addWorksheet('Resum mensual');
  ws2.columns = [
    { header: 'Mes', width: 10 }, { header: 'Operacions', width: 12 },
    { header: 'Invertit (€)', width: 14 }, { header: 'Guany (€)', width: 13 }, { header: 'Rendiment (%)', width: 14 },
  ];
  for (const [k, m] of months) ws2.addRow([k, m.count, round2(m.invested), round2(m.pnl), m.invested ? m.pnl / m.invested : 0]);
  ws2.getRow(1).font = { bold: true };
  [3, 4].forEach((c) => { ws2.getColumn(c).numFmt = MONEY; });
  ws2.getColumn(5).numFmt = PCT;

  const buf = await wb.xlsx.writeBuffer();
  const url = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
