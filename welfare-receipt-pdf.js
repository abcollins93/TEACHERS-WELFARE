/* Official Welfare transaction receipt PDF sharing. Presentation/export only; no database writes. */
(function(){
 'use strict';
 const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 const clean=value=>String(value??'').trim();
 const safePart=value=>clean(value).replace(/[^A-Za-z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,48)||'NA';
 const phoneNumber=value=>{const compact=clean(value).replace(/[\s()+-]/g,'');if(!/^\d+$/.test(compact))return '';if(/^0\d{9}$/.test(compact))return '233'+compact.slice(1);if(/^233\d{9}$/.test(compact))return compact;return '';};
 const dateOnly=value=>{const raw=clean(value).slice(0,10);return /^\d{4}-\d{2}-\d{2}$/.test(raw)?raw:new Date().toISOString().slice(0,10);};
 const money=value=>'GH₵ '+Number(value||0).toLocaleString('en-GH',{minimumFractionDigits:2,maximumFractionDigits:2});
 const annualTotal=({teacher,date,contributions,reversed})=>{const year=date.slice(0,4);return (Array.isArray(contributions)?contributions:[]).filter(item=>String(item.teacher_id)===String(teacher?.id)&&String(item.date||'').slice(0,4)===year&&!(reversed instanceof Set&&reversed.has('contribution:'+String(item.id)))).reduce((sum,item)=>sum+Number(item.amount||0),0);};
 const summaryFor=options=>{
  const {school,teacher,type,transaction,contributions,reversed}=options,date=dateOnly(transaction?.date),year=date.slice(0,4);
  const lines=[(school?.name||window.__welfareCurrentSchool?.name||'School Welfare')+' — Official Welfare '+(type==='payout'?'Payout':'Contribution')+' Receipt','Receipt No.: '+(transaction?.reference||transaction?.id||'—'),'Member: '+(teacher?.name||'—'),'Staff ID: '+(teacher?.id||'—'),'Transaction: '+(type==='payout'?'Welfare Payout':'Contribution'),'Amount: '+money(transaction?.amount)];
  if(type==='payout')lines.push('Category / Purpose: '+(transaction?.reason||'Welfare support'));
  else{const covered=date.length>=7?new Date(date+'T00:00:00').toLocaleDateString('en-GB',{month:'long',year:'numeric'}):'—';lines.push('Covered Month / Year: '+covered,'Calendar-Year Total (January – December '+year+'): '+money(annualTotal({teacher,date,contributions,reversed})));}
  if(transaction?.reference)lines.push('Reference / Notes: '+transaction.reference);
  lines.push('Date Recorded: '+date);return lines.join('\n');
 };
 const buildTemplate=options=>{
  const {school,teacher,type,transaction,contributions,reversed}=options,date=dateOnly(transaction?.date),year=date.slice(0,4),schoolName=clean(school?.name||window.__welfareCurrentSchool?.name||document.getElementById('schoolName')?.textContent||'School Welfare'),schoolCode=clean(school?.school_code||school?.code||window.__welfareCurrentSchool?.school_code||'SCHOOL'),staffId=clean(teacher?.id||'—'),receiptNo=clean(transaction?.reference||transaction?.id||'—');
  const details=[['Member Full Name',teacher?.name||'—'],['Staff ID',staffId],['Transaction Type',type==='payout'?'Welfare Payout':'Contribution'],['Amount',money(transaction?.amount)]];
  if(type==='payout')details.push(['Payout Category / Purpose',transaction?.reason||'Welfare support']);
  else{const covered=date.length>=7?new Date(date+'T00:00:00').toLocaleDateString('en-GB',{month:'long',year:'numeric'}):'—';details.push(['Covered Month / Year',covered],['Calendar-Year Total','January – December '+year+' · '+money(annualTotal({teacher,date,contributions,reversed}))]);}
  details.push(['Date Recorded',date]);if(transaction?.reference)details.push(['Reference / Notes',transaction.reference]);
  const node=document.createElement('section');node.className='welfare-official-receipt';node.setAttribute('aria-label','Official Welfare transaction receipt');
  node.innerHTML='<div class="wor-watermark" aria-hidden="true">WELFARE RECEIPT</div><div class="wor-top"><div class="wor-brand">SCHOOL WELFARE FUND</div><div class="wor-code">WALLET / RECEIPT</div></div><div class="wor-school">'+escapeHtml(schoolName)+'</div><div class="wor-sub">OFFICIAL TRANSACTION RECEIPT</div><div class="wor-receipt-no"><span>RECEIPT NUMBER</span><strong>'+escapeHtml(receiptNo)+'</strong></div><div class="wor-rule"></div><div class="wor-details">'+details.map(([label,value])=>'<div class="wor-row"><span>'+escapeHtml(label)+'</span><strong>'+escapeHtml(value)+'</strong></div>').join('')+'</div><div class="wor-amount"><span>AMOUNT ACKNOWLEDGED</span><strong>'+escapeHtml(money(transaction?.amount))+'</strong></div><div class="wor-footer"><strong>OFFICIAL WELFARE FUND RECORD</strong><p>This receipt confirms that the transaction shown above has been recorded in the school welfare ledger. Keep this document for your personal records.</p><span>Generated electronically by the School Welfare Portal</span></div>';
  const style=document.createElement('style');style.textContent='.welfare-official-receipt{position:relative;isolation:isolate;overflow:hidden;width:138mm;min-height:190mm;padding:13mm 12mm;background:#fff;color:#17243a;font-family:Arial,Helvetica,sans-serif;box-sizing:border-box}.welfare-official-receipt *{box-sizing:border-box}.wor-watermark{position:absolute;z-index:-1;left:8mm;top:73mm;transform:rotate(-35deg);font-size:26pt;font-weight:900;letter-spacing:3px;color:rgba(16,35,63,.065);white-space:nowrap}.wor-top{display:flex;justify-content:space-between;align-items:center;padding-bottom:7mm;border-bottom:2px solid #d6a637}.wor-brand{font-size:10pt;font-weight:900;letter-spacing:1.5px;color:#10233f}.wor-code{font-size:8pt;font-weight:800;letter-spacing:1px;color:#9a741c}.wor-school{margin-top:12mm;font-size:20pt;line-height:1.2;font-weight:900;color:#10233f}.wor-sub{margin-top:3mm;font-size:8pt;letter-spacing:2px;font-weight:800;color:#a47a1d}.wor-receipt-no{margin-top:10mm;padding:5mm;background:#f3f6fa;border-left:3px solid #d6a637}.wor-receipt-no span,.wor-amount span{display:block;font-size:7pt;letter-spacing:1.2px;font-weight:800;color:#64748b}.wor-receipt-no strong{display:block;margin-top:2mm;font-size:12pt;color:#10233f;overflow-wrap:anywhere}.wor-rule{height:1px;background:#dce3ec;margin:8mm 0 4mm}.wor-row{display:flex;justify-content:space-between;gap:8mm;padding:4mm 0;border-bottom:1px solid #e8edf3;font-size:9pt}.wor-row span{flex:0 0 42%;color:#64748b}.wor-row strong{flex:1;text-align:right;color:#17243a;overflow-wrap:anywhere}.wor-amount{margin-top:9mm;padding:6mm;background:#10233f;color:#fff;border-radius:2mm}.wor-amount span{color:#e9d7a5}.wor-amount strong{display:block;margin-top:2mm;font-size:22pt;color:#fff}.wor-footer{margin-top:13mm;padding-top:5mm;border-top:2px solid #d6a637;text-align:center}.wor-footer strong{font-size:8pt;letter-spacing:1px;color:#10233f}.wor-footer p{margin:3mm 0;color:#64748b;font-size:7.5pt;line-height:1.55}.wor-footer span{font-size:7pt;color:#94a3b8}';
  node.appendChild(style);return {node,schoolCode,staffId,date};
 };
 const setStatus=(status,message)=>{if(!status)return;status.textContent=message;status.style.display='block';status.style.whiteSpace='normal';status.style.overflowWrap='anywhere';};
 const addLink=(status,url,label)=>{if(!status||!url)return;const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=label;a.style.cssText='display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;white-space:nowrap;flex:0 0 auto;margin:6px 8px 2px 0;padding:6px 9px;border-radius:8px;background:#15803d;color:#fff;text-decoration:none;font-weight:800;font-size:12px;line-height:1.25;max-width:100%;overflow-wrap:normal';status.appendChild(document.createTextNode(' '));status.appendChild(a);};
 const download=(blob,fileName)=>{const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=fileName;a.style.display='none';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);};
 const makePdf=async options=>{
  if(typeof window.html2pdf!=='function')throw new Error('The PDF generator has not finished loading. Refresh the portal and try again.');
  const built=buildTemplate(options),node=built.node;node.style.setProperty('display','none','important');document.body.appendChild(node);
  try{
   // Keep the live receipt almost transparent and behind the page, but inside
   // the viewport so html2canvas can lay out and paint it consistently.
   node.style.setProperty('display','block','important');
   node.style.setProperty('visibility','visible','important');
   node.style.setProperty('opacity','0.01','important');
   node.style.setProperty('position','fixed','important');
   node.style.setProperty('left','0','important');
   node.style.setProperty('top','0','important');
   node.style.setProperty('width','794px','important');
   node.style.setProperty('min-width','794px','important');
   node.style.setProperty('min-height','400px','important');
   node.style.setProperty('height','auto','important');
   node.style.setProperty('max-height','none','important');
   node.style.setProperty('clip','auto','important');
   node.style.setProperty('clip-path','none','important');
   node.style.setProperty('overflow','visible','important');
   node.style.setProperty('z-index','-1','important');
   node.style.setProperty('pointer-events','none','important');
   node.style.setProperty('background','#ffffff','important');
   const required=[built.node.querySelector('.wor-watermark')?.textContent,options.school?.name||window.__welfareCurrentSchool?.name||document.getElementById('schoolName')?.textContent,options.transaction?.reference||options.transaction?.id,options.teacher?.name,options.teacher?.id,money(options.transaction?.amount)];
   if(required.some(value=>!String(value??'').trim()))throw new Error('Some required receipt details are missing. Please check the transaction and try again.');
   const receiptText=node.innerText||node.textContent||'';
   const requiredLabels=['Member Full Name','Staff ID','Transaction Type','Amount','Date Recorded',options.type==='payout'?'Payout Category / Purpose':'Covered Month / Year'];
   if(options.type!=='payout')requiredLabels.push('Calendar-Year Total');
   const receiptNumber=built.node.querySelector('.wor-receipt-no strong')?.textContent||'';
   if(!receiptText.includes('WELFARE RECEIPT')||!receiptText.includes('OFFICIAL TRANSACTION RECEIPT')||!receiptText.includes('AMOUNT ACKNOWLEDGED')||!receiptText.includes('GH₵')||!receiptText.includes(money(options.transaction?.amount))||!receiptNumber.trim()||requiredLabels.some(label=>!receiptText.includes(label)))throw new Error('The receipt template is missing required transaction details and cannot be exported.');
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   if(document.fonts?.ready){try{await document.fonts.ready;}catch(fontError){console.warn('[Welfare Receipt PDF] Font readiness check failed; continuing with fallback fonts.',fontError);}}
   const rect=node.getBoundingClientRect();
   if(rect.width<794||rect.height<400)throw new Error('The receipt template did not finish laying out. Please try again.');
   const worker=window.html2pdf().set({margin:0,filename:'receipt.pdf',image:{type:'jpeg',quality:.98},html2canvas:{scale:2,useCORS:true,backgroundColor:'#ffffff',logging:false,windowWidth:794,onclone:clonedDocument=>{
    const clonedReceipt=clonedDocument.querySelector('.welfare-official-receipt');
    if(clonedReceipt){
     clonedReceipt.style.setProperty('opacity','1','important');
     clonedReceipt.style.setProperty('visibility','visible','important');
     clonedReceipt.style.setProperty('display','block','important');
     clonedReceipt.style.setProperty('position','static','important');
     clonedReceipt.style.setProperty('left','auto','important');
     clonedReceipt.style.setProperty('top','auto','important');
     clonedReceipt.style.setProperty('z-index','auto','important');
     clonedReceipt.style.setProperty('overflow','visible','important');
    }
   }},jsPDF:{unit:'mm',format:'a5',orientation:'portrait',compress:true},pagebreak:{mode:['avoid-all','css']}}).from(node).toPdf();
   const pdf=await worker.get('pdf'),blob=pdf.output('blob');
   if(!(blob instanceof Blob)||blob.size<=2000)throw new Error('The receipt PDF is empty or incomplete (under 2 KB). Please try again.');
   const signature=new Uint8Array(await blob.slice(0,5).arrayBuffer());if(String.fromCharCode(...signature)!=='%PDF-')throw new Error('The generated file is not a valid PDF.');
   return {blob,fileName:safePart(built.schoolCode)+'-receipt-'+safePart(built.staffId)+'-'+built.date+'.pdf',summary:summaryFor(options),phone:phoneNumber(options.teacher?.phone)};
  }finally{
   node.style.setProperty('display','none','important');
   node.remove();
  }
 };
 window.shareWelfareReceiptPdf=async function(options){
  const button=options?.button,status=options?.status;if(button?.disabled)return;const original=button?.innerHTML;if(button){button.disabled=true;button.setAttribute('aria-busy','true');button.innerHTML='<i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i> Preparing PDF…';}setStatus(status,'Generating official receipt PDF…');
  try{const generated=await makePdf(options),file=new File([generated.blob],generated.fileName,{type:'application/pdf'}),shareData={files:[file],title:'Welfare Receipt',text:generated.summary};let canShareFiles=false;try{canShareFiles=typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&navigator.canShare({files:[file]});}catch(_){}
   if(canShareFiles){try{await navigator.share(shareData);setStatus(status,'Official receipt PDF shared successfully.');}catch(error){if(error?.name==='AbortError'){setStatus(status,'PDF sharing was cancelled. Your receipt was not changed.');return;}console.warn('[Welfare Receipt PDF] Native file sharing failed; using download fallback.',error);download(generated.blob,generated.fileName);setStatus(status,'PDF downloaded. Attach it in WhatsApp.');if(generated.phone)addLink(status,'https://wa.me/'+generated.phone+'?text='+encodeURIComponent(generated.summary),'Open WhatsApp');}}
   else{download(generated.blob,generated.fileName);setStatus(status,'Receipt PDF downloaded. Attach it in WhatsApp.');if(generated.phone)addLink(status,'https://wa.me/'+generated.phone+'?text='+encodeURIComponent(generated.summary),'Open WhatsApp chat to attach PDF');}
  }catch(error){console.error('[Welfare Receipt PDF] Generation failed:',error);setStatus(status,error?.message||'The receipt PDF could not be generated.');}
  finally{if(button){button.disabled=false;button.removeAttribute('aria-busy');button.innerHTML=original||'<i class="fa-solid fa-file-pdf" aria-hidden="true"></i> Receipt PDF';}}
 };
 window.generateWelfareReceiptPdf=makePdf;
})();