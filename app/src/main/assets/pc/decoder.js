(function(root,factory){const api=typeof module==='object'&&module.exports?factory(require('../shared/profile'),require('./mrz'),require('./rules'),require('./panama')):factory(root.ProfileSchema,root.MRZ,root.HotelRules,root.PanamaDecoder);if(typeof module==='object'&&module.exports)module.exports=api;else root.Decoder=api;})(globalThis,function(S,M,R,P){
const fieldNames=['first_name','last_name','document_type','document_number','personal_id_number','document_serial_number','license_number','nationality','issuing_country','birth_date','issue_date','expiry_date','sex'];
const isPanamaType=t=>[P.ID,P.DL].includes(t);
function decode(p,now=new Date()){
 const errors=S.validate(p);if(errors.length)return {ok:false,errors,warnings:[],fields:{},checks:[],format:null,verified:false};
 const d=p.document, fields={},warnings=[],conflicts=[],sources={},adapters=[],issues=[];let mrz=null;
 const inputs=[{raw:d.qr_raw,format:'QR',source:'QR'},...d.barcodes.map((b,i)=>({raw:b.raw,format:b.format,source:'Barcode '+(i+1)}))].filter(x=>x.raw);
 for(const x of inputs)x.pan=P.parse(x.raw,x.format,now);
 if(d.mrz_raw.length)mrz=M.parse(d.mrz_raw,now);
 const looksCedu=mrz?.format==='TD1'&&mrz.fields.issuing_country==='PAN'&&(mrz.fields.document_type==='ID'||inputs.some(x=>x.pan?.type===P.ID));
 const panama=looksCedu||inputs.some(x=>x.pan);
 const merge=(values,source)=>{
  for(const k of fieldNames){const v=values[k];if(typeof v!=='string'||!v)continue;
   const same=panama&&['first_name','last_name'].includes(k)?P.normalizeName(fields[k]||'')===P.normalizeName(v):fields[k]===v;
   if(fields[k]&&!same){conflicts.push({field:k,kept:fields[k],other:v,source});continue;}
   if(!fields[k])fields[k]=v;
   sources[k]=sources[k]?sources[k]+' + '+source:source;
  }
 };
 if(d.mrz_original&&d.mrz_original.join('\n')!==d.mrz_raw.join('\n'))warnings.push('MRZ manually edited on phone — compare original capture before review.');
 // Panama native adapters lead on personal ID and Unicode names; MRZ checks remain independent.
 for(const x of inputs.filter(x=>x.pan)){adapters.push(x.pan.label);merge(x.pan.fields,x.pan.label);warnings.push(...x.pan.warnings);issues.push(...x.pan.issues);}
 if(mrz){
  const mf={...mrz.fields};
  if(looksCedu){
   mf.document_serial_number=mf.document_number;delete mf.document_number;mf.document_type=P.ID;
   const qr=inputs.find(x=>x.pan?.type===P.ID)?.pan;
   // A matching serial + valid MRZ can corroborate an otherwise ambiguous century, never invent it.
   const matched=qr&&mrz.valid&&qr.fields.document_serial_number===mf.document_serial_number;
   if(matched){for(const [k,raw] of [['birth_date',d.mrz_raw[1].slice(0,6)],['expiry_date',d.mrz_raw[1].slice(8,14)]]){
    const full=qr.fields[k];if(full&&full.replaceAll('-','').slice(2)===raw&&(mf[k]===full||!mf[k])){
     if(!mf[k]){mf[k]=full;mrz.warnings=mrz.warnings.filter(w=>!w.startsWith(k==='birth_date'?'birth date ':'expiry date '));}
    }else if(full&&!mf[k])conflicts.push({field:k,kept:full,other:raw+' (YYMMDD)',source:'MRZ'});
   }}
   if(!inputs.some(x=>x.pan?.type===P.ID))issues.push('Panama cédula MRZ contains the document serial, not personal cédula number. Scan QR or manually verify the personal ID.');
  }
  merge(mf,'MRZ');errors.push(...mrz.errors);warnings.push(...mrz.warnings);
 }
 for(const x of inputs.filter(x=>!x.pan)){
  try{const j=JSON.parse(x.raw);if(j&&j.kind==='arrival-desk-synthetic-v1'&&j.synthetic===true&&j.fields&&typeof j.fields==='object'){merge(j.fields,x.source);warnings.push(x.source+' synthetic adapter: fields are not authenticated.');continue;}}catch{}
  warnings.push(x.source+' retained as raw text; no format adapter applied.');
 }
 if(panama){
  // Legacy document_number is the guest's personal ID, NEVER the Panama document serial.
  if(fields.personal_id_number){fields.document_number=fields.personal_id_number;sources.document_number=sources.personal_id_number;}
  else {delete fields.document_number;delete sources.document_number;}
 }
 if(!Object.keys(fields).length)warnings.push('No decoded fields; enter values manually after reviewing raw input.');
 if(conflicts.length)warnings.push('Conflicting data sources — compare raw evidence before review.');
 warnings.push(...issues);
 return {ok:true,fields,sources,conflicts,errors,warnings,adapters,panama,requiresReviewNote:issues.length>0,format:mrz?.format||null,checks:mrz?.checks||[],verified:mrz?.valid===true,rules:R.evaluate(fields,{now})};
}
return {decode,fieldNames,isPanamaType,isPersonalID:P.isPersonalID};
});
