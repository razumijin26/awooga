/* Provisional, specimen-derived Panama document adapters. Raw text is never executed. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PanamaDecoder=api;})(globalThis,function(){
const ID='PAN_CEDULA',DL='PAN_DRIVER_LICENSE';
const formatKey=f=>String(f||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const isPersonalID=s=>/^(?:[0-9]{1,2}|E|N|PE|PI)(?:-[A-Z0-9]{1,12}){1,3}$/i.test(s||'');
const names=s=>s.replace(/_/g,' ').trim().replace(/\s+/g,' ');
const plausibleName=s=>s.length>0&&s.length<=120&&/^[\p{L}\p{M} _'’\-?]+$/u.test(s);
const normalizeName=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toUpperCase().replace(/\s+/g,' ').trim();
function date(raw,kind){
 let s;
 if(kind==='compact'&&/^\d{8}$/.test(raw))s=raw.slice(0,4)+'-'+raw.slice(4,6)+'-'+raw.slice(6,8);
 else if(kind==='slash'&&/^\d{2}\/\d{2}\/\d{4}$/.test(raw)){const [d,m,y]=raw.split('/');s=y+'-'+m+'-'+d;}
 else return '';
 const dt=new Date(s+'T00:00:00Z');
 return !isNaN(dt)&&dt.toISOString().slice(0,10)===s?s:'';
}
function parse(raw,format,now=new Date()){
 if(typeof raw!=='string'||!raw.includes('|'))return null;
 // Keep every position, including the empty fourth QR field.
 let s=raw.trim().replace(/^(?:QR|PDF417):\s*/i,'');
 const parts=s.split('|').map(x=>x.trim()),fmt=formatKey(format);
 let type='',fields={},issues=[],warnings=[],nat='',birth='',issue='',expiry='',style='';
 if(['QR','QRCODE'].includes(fmt)&&parts.length===11&&isPersonalID(parts[0])&&plausibleName(parts[1])&&plausibleName(parts[2])&&/^[MFX]$/i.test(parts[4])&&/^\d{8}$/.test(parts[6])&&/^\d{8}$/.test(parts[8])&&/^\d{8}$/.test(parts[9])&&/^[A-Z0-9]{6,20}$/i.test(parts[10])){
  type=ID;style='compact';nat=parts[7];birth=parts[6];issue=parts[8];expiry=parts[9];
  fields={document_type:type,personal_id_number:parts[0].toUpperCase(),document_serial_number:parts[10].toUpperCase(),first_name:names(parts[1]),last_name:names(parts[2]),sex:parts[4].toUpperCase(),issuing_country:'PAN'};
  if(parts[3])issues.push('Unexpected nonempty fourth cédula QR field; inspect raw data.');
 }else if(fmt==='PDF417'&&parts.length===13&&isPersonalID(parts[0])&&/^\d{5,20}$/.test(parts[1])&&plausibleName(parts[2])&&plausibleName(parts[3])&&parts[6].toUpperCase()==='CIP'&&[8,9,10].every(i=>/^\d{2}\/\d{2}\/\d{4}$/.test(parts[i]))){
  type=DL;style='slash';nat=parts[7];birth=parts[8];issue=parts[10];expiry=parts[9];
  fields={document_type:type,personal_id_number:parts[0].toUpperCase(),license_number:parts[1],first_name:names(parts[2]),last_name:names(parts[3]),issuing_country:'PAN'};
 }else return null;
 const label=type===ID?'Panama cédula QR':'Panama driver’s license PDF417';
 warnings.push(label+' · provisional specimen-based adapter; not an authenticity check.');
 for(const [key,val] of [['birth_date',birth],['issue_date',issue],['expiry_date',expiry]]){
  const parsed=date(val,style);if(parsed)fields[key]=parsed;else issues.push('Invalid '+key.replaceAll('_',' ')+' in '+label+'.');
 }
 const normalized=normalizeName(nat);
 if(['PAN','PANAMA','PANAMENA','PANAMENO'].includes(normalized))fields.nationality='PAN';
 else if(normalized==='PANAME?A'||normalized==='PANAME?O'){fields.nationality='PAN';issues.push('Nationality inferred from damaged Panama label; verify original.');}
 else issues.push('Nationality label not mapped: manual country selection required.');
 if(raw.includes('?')||raw.includes('\uFFFD'))issues.push('Possible character-encoding loss; compare raw evidence, do not guess missing characters.');
 if(fields.birth_date&&fields.birth_date>now.toISOString().slice(0,10))issues.push('Birth date is in the future.');
 if(fields.issue_date&&fields.expiry_date&&fields.issue_date>fields.expiry_date)issues.push('Issue date is after expiration date.');
 if(fields.birth_date&&fields.issue_date&&fields.birth_date>fields.issue_date)issues.push('Birth date is after issue date.');
 return {type,label,fields,warnings,issues};
}
return {ID,DL,isPersonalID,parse,formatKey,normalizeName};
});
