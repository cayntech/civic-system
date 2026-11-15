import * as XLSX from 'xlsx';
import { excelFile, formatExportDate } from './excel-export';

describe('full Excel files', () => {
  it('keeps all 33,506 rows, uppercase headers, phone text, and Somali content', async () => {
    const rows = Array.from({ length: 33506 }, (_, index) => [String(index), '+252610000001', 'Diiwaangelinta codbixiyeyaasha']);
    const file = excelFile('SMS_Transmission_Logs', 'SMS Transmission Logs', ['Record', 'Phone Number', 'Message Content'], rows);
    const chunks: Buffer[] = [];
    for await (const chunk of file.getStream()) chunks.push(Buffer.from(chunk));
    const workbook = XLSX.read(Buffer.concat(chunks), { type: 'buffer' });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1 });
    expect(data).toHaveLength(33507);
    expect(data[0]).toEqual(['RECORD', 'PHONE NUMBER', 'MESSAGE CONTENT']);
    expect(data[33506]).toEqual(rows[33505]);
    expect(sheet.B2.t).toBe('s');
    expect(file.getHeaders().disposition).toContain('SMS_Transmission_Logs.xlsx');
  });

  it('exports headers for an empty report and formats dates in Mogadishu time', async () => {
    const file = excelFile('Recipients', 'Recipients', ['Name', 'Phone Number'], []);
    const chunks: Buffer[] = [];
    for await (const chunk of file.getStream()) chunks.push(Buffer.from(chunk));
    const workbook = XLSX.read(Buffer.concat(chunks), { type: 'buffer' });
    expect(workbook.Sheets.Recipients.A1.v).toBe('NAME');
    expect(formatExportDate('2026-09-30T22:00:00Z')).toBe('2026-10-01 01:00:00');
    expect(formatExportDate()).toBe('');
  });
});
