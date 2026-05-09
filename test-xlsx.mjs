import * as XLSX from 'xlsx';
import fs from 'fs';

const buf = fs.readFileSync('../docs/Data Engineering and AI - Actual Program.xlsx');
const wb = XLSX.read(buf, { type: 'buffer', cellDates: true });
const sheetName = wb.SheetNames[1] || wb.SheetNames[0];
const sheet = wb.Sheets[sheetName];

// Test with raw: false (returns formatted text)
const jsonRawFalse = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, dateNF: 'dd-mm-yyyy' });
console.log("Header row with raw: false:");
console.log(jsonRawFalse[1].slice(7, 20));

// Test with cellDates: true but raw: true (returns JS Date objects)
const jsonCellDates = XLSX.utils.sheet_to_json(sheet, { header: 1 });
console.log("Header row with cellDates: true:");
console.log(jsonCellDates[1].slice(7, 20));

