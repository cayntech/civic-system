import * as XLSX from 'xlsx';

const SAMPLE_HEADERS = [
  'name',
  'location',
  'age',
  'phone_number',
  'gender',
  'opt_in_status',
  'active_status',
];

const SAMPLE_ROWS = [
  ['Amina Hassan', 'Hodan', '28', '+252615768085', 'Male', 'Opted In', 'Active'],
  ['Fadumo Ali', 'Wadajir', '34', '+252619355938', 'Female', '', ''],
  ['Abdi Omar', 'Kismayo', '41', '+252611288878', 'Male', 'Opted Out', 'Active'],
  ['Hodan Jama', 'Hargeisa', '22', '252683891399', 'Male', 'Opted In', 'Inactive'],
  ['Halima Yusuf', 'Baidoa', '30', '0615768085', 'Female', 'Opted In', 'Active'],
];

export function downloadRecipientSampleExcel(): void {
  const wsData = [SAMPLE_HEADERS, ...SAMPLE_ROWS];
  const ws = XLSX.utils.aoa_to_sheet(wsData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Recipients');
  XLSX.writeFile(wb, 'recipients_sample.xlsx');
}

export function isValidExcelFile(file: File): boolean {
  const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
  return extension === '.xlsx' || extension === '.xls';
}
