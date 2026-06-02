import * as XLSX from 'xlsx';

const SAMPLE_HEADERS = [
  'name',
  'phone_number',
  'language_code',
  'gender',
  'opt_in_status',
  'active_status',
];

const SAMPLE_ROWS = [
  ['Amina Hassan', '+252615768085', 'SO', 'Male', 'Opted In', 'Active'],
  ['Fadumo Ali', '+252619355938', 'SO', 'Female', '', ''],
  ['Abdi Omar', '+252611288878', 'SO', 'Male', 'Opted Out', 'Active'],
  ['Hodan Jama', '252683891399', 'SO', 'Male', 'Opted In', 'Inactive'],
  ['Halima Yusuf', '0615768085', 'EN', 'Female', 'Opted In', 'Active'],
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
