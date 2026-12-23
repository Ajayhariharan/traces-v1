// Replace Code.gs only after backing up the existing Apps Script project.
// Keep Index.html and every existing API file (including getParticipantsAPI).
const EVENT_NAME = 'TRACES27';
const SHEET_NAME = 'Form Responses 1';
const FORM_ID = '1X95myRo9aJde3dANY3Azg2Ez2cKfoFA1ZA-kgo5YN7g';
const COL = {
  name: ['Name of the Participant', 'Name'],
  gender: ['Gender'],
  email: ['Email Address', 'Email', 'E-mail ID'],
  id: ['Participant ID']
};
// Applies only to the original Google Form and legacy View My ID page.
const SEND_LEGACY_ID_EMAIL = true;

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action === 'participants') return getParticipantsAPI(e);
  if (p.page === 'register') {
    return HtmlService.createTemplateFromFile('Registration').evaluate()
      .setTitle("TRACES - Cultural Fest '27")
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle(EVENT_NAME + ' - View my ID')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
function escapeHtml_(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[c]);
}
function getSheet_() {
  const id = FormApp.openById(FORM_ID).getDestinationId();
  if (!id) throw new Error('The original form is not linked to a spreadsheet.');
  const sheet = SpreadsheetApp.openById(id).getSheetByName(SHEET_NAME);
  if (!sheet) throw new Error('Response sheet not found: ' + SHEET_NAME);
  return sheet;
}
function norm_(s) { return String(s).trim().toLowerCase().replace(/\s+/g,' '); }
function headers_(sheet) {
  return sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
}
function colIndex_(sheet, names, createIfMissing) {
  names = Array.isArray(names) ? names : [names];
  const hs = headers_(sheet).map(norm_);
  for (const n of names) {
    const i = hs.indexOf(norm_(n));
    if (i !== -1) return i + 1;
  }
  if (createIfMissing) {
    sheet.getRange(1, hs.length + 1).setValue(names[0]);
    return hs.length + 1;
  }
  return 0;
}
function colIndexes_(sheet, names) {
  const hs = headers_(sheet).map(norm_);
  return names.map(n => hs.indexOf(norm_(n)) + 1)
    .filter((v,i,a) => v > 0 && a.indexOf(v) === i);
}
function cell_(sheet, row, names) {
  const c = colIndex_(sheet, names, false);
  return c ? sheet.getRange(row,c).getValue() : '';
}
function rowEmail_(sheet, row) {
  for (const c of colIndexes_(sheet, COL.email)) {
    const v = String(sheet.getRange(row,c).getValue()).trim();
    if (v) return v;
  }
  return '';
}
function genderPrefix_(gender) {
  const g = norm_(gender || '');
  if (['male','boy','boys'].includes(g)) return 'TB';
  if (['female','girl','girls'].includes(g)) return 'TG';
  return 'TU';
}
// Call only while holding the ScriptLock. Reserve IDs before returning them.
function generateUniqueId_(sheet, idCol, gender, namespace) {
  const prefix = genderPrefix_(gender);
  const scope = namespace || '';
  const count = sheet.getLastRow() - 1;
  const existing = new Set(count > 0
    ? sheet.getRange(2,idCol,count,1).getValues().flat().map(v=>String(v).trim().toUpperCase())
    : []);
  const props = PropertiesService.getScriptProperties();
  const issued = props.getProperties();
  const start = Math.floor(Math.random()*100000);
  for (let i=0; i<100000; i++) {
    const id = prefix + String((start+i)%100000).padStart(5,'0');
    const key = scope + 'issued_' + id;
    if (!existing.has(id) && !Object.prototype.hasOwnProperty.call(issued,key)) {
      props.setProperty(key,'1');
      return id;
    }
  }
  throw new Error('No available IDs for ' + prefix);
}
function sendIdEmail_(to,name,id) {
  if (!SEND_LEGACY_ID_EMAIL || !to) return;
  MailApp.sendEmail({
    to:to, subject:'Your registration ID for '+EVENT_NAME,
    htmlBody:'<p>Hi'+(name?' '+escapeHtml_(name):'')+',</p>'+
      '<p>Thank you for registering for <b>'+EVENT_NAME+'</b>.</p>'+
      '<p>Your unique registration ID is:</p><h2>'+escapeHtml_(id)+'</h2>'+
      '<p>Please keep this ID and show it at the event.</p>'
  });
}
function onFormSubmit(e) {
  if (!e || !e.range) throw new Error('Use the existing spreadsheet form-submit trigger.');
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sheet = e.range.getSheet();
    if (sheet.getName() !== SHEET_NAME) return;
    const row = e.range.getRow(), idCol = colIndex_(sheet,COL.id,true);
    if (sheet.getRange(row,idCol).getValue()) return;
    const id = generateUniqueId_(sheet,idCol,cell_(sheet,row,COL.gender));
    sheet.getRange(row,idCol).setValue(id);
    SpreadsheetApp.flush();
    try { sendIdEmail_(rowEmail_(sheet,row),cell_(sheet,row,COL.name),id); }
    catch(err) { console.error('Mail failed: '+err); }
  } finally { lock.releaseLock(); }
}
function getMyId(emailInput) {
  const email = String(emailInput || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return {ok:false,message:'Please enter a valid email address.'};
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sheet = getSheet_(), emailCols = colIndexes_(sheet,COL.email);
    if (!emailCols.length) return {ok:false,message:'Setup error: no email column found.'};
    const idCol = colIndex_(sheet,COL.id,true), n = sheet.getLastRow()-1;
    if (n<1) return {ok:false,message:'No registration found for this email.'};
    const data = sheet.getRange(2,1,n,sheet.getLastColumn()).getValues();
    let row=-1;
    for(let i=data.length-1;i>=0;i--) {
      if(emailCols.some(c=>String(data[i][c-1]).trim().toLowerCase()===email)) {
        row=i+2; break;
      }
    }
    if(row===-1) return {ok:false,message:'No registration found for this email. Use the same email you registered with.'};
    let id=sheet.getRange(row,idCol).getValue();
    if(!id) {
      id=generateUniqueId_(sheet,idCol,cell_(sheet,row,COL.gender));
      sheet.getRange(row,idCol).setValue(id);
      SpreadsheetApp.flush();
      try {sendIdEmail_(rowEmail_(sheet,row)||email,cell_(sheet,row,COL.name),id);}
      catch(err){console.error('Mail failed: '+err);}
    }
    return {ok:true,id:String(id)};
  } finally {lock.releaseLock();}
}
// Editor-only: assigns missing IDs without sending email. Never changes existing IDs.
function generateMissingIds_() {
  const lock=LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sheet=getSheet_(), idCol=colIndex_(sheet,COL.id,true);
    for(let row=2;row<=sheet.getLastRow();row++) {
      if(sheet.getRange(row,idCol).getValue()) continue;
      if(!cell_(sheet,row,COL.name)&&!rowEmail_(sheet,row)) continue;
      sheet.getRange(row,idCol).setValue(generateUniqueId_(sheet,idCol,cell_(sheet,row,COL.gender)));
      SpreadsheetApp.flush();
    }
  } finally {lock.releaseLock();}
}
