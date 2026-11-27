const fs = require('fs');
const path = require('path');

// Let's search all files for any elements with 2 items in a container,
// or let's inspect the DOM tree of Step components inside ProjectDetailView,
// e.g. Step1Enquiry, Step2SiteVisit, Step3Quotation, Step4Planning, Step5DailyOperations, Step6ExtraWorkPayments, Step7CompletionSettlement!
const files = [];
function getFiles(dir) {
  for (const item of fs.readdirSync(dir)) {
    const full = path.join(dir, item);
    if (fs.statSync(full).isDirectory()) getFiles(full);
    else if (item.endsWith('.tsx')) files.push(full);
  }
}
getFiles('src');
console.log('Total TSX files:', files.length);

for (const f of files) {
  const content = fs.readFileSync(f, 'utf8');
  // Look for files with multiple sections
}
