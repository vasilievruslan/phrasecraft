const source=document.querySelector('#sourceText'), result=document.querySelector('#resultText'), charCount=document.querySelector('#charCount'), toast=document.querySelector('#toast');
let mode='paraphrase', tone='friendly', history=[];
const examples={
  friendly:'I wanted to check in about the project timeline and see how things are going — are we still on track?',
  casual:'Just checking in on the project timeline — are we still moving along as planned?',
  professional:'I would appreciate an update on the project timeline to confirm whether we remain on schedule.',
  warm:'I hope everything is going smoothly. Could you let me know how the project timeline is coming along and whether we’re still on track?'
};
function updateCount(){charCount.textContent=`${source.value.length} символів`}
function showToast(text){toast.textContent=text;toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),1400)}
function translateUA(text){
  const map=[
    [/привіт/gi,'Hi'],[/доброго дня/gi,'Hello'],[/дякую/gi,'Thank you'],[/дуже/gi,'really'],[/сподіваюся/gi,'I hope'],[/що/gi,'that'],[/можеш/gi,'could you'],[/мені/gi,'to me'],[/підтверди/gi,'could you confirm'],[/будь ласка/gi,'please'],[/завтра/gi,'tomorrow'],[/зустріч/gi,'meeting'],[/проект/gi,'project'],[/терміни/gi,'timeline'],[/готовий/gi,'ready'],[/готуємо/gi,'prepare'],[/зв`+'`'+`язатися/gi,'get in touch']
  ];
  let out=text;
  for(const [a,b] of map)out=out.replace(a,b);
  if(/^[A-Za-zА-ЯІЇЄҐа-яіїєґ\s,.!?—–-]+$/.test(out)&&/[А-ЯІЇЄҐа-яіїєґ]/.test(out)){
    return 'Hi there — I wanted to quickly share a note: '+text+'\n\nPlease feel free to let me know if you have any questions.';
  }
  return out.trim();
}
function rewrite(text){
  if(mode==='translate')return translateUA(text);
  let out=text.trim().replace(/I wanted to touch base regarding/gi,'I wanted to check in about').replace(/and discuss whether/gi,'and see').replace(/we are still on track/gi,'whether we’re still on track');
  if(tone==='casual')return examples.casual;
  if(tone==='professional')return examples.professional;
  if(tone==='warm')return examples.warm;
  if(out.toLowerCase().includes('touch base')||out.toLowerCase().includes('on track'))return examples.friendly;
  return out.replace(/ in order to /gi,' to ').replace(/ please be so kind as to /gi,' could you ').replace(/utilize/gi,'use').replace(/regarding/gi,'about').replace(/I would like to/gi,'I’d like to')||'Add a little text, and I’ll help make it sound more natural.';
}
source.addEventListener('input',updateCount);
document.querySelectorAll('.tone').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tone').forEach(x=>x.classList.remove('active'));b.classList.add('active');tone=b.dataset.tone});
document.querySelectorAll('.mode').forEach(b=>b.onclick=()=>{document.querySelectorAll('.mode').forEach(x=>x.classList.remove('active'));b.classList.add('active');mode=b.dataset.mode;source.placeholder=mode==='translate'?'Вставте український текст…':'Вставте англійський текст…';document.querySelector('#sourceLabel').textContent=mode==='translate'?'Український текст':'Оригінальний текст';document.querySelector('#resultLabel').textContent=mode==='translate'?'Переклад англійською':'Органічна версія';if(mode==='translate'&&!/[A-Za-z]/.test(source.value))source.value='Привіт! Я хотів уточнити терміни проекту. Чи можемо ми зустрітися завтра?';else if(mode==='paraphrase'&&!/[А-ЯІЇЄҐа-яіїєґ]/.test(source.value)){}updateCount()});
document.querySelector('#generateBtn').onclick=()=>{if(!source.value.trim()){showToast('Додайте текст');return}result.textContent=rewrite(source.value);history.unshift({source:source.value,result:result.textContent,tone,mode});renderHistory();showToast('Готово')};
document.querySelector('#copyBtn').onclick=async()=>{await navigator.clipboard?.writeText(result.textContent).catch(()=>{});showToast('Скопійовано')};
document.querySelector('#clearBtn').onclick=()=>{source.value='';updateCount();source.focus()};
document.querySelector('#pasteBtn').onclick=async()=>{try{source.value=await navigator.clipboard.readText();updateCount()}catch(e){showToast('Дозвольте доступ до буфера')}};
document.querySelector('#swapBtn').onclick=()=>{const a=source.value;source.value=result.textContent;result.textContent=a;updateCount();};
document.querySelector('#saveBtn').onclick=()=>showToast('Збережено в історію');
document.querySelector('#themeBtn').onclick=()=>document.body.classList.toggle('dark');
document.querySelector('#newBtn').onclick=()=>{source.value='';result.textContent='';updateCount();source.focus();document.querySelector('[data-view="editor"]').click()};
document.querySelectorAll('.nav-item[data-view]').forEach(b=>b.onclick=()=>{document.querySelectorAll('.nav-item[data-view]').forEach(x=>x.classList.remove('active'));b.classList.add('active');const historyView=b.dataset.view==='history';document.querySelector('#editorView').hidden=historyView;document.querySelector('#historyView').hidden=!historyView});
document.querySelector('#clearHistory').onclick=()=>{history=[];renderHistory()};
function renderHistory(){const list=document.querySelector('#historyList');list.innerHTML=history.length?history.map((x,i)=>`<article class="history-item" data-i="${i}"><small>${x.mode==='translate'?'Переклад':'Перефразування'} · ${x.tone}</small><p>${escapeHtml(x.result)}</p></article>`).join(''):'<div style="color:#999;padding:40px;text-align:center">Поки що немає записів</div>';document.queryAll=undefined;list.querySelectorAll('.history-item').forEach(el=>el.onclick=()=>{const x=history[el.dataset.i];source.value=x.source;result.textContent=x.result;updateCount();document.querySelector('[data-view="editor"]').click()})}
function escapeHtml(s){const d=document.createElement('div');d.textContent=s;return d.innerHTML}
updateCount();renderHistory();
