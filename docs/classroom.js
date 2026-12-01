function openLegacyGuide(){if (/^#(hk|sh)-sounds$/.test(location.hash)) location.replace('practice.html'+location.hash);}
openLegacyGuide();
window.addEventListener('hashchange',openLegacyGuide);
const byId=id=>document.getElementById(id);
const languageNames={sh:'上海话',hk:'粤语'};
const stages=['听辨','跟读','情景对话'];
const cacheKey='liangcheng-courses-v1';
let prefs={};
try {prefs=JSON.parse(localStorage.getItem(cacheKey)) || {};} catch {}
let language=prefs.language==='hk'?'hk':'sh';
let positions=prefs.positions||{};
let completed=new Set(Array.isArray(prefs.completed)?prefs.completed:[]);
let lessonIndex=0,stage=0,role=-1,media,recorder,pending=false,requestId=0,sampleUrl;
function loadPosition(){
  const p=positions[language]||[];
  lessonIndex=Number.isInteger(p[0]) && syllables[language][p[0]]?p[0]:0;
  stage=Number.isInteger(p[1]) && stages[p[1]]?p[1]:0;
}
loadPosition();
const direct=location.hash.match(/^#(sh|hk)-(\d+)$/);
if(direct && syllables[direct[1]][Number(direct[2])-1]){language=direct[1];lessonIndex=Number(direct[2])-1;stage=0;}
const key=()=>language+'-'+(lessonIndex+1);
const lesson=()=>syllables[language][lessonIndex];
function save(){positions[language]=[lessonIndex,stage];try{localStorage.setItem(cacheKey,JSON.stringify({language,positions,completed:[...completed]}));}catch{}}
function tag(name,text='',cls=''){const e=document.createElement(name);e.textContent=text;if(cls)e.className=cls;return e;}
function btn(text,fn,cls=''){const b=tag('button',text,cls);b.onclick=fn;return b;}
function note(t){byId('notice').textContent=t;}
function stopPlayback(){if(media){media.pause();media=null;}document.querySelector('.audioPanel')?.pause();}
function resetMedia(){
  requestId++;pending=false;stopPlayback();
  if(recorder?.state==='recording')recorder.stop();
  recorder=null;
  if(sampleUrl){URL.revokeObjectURL(sampleUrl);sampleUrl=null;}
}
function listen(path,rate=1){
  if(recorder?.state==='recording'||pending){note('先结束录音，再听示范。');return;}
  stopPlayback();const a=new Audio(path);media=a;a.playbackRate=rate;
  note('');a.play().catch(()=>{if(media===a)note('这段录音未能播放，请重新点听。');});
}
function soundBtn(t,path,rate){return btn('▶ '+t,()=>listen(path,rate));}
function navigate(index,phase){
  lessonIndex=index;stage=phase;role=-1;save();
  history.replaceState(null,'',location.pathname+location.search);render();byId('title').scrollIntoView({block:'nearest'});
}
async function startRecording(b,slot){
  if(recorder?.state==='recording'){recorder.stop();return;}
  if(pending)return;
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){note('当前浏览器无法录音，可播放示范后直接跟读。');return;}
  resetMedia();document.querySelector('.audioPanel')?.remove();const token=requestId;pending=true;stopPlayback();
  let stream;
  try{
    note('请允许浏览器使用麦克风。');stream=await navigator.mediaDevices.getUserMedia({audio:true});
    if(token!==requestId){stream.getTracks().forEach(t=>t.stop());return;}
    const r=new MediaRecorder(stream),chunks=[];recorder=r;
    r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
    let timer;
    r.onstop=()=>{
      clearTimeout(timer);stream.getTracks().forEach(t=>t.stop());
      if(token!==requestId)return;
      recorder=null;b.textContent='重新录音';document.querySelectorAll('[data-record]').forEach(el=>el.disabled=false);
      sampleUrl=URL.createObjectURL(new Blob(chunks,{type:r.mimeType}));const audio=tag('audio','','audioPanel');audio.controls=true;audio.src=sampleUrl;audio.setAttribute('aria-label','我的跟读');audio.onplay=()=>{if(media)media.pause();};slot.replaceChildren(audio);note('先回听自己，再点示范比较。');
    };
    r.start();timer=setTimeout(()=>{if(r.state==='recording')r.stop();},30000);b.textContent='停止录音';document.querySelectorAll('[data-record]').forEach(el=>el.disabled=el!==b);note('正在录音，最长 30 秒。');
  }catch{stream?.getTracks().forEach(t=>t.stop());if(token===requestId)note('麦克风未能启用，请检查权限，或直接跟着读。');}
  finally{if(token===requestId)pending=false;}
}
function phrase(container,line,mask=false){
  const [text,roman,meaning,path]=line, reveal=tag('div');
  reveal.append(tag('div',text,'copyline'),tag('div',roman,'phonetic'));reveal.hidden=mask;
  container.append(reveal,tag('p',meaning));const controls=tag('div','','flow');container.append(controls);
  if(mask)controls.append(btn('揭开台词',e=>{reveal.hidden=false;e.currentTarget.remove();}));
  controls.append(soundBtn('原速',path),soundBtn('慢听',path,.75));
  const slot=tag('div'),b=btn('录下跟读',()=>startRecording(b,slot));b.dataset.record='';controls.append(b);container.append(slot);
}
function lessonAudioNote(box){
  box.append(tag('p',language==='sh'?'本课对话配吴语拼音和上海话合成示范音。标为真人的单词可作听感参照。':'本课使用粤拼与真人录音。对话由独立句录音编排。','byline'));
}
function drawStage(){
  const l=lesson(),box=byId('stage');box.replaceChildren();
  if(stage===0){
    box.append(tag('h3','听出这处差别'),tag('p',l.explain));
    const row=tag('div','','flow samples');box.append(row);
    l.samples.forEach(([label,roman,path])=>{const b=soundBtn(label,path);b.append(tag('small',roman+(['audio/you.mp3','audio/thanks.mp3'].includes(path)?' · 真人':'')));row.append(b);});
    if(language==='hk' && lessonIndex<2){
      const ref=soundIndex[lessonIndex],panel=tag('details'),grid=tag('div','','flow samples');
      panel.append(tag('summary',ref.title),tag('p',ref.hint),grid);
      for(const [part,word,roman] of ref.items){const b=soundBtn(part+' · '+word,'audio/'+roman+'.opus');b.append(tag('small',roman));grid.append(b);}
      box.append(panel);
    }
    const [idx,question,choices,answer,why]=l.quiz,quiz=tag('div','','challenge'),feedback=tag('p'),buttons=tag('div','','flow');
    feedback.setAttribute('role','status');quiz.append(tag('h4','听一句，选一项'),soundBtn('播放题音',l.samples[idx][2]),tag('p',question),buttons,feedback);
    choices.forEach((x,i)=>buttons.append(btn(x,()=>{feedback.textContent=i===answer?'答对了。'+why:'再听一次，留意本课讲的声音或词义。';if(i===answer)Array.from(buttons.children).forEach(b=>b.disabled=true);})));box.append(quiz);lessonAudioNote(box);
  }else if(stage===1){
    box.append(tag('h3','听示范，再录一遍'),tag('p',l.tip));const part=tag('section','','listenBox');box.append(part);phrase(part,courseLines[l.focus]);lessonAudioNote(box);
  }else{
    box.append(tag('h3',l.scene),tag('p',l.task));const choose=tag('div','','flow');box.append(choose);
    ['看完整对话',...l.roles.map(s=>'我演'+s)].forEach((t,i)=>{const b=btn(t,()=>{role=i-1;resetMedia();note('');drawStage();},role===i-1?'role-on':'');b.setAttribute('aria-pressed',role===i-1);choose.append(b);});
    l.dialog.forEach((id,i)=>{const who=i%2,turn=tag('section','','turn');turn.append(tag('label',l.roles[who]));phrase(turn,courseLines[id],role===who);box.append(turn);});lessonAudioNote(box);
  }
}
function render(){
  resetMedia();note('');const lessons=syllables[language],l=lesson();
  document.body.classList.toggle('hk',language==='hk');
  document.querySelectorAll('[data-language]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.language===language));
  byId('courseName').textContent=languageNames[language]+'课程';
  const count=lessons.filter((_,i)=>completed.has(language+'-'+(i+1))).length;
  byId('progress').textContent='已完成 '+count+' / '+lessons.length+' 课';byId('meterBar').style.width=(100*count/lessons.length)+'%';
  const outline=byId('outline'),select=byId('lessonSelect');outline.replaceChildren();select.replaceChildren();
  lessons.forEach((obj,i)=>{const num=String(i+1).padStart(2,'0'),mark=completed.has(language+'-'+(i+1))?' ✓':'';const b=btn('',()=>navigate(i,0));b.append(tag('span',num),obj.title+mark);b.setAttribute('aria-current',i===lessonIndex);outline.append(b);const opt=tag('option',num+' · '+obj.title+mark);opt.value=i;select.append(opt);});select.value=lessonIndex;
  byId('lessonNo').textContent=languageNames[language]+' · 第 '+(lessonIndex+1)+' 课';byId('title').textContent=l.title;byId('goal').textContent=l.goal;
  byId('phases').replaceChildren(...stages.map((t,i)=>{const b=btn((i+1)+' · '+t,()=>navigate(lessonIndex,i));b.setAttribute('aria-pressed',i===stage);return b;}));drawStage();
  const nav=byId('nextActions');nav.replaceChildren();if(stage>0)nav.append(btn('上一步',()=>navigate(lessonIndex,stage-1)));
  if(stage<2)nav.append(btn('下一步 · '+stages[stage+1],()=>navigate(lessonIndex,stage+1),'primary'));
  else nav.append(btn(lessonIndex+1<lessons.length?'完成本课，进入下一课':completed.has(key())?'再练本课':'完成本课',()=>{
    completed.add(key());save();
    if(lessonIndex+1<lessons.length)navigate(lessonIndex+1,0);
    else {navigate(lessonIndex,0);note(count>=lessons.length-1?'这门课程已全部完成，可从目录复习。':'本课已完成，可从目录继续学习。');}
  },'primary'));
}
byId('lessonSelect').onchange=e=>navigate(Number(e.target.value),0);
document.querySelectorAll('[data-language]').forEach(b=>b.onclick=()=>{language=b.dataset.language;loadPosition();role=-1;save();history.replaceState(null,'',location.pathname+location.search);render();});
window.addEventListener('pagehide',resetMedia);
render();
