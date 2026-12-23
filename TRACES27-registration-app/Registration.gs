// Custom registration is disabled by default. Review the README before enabling.
// TEST writes only to a separate test spreadsheet (same headers, no real rows).
const REGISTRATION_MODE = 'OFF'; // OFF | TEST | LIVE
const TEST_SPREADSHEET_ID = ''; // Spreadsheet file ID, not its tab gid.

// FormApp reads the original question metadata at runtime, using the owner's access.
function registrationForm_() { return FormApp.openById(FORM_ID); }
function registrationSheet_(form) {
  const live = form.getDestinationId();
  if (!live) throw new Error('No linked response spreadsheet.');
  if (REGISTRATION_MODE === 'OFF') throw new Error('Registration is not open yet.');
  let id;
  if (REGISTRATION_MODE === 'TEST') {
    id = TEST_SPREADSHEET_ID.trim();
    if (!id || id === live) throw new Error('Configure a separate test spreadsheet.');
  } else if (REGISTRATION_MODE === 'LIVE') {
    if (!form.isAcceptingResponses()) throw new Error('Registration is closed.');
    id = live;
  } else throw new Error('Invalid registration mode.');
  const s=SpreadsheetApp.openById(id).getSheetByName(SHEET_NAME);
  if(!s) throw new Error('Response tab missing.');
  return s;
}
// Build questions and refuse ambiguous column mappings rather than guessing.
// No writes occur when loading a form.
function registrationSchema_(form,sheet) {
  const hs=headers_(sheet).map(norm_);
  function exactColumn(title) {
    const matches=hs.map((h,i)=>h===norm_(title)?i+1:0).filter(Boolean);
    if(matches.length!==1) throw new Error('Expected exactly one column for: '+title);
    return matches[0];
  }
  const idCol=exactColumn(COL.id[0]);
  const timeCol=exactColumn('Timestamp');
  const used=new Set([idCol,timeCol]);
  const questions=[];
  function add(q) {
    if(used.has(q.col)) throw new Error('Duplicate mapping for: '+q.title);
    used.add(q.col); questions.push(q);
  }
  if(form.collectsEmail()) {
    const emailNames=COL.email.filter(n=>hs.includes(norm_(n)));
    // Google Forms normally adds Email Address for collected email.
    if(!emailNames.length) throw new Error('Collected email column missing.');
    add({key:'collected_email',title:emailNames[0],type:'email',required:true,col:exactColumn(emailNames[0])});
  }
  for(const item of form.getItems()) {
    const type=String(item.getType());
    const title=item.getTitle();
    const key=String(item.getId());
    if(type==='SECTION_HEADER') {
      questions.push({key,title,type:'section',help:item.getHelpText()}); continue;
    }
    // Plain sections are deliberately blocked: branching and uploads require custom handling.
    if(['PAGE_BREAK','IMAGE','VIDEO','FILE_UPLOAD','GRID','CHECKBOX_GRID','TIME','DATETIME','DURATION','SCALE','RATING'].includes(type))
      throw new Error('Review unsupported question/layout type '+type+': '+title);
    let obj, ui;
    if(type==='TEXT') {obj=item.asTextItem(); ui=COL.email.map(norm_).includes(norm_(title))?'email':'text';}
    else if(type==='PARAGRAPH_TEXT') {obj=item.asParagraphTextItem(); ui='textarea';}
    else if(type==='MULTIPLE_CHOICE') {obj=item.asMultipleChoiceItem(); ui='radio';}
    else if(type==='LIST') {obj=item.asListItem(); ui='select';}
    else if(type==='CHECKBOX') {obj=item.asCheckboxItem(); ui='checkbox';}
    else if(type==='DATE') {
      obj=item.asDateItem(); ui='date';
      if(!obj.includesYear()) throw new Error('Date without year requires review: '+title);
    } else throw new Error('Unsupported question type '+type+': '+title);
    const q={key,title,type:ui,help:obj.getHelpText(),required:obj.isRequired(),col:exactColumn(title)};
    if(['radio','select','checkbox'].includes(ui)) {
      if(typeof obj.hasOtherOption==='function'&&obj.hasOtherOption())
        throw new Error('Built-in Other option requires review: '+title);
      q.options=obj.getChoices().map(c=>c.getValue());
    }
    add(q);
  }
  const gender=questions.find(q=>q.type!=='section'&&COL.gender.map(norm_).includes(norm_(q.title)));
  const name=questions.find(q=>q.type!=='section'&&COL.name.map(norm_).includes(norm_(q.title)));
  const emails=questions.filter(q=>q.type==='email');
  if(!gender||!name||!emails.length) throw new Error('Name, Gender and Email must be mapped.');
  if(!gender.required||!name.required||!emails.some(q=>q.required))
    throw new Error('Require name, gender and at least one email in the source form.');
  if(!['radio','select'].includes(gender.type) || !gender.options.some(v=>genderPrefix_(v)==='TB') ||
     !gender.options.some(v=>genderPrefix_(v)==='TG') ||
     !gender.options.some(v=>norm_(v)==='prefer not to say'))
    throw new Error('Gender choices must include Male, Female and Prefer not to say.');
  return {questions,idCol,timeCol,genderKey:gender.key,width:hs.length};
}
function getRegistrationSchema() {
  try {
    const form=registrationForm_(), sheet=registrationSheet_(form);
    const schema=registrationSchema_(form,sheet);
    return {ok:true,title:"TRACES - Cultural Fest '27",description:form.getDescription(),
      test:REGISTRATION_MODE==='TEST',
      questions:schema.questions.map(({col,...q})=>q)};
  } catch(err) {
    console.error('Registration setup: '+err.message);
    return {ok:false,message:'Registration is unavailable. Please contact the event team.'};
  }
}
// Inspect in the Apps Script editor (no writes; no participant data).
function inspectRegistrationSetup_() {
  const form=registrationForm_();
  Logger.log(JSON.stringify(form.getItems().map(i=>({type:String(i.getType()),title:i.getTitle()}))));
  const sheet=registrationSheet_(form);
  const schema=registrationSchema_(form,sheet);
  Logger.log(JSON.stringify(schema.questions));
}
// Keep untrusted participant input as plain text, not a spreadsheet formula.
function registrationText_(s) {
  return /^[\s]*[=+\-@]/.test(s) ? "'"+s : s;
}
function registrationValue_(q,raw,tz) {
  const empty=raw===undefined||raw===null||raw===''||(Array.isArray(raw)&&raw.length===0);
  if(empty) {
    if(q.required) throw new Error('Please complete: '+q.title);
    return '';
  }
  if(q.type==='checkbox') {
    if(!Array.isArray(raw)||raw.length>q.options.length||new Set(raw).size!==raw.length||
      raw.some(v=>typeof v!=='string'||!q.options.includes(v))) throw new Error('Invalid selection: '+q.title);
    return registrationText_(raw.join(', '));
  }
  if(typeof raw!=='string'||raw.length>5000) throw new Error('Invalid answer: '+q.title);
  let s=raw.trim();
  if(!s) {
    if(q.required) throw new Error('Please complete: '+q.title);
    return '';
  }
  if(['radio','select'].includes(q.type)&&!q.options.includes(s)) throw new Error('Invalid selection: '+q.title);
  if(q.type==='email'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw new Error('Enter a valid email: '+q.title);
  if(q.type==='date') {
    if(!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new Error('Invalid date: '+q.title);
    const d=Utilities.parseDate(s,tz,'yyyy-MM-dd');
    if(Utilities.formatDate(d,tz,'yyyy-MM-dd')!==s) throw new Error('Invalid date: '+q.title);
    return d;
  }
  return registrationText_(s);
}
// Called only by the registration page. No email is sent.
function submitRegistration(payload) {
  if(!payload||typeof payload!=='object'||typeof payload.token!=='string'||
     !/^[a-f0-9]{32}$/i.test(payload.token)||!payload.answers||typeof payload.answers!=='object')
    return {ok:false,message:'Invalid request. Reload the registration page.'};
  const lock=LockService.getScriptLock();
  try {lock.waitLock(30000);} catch(e) {return {ok:false,message:'Registration is busy. Please try again.'};}
  try {
    const form=registrationForm_(), sheet=registrationSheet_(form);
    const schema=registrationSchema_(form,sheet);
    const props=PropertiesService.getScriptProperties();
    const ns=REGISTRATION_MODE==='TEST'?'test_'+sheet.getParent().getId()+'_':'';
    // Token ties retries to the exact same answers, and is not a lookup by email.
    const tokenKey=ns+'request_'+payload.token;
    const digest=Utilities.base64EncodeWebSafe(Utilities.computeDigest(
      Utilities.DigestAlgorithm.SHA_256,JSON.stringify(payload.answers)));
    const previous=props.getProperty(tokenKey);
    if(previous) {
      const record=JSON.parse(previous);
      if(record.digest!==digest) return {ok:false,message:'This request was already used. Reload before making a new registration.'};
      const n=sheet.getLastRow()-1;
      if(n>0&&sheet.getRange(2,schema.idCol,n,1).getValues().some(r=>String(r[0])===record.id))
        return {ok:true,id:record.id,test:REGISTRATION_MODE==='TEST'};
      // A reserved ID without a committed row can safely be retried.
    }
    const row=Array(schema.width).fill('');
    row[schema.timeCol-1]=new Date();
    const tz=sheet.getParent().getSpreadsheetTimeZone();
    for(const q of schema.questions) {
      if(q.type==='section') continue;
      try {row[q.col-1]=registrationValue_(q,payload.answers[q.key],tz);}
      catch(err){return {ok:false,message:err.message};}
    }
    const gender=payload.answers[schema.genderKey];
    const id=previous?JSON.parse(previous).id:generateUniqueId_(sheet,schema.idCol,gender,ns);
    row[schema.idCol-1]=id;
    if(!previous) props.setProperty(tokenKey,JSON.stringify({digest,id}));
    // One append includes the generated ID. No onFormSubmit trigger is needed here.
    sheet.appendRow(row);
    SpreadsheetApp.flush();
    return {ok:true,id,test:REGISTRATION_MODE==='TEST'};
  } catch(err) {
    console.error('Custom registration failed: '+err.message);
    return {ok:false,message:'Could not confirm the registration. Retry using the same answers or contact the event team.'};
  } finally {lock.releaseLock();}
}
