const toneExamples = [
  ['夫','高平','声音停在高处'],['虎','高升','从中间往高处抬'],
  ['富','中平','停在中间高度'],['扶','低降','起点低，往下走，也可接近低平'],
  ['妇','低升','从低处起步，抬到中间'],['父','低平','保持偏低，通常高于第 4 调的最低处']
];
const courses = {
  hk:['拆开粤拼','分辨六调','听入声收尾'],
  sh:['听清单字','模仿连读','从词到句']
};
const fuFile = n => 'audio/Yue-fu'+n+'.mp3';
let lessonStep = 0, round, guidePlayer;
function silenceGuide() {
  if (guidePlayer) {guidePlayer.pause();guidePlayer=null;}
}
function listenInGuide(path) {
  silenceGuide();
  const a = new Audio(path);
  guidePlayer = a;
  a.play().catch(()=>{if (guidePlayer===a) $('guideStatus').textContent='未能播放，请再点一次。';});
}
function cue(label,path) {return button('▶ '+label,()=>listenInGuide(path),'cue');}
function openGuide(step=0) {
  stopMedia();drawActions();lessonStep=step;
  $('foundation').showModal();paintGuide();
}
function practiceCard(id) {
  $('foundation').close();visit(cards.find(c=>c.id===id));
  document.querySelector('.studio').scrollIntoView({block:'start'});
}
function paintGuide() {
  silenceGuide();round=null;
  const lang=current.lang, box=$('guideBody');
  $('guideTitle').textContent=names[lang]+'发音入门';
  $('lessonSteps').replaceChildren(...courses[lang].map((name,i)=>{
    const b=button((i+1)+' · '+name,()=>{lessonStep=i;paintGuide();});
    b.setAttribute('aria-pressed',String(i===lessonStep));return b;
  }));
  box.replaceChildren();$('guideStatus').textContent='';
  const heading=t=>box.append(node('h3',t));
  const p=t=>box.append(node('p',t));
  const action=(label,id)=>box.append(button(label,()=>practiceCard(id)));
  if(lang==='hk' && lessonStep===0) {
    heading('看懂 fu2，再去听「虎」');
    p('f 是声母，决定怎么起音；u 是韵母，决定发什么元音；末尾的 2 是声调，提醒你把声音往上抬。数字只看，不念出来。');
    box.append(cue('虎 · fu2',fuFile(2)));p('再听「你好嗎」的前两个字。nei5 hou2 里的 5 和 2 都要上扬；先压低起点说「你」，再把「好」扬高。');
    box.append(cue('你好嗎 · nei5 hou2 maa3','audio/924636.mp3'));
    p('遇到新拼写，可以查声母和韵母表。今天先练会读一个词，就能开始说第一句。');
    box.append(link('查看粤拼声母、韵母和声调表','https://lshk.org/jyutping-scheme/'));
  } else if(lang==='hk' && lessonStep===1) {
    heading('保持 fu 的口形，只改变声音高低');
    p('先按 1、3、6 听三个平调，像在高、中、低三个位置各哼一声。再比较 2 和 5 的起点、终点。最后听 4，留意它走向低处。');
    const grid=node('div','','tones');
    toneExamples.forEach(([word,name,hint],i)=>{
      const b=cue(word+' · fu'+(i+1),fuFile(i+1));b.append(node('small',name+' · '+hint));grid.append(b);
    });
    box.append(grid);
    const testBox=node('section','','drill');box.append(testBox);
    const sets=[['三个平调',[1,3,6]],['两个升调',[2,5]],['全部六调',[1,2,3,4,5,6]]];
    function drawQuiz() {
      testBox.replaceChildren(node('h4','听音选调'));
      const picks=node('div','','picks');
      for(const [name,ids] of sets) picks.append(button(name,()=>start(ids)));
      testBox.append(picks);
      if (!round) { testBox.append(node('p','选一组开始。听完一段隐藏了字和调号的录音，再选你听到的声调。'));return; }
      const q=round, options=node('div','','picks'),message=node('p');message.setAttribute('role','status');
      testBox.append(button('重听题音',()=>listenInGuide(fuFile(q.answer))),options,message);
      q.ids.forEach(n=>{
        const b=button('第 '+n+' 调',()=>{
          for(const el of options.children) el.disabled=true;
          const [word,name,hint]=toneExamples[q.answer-1];
          message.textContent=(q.answer===n?'答对了。':'这一题是第 '+q.answer+' 调。')+word+' fu'+q.answer+'，'+name+'。再听一遍，注意'+hint+'。';
          testBox.append(button('下一题',()=>start(q.ids)));
        });options.append(b);
      });
    }
    function start(ids) {
      const pool=ids.filter(n=>n!==round?.answer);
      round={ids,answer:pool[Math.floor(Math.random()*pool.length)]};
      drawQuiz();listenInGuide(fuFile(round.answer));
    }
    drawQuiz();
    const note=node('small','六条录音由 Jyugulik 录制，使用 Wikimedia Commons 的完整 MP3 转码。');
    note.append(link('CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/'));
    for(let i=1;i<=6;i++)note.append(' · ',link('fu'+i,'https://commons.wikimedia.org/wiki/File:Yue-fu'+i+'.ogg'));
    box.append(note);
  } else if(lang==='hk') {
    heading('听「食」字怎样收住');
    p('广州话、香港粤语的入声音节以 -p、-t、-k 收尾。读 -p 时双唇合上，读 -t 时舌尖抵住上齿龈，读 -k 时舌后部抵住软腭。收住就结束，后面别添一个元音。');
    p('传统的「九声」把入声分成三类。粤拼按音高用 1、3、6 给这三类编号，例如「一」jat1、「百」baak3、「十」sap6。这就是常听到的「九声六调」。');
    box.append(cue('十 · sap6','audio/sap6.opus'),cue('一 · jat1','audio/jat1.opus'),cue('百 · baak3','audio/baak3.opus'));
    p('再把单字放回对话。先听「食」，再在问句中找到同一个音节。');
    box.append(cue('食 · sik6','audio/sik6.opus'),cue('你想食啲咩呀？','audio/1584508.mp3'));
    const attribution=node('small','四条单字录音来自粵音資料集叢（kt），保留原始录音。');
    attribution.append(link('录音库','https://github.com/jyutnet/jyutnet-cantonese-syllables/tree/63cfcef984350adf691b4bef0a0c067f755d3993/sound/kt'),' · ',link('CC BY 4.0','https://creativecommons.org/licenses/by/4.0/'));
    box.append(attribution);
    p('第一遍听整句的意思。第二遍只盯住第三个字「食 sik6」，听它怎样在 k 处收住，再接「啲 di1」。第三遍跟读全句。');
    action('去句卡录下这句话','1584508');
  } else if(lessonStep===0) {
    heading('从一个称呼「侬」开始');
    p('「侬」就是「你」。第一遍闭眼听，第二遍只听结尾。[ŋ] 是国际音标里的后鼻音，舌后部抬起，让气流从鼻腔出来。你可以借普通话 ang 的末尾体会这个动作，再回到原声。');
    box.append(cue('侬 · 单字','audio/you.mp3'));
    p('自己说一遍，再听示范。今天先比较收尾，元音和音高可以分开练。');action('去录「侬」','you');
    p('碰到想单独查的音，可以翻下方的沪语注音表，找到相似例字，再回来听。');
    box.append(link('跟侬讲 · 沪语注音表','https://dialect.danielchu.cn/phonics'));
  } else if(lessonStep===1) {
    heading('同一个词，跟着两拍一起说');
    p('上海话里的许多复合词会连读变调，开头音节往往影响整个词的音高走向。词和短语的规律有差别，先用完整录音建立听感。');
    box.append(cue('谢谢','audio/thanks.mp3'),cue('事体 · 事情','audio/thing.mp3'));
    p('挑一个词，听第一遍时用手指轻点两拍；第二遍只哼旋律；第三遍把字放回旋律里。录下以后，比较你的第二拍有没有被拖得过长。');action('去录「谢谢」','thanks');
    box.append(node('p'));
    box.append(link('上海话连读变调研究','https://www.sciencedirect.com/science/article/pii/S0095447015000935'));
  } else {
    heading('在问候里认出「侬」');
    p('先听单字，再听整句开头的「侬好」。两条录音来自不同说话人，重点是能否在连续的声音里认出这个词。');
    box.append(cue('侬 · 单字','audio/you.mp3'),cue('侬好，我勒勒讲上海闲话。','audio/hello.mp3'));
    p('第一轮只跟开头的问候，第二轮跟后半句。最后遮住原文，只看「你好，我正在说上海话」自己说一遍。');action('去整句跟读和自测','hello');
  }
  const nav=$('guideNav');nav.replaceChildren();
  if(lessonStep>0) nav.append(button('上一步',()=>{lessonStep--;paintGuide();}));
  nav.append(lessonStep<2?button('下一步 · '+courses[lang][lessonStep+1],()=>{lessonStep++;paintGuide();},'primary'):button('回到句卡',()=>$('foundation').close(),'primary'));
  $('foundation').scrollTop=0;
}
$('openGuide').onclick=()=>openGuide();
$('guideClose').onclick=()=>$('foundation').close();
$('foundation').addEventListener('close',silenceGuide);
function followGuideLink(){
  const match=location.hash.match(/^#(hk|sh)-sounds$/);
  if(!match) return;
  if(current.lang!==match[1]) visit(cards.find(c=>c.lang===match[1]));
  if(!$('foundation').open) openGuide(match[1]==='hk'?1:0);
}
window.addEventListener('hashchange',followGuideLink);
followGuideLink();
