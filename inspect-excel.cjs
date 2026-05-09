const XLSX = require('xlsx');
const path = require('path');

const filePath = path.resolve('c:\\Users\\Chaitrika\\Desktop\\ForgeTrack\\docs\\Data Engineering and AI - Actual Program.xlsx');
const workbook = XLSX.readFile(filePath);

console.log("Sheet names:");
console.log(workbook.SheetNames);

workbook.SheetNames.forEach(sheetName => {
  console.log(`\n--- Sheet: ${sheetName} ---`);
  const sheet = workbook.Sheets[sheetName];
  const json = XLSX.utils.sheet_to_json(sheet, { header: 1 });
  console.log("First 10 rows:");
  console.log(json.slice(0, 10));
});
