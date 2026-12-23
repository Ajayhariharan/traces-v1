// Local mock checks. Run: node test.js
const vm=require('node:vm'), fs=require('node:fs'), assert=require('node:assert/strict');
const path=require('node:path'), crypto=require('node:crypto');
const props={};
let rows=[['Timestamp','Email Address','Name of the Participant','Gender','Date of Birth','College Name','Participant ID'],
 [new Date(),'old@example.com','Old','Male','','College','TRACES27TA0001']];
let sent=0;
const sheet={
 getLastColumn:()=>rows[0].length,getLastRow:()=>rows.length,
 getRange:(r,c,n=1,m=1)=>({getValues:()=>Array.from({length:n},(_,i)=>rows[r+i-1].slice(c-1,c-1+m))}),
 getParent:()=>({getId:()=> 'TEST',getSpreadsheetTimeZone:()=> 'Asia/Kolkata'}),
 appendRow:r=>rows.push(Array.from(r))
};
function item(id,title,type,options){
 const q={getId:()=>id,getTitle:()=>title,getType:()=>type,getHelpText:()=>'',isRequired:()=>true,includesYear:()=>true,
 getChoices:()=>options.map(v=>({getValue:()=>v})),hasOtherOption:()=>false};
 q.asTextItem=q.asMultipleChoiceItem=q.asDateItem=()=>q;return q;
}
const form={getDestinationId:()=> 'LIVE',collectsEmail:()=>true,getDescription:()=>'',getItems:()=>[
 item(1,'Name of the Participant','TEXT',[]),
 item(2,'Gender','MULTIPLE_CHOICE',['Male','Female','Prefer not to say']),
 item(3,'Date of Birth','DATE',[]),item(4,'College Name','TEXT',[])
]};
const ctx=vm.createContext({
 console,FormApp:{openById:()=>form},
 SpreadsheetApp:{openById:id=>{assert.equal(id,'TEST');return {getSheetByName:()=>sheet}},flush:()=>{}},
 PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]||null,getProperties:()=>({...props}),setProperty:(k,v)=>props[k]=v})},
 LockService:{getScriptLock:()=>({waitLock:()=>{},releaseLock:()=>{}})},
 Utilities:{DigestAlgorithm:{SHA_256:'sha256'},computeDigest:(_,s)=>crypto.createHash('sha256').update(s).digest(),
 base64EncodeWebSafe:b=>Buffer.from(b).toString('base64url'),
 parseDate:s=>new Date(s+'T00:00:00Z'),formatDate:d=>d.toISOString().slice(0,10)},
 MailApp:{sendEmail:()=>sent++}
});
const load=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
vm.runInContext(load('Code.gs')+'\n'+load('Registration.gs').replace("const REGISTRATION_MODE = 'OFF'","const REGISTRATION_MODE = 'TEST'").replace("const TEST_SPREADSHEET_ID = ''","const TEST_SPREADSHEET_ID = 'TEST'"),ctx);
const schema=ctx.getRegistrationSchema();
assert.equal(schema.ok,true);assert.equal(schema.questions.length,5);assert.equal(schema.test,true);
const payload=(gender,extra)=>({token:crypto.randomBytes(16).toString('hex'),answers:{collected_email:'sample@example.com',1:'Test Name',2:gender,3:'2005-02-10',4:'Test College',...extra}});
for(const [gender,prefix] of [['Male','TB'],['Female','TG'],['Prefer not to say','TU']]){
 const p=payload(gender),result=ctx.submitRegistration(p);
 assert.equal(result.ok,true);assert.match(result.id,new RegExp('^'+prefix+'\\d{5}$'));
 assert.equal(rows.at(-1)[6],result.id);
 const total=rows.length;
 assert.equal(ctx.submitRegistration(p).id,result.id);
 assert.equal(rows.length,total);
}
assert.equal(ctx.submitRegistration(payload('Unknown')).ok,false);
assert.equal(ctx.submitRegistration(payload('Male',{1:''})).ok,false);
assert.equal(ctx.submitRegistration(payload('Male',{collected_email:'wrong'})).ok,false);
assert.equal(ctx.submitRegistration(payload('Male',{3:'2005-02-30'})).ok,false);
assert.equal(ctx.submitRegistration(payload('Female',{4:'=1+1'})).ok,true);
assert.equal(rows.at(-1)[5],"'=1+1");
assert.equal(rows[1][6],'TRACES27TA0001');
assert.equal(sent,0);
// Force collisions and check leading zero support.
vm.runInContext('Math.random=()=>0',ctx);
const r1=ctx.submitRegistration(payload('Male')),r2=ctx.submitRegistration(payload('Male'));
assert.equal(r1.id,'TB00000');assert.equal(r2.id,'TB00001');
const ids=rows.slice(1).map(r=>r[6]);assert.equal(new Set(ids).size,ids.length);
console.log('PASS: question mapping, 3 gender prefixes, retry idempotency, required/invalid inputs, formula escaping, old IDs preserved, no email, leading zeros, forced collision.');
