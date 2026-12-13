/**
 * Combines all generated Excel reports and Load Test summary into a single
 * master Excel workbook:
 *   master-test-and-security-report.xlsx
 *
 * Sheets:
 *   1. Overall Summary
 *   2. Selenium Test Cases (319 cases)
 *   3. Appium Test Cases (320 cases)
 *   4. Security Findings (10 findings)
 *   5. Endpoint Inventory (10 endpoints)
 *   6. Dependency Vulnerabilities (7 dependencies)
 *   7. Load Test Summary
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT_DIR = path.resolve(__dirname, '../..');
const SELENIUM_XLSX = path.join(ROOT_DIR, 'selenium-tests', 'login-test-cases.xlsx');
const APPIUM_XLSX = path.join(ROOT_DIR, 'appium-tests', 'appium-test-cases.xlsx');
const SECURITY_XLSX = path.join(ROOT_DIR, 'Vulnerability Test Results', 'findings.xlsx');
const LOAD_MD = path.join(ROOT_DIR, 'Vulnerability Test Results', 'load-test-summary.md');
const OUTPUT_XLSX = path.join(ROOT_DIR, 'master-test-and-security-report.xlsx');

// --- Minimal ZIP Reader (extracts specific XML entries from existing .xlsx files) ---
function readZipEntries(filePath) {
  const buf = fs.readFileSync(filePath);
  const entries = {};
  let offset = 0;
  while (offset + 30 <= buf.length) {
    const sig = buf.readUInt32LE(offset);
    if (sig !== 0x04034b50) break;
    const compMethod = buf.readUInt16LE(offset + 8);
    const compSize = buf.readUInt32LE(offset + 18);
    const nameLen = buf.readUInt16LE(offset + 26);
    const extraLen = buf.readUInt16LE(offset + 28);
    const name = buf.slice(offset + 30, offset + 30 + nameLen).toString('utf8');
    const dataStart = offset + 30 + nameLen + extraLen;
    const compData = buf.slice(dataStart, dataStart + compSize);
    const rawData = compMethod === 8 ? zlib.inflateRawSync(compData) : compData;
    entries[name] = rawData.toString('utf8');
    offset = dataStart + compSize;
  }
  return entries;
}

function decodeXml(str) {
  return str
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&');
}

function parseSheetRows(xml) {
  const rows = [];
  const rowMatches = xml.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g);
  for (const rm of rowMatches) {
    const rowCells = [];
    const cellMatches = rm[1].matchAll(/<c[^>]*>([\s\S]*?)<\/c>/g);
    for (const cm of cellMatches) {
      const tMatch = cm[1].match(/<t[^>]*>([\s\S]*?)<\/t>/);
      const vMatch = cm[1].match(/<v>([\s\S]*?)<\/v>/);
      if (tMatch) rowCells.push(decodeXml(tMatch[1]));
      else if (vMatch) rowCells.push(Number(vMatch[1]));
      else rowCells.push('');
    }
    rows.push(rowCells);
  }
  return rows;
}

// --- Pure-Node ZIP/XLSX Writer ---
function escXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function colName(idx) {
  let s = '';
  let n = idx + 1;
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function cellXml(ref, val, styleId = 0) {
  if (val && typeof val === 'object' && val.f) {
    return `<c r="${ref}" s="${styleId}"><f>${escXml(val.f)}</f></c>`;
  }
  if (typeof val === 'number' && !Number.isNaN(val)) {
    return `<c r="${ref}" s="${styleId}"><v>${val}</v></c>`;
  }
  return `<c r="${ref}" t="inlineStr" s="${styleId}"><is><t xml:space="preserve">${escXml(val ?? '')}</t></is></c>`;
}

function buildSheetXml(rows, colWidths, options = {}) {
  const colsXml = colWidths
    .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
    .join('');

  const freezeXml = options.freezeTopRow
    ? '<sheetViews><sheetView tabSelected="1" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
    : '<sheetViews><sheetView tabSelected="1" workbookViewId="0"/></sheetViews>';

  const rowsXml = rows
    .map((row, rIdx) => {
      const rNum = rIdx + 1;
      const ht = row.height ? ` ht="${row.height}" customHeight="1"` : '';
      const cells = row.cells
        .map((c, cIdx) => {
          if (c === null || c === undefined) return '';
          const ref = `${colName(cIdx)}${rNum}`;
          const style = c && typeof c === 'object' && 's' in c ? c.s : row.defaultStyle || 0;
          const v = c && typeof c === 'object' && 'v' in c ? c.v : c;
          return cellXml(ref, v, style);
        })
        .join('');
      return `<row r="${rNum}"${ht}>${cells}</row>`;
    })
    .join('');

  const mergeXml = options.merges && options.merges.length
    ? `<mergeCells count="${options.merges.length}">${options.merges
        .map((m) => `<mergeCell ref="${m}"/>`)
        .join('')}</mergeCells>`
    : '';

  const autoFilterXml = options.autoFilter ? `<autoFilter ref="${options.autoFilter}"/>` : '';

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  ${freezeXml}
  <cols>${colsXml}</cols>
  <sheetData>${rowsXml}</sheetData>
  ${mergeXml}
  ${autoFilterXml}
</worksheet>`;
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function createZip(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const { name, content } of entries) {
    const nameBuf = Buffer.from(name, 'utf8');
    const rawBuf = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8');
    const compBuf = zlib.deflateRawSync(rawBuf);
    const crc = crc32(rawBuf);

    const localHdr = Buffer.alloc(30);
    localHdr.writeUInt32LE(0x04034b50, 0);
    localHdr.writeUInt16LE(20, 4);
    localHdr.writeUInt16LE(0, 6);
    localHdr.writeUInt16LE(8, 8);
    localHdr.writeUInt16LE(0, 10);
    localHdr.writeUInt16LE(0, 12);
    localHdr.writeUInt32LE(crc, 14);
    localHdr.writeUInt32LE(compBuf.length, 18);
    localHdr.writeUInt32LE(rawBuf.length, 22);
    localHdr.writeUInt16LE(nameBuf.length, 26);
    localHdr.writeUInt16LE(0, 28);
    localParts.push(localHdr, nameBuf, compBuf);

    const centralHdr = Buffer.alloc(46);
    centralHdr.writeUInt32LE(0x02014b50, 0);
    centralHdr.writeUInt16LE(20, 4);
    centralHdr.writeUInt16LE(20, 6);
    centralHdr.writeUInt16LE(0, 8);
    centralHdr.writeUInt16LE(8, 10);
    centralHdr.writeUInt16LE(0, 12);
    centralHdr.writeUInt16LE(0, 14);
    centralHdr.writeUInt32LE(crc, 16);
    centralHdr.writeUInt32LE(compBuf.length, 20);
    centralHdr.writeUInt32LE(rawBuf.length, 24);
    centralHdr.writeUInt16LE(nameBuf.length, 28);
    centralHdr.writeUInt16LE(0, 30);
    centralHdr.writeUInt16LE(0, 32);
    centralHdr.writeUInt16LE(0, 34);
    centralHdr.writeUInt16LE(0, 36);
    centralHdr.writeUInt32LE(0, 38);
    centralHdr.writeUInt32LE(offset, 42);
    centralParts.push(centralHdr, nameBuf);
    offset += localHdr.length + nameBuf.length + compBuf.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralBuf, eocd]);
}

function toStyledTableRows(rawRows, centerCols = [], rowHeight = 38) {
  return rawRows.map((cells, rIdx) => {
    if (rIdx === 0) {
      return { height: 28, defaultStyle: 1, cells };
    }
    const z = rIdx % 2 === 0;
    return {
      height: rowHeight,
      cells: cells.map((v, cIdx) => ({
        v,
        s: centerCols.includes(cIdx) ? (z ? 7 : 5) : (z ? 6 : 0),
      })),
    };
  });
}

function parseLoadSummary() {
  if (!fs.existsSync(LOAD_MD)) {
    return [['Metric', 'Value'], ['Status', 'Load test summary not found']];
  }
  const md = fs.readFileSync(LOAD_MD, 'utf8');
  const rows = [['Metric', 'Value']];
  for (const line of md.split(/\r?\n/)) {
    const m = line.match(/^-\s+\*\*(.+?):\*\*\s+(.+)$/);
    if (m) rows.push([m[1].trim(), m[2].replace(/`/g, '').trim()]);
  }
  return rows;
}

function combineAll() {
  const selEntries = readZipEntries(SELENIUM_XLSX);
  const appEntries = readZipEntries(APPIUM_XLSX);
  const secEntries = readZipEntries(SECURITY_XLSX);

  const selRows = parseSheetRows(selEntries['xl/worksheets/sheet2.xml']);
  const appRows = parseSheetRows(appEntries['xl/worksheets/sheet2.xml']);
  const secFindingsRows = parseSheetRows(secEntries['xl/worksheets/sheet1.xml']);
  const endpointRows = parseSheetRows(secEntries['xl/worksheets/sheet2.xml']);
  const depRows = parseSheetRows(secEntries['xl/worksheets/sheet3.xml']);
  const loadRows = parseLoadSummary();

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="1"><numFmt numFmtId="164" formatCode="0.0%"/></numFmts>
  <fonts count="5">
    <font><sz val="10"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="15"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF1F4E78"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><name val="Calibri"/></font>
  </fonts>
  <fills count="6">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1F4E78"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF5F8FC"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF2F5597"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFD9E1F2"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFD0D7DE"/></left>
      <right style="thin"><color rgb="FFD0D7DE"/></right>
      <top style="thin"><color rgb="FFD0D7DE"/></top>
      <bottom style="thin"><color rgb="FFD0D7DE"/></bottom>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="12">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="2" fillId="2" borderId="1" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="3" fillId="0" borderId="0" applyFont="1"/>
    <xf numFmtId="0" fontId="4" fillId="0" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="3" borderId="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="3" borderId="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="1" fillId="4" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="4" fillId="5" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="164" fontId="4" fillId="5" borderId="1" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
  </cellXfs>
</styleSheet>`;

  const selLast = selRows.length;
  const appLast = appRows.length;
  const secLast = secFindingsRows.length;
  const endLast = endpointRows.length;
  const depLast = depRows.length;

  const summaryRows = [
    { height: 34, cells: [{ v: 'PulseGuard / Internship Finder - Master QA & Security Report', s: 2 }, { v: '', s: 2 }, { v: '', s: 2 }] },
    { cells: [] },
    { cells: [{ v: 'Consolidated Test & Security Metrics', s: 3 }] },
    { height: 24, cells: [{ v: 'Suite / Category', s: 8 }, { v: 'Total Count', s: 8 }, { v: 'Automated / Status', s: 8 }] },
    { height: 22, cells: [{ v: 'Selenium Web E2E Test Cases', s: 4 }, { v: { f: `COUNTA('Selenium Test Cases'!A2:A${selLast})` }, s: 5 }, { v: { f: `COUNTIF('Selenium Test Cases'!M2:M${selLast},"Automated*")` }, s: 5 }] },
    { height: 22, cells: [{ v: 'Appium Android E2E Test Cases', s: 4 }, { v: { f: `COUNTA('Appium Test Cases'!A2:A${appLast})` }, s: 5 }, { v: { f: `COUNTIF('Appium Test Cases'!M2:M${appLast},"Automated*")` }, s: 5 }] },
    { height: 22, cells: [{ v: 'Combined E2E Test Cases', s: 9 }, { v: { f: 'SUM(B5:B6)' }, s: 9 }, { v: { f: 'SUM(C5:C6)' }, s: 9 }] },
    { cells: [] },
    { cells: [{ v: 'Security & API Inventory Overview', s: 3 }] },
    { height: 24, cells: [{ v: 'Security Metric', s: 8 }, { v: 'Count', s: 8 }, { v: 'Notes', s: 8 }] },
    { height: 22, cells: [{ v: 'Critical Findings', s: 4 }, { v: { f: `COUNTIF('Security Findings'!B2:B${secLast},"Critical")` }, s: 5 }, { v: 'Immediate remediation required', s: 0 }] },
    { height: 22, cells: [{ v: 'High Findings', s: 4 }, { v: { f: `COUNTIF('Security Findings'!B2:B${secLast},"High")` }, s: 5 }, { v: 'Fix prior to production release', s: 0 }] },
    { height: 22, cells: [{ v: 'Medium Findings', s: 4 }, { v: { f: `COUNTIF('Security Findings'!B2:B${secLast},"Medium")` }, s: 5 }, { v: 'Schedule in hardening sprint', s: 0 }] },
    { height: 22, cells: [{ v: 'Low Findings', s: 4 }, { v: { f: `COUNTIF('Security Findings'!B2:B${secLast},"Low")` }, s: 5 }, { v: 'Best-practice improvements', s: 0 }] },
    { height: 22, cells: [{ v: 'Total Security Findings', s: 9 }, { v: { f: 'SUM(B11:B14)' }, s: 9 }, { v: 'Overall Score: 11/100', s: 9 }] },
    { height: 22, cells: [{ v: 'API / SDK Endpoints Inventoried', s: 4 }, { v: { f: `COUNTA('Endpoint Inventory'!A2:A${endLast})` }, s: 5 }, { v: 'See Endpoint Inventory sheet', s: 0 }] },
    { height: 22, cells: [{ v: 'Dependencies Reviewed', s: 4 }, { v: { f: `COUNTA('Dependency Vulnerabilities'!A2:A${depLast})` }, s: 5 }, { v: 'Gradle, npm & CDN', s: 0 }] },
  ];

  const sheet1Xml = buildSheetXml(summaryRows, [38, 18, 32], { merges: ['A1:C1'] });
  const sheet2Xml = buildSheetXml(toStyledTableRows(selRows, [0, 9, 10, 11, 13], 40), [15, 22, 34, 28, 50, 34, 44, 30, 48, 10, 12, 16, 24, 16], { freezeTopRow: true, autoFilter: `A1:N${selLast}` });
  const sheet3Xml = buildSheetXml(toStyledTableRows(appRows, [0, 9, 10, 11, 13], 40), [14, 24, 36, 28, 52, 34, 44, 32, 48, 10, 12, 16, 24, 16], { freezeTopRow: true, autoFilter: `A1:N${appLast}` });
  const sheet4Xml = buildSheetXml(toStyledTableRows(secFindingsRows, [0, 1], 58), [12, 12, 32, 38, 28, 48, 46, 38, 48], { freezeTopRow: true, autoFilter: `A1:I${secLast}` });
  const sheet5Xml = buildSheetXml(toStyledTableRows(endpointRows, [1, 3], 36), [36, 18, 34, 24, 48, 44], { freezeTopRow: true, autoFilter: `A1:F${endLast}` });
  const sheet6Xml = buildSheetXml(toStyledTableRows(depRows, [1, 2, 3], 36), [30, 22, 20, 12, 32, 34, 44], { freezeTopRow: true, autoFilter: `A1:G${depLast}` });
  const sheet7Xml = buildSheetXml(toStyledTableRows(loadRows, [1], 24), [34, 38], { freezeTopRow: true });

  const sheetNames = [
    'Overall Summary',
    'Selenium Test Cases',
    'Appium Test Cases',
    'Security Findings',
    'Endpoint Inventory',
    'Dependency Vulnerabilities',
    'Load Test Summary',
  ];

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-officedocument.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${sheetNames.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('\n  ')}
</Types>`;

  const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    ${sheetNames.map((n, i) => `<sheet name="${escXml(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('\n    ')}
  </sheets>
</workbook>`;

  const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${sheetNames.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('\n  ')}
  <Relationship Id="rId${sheetNames.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const zipBuf = createZip([
    { name: '[Content_Types].xml', content: contentTypesXml },
    { name: '_rels/.rels', content: relsXml },
    { name: 'xl/workbook.xml', content: workbookXml },
    { name: 'xl/_rels/workbook.xml.rels', content: workbookRelsXml },
    { name: 'xl/styles.xml', content: stylesXml },
    { name: 'xl/worksheets/sheet1.xml', content: sheet1Xml },
    { name: 'xl/worksheets/sheet2.xml', content: sheet2Xml },
    { name: 'xl/worksheets/sheet3.xml', content: sheet3Xml },
    { name: 'xl/worksheets/sheet4.xml', content: sheet4Xml },
    { name: 'xl/worksheets/sheet5.xml', content: sheet5Xml },
    { name: 'xl/worksheets/sheet6.xml', content: sheet6Xml },
    { name: 'xl/worksheets/sheet7.xml', content: sheet7Xml },
  ]);

  fs.writeFileSync(OUTPUT_XLSX, zipBuf);
  console.log(`Combined workbook written to ${OUTPUT_XLSX} (${zipBuf.length} bytes)`);
  console.log(`Rows: Selenium=${selLast - 1}, Appium=${appLast - 1}, Security=${secLast - 1}, Endpoints=${endLast - 1}, Dependencies=${depLast - 1}, LoadMetrics=${loadRows.length - 1}`);
}

combineAll();
