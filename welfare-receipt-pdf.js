/* Compact branded Welfare receipt image sharing. Presentation/export only; no database writes. */
(function(){
 'use strict';
 const clean=value=>String(value??'').trim();
 const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 const safePart=value=>clean(value).replace(/[^A-Za-z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,48)||'NA';
 const phoneNumber=value=>{const compact=clean(value).replace(/[\s()+-]/g,'');if(!/^\d+$/.test(compact))return '';if(/^0\d{9}$/.test(compact))return '233'+compact.slice(1);if(/^233\d{9}$/.test(compact))return compact;return '';};
 const dateOnly=value=>{const raw=clean(value).slice(0,10);return /^\d{4}-\d{2}-\d{2}$/.test(raw)?raw:new Date().toISOString().slice(0,10);};
 const money=value=>'GH₵ '+Number(value||0).toLocaleString('en-GH',{minimumFractionDigits:2,maximumFractionDigits:2});
 const annualTotal=({teacher,date,contributions,reversed})=>{const year=date.slice(0,4);return (Array.isArray(contributions)?contributions:[]).filter(item=>String(item.teacher_id)===String(teacher?.id)&&String(item.date||'').slice(0,4)===year&&!(reversed instanceof Set&&reversed.has('contribution:'+String(item.id)))).reduce((sum,item)=>sum+Number(item.amount||0),0);};
 const summaryFor=options=>{const {school,teacher,type,transaction,contributions,reversed}=options,date=dateOnly(transaction?.date),year=date.slice(0,4);return [(school?.name||window.__welfareCurrentSchool?.name||'School Welfare')+' — Official Welfare '+(type==='payout'?'Payout':'Contribution')+' Receipt','Receipt No.: '+(transaction?.reference||transaction?.id||'—'),'Member: '+(teacher?.name||'—'),'Staff ID: '+(teacher?.staff_id||teacher?.id||'—'),'Transaction: '+(type==='payout'?'Welfare Payout':'Contribution'),'Amount: '+money(transaction?.amount),type==='payout'?'Payout Category / Purpose: '+(transaction?.reason||'Welfare support'):'Covered Month / Year: '+(date.length>=7?new Date(date+'T00:00:00').toLocaleDateString('en-GB',{month:'long',year:'numeric'}):'—'),'Calendar-Year Total (January – December '+year+'): '+money(annualTotal({teacher,date,contributions,reversed})),'Date Recorded: '+date].join('\n');};
 const buildTemplate=options=>{
  const {school,teacher,type,transaction,contributions,reversed}=options,date=dateOnly(transaction?.date),year=date.slice(0,4);
  const schoolName=clean(school?.name||window.__welfareCurrentSchool?.name||document.getElementById('schoolName')?.textContent||'School Welfare');
  const schoolCode=clean(school?.school_code||school?.code||window.__welfareCurrentSchool?.school_code||'SCHOOL');
  const staffId=clean(teacher?.staff_id||teacher?.staffId||teacher?.id||'—'),receiptNo=clean(transaction?.reference||transaction?.id||'—');
  const details=[['Member Full Name',teacher?.name||'—'],['Staff ID',staffId],['Transaction Type',type==='payout'?'Welfare Payout':'Contribution'],['Amount',money(transaction?.amount)]];
  if(type==='payout')details.push(['Payout Category / Purpose',transaction?.reason||'Welfare support']);
  else details.push(['Covered Month / Year',date.length>=7?new Date(date+'T00:00:00').toLocaleDateString('en-GB',{month:'long',year:'numeric'}):'—']);
  details.push(['Calendar-Year Total','January – December '+year+' · '+money(annualTotal({teacher,date,contributions,reversed}))],['Date Recorded',date]);
  if(transaction?.reference)details.push(['Reference / Notes',transaction.reference]);
  const node=document.createElement('section');node.className='welfare-official-receipt';node.setAttribute('aria-label','Official Welfare transaction receipt');
  node.innerHTML='<div class="wor-watermark" aria-hidden="true">WELFARE RECEIPT</div><div class="wor-top"><div><div class="wor-brand">SCHOOL WELFARE FUND</div><div class="wor-school">'+escapeHtml(schoolName)+'</div></div><div class="wor-code">OFFICIAL<br>RECEIPT</div></div><div class="wor-receipt-no"><span>RECEIPT NUMBER / REFERENCE</span><strong>'+escapeHtml(receiptNo)+'</strong></div><div class="wor-details">'+details.map(([label,value])=>'<div class="wor-row"><span>'+escapeHtml(label)+'</span><strong>'+escapeHtml(value)+'</strong></div>').join('')+'</div><div class="wor-amount"><span>AMOUNT ACKNOWLEDGED</span><strong>'+escapeHtml(money(transaction?.amount))+'</strong></div><div class="wor-footer"><strong>OFFICIAL WELFARE FUND RECORD</strong><span>Generated electronically by the School Welfare Portal</span></div>';
  const style=document.createElement('style');style.textContent='.welfare-official-receipt{position:relative;isolation:isolate;overflow:hidden;width:600px;min-height:400px;padding:28px 34px;background:#fff;color:#17243a;font-family:Arial,Helvetica,sans-serif;box-sizing:border-box}.welfare-official-receipt *{box-sizing:border-box}.wor-watermark{position:absolute;z-index:0;left:60px;top:185px;transform:rotate(-27deg);font-size:42px;font-weight:900;letter-spacing:4px;color:rgba(16,35,63,.055);white-space:nowrap;pointer-events:none}.wor-top{display:flex;justify-content:space-between;align-items:flex-start;padding-bottom:16px;border-bottom:3px solid #d6a637}.wor-brand{font-size:13px;font-weight:900;letter-spacing:1.7px;color:#10233f}.wor-school{margin-top:7px;font-size:22px;line-height:1.2;font-weight:900;color:#10233f}.wor-code{text-align:right;font-size:10px;line-height:1.5;font-weight:900;letter-spacing:1px;color:#9a741c}.wor-receipt-no{margin-top:18px;padding:12px 15px;background:#f3f6fa;border-left:4px solid #d6a637}.wor-receipt-no span,.wor-amount span{display:block;font-size:9px;letter-spacing:1px;font-weight:800;color:#64748b}.wor-receipt-no strong{display:block;margin-top:5px;font-size:15px;color:#10233f;overflow-wrap:anywhere}.wor-details{margin-top:12px}.wor-row{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;padding:8px 2px;border-bottom:1px solid #e8edf3;font-size:12px;line-height:1.3}.wor-row span{flex:0 0 42%;color:#64748b}.wor-row strong{flex:1;text-align:right;color:#17243a;overflow-wrap:anywhere}.wor-amount{margin-top:14px;padding:13px 16px;background:#10233f;color:#fff;border-radius:7px}.wor-amount span{color:#e9d7a5}.wor-amount strong{display:block;margin-top:4px;font-size:24px;color:#fff}.wor-top,.wor-receipt-no,.wor-details,.wor-amount,.wor-footer{position:relative;z-index:1}.wor-footer{display:flex;justify-content:space-between;gap:12px;margin-top:15px;padding-top:10px;border-top:2px solid #d6a637;font-size:9px}.wor-footer strong{letter-spacing:.6px;color:#10233f}.wor-footer span{color:#64748b;text-align:right}';
  node.appendChild(style);return {node,schoolCode,staffId,date};
 };
 const setStatus=(status,message)=>{if(!status)return;status.textContent=message;status.style.display='block';status.style.width='100%';status.style.flex='0 0 100%';status.style.gridColumn='1 / -1';status.style.marginTop='4px';status.style.whiteSpace='normal';status.style.overflowWrap='anywhere';};
 const addLink=(status,url,label)=>{if(!status||!url)return;const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=label;a.style.cssText='display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;white-space:nowrap;flex:0 0 auto;margin:6px 8px 2px 0;padding:6px 9px;border-radius:8px;background:#15803d;color:#fff;text-decoration:none;font-weight:800;font-size:12px;line-height:1.25;max-width:100%;overflow-wrap:normal';status.appendChild(document.createTextNode(' '));status.appendChild(a);};
 const download=(blob,fileName)=>{const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=fileName;a.style.display='none';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);};
 const canvasBlob=canvas=>new Promise((resolve,reject)=>{if(typeof canvas.toBlob==='function'){canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('The JPEG image could not be encoded.')),'image/jpeg',.85);return;}try{const data=canvas.toDataURL('image/jpeg',.85),raw=atob(data.split(',')[1]),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);resolve(new Blob([bytes],{type:'image/jpeg'}));}catch(error){reject(error);}});
 const hasVisiblePixels=canvas=>{try{const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx||canvas.width<600||canvas.height<360)return false;const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;let visible=0;const step=16;for(let i=0;i<data.length;i+=4*step){if(data[i]<238||data[i+1]<238||data[i+2]<238){visible++;if(visible>700)return true;}}return false;}catch(_){return false;}};
 const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(()=>resolve()));
 // One paint frame is sufficient for this self-contained, local-font receipt.
 const paintReady=async()=>{await nextFrame();};
 const captureScale=()=>window.matchMedia?.('(max-width: 640px)').matches?1.05:1.15;
 const receiptJpegCache=new Map();
 const receiptCacheKey=options=>{
  const teacher=options.teacher||{},transaction=options.transaction||{},school=options.school||window.__welfareCurrentSchool||{};
  const date=dateOnly(transaction.date),schoolCode=clean(school.school_code||school.code||window.__welfareCurrentSchool?.school_code||'SCHOOL');
  return JSON.stringify([schoolCode,school.name||window.__welfareCurrentSchool?.name||'',options.type||'contribution',teacher.id||'',teacher.staff_id||teacher.staffId||teacher.id||'',transaction.id||'',transaction.reference||'',date,Number(transaction.amount||0),teacher.name||'',transaction.reason||'',annualTotal({teacher,date,contributions:options.contributions,reversed:options.reversed})]);
 };
 const cacheReceipt=(key,value)=>{
  receiptJpegCache.delete(key);receiptJpegCache.set(key,value);
  while(receiptJpegCache.size>24)receiptJpegCache.delete(receiptJpegCache.keys().next().value);
  return value;
 };
 const makeJpeg=async options=>{
  const key=receiptCacheKey(options),cached=receiptJpegCache.get(key);
  if(cached)return cached;
  const built=buildTemplate(options),node=built.node;
  if(typeof window.html2canvas!=='function')throw new Error('The receipt image renderer has not finished loading. Refresh the portal and try again.');
  document.body.appendChild(node);
  try{
   Object.entries({display:'block',visibility:'visible',opacity:'1',position:'fixed',left:'-9999px',top:'0',width:'600px',minWidth:'600px',height:'auto',minHeight:'360px',maxHeight:'none',overflow:'visible',zIndex:'-1',pointerEvents:'none',background:'#ffffff'}).forEach(([key,value])=>node.style.setProperty(key.replace(/[A-Z]/g,m=>'-'+m.toLowerCase()),value,'important'));
   const required=[options.school?.name||window.__welfareCurrentSchool?.name||document.getElementById('schoolName')?.textContent,options.transaction?.reference||options.transaction?.id,options.teacher?.name,options.teacher?.staff_id||options.teacher?.staffId||options.teacher?.id,money(options.transaction?.amount)];
   if(required.some(value=>!String(value??'').trim()))throw new Error('Some required receipt details are missing. Please check the transaction and try again.');
   const receiptText=node.textContent||'',labels=['WELFARE RECEIPT','Member Full Name','Staff ID','Transaction Type','Amount','Date Recorded','Calendar-Year Total','AMOUNT ACKNOWLEDGED',options.type==='payout'?'Payout Category / Purpose':'Covered Month / Year'];
   if(labels.some(label=>!receiptText.includes(label))||!node.querySelector('.wor-receipt-no strong')?.textContent?.trim()||!receiptText.includes(money(options.transaction?.amount)))throw new Error('The receipt template is missing required transaction details and cannot be shared.');
   await paintReady();
   const rect=node.getBoundingClientRect();if(rect.width<600||rect.height<360||getComputedStyle(node).display==='none'||getComputedStyle(node).visibility!=='visible'||Number(getComputedStyle(node).opacity)<.99)throw new Error('The receipt layout did not become visibly rendered. Please try again.');
   let canvas=null,lastError=null;
   for(let attempt=0;attempt<2;attempt++){
    try{
     canvas=await window.html2canvas(node,{scale:captureScale(),useCORS:true,backgroundColor:'#ffffff',logging:false,windowWidth:600,width:600,scrollX:0,scrollY:0,removeContainer:true,onclone:clonedDocument=>{const receipt=clonedDocument.querySelector('.welfare-official-receipt');if(receipt){receipt.style.setProperty('display','block','important');receipt.style.setProperty('visibility','visible','important');receipt.style.setProperty('opacity','1','important');receipt.style.setProperty('position','fixed','important');receipt.style.setProperty('left','0','important');receipt.style.setProperty('top','0','important');receipt.style.setProperty('width','600px','important');receipt.style.setProperty('min-height','360px','important');receipt.style.setProperty('z-index','99999','important');receipt.style.setProperty('background','#fff','important');}}});
     if(hasVisiblePixels(canvas))break;
     lastError=new Error('The receipt canvas contains no visible text or branded content.');
     canvas=null;
    }catch(error){lastError=error;canvas=null;}
   }
   if(!canvas)throw lastError||new Error('The receipt image capture failed. Please try again.');
   const blob=await canvasBlob(canvas);canvas.width=0;canvas.height=0;
   if(!(blob instanceof Blob)||blob.type!=='image/jpeg'||blob.size<5000)throw new Error('The generated JPEG receipt is too small or incomplete (under 5 KB). Nothing was shared; please try again.');
   const signature=new Uint8Array(await blob.slice(0,3).arrayBuffer());if(signature[0]!==0xff||signature[1]!==0xd8||signature[2]!==0xff)throw new Error('The generated receipt is not a valid JPEG image.');
   const fileName=safePart(built.schoolCode)+'-receipt-'+safePart(built.staffId)+'-'+built.date+'.jpg';
   const jpegFile=new File([blob],fileName,{type:'image/jpeg',lastModified:Date.now()});
   return cacheReceipt(key,{blob,fileName,jpegFile,summary:summaryFor(options),phone:phoneNumber(options.teacher?.phone)});
  }finally{node.style.setProperty('display','none','important');node.remove();}
 };
 window.shareWelfareReceiptImage=async function(options){
  const button=options?.button,status=options?.status;if(button?.disabled)return;const original=button?.innerHTML;
  let generated=null;
  if(button){button.disabled=true;button.setAttribute('aria-busy','true');button.innerHTML='<i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i> Preparing receipt…';}
  setStatus(status,'Generating official receipt JPEG…');
  try{
   generated=await makeJpeg(options);
   if(!generated?.blob){
    setStatus(status,'Receipt file was not ready to share directly. Please try again.');
    return;
   }
   const jpegFile=generated.jpegFile;
   const shareData = {
    files: [jpegFile],
    title: 'Official Welfare Receipt',
    text: 'Official welfare receipt.'
   };
   const canShareFiles=typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&navigator.canShare({files:[jpegFile]});
   if(!canShareFiles){
    if(generated?.blob)download(generated.blob,generated.fileName);
    setStatus(status,'Receipt file was not ready to share directly. Please try again.');
    return;
   }
   setStatus(status,'Opening the share sheet with the JPEG receipt attached…');
   try{
    await navigator.share(shareData);
    setStatus(status,'JPEG receipt shared. Complete the send action in the app you selected.');
   }catch(shareError){
    if(shareError?.name==='AbortError'){
     setStatus(status,'Sharing was cancelled. The JPEG receipt was not sent.');
    }else if(shareError?.name==='NotAllowedError'||/user gesture/i.test(String(shareError?.message||''))){
     console.warn('[Welfare Receipt Image] Native sharing lost its user-gesture window; downloading the JPEG instead.',shareError);
     if(generated?.blob)download(generated.blob,generated.fileName);
     setStatus(status,'Receipt file was not ready to share directly. Please try again.');
    }else{
     console.error('[Welfare Receipt Image] Native file sharing failed; downloading the JPEG instead.',shareError);
     if(generated?.blob)download(generated.blob,generated.fileName);
     setStatus(status,'Receipt file was not ready to share directly. Please try again.');
    }
   }
  }catch(error){
   console.error('[Welfare Receipt Image] Generation or file preparation failed:',error);
   if(generated?.blob){
    download(generated.blob,generated.fileName);
    setStatus(status,'Receipt file was not ready to share directly. Please try again.');
   }else{
    setStatus(status,error?.message||'The receipt image could not be generated.');
   }
  }finally{
   if(button){button.disabled=false;button.removeAttribute('aria-busy');button.innerHTML=original||'<i class="fa-solid fa-file-image" aria-hidden="true"></i> Receipt PDF';}
  }
 };
 window.shareWelfareReceiptPdf=window.shareWelfareReceiptImage;
 window.generateWelfareReceiptImage=makeJpeg;
 window.generateWelfareReceiptPdf=makeJpeg;
})();