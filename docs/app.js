const $ = id => document.getElementById(id);
const names = {sh:'上海话',hk:'粤语'};
const units = ['初次开口','见面寒暄','点单吃饭','逛街问路','聊聊天气','时间日期','听懂问清','家与日常'];
const key = 'liangcheng-soundbook-v1';
let state = {};
try { state = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
const cleanIds = arr => new Set((Array.isArray(arr) ? arr : []).filter(id => cards.some(c => c.id === id)));
const saved = cleanIds(state.saved);
const mastered = cleanIds(state.mastered);
let current = cards.find(c => c.id === state.last) || cards[0];
const positions = {...state.positions};
let mode = 'learn';
let player, recorder, clipUrl, generation = 0, pendingMic = false;
const inUnit = () => cards.filter(c => c.lang === current.lang && c.unit === current.unit);
function persist() {
  positions[current.lang] = current.id;
  try { localStorage.setItem(key,JSON.stringify({saved:[...saved],mastered:[...mastered],last:current.id,positions})); } catch {}
}
function node(tag, label, cls) {
  const el = document.createElement(tag);
  if (label) el.textContent = label;
  if (cls) el.className = cls;
  return el;
}
function button(label, action, cls) {
  const el = node('button',label,cls);
  el.onclick = action;
  return el;
}
function link(label, url, cls) {
  const el = node('a',label,cls);
  el.href = url; el.target = '_blank'; el.rel = 'noopener';
  return el;
}
function stopAudio() {
  if (player) { player.pause(); player = null; }
  document.body.classList.remove('playing');
}
function stopMedia() {
  generation++; pendingMic = false; stopAudio();
  if (recorder && recorder.state === 'recording') recorder.stop();
  recorder = null;
  if (clipUrl) URL.revokeObjectURL(clipUrl);
  clipUrl = null; $('recarea').replaceChildren(); $('feedback').textContent = '';
}
function visit(card, nextMode='learn') {
  stopMedia(); current = card; mode = nextMode; persist(); render();
}
function play(rate) {
  stopAudio();
  $('recarea').querySelector('audio')?.pause();
  const a = new Audio(current.audio);
  player = a; a.playbackRate = rate;
  a.onended = () => { if (player === a) {stopAudio(); $('feedback').textContent = '';} };
  a.play().then(() => {
    if (player !== a) return;
    document.body.classList.add('playing');
    $('feedback').textContent = rate === 1 ? '正在播放原速录音' : '正在慢放录音';
  }).catch(() => {if (player === a) $('feedback').textContent = '播放失败，可以在本卡的来源页收听。';});
}
async function record() {
  if (recorder?.state === 'recording') { recorder.stop(); return; }
  if (pendingMic) return;
  stopAudio();
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    $('feedback').textContent = '当前浏览器无法录音，可直接跟着示范读。'; return;
  }
  $('recarea').querySelector('audio')?.pause();
  const epoch = generation;
  let stream;
  pendingMic = true;
  $('feedback').textContent = '请允许此页面使用麦克风。';
  try {
    stream = await navigator.mediaDevices.getUserMedia({audio:true});
    if (epoch !== generation) {stream.getTracks().forEach(t=>t.stop());return;}
    const r = new MediaRecorder(stream), chunks = [];
    recorder = r;
    r.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    const timer = setTimeout(()=>{if (r.state === 'recording') r.stop();},30000);
    r.onstop = () => {
      clearTimeout(timer); stream.getTracks().forEach(t=>t.stop());
      if (epoch !== generation) return;
      recorder = null;
      if (clipUrl) URL.revokeObjectURL(clipUrl);
      clipUrl = URL.createObjectURL(new Blob(chunks,{type:r.mimeType}));
      const audio = node('audio'); audio.controls = true; audio.src = clipUrl;
      audio.setAttribute('aria-label','我的跟读录音'); audio.onplay = stopAudio;
      $('recarea').replaceChildren(audio);
      $('feedback').textContent = '回听自己的录音，再听一遍示范。'; drawActions();
    };
    r.start(); $('feedback').textContent = '正在录音，点停止结束，最长 30 秒。'; drawActions();
  } catch {stream?.getTracks().forEach(t=>t.stop());if(epoch === generation) $('feedback').textContent = '麦克风未能启用，请检查浏览器权限。';}
  finally {if(epoch === generation) pendingMic = false;}
}
function drawActions() {
  const box = $('actions'); box.replaceChildren();
  if (mode === 'hidden') {
    box.append(button('翻开核对',()=>{mode='answer';render();},'primary'));return;
  }
  if (mode === 'answer') {
    box.append(button('记住了',()=>{mastered.add(current.id); saved.delete(current.id);persist();visit(current);$('feedback').textContent='已记为掌握。';},'primary'),button('还要练习',()=>{saved.add(current.id);mastered.delete(current.id);persist();visit(current);$('feedback').textContent='已放进复习夹。';}));return;
  }
  const busy = recorder?.state === 'recording';
  if (current.audio) {
    const normal = button('▶ 听示范',()=>play(1),'primary'),slow = button('0.75× 慢听',()=>play(.75));
    normal.disabled = slow.disabled = busy; box.append(normal,slow);
  } else {box.append(link('到原站听示范',current.src,'action primary'));}
  box.append(button(busy?'停止录音':'录下跟读',record));
}
function drawShelf() {
  const box = $('units');box.replaceChildren();
  units.forEach((label,i)=>{
    const items = cards.filter(c=>c.lang===current.lang && c.unit===i);
    const b = button(label,()=>visit(items[0]),current.unit===i?'active':'');
    b.append(node('small',items.filter(c=>mastered.has(c.id)).length+' / '+items.length+' 已掌握'));
    b.setAttribute('aria-pressed',String(i===current.unit));box.append(b);
  });
  $('list').replaceChildren(...inUnit().map((c,i)=>{
    const b = button('',()=>visit(c),'item');
    b.append(node('b',String(i+1).padStart(2,'0')),node('span',c.id===current.id && mode==='hidden'?'当前自测卡':c.t),node('span',mastered.has(c.id)?'已掌握':c.id===current.id?'练习中':''));
    return b;
  }));
}
function render() {
  const c = current, local = inUnit(), i = local.indexOf(c), group = cards.filter(x=>x.lang===c.lang);
  const hidden = mode === 'hidden';
  $('guideLabel').textContent=c.lang==='hk'?'粤语入门 · 粤拼与六调':'上海话入门 · 单字与连读';
  document.body.classList.toggle('hk',c.lang==='hk');
  document.querySelectorAll('[data-lang]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.lang===c.lang)));
  $('dialect').textContent=names[c.lang]+'声帖'; $('counter').textContent=String(i+1).padStart(2,'0')+' / '+String(local.length).padStart(2,'0');
  $('artTitle').textContent=c.lang==='sh'?'上海闲话':'廣東話'; $('unitlabel').textContent=units[c.unit];
  $('word').textContent=hidden?c.m:c.t; $('word').classList.toggle('long',$('word').textContent.length>7);
  $('mode').textContent=hidden?'回想练习 · 普通话提示':mode==='answer'?'自测 · 核对原文':'跟读练习 · '+units[c.unit];
  $('meaning').textContent=hidden?'请用'+names[c.lang]+'说一遍。':'普通话 · '+c.m;
  $('roman').textContent=hidden?'':c.jyut||''; $('tip').textContent=hidden?'说完再翻开，核对用词和语序。':c.n;
  $('save').textContent=saved.has(c.id)?'✓ 已收藏':'＋ 收藏'; $('save').setAttribute('aria-pressed',String(saved.has(c.id)));
  $('count').textContent=saved.size; $('prev').disabled=c===group[0]; $('next').disabled=c===group[group.length-1];
  $('test').textContent=mode==='learn'?'遮住原文自测':'返回跟读';
  $('progress').textContent=names[c.lang]+' · '+group.filter(x=>mastered.has(x.id)).length+' / '+group.length+' 已掌握';
  const credit=$('credit');credit.replaceChildren(link('本卡原始条目',c.src),document.createTextNode(' · 录音 '+c.by+' · '));
  credit.append(c.lic?link(c.lic,c.licenseUrl):document.createTextNode('在原站收听'));
  drawActions(); drawShelf();
}
function move(delta) {
  const all = cards.filter(c=>c.lang===current.lang);
  const next=all[all.indexOf(current)+delta];if(next) visit(next);
}
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
$('test').onclick=()=>visit(current,mode==='learn'?'hidden':'learn');
$('save').onclick=()=>{if(saved.has(current.id)) saved.delete(current.id);else saved.add(current.id);persist();render();};
document.querySelectorAll('[data-lang]').forEach(b=>{b.onclick=()=>{
  const lang=b.dataset.lang;
  visit(cards.find(c=>c.lang===lang && c.id===positions[lang])||cards.find(c=>c.lang===lang));
};});
$('review').onclick=()=>{
  stopMedia();drawActions();
  const items=cards.filter(c=>saved.has(c.id));
  $('savedlist').replaceChildren(...(items.length?items.map(c=>button(names[c.lang]+' · '+c.m,()=>{$('drawer').close();visit(c,'hidden');window.scrollTo({top:0});})): [node('p','复习夹还是空的。遇到想再练的句子，点卡片右上角的“收藏”。','empty')]));
  $('drawer').showModal();
};
$('close').onclick=()=>$('drawer').close();
window.addEventListener('pagehide',stopMedia);
render();
