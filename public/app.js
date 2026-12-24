const b=document.querySelector('.burger'),m=document.getElementById('m');
b.addEventListener('click',()=>{const o=m.classList.toggle('open');b.setAttribute('aria-expanded',o)});
m.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{m.classList.remove('open');b.setAttribute('aria-expanded',false)}));
document.getElementById('f').addEventListener('submit',event=>{
 event.preventDefault();
 const form=event.currentTarget;
 if([...form.querySelectorAll('[required]')].some(field=>!field.value.trim())){form.reportValidity();return}
 const data=new FormData(form);
 const message=[
  'Permintaan Bank Sampah Mandiri Villaku Indah 3',
  `Nama: ${data.get('n')}`,
  `No. WhatsApp: ${data.get('w')}`,
  `Kebutuhan: ${data.get('s')}`,
  `Pesan: ${data.get('m')}`
 ].join('\n');
 window.location.href=`https://wa.me/6281374267034?text=${encodeURIComponent(message)}`;
});
const aiOpen=document.getElementById('aiOpen');
const aiClose=document.getElementById('aiClose');
const aiPopout=document.getElementById('aiPopout');
const aiPanel=document.getElementById('aiPanel');
const aiMessages=document.getElementById('aiMessages');
const aiForm=document.getElementById('aiForm');
const aiInput=document.getElementById('aiInput');
const aiHistory=[{role:'assistant',content:'Halo! Saya asisten Bank Sampah Mandiri Villaku Indah 3. Saya bisa membantu menjelaskan pemilahan sampah, daur ulang, kompos, sampah B3, 3R, dan pengelolaan lingkungan.'}];

function addAiMessage(role,content){
 const message=document.createElement('div');
 message.className='ai-chat-message '+role;
 message.textContent=role==='assistant'?toPlainText(content):content;
 aiMessages.append(message);
 aiMessages.scrollTop=aiMessages.scrollHeight;
 return message;
}

function toPlainText(content){
 return String(content)
  .replace(/\*\*([^*]+)\*\*/g,'$1')
  .replace(/__([^_]+)__/g,'$1')
  .replace(/~~([^~]+)~~/g,'$1')
  .replace(/(^|\n)#{1,6}\s+/g,'$1')
  .replace(/`([^`]+)`/g,'$1')
  .replace(/\*([^*\n]+)\*/g,'$1')
  .replace(/(^|\n)[-*]\s+/g,'$1• ')
  .replace(/[ \t]+\n/g,'\n')
  .trim();
}

function animateAiMessage(content){
 const clean=toPlainText(content);
 const message=addAiMessage('assistant','');
 let index=0;
 const timer=window.setInterval(()=>{
  index+=Math.max(1,Math.ceil(clean.length/120));
  message.textContent=clean.slice(0,index);
  aiMessages.scrollTop=aiMessages.scrollHeight;
  if(index>=clean.length){
   clearInterval(timer);
   message.textContent=clean;
  }
 },10);
}

function showTypingIndicator(){
 const message=document.createElement('div');
 message.className='ai-chat-message assistant typing';
 message.setAttribute('aria-label','AI sedang mengetik');
 message.innerHTML='<i></i><i></i><i></i>';
 aiMessages.append(message);
 aiMessages.scrollTop=aiMessages.scrollHeight;
 return message;
}

addAiMessage('assistant',aiHistory[0].content);
aiOpen.addEventListener('click',()=>{
 aiPanel.hidden=false;
 aiOpen.setAttribute('aria-expanded','true');
 aiInput.focus();
});
aiClose.addEventListener('click',()=>{
 if(document.body.classList.contains('ai-standalone')){
  window.close();
  return;
 }
 aiPanel.classList.remove('expanded');
 aiPanel.hidden=true;
 aiOpen.setAttribute('aria-expanded','false');
 aiOpen.focus();
});
aiPopout.addEventListener('click',()=>{
 const popupUrl=new URL(window.location.href);
 popupUrl.searchParams.set('aiChat','1');
 const popup=window.open(popupUrl.href,'ai-chat','popup,width=420,height=640,resizable=yes');
 if(popup){
  popup.focus();
 }else{
  aiPanel.classList.add('expanded');
 }
});
if(new URLSearchParams(window.location.search).get('aiChat')==='1'){
 document.body.classList.add('ai-standalone');
 aiPanel.hidden=false;
 aiOpen.hidden=true;
}
aiForm.addEventListener('submit',async event=>{
 event.preventDefault();
 const content=aiInput.value.trim();
 if(!content)return;

 aiInput.value='';
 aiInput.disabled=true;
 const sendButton=aiForm.querySelector('button[type="submit"]');
 sendButton.disabled=true;
 const controller=new AbortController();
 const timeout=window.setTimeout(()=>controller.abort(),12000);
 addAiMessage('user',content);
 aiHistory.push({role:'user',content});
 const typing=showTypingIndicator();

 try{
  const response=await fetch('/api/chat',{
   method:'POST',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({messages:aiHistory.slice(-8)}),
   signal:controller.signal
  });
  const data=await response.json();
  if(!response.ok)throw new Error(data.jawaban||'Permintaan AI gagal.');
  if(typeof data.jawaban!=='string')throw new Error('Respons AI tidak valid.');
  typing.remove();
  aiHistory.push({role:'assistant',content:data.jawaban});
  animateAiMessage(data.jawaban);
 }catch(error){
  typing.remove();
  if(error instanceof Error&&error.name==='AbortError'){
   addAiMessage('assistant','AI terlalu lama merespons. Coba lagi sebentar lagi.');
   return;
  }
  const guidance=window.location.protocol==='file:'
   ?'Jalankan situs dengan npm run dev; jangan buka file HTML langsung.'
   :'Pastikan situs berjalan lewat Worker dan endpoint /api/chat tersedia.';
  addAiMessage('assistant',`${guidance}\n${error instanceof Error?error.message:'AI tidak dapat dihubungi.'}`);
 }finally{
  window.clearTimeout(timeout);
  aiInput.disabled=false;
  sendButton.disabled=false;
  aiInput.focus();
 }
});

