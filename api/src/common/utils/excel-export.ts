import { StreamableFile } from '@nestjs/common';
import * as XLSX from 'xlsx';

export function formatExportDate(value?: string | Date): string {
  if (!value) return '';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  return new Date(date.getTime() + 3 * 60 * 60 * 1000).toISOString().slice(0, 19).replace('T', ' ');
}

export function excelFile(filename: string, sheetName: string, headers: string[], rows: (string | number)[][]): StreamableFile {
  const workbook = XLSX.utils.book_new();
  const worksheet = XLSX.utils.aoa_to_sheet([headers.map(header => header.toUpperCase()), ...rows]);
  worksheet['!cols'] = headers.map((header, column) => ({
    wch: Math.min(60, Math.max(header.length + 2, ...rows.slice(0, 100).map(row => String(row[column] ?? '').length + 2))),
  }));
  worksheet['!autofilter'] = { ref: worksheet['!ref']! };
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  return new StreamableFile(XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx', compression: true }), {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    disposition: `attachment; filename="${filename}.xlsx"`,
  });
}
