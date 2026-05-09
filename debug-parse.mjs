import * as XLSX from 'xlsx';
import fs from 'fs';

const buf = fs.readFileSync('../docs/Data Engineering and AI - Actual Program.xlsx');
const wb = XLSX.read(buf, { type: 'buffer' });
const sheetName = wb.SheetNames[1] || wb.SheetNames[0]; // The actual data is probably in 'n8n links can be found here'
console.log("Using sheet:", sheetName);
const sheet = wb.Sheets[sheetName];
const json = XLSX.utils.sheet_to_json(sheet, { header: 1 });

console.log("First 15 rows:");
console.log(json.slice(0, 15));
