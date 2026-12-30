(function () {
  'use strict';
  const app=document.getElementById('app'), Scheduler=window.PhonicsSchedulerV2;
  const CVC=[{word:'cat',phonemeHint:'/kæt/'},{word:'map',phonemeHint:'/mæp/'},{word:'sun',phonemeHint:'/sʌn/'},{word:'bed',phonemeHint:'/bɛd/'},{word:'sit',phonemeHint:'/sɪt/'},{word:'hot',phonemeHint:'/hɑt/'}];
  const EMOJI={ship:'🚢',shop:'🏪',shed:'🏠',shell:'🐚',fish:'🐟',dish:'🍽️',wash:'🫧',cash:'💵',brush:'🪥',shark:'🦈',sheep:'🐑',shirt:'👕',shelf:'📚',shape:'🔷',chin:'🙂',chip:'🍟',peach:'🍑',beach:'🏖️',chair:'🪑',cheese:'🧀',phone:'📱',photo:'🖼️',dolphin:'🐬',wheel:'🛞',whale:'🐋',queen:'👑',duck:'🦆',clock:'🕒',snack:'🍪',pocket:'👖',song:'🎵',ring:'💍',king:'👑',wing:'🪽',bank:'🏦',tank:'🐠',pink:'🩷',drink:'🥤',blanket:'🛏️',flag:'🚩',plum:'🟣',sled:'🛷',swim:'🏊',frog:'🐸',drum:'🥁',crab:'🦀',plant:'🪴',truck:'🚚',brick:'🧱',cake:'🎂',time:'⏰',home:'🏡',cube:'🧊',rain:'🌧️',boat:'⛵',seed:'🌱',green:'🟢',star:'⭐',fork:'🍴',bird:'🐦',nurse:'🩺',knee:'🦵'};
  const STAGE_LABEL={rule:'소리 규칙',read:'소리 내어 읽기',meaning:'뜻 고르기',match:'그림과 단어 연결',listen:'듣고 고르기',find:'철자 조합 찾기',spell:'철자 조립',write:'4선 쓰기'};
  const RULES={
    sh:'sh는 /ʃ/ 소리예요. ship처럼 입술을 살짝 오므리고 바람을 내요.',
    ch:'ch는 /tʃ/ 소리예요. chip처럼 짧게 끊어 소리 내요.',
    'th-voiceless':'th는 /θ/ 소리예요. 혀끝을 살짝 내밀고 목소리 없이 바람을 내요.',
    'th-voiced':'th는 /ð/ 소리예요. 혀끝을 살짝 내밀고 목소리를 함께 내요.',
    ph:'ph는 /f/ 소리로 읽어요. phone처럼 윗니와 아랫입술 사이로 바람을 내요.',
    wh:'wh는 보통 /w/ 소리예요. wheel처럼 입술을 둥글게 시작해요. 지역에 따라 발음이 다를 수 있어요.',
    qu:'qu는 보통 /kw/ 소리예요. queen처럼 /k/ 다음에 /w/를 이어 읽어요.',
    ck:'ck는 /k/ 소리예요. 짧은 모음 뒤에서 단어 끝에 자주 나와요.',
    ng:'ng는 /ŋ/ 소리예요. 혀 뒤쪽으로 코소리를 내요.',
    nk:'nk는 /ŋk/ 소리예요. tank처럼 코소리 뒤에 /k/를 이어요.',
    a_e:'a_e는 긴 A /eɪ/ 소리예요. 가운데 자음 뒤의 e는 소리 내지 않아요.',
    i_e:'i_e는 긴 I /aɪ/ 소리예요. 마지막 e는 소리 내지 않아요.',
    o_e:'o_e는 긴 O /oʊ/ 소리예요. 마지막 e는 소리 내지 않아요.',
    u_e:'u_e는 긴 U 소리예요. 마지막 e는 소리 내지 않아요.',
    ai:'ai는 보통 긴 A /eɪ/ 소리예요.',
    oa:'oa는 보통 긴 O /oʊ/ 소리예요.',
    ee:'ee는 긴 E /iː/ 소리예요.',
    ar:'ar는 /ɑːr/ 소리예요.',
    or:'or는 /ɔːr/ 소리예요.',
    ir:'ir는 /ɝː/ 또는 /ɜːr/ 소리예요.',
    ur:'ur는 /ɝː/ 또는 /ɜːr/ 소리예요.',
    kn:'단어 첫머리 kn에서는 k를 소리 내지 않고 n으로 시작해요.',
    wr:'단어 첫머리 wr에서는 w를 소리 내지 않고 r로 시작해요.'
  };
  let words=[],pseudoWords=[],state=Scheduler.freshState(),queue=[],session=null,timer=null,currentSpell=[],micStream=null,micContext=null,micFrame=0,backAction=null;
  const $=(s,b=document)=>b.querySelector(s);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clone=x=>JSON.parse(JSON.stringify(x));
  const normaliseSpeech=value=>String(value||'').toLowerCase().replace(/[^a-z가-힣]/g,'');
  async function startMicCapture(canvas){
    if(!navigator.mediaDevices?.getUserMedia)throw new Error('unsupported');
    const AudioContext=window.AudioContext||window.webkitAudioContext;if(!AudioContext)throw new Error('waveform-unavailable');
    stopMicCapture();micContext=new AudioContext();await micContext.resume();
    const request=navigator.mediaDevices.getUserMedia({audio:true});let timeout;
    try{micStream=await Promise.race([request,new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error('timeout')),12000);})]);}
    finally{clearTimeout(timeout);request.then(stream=>{if(micStream!==stream)stream.getTracks().forEach(track=>track.stop());},()=>{});}
    const analyser=micContext.createAnalyser(),silent=micContext.createGain();analyser.fftSize=128;silent.gain.value=0;micContext.createMediaStreamSource(micStream).connect(analyser);analyser.connect(silent).connect(micContext.destination);
    const ctx=canvas.getContext('2d'),data=new Uint8Array(analyser.fftSize),ratio=Math.min(window.devicePixelRatio||1,2),width=canvas.clientWidth,height=canvas.clientHeight;
    canvas.width=width*ratio;canvas.height=height*ratio;ctx.setTransform(ratio,0,0,ratio,0,0);
    const draw=()=>{if(!micContext)return;analyser.getByteTimeDomainData(data);const peak=data.reduce((n,value)=>Math.max(n,Math.abs(value-128)),0),gain=Math.min(14,height*.36/Math.max(peak,1));ctx.clearRect(0,0,width,height);ctx.beginPath();ctx.strokeStyle='#c9d3c4';ctx.lineWidth=1;ctx.moveTo(0,height/2);ctx.lineTo(width,height/2);ctx.stroke();ctx.beginPath();data.forEach((value,index)=>{const x=index/(data.length-1)*width,y=Math.max(4,Math.min(height-4,height/2+(value-128)*gain));index?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.strokeStyle='#435f40';ctx.lineWidth=3.5;ctx.lineCap='round';ctx.lineJoin='round';ctx.shadowBlur=4;ctx.shadowColor='rgba(67,95,64,.35)';ctx.stroke();ctx.shadowBlur=0;micFrame=requestAnimationFrame(draw);};draw();
  }
  function stopMicCapture(){if(micFrame)cancelAnimationFrame(micFrame);micFrame=0;if(micStream)micStream.getTracks().forEach(track=>track.stop());micStream=null;if(micContext){const context=micContext;micContext=null;context.close().catch(()=>{});}}
  function startPronunciationRecognition(){
    const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;if(!Recognition)return null;
    let recognition;try{recognition=new Recognition();const safari=/Safari\//.test(navigator.userAgent)&&!/Chrome|CriOS|FxiOS|EdgiOS|OPR|Android/.test(navigator.userAgent)&&navigator.vendor==='Apple Computer, Inc.';if(safari&&'processLocally'in recognition)recognition.processLocally=false;else if('processLocally'in recognition)recognition.processLocally=true;else if(!safari)return null;recognition.lang='en-US';recognition.continuous=false;recognition.interimResults=false;recognition.maxAlternatives=1;}catch(_){return null;}
    let resolveDone,heard=[];const done=new Promise(resolve=>{resolveDone=resolve;});let finished=false;
    const finish=()=>{if(finished)return;finished=true;resolveDone(heard);};
    recognition.onresult=event=>{const transcript=event.results?.[0]?.[0]?.transcript;heard=transcript?[normaliseSpeech(transcript)]:[];};
    recognition.onerror=finish;recognition.onend=finish;
    try{recognition.start();}catch(_){return null;}
    return {done,stop(){try{recognition.stop();}catch(_){finish();}},abort(){try{recognition.abort();}catch(_){finish();}}};
  }
  async function beginReadCapture(button,canvas,status,onComplete,onStart=()=>{},fallbackText='마이크 없이 읽었어요',checkWord=''){
    $('#mic-fallback')?.remove();
    onStart();
    const recognition=checkWord?startPronunciationRecognition():null;
    button.disabled=true;status.textContent='말하는 소리가 파형으로 보여요. 끝나면 “읽기 완료”를 눌러 주세요.';
    const finish=async()=>{button.disabled=true;status.textContent='음성을 확인하고 있어요…';stopMicCapture();let heard=null;if(recognition){recognition.stop();heard=await Promise.race([recognition.done,new Promise(resolve=>setTimeout(()=>resolve(null),1800))]);}onComplete(heard);button.textContent='다시 읽기';button.disabled=false;button.onclick=()=>beginReadCapture(button,canvas,status,onComplete,onStart,fallbackText,checkWord);};
    try{await startMicCapture(canvas);button.textContent='읽기 완료';button.disabled=false;button.onclick=finish;}
    catch(error){recognition?.abort();stopMicCapture();status.textContent=error.message==='timeout'?'마이크 연결이 시간 초과됐어요. 권한이나 연결을 확인한 뒤 다시 시도하거나, 마이크 없이 직접 읽고 완료할 수 있어요.':'마이크를 켤 수 없어요. 다시 시도하거나 마이크 없이 직접 읽고 완료할 수 있어요.';button.textContent='마이크 다시 연결';button.disabled=false;button.onclick=()=>beginReadCapture(button,canvas,status,onComplete,onStart,fallbackText,checkWord);const fallback=document.createElement('button');fallback.id='mic-fallback';fallback.type='button';fallback.className='btn secondary';fallback.textContent=fallbackText;fallback.onclick=finish;status.after(fallback);}
  }
  const emoji=w=>({ship:'ship',shop:'shop',shut:'shut',shed:'shed',shell:'shell',fish:'fish',dish:'dish',wash:'wash',cash:'cash',brush:'brush',shark:'shark',sheep:'sheep',shirt:'shirt',shelf:'shelf',shape:'shape',fresh:'fresh',flash:'flash',crash:'crash',shampoo:'shampoo',wish:'wish'}[w.word]?'<img src="./assets/twemoji/'+({ship:'ship',shop:'shop',shut:'shut',shed:'shed',shell:'shell',fish:'fish',dish:'dish',wash:'wash',cash:'cash',brush:'brush',shark:'shark',sheep:'sheep',shirt:'shirt',shelf:'shelf',shape:'shape',fresh:'fresh',flash:'flash',crash:'crash',shampoo:'shampoo',wish:'wish'}[w.word])+'.svg" alt="'+esc(w.meaningKo||w.word)+'" loading="lazy">':esc(EMOJI[w.word]||'🔤'));
  const byId=id=>words.find(w=>w.id===id)||pseudoWords.find(w=>w.id===id);
  function save(next){
    try{Scheduler.write(localStorage,next);state=next;return true;}
    catch(_){toast('저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요.');return false;}
  }
  function toast(message){
    let el=$('#toast');if(!el){el=document.createElement('div');el.id='toast';el.className='notice';app.appendChild(el);}
    el.textContent=message;
  }
  function showPronunciationResult(w,heard,feedback,choices,prefix,onCorrect,onRetry,onHelp){
    const target=normaliseSpeech(w.word),match=Array.isArray(heard)&&heard.includes(target);
    const status=$('#'+(prefix==='read'?'speech-status':'placement-status'));
    $('#mic-fallback')?.remove();
    $('#'+prefix+'-mic')?.classList.add('hidden');
    if(status)status.textContent=match?'단어를 확인했어요.':heard===null?'이 브라우저에서 음성 인식을 시작하지 못했어요.':'다시 천천히 읽어 보세요.';
    feedback.innerHTML=match?'<strong>'+esc(w.word)+'로 들렸어요.</strong>':heard?.length?'“'+esc(heard.join(', '))+'”로 들렸어요.':heard===null?'이 기기에서 음성 인식을 시작하지 못했어요. 다시 말하거나 도움을 눌러 주세요.':'말소리를 확인하지 못했어요. 다시 말하거나 도움을 눌러 주세요.';
    feedback.classList.remove('hidden');
    choices.innerHTML=match?'<button class="btn" id="'+prefix+'-correct">맞았어요</button>':'<button class="btn" id="'+prefix+'-retry">다시 말하기</button><button class="btn secondary" id="'+prefix+'-help">도움이 필요해요</button>';
    choices.classList.remove('hidden');
    if(match)$('#'+prefix+'-correct').onclick=onCorrect;
    else{$('#'+prefix+'-retry').onclick=onRetry;$('#'+prefix+'-help').onclick=()=>{feedback.innerHTML='<strong>'+esc(w.word)+'는 '+esc(w.phonemeHint||targetLabel(w))+'처럼 읽어요.</strong><br>'+esc(ruleFor(w));choices.innerHTML='<button class="btn" id="'+prefix+'-retry">다시 말하기</button>';$('#'+prefix+'-retry').onclick=onRetry;onHelp?.();};}
  }
  function topbar(){
    return '<header class="topbar"><div class="brand"><span class="brand-mark">소</span><div><h1>소리내 파닉스</h1><small>Sorinae Phonics · 직접 소리 내고, 쓰면서 끝까지 익히는 파닉스</small></div></div><div class="topbar-actions">'+(backAction?'<button class="btn secondary" id="app-back" type="button">뒤로</button>':'')+'<span class="pill">기기 안에 기록</span><button class="btn secondary" id="app-refresh" type="button">업데이트 확인</button></div></header>';
  }
  function targetLabel(w){
    const t=w.targetGrapheme;
    const labels={'th-voiceless':'th /θ/','th-voiced':'th /ð/','a_e':'a_e /eɪ/','i_e':'i_e /aɪ/','o_e':'o_e /oʊ/','u_e':'u_e /juː/','kn':'kn (k 묵음)','wr':'wr (w 묵음)'};
    return labels[t]||t;
  }
  function highlighted(w){
    const t=w.targetGrapheme;
    if(t&&t.endsWith('_e')){
      const v=t[0],i=w.word.indexOf(v),j=w.word.lastIndexOf('e');
      if(i>=0&&j>i)return esc(w.word.slice(0,i))+'<span class="target">'+esc(w.word[i])+'</span>'+esc(w.word.slice(i+1,j))+'<span class="target">'+esc(w.word[j])+'</span>';
    }
    const key=(t==='th-voiceless'||t==='th-voiced')?'th':t;
    if(!key||key.includes('_'))return esc(w.word);
    const i=w.word.indexOf(key);if(i<0)return esc(w.word);
    return esc(w.word.slice(0,i))+'<span class="target">'+esc(w.word.slice(i,i+key.length))+'</span>'+esc(w.word.slice(i+key.length));
  }
  function ruleFor(w){
    if(RULES[w.targetGrapheme])return RULES[w.targetGrapheme];
    return '두 자음 소리가 모두 들리도록 차례대로 이어 읽어요. '+targetLabel(w)+' 부분을 찾아보세요.';
  }
  function makeStages(w,kind){
    if(kind==='free')return ['read','meaning'];
    if(kind==='pseudo')return ['read','find','spell'];
    if(kind==='due')return ['read','meaning','listen'];
    const stages=['rule','read','meaning'];
    if(emoji(w)!=='🔤')stages.push('match');
    stages.push('listen','find','spell','write');
    return stages;
  }
  function makeQueue(plan){
    const q=[];
    plan.dueWordIds.forEach(id=>{const w=byId(id);if(w)makeStages(w,'due').forEach(stage=>q.push({wordId:id,kind:'due',stage,attempts:0,hadError:false,writeStep:0}));});
    plan.newWordIds.forEach(id=>{const w=byId(id);if(w)makeStages(w,'new').forEach(stage=>q.push({wordId:id,kind:'new',stage,attempts:0,hadError:false,writeStep:0}));});
    return q;
  }
  function makeActiveSession(q,free,now,idPrefix){
    return {id:(idPrefix||'s')+'-'+now,startedAt:now,deadlineAt:now+Scheduler.SESSION_MS,free:!!free,queue:q};
  }
  function persistSession(nextQueue,nextState){
    const next=nextState||clone(state);
    next.activeSession={...session,queue:clone(nextQueue)};
    if(!save(next))return false;
    session=next.activeSession;queue=clone(nextQueue);return true;
  }
  function startTimer(){
    if(timer)clearInterval(timer);
    timer=setInterval(()=>{const el=$('#timer');if(el&&session)el.textContent=formatTime(Scheduler.timeLeft(session,Date.now()));},1000);
  }
  function formatTime(ms){
    const s=Math.ceil(ms/1000);
    return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
  }
  function startActiveSession(q,free,now,nextState,idPrefix){
    session=makeActiveSession(q,free,now,idPrefix);
    const next=nextState||clone(state);next.activeSession=session;
    if(!save(next))return;
    queue=clone(q);startTimer();
    if(queue.length)renderQuestion();else renderSessionDone();
  }
  function renderPlacement(){
    const n=state.placementAnswers?.length||0,answers=state.placementAnswers||[],item=CVC[n];
    backAction=()=>{if(!n){renderWelcome();return;}const next={...state,placementAnswers:answers.slice(0,-1)};if(save(next))renderPlacement();};
    if(!item){
      const score=answers.filter(Boolean).length,pass=score>=5;
      const next={...state,placementDone:true,placementPassed:pass,remediationRemaining:pass?0:2,placementScore:score,studyDay:1};
      if(save(next))renderPlacementResult(score);return;
    }
    app.innerHTML=topbar()+'<section class="hero"><div class="eyebrow">시작 전 읽기 확인</div><h2>먼저 짧게 읽어볼까요?</h2><p class="muted">파형은 기기 안에서만 보여요. 마이크로 읽기를 시작하면 영어 단어 확인을 위해 음성이 Safari 음성 인식 서비스로 전송될 수 있지만, 앱은 음성을 저장하지 않습니다.</p><div class="day-label"><span class="pill">문항 '+(n+1)+' / 6</span><span class="muted">'+('●'.repeat(n))+('○'.repeat(6-n))+'</span></div><div class="word-card"><div class="eyebrow">짧은 모음 단어</div><div class="word">'+item.word+'</div><p class="muted">첫소리·모음·끝소리를 이어 읽어 보세요.</p><canvas class="mic-waveform" id="placement-wave" aria-label="말소리에 반응하는 마이크 입력 파형"></canvas></div><div class="btn-row"><button class="btn" id="placement-mic">마이크로 읽기</button></div><p id="placement-status" class="muted" aria-live="polite"></p><div id="placement-feedback" class="notice hidden" aria-live="polite"></div><div id="placement-choice" class="btn-row hidden"></div></section>';
    const status=$('#placement-status'),feedback=$('#placement-feedback'),choices=$('#placement-choice');
    $('#placement-mic').onclick=()=>beginReadCapture($('#placement-mic'),$('#placement-wave'),status,heard=>showPronunciationResult(item,heard,feedback,choices,'placement',()=>placementAnswer(true),()=>{const button=$('#placement-mic');button.classList.remove('hidden');button.click();}),()=>{const button=$('#placement-mic');button.classList.remove('hidden');feedback.classList.add('hidden');choices.classList.add('hidden');},'마이크 없이 읽었어요',item.word);
  }
  function renderWelcome(){
    backAction=null;
    app.innerHTML=topbar()+'<section class="hero"><div class="eyebrow">6주 파닉스 학습</div><h2>소리와 글자를 차근차근 연결해요.</h2><p class="muted">읽기·뜻·듣기·철자·쓰기를 순서대로 연습하고, 틀린 단계는 다시 해요. 먼저 짧은 읽기 확인을 한 뒤 원하는 학습 단계를 고를 수 있어요.</p><div class="notice">파형은 기기 안에서만 보여요. 마이크로 읽기를 시작하면 단어 확인을 위해 음성이 Safari 음성 인식 서비스로 전송될 수 있지만, 앱은 음성을 녹음하거나 저장하지 않습니다.</div><div class="btn-row"><button class="btn" id="welcome-start">읽기 확인 시작</button></div></section>';
    $('#welcome-start').onclick=()=>{const next={...state,welcomeSeen:true};if(save(next))renderPlacement();};
  }
  function placementAnswer(ok){
    stopMicCapture();
    const next={...state,placementAnswers:[...(state.placementAnswers||[]),ok]};if(save(next))renderPlacement();
  }
  function renderPlacementResult(score){
    backAction=()=>{const next={...state,placementDone:false,placementAnswers:(state.placementAnswers||[]).slice(0,-1)};if(save(next))renderPlacement();};
    const pass=score>=5;
    app.innerHTML=topbar()+'<section class="hero"><div class="eyebrow">읽기 확인 결과</div><h2>'+(pass?'좋아요! 원하는 단계부터 시작할 수 있어요.':'CVC를 조금 더 연습해요.')+'</h2><p class="muted">6개 중 '+score+'개를 읽을 수 있다고 체크했어요.</p><div class="stats"><div class="stat"><strong>'+score+'/6</strong><span>읽기 확인</span></div><div class="stat"><strong>'+(pass?'통과':'보충')+'</strong><span>시작 단계</span></div><div class="stat"><strong>'+(pass?'0':'2회')+'</strong><span>보충 연습</span></div></div><div class="notice">'+(pass?'CVC 복습은 이후 활동에 조금씩 섞습니다.':'CVC 보충 활동을 2회 진행한 뒤 단계를 선택합니다.')+'</div><div class="btn-row"><button class="btn" id="go-next">'+(pass?'단계 선택':'보충 연습 시작')+'</button></div></section>';
    $('#go-next').onclick=()=>pass?renderLevelSelect():renderRemediation();
  }
  function renderRemediation(){
    backAction=()=>renderPlacementResult(state.placementScore||0);
    const left=state.remediationRemaining||0;if(left<=0){renderLevelSelect();return;}
    const item=CVC[(2-left)%CVC.length];
    app.innerHTML=topbar()+'<section class="hero"><div class="eyebrow">CVC 보충 '+(3-left)+' / 2</div><h2>짧은 모음 소리를 다시 살펴봐요.</h2><p class="muted">단어를 보고 소리 내어 읽은 뒤, 읽을 수 있으면 완료를 눌러 주세요.</p><div class="word-card"><div class="word">'+item.word+'</div><p class="muted">첫소리·모음·끝소리를 차례로 확인해요.</p></div><button class="btn" id="remediate-done">연습했어요</button></section>';
    $('#remediate-done').onclick=()=>{const next={...state,remediationRemaining:left-1};if(save(next))renderRemediation();};
  }
  function renderHome(){
    backAction=null;
    if(!state.placementDone){renderPlacement();return;}
    if(!state.placementPassed&&state.remediationRemaining>0){renderRemediation();return;}
    const due=Scheduler.due(state,Date.now()).length,introduced=Object.keys(state.items).length,mastered=Object.values(state.items).filter(x=>x.mastered).length,pct=Math.round(introduced/120*100);
    app.innerHTML=topbar()+'<section class="hero"><div class="hero-copy"><div class="eyebrow">오늘의 학습 · Day '+Math.min(state.studyDay,42)+' / 42</div><h2>조금씩 읽다 보면,<br>어느새 혼자 읽을 수 있어요.</h2><p class="muted">새 단어는 규칙부터 마지막 쓰기까지 순서대로 연습해요. 틀리면 같은 단계에서 다시 시도하고, 다음 단계로 건너뛸 수 없어요.</p></div><div class="stats"><div class="stat"><strong>'+introduced+'</strong><span>학습 시작 단어</span></div><div class="stat"><strong>'+due+'</strong><span>오늘 복습할 단어</span></div><div class="stat"><strong>'+mastered+'</strong><span>숙달 완료</span></div></div><div class="day-label"><strong>120개 단어 학습 진행</strong><span class="muted">'+pct+'%</span></div><div class="progress"><span style="width:'+pct+'%"></span></div><div class="btn-row"><button class="btn" id="start-session">오늘 20분 학습 시작 · '+state.selectedWeek+'단계</button><button class="btn secondary" id="choose-level">단계 선택</button><button class="btn secondary" id="free-practice">자유 연습</button><button class="btn ghost" id="pseudo-practice">가짜 단어 읽기</button></div></section><div class="grid-two"><section class="card"><div class="eyebrow">오늘의 구성</div><h3>복습 먼저, 새 단어는 최대 4개</h3><p class="muted">복습이 8개 이상 밀리면 신규를 최대 2개, 12개 이상이면 신규를 쉬고 복습합니다.</p></section><section class="card soft"><div class="eyebrow">학습 기록</div><h3>진도와 현재 단계 자동 저장</h3><p class="muted">새로고침하거나 앱을 닫아도 진행 중인 단어와 단계부터 이어서 학습합니다.</p></section></div><p class="footer-note">진도는 이 브라우저의 기기에 저장됩니다. 다른 기기와 자동 동기화되지 않아요.</p>';
    $('#start-session').textContent=state.activeSession?'이어서 학습하기 · '+state.selectedWeek+'단계':'오늘 20분 학습 시작 · '+state.selectedWeek+'단계';
    $('#start-session').onclick=()=>state.activeSession?resumeSession():startSession(false);$('#choose-level').onclick=()=>renderLevelSelect(true);$('#free-practice').onclick=()=>startSession(true);$('#pseudo-practice').onclick=()=>startPseudoPractice();
  }
  const LEVELS=['sh','ch · th','ph · wh · qu · ck','ng · nk','자음군','장모음 · r통제 · 묵음'];
  function renderLevelSelect(fromHome=false){
    backAction=fromHome?()=>renderHome():()=>renderPlacementResult(state.placementScore||0);
    app.innerHTML=topbar()+'<section class="hero"><div class="eyebrow">학습 단계 선택</div><h2>어느 소리부터 연습할까요?</h2><p class="muted">선택한 단계의 새 단어를 배우고, 복습할 단어는 모든 단계에서 함께 가져옵니다.</p><div class="choices">'+LEVELS.map((label,i)=>'<button class="choice" data-level="'+(i+1)+'"><strong>'+ (i+1)+'단계</strong><br>'+label+'</button>').join('')+'</div></section>';
    app.querySelectorAll('[data-level]').forEach(btn=>btn.onclick=()=>{const next={...state,selectedWeek:Number(btn.dataset.level)};if(save(next))renderHome();});
  }
  function startSession(free){
    if(state.activeSession){resumeSession();return;}
    const now=Date.now();
    if(free){
      const q=shuffle(words.filter(w=>w.kind==='real')).slice(0,6).flatMap(w=>['read','meaning'].map(stage=>({wordId:w.id,kind:'free',stage,attempts:0,hadError:false,writeStep:0})));
      startActiveSession(q,true,now,null,'f');return;
    }
    const plan=Scheduler.plan(words,state,now,0),q=makeQueue(plan);
    startActiveSession(q,false,now,plan.state,'s');
  }
  function startPseudoPractice(){
    if(state.activeSession){resumeSession();return;}
    const now=Date.now(),q=pseudoWords.flatMap(w=>['read','find','spell'].map(stage=>({wordId:w.id,kind:'pseudo',stage,attempts:0,hadError:false,writeStep:0})));
    startActiveSession(q,true,now,null,'p');
  }
  function currentItem(){return queue[0]||null;}
  function currentWord(){const item=currentItem();return item?byId(item.wordId):null;}
  function wordCard(w,showWord,showMeaning,showEmoji,waveId){
    return '<div class="word-card">'+(showEmoji?'<div class="word-emoji">'+emoji(w)+'</div>':'')+(showWord?'<div class="word">'+highlighted(w)+'</div>':'')+(showMeaning&&w.meaningKo?'<div class="meaning">'+esc(w.meaningKo)+'</div>':'')+(waveId?'<canvas class="mic-waveform" id="'+waveId+'" aria-label="말소리에 반응하는 마이크 입력 파형"></canvas>':'')+'</div>';
  }
  function stageHeader(item){
    return '<div class="question-head"><span class="pill">'+esc(STAGE_LABEL[item.stage]||'단어 연습')+'</span><span class="timer" id="timer">'+formatTime(Scheduler.timeLeft(session,Date.now()))+'</span></div>';
  }
  function hintBox(item,w){
    if((item.attempts||0)<2)return '';
    let hint='천천히 다시 살펴보고 한 번 더 해봐요.';
    if(item.stage==='meaning')hint='뜻 힌트: '+esc(w.meaningKo);
    else if(item.stage==='find'||item.stage==='rule')hint='오늘의 글자 조합: '+esc(targetLabel(w));
    else if(item.stage==='spell')hint='첫 글자 힌트: '+esc(w.word[0]);
    else if(item.stage==='listen')hint='소리를 다시 듣고 단어를 골라요.';
    return '<div class="notice">힌트 · '+hint+'</div>';
  }
  function renderQuestion(){
    if(!queue.length){renderSessionDone();return;}
    const item=currentItem();
    if(item.kind==='reminder'){queue.shift();renderQuestion();return;}
    const w=currentWord();if(!w){queue.shift();renderQuestion();return;}
    backAction=()=>renderHome();
    const stage=item.stage||'read',attempts=item.attempts||0;
    if(stage==='recall'){answer(true);return;}
    const head=stageHeader(item);
    if(stage==='rule'){
      app.innerHTML=topbar()+'<section class="card">'+head+wordCard(w,true,true,true)+'<div class="notice"><strong>오늘의 소리 규칙</strong><br>'+esc(ruleFor(w))+'</div>'+hintBox(item,w)+'<div class="btn-row"><button class="btn" id="stage-done">규칙을 확인했어요</button></div></section>';
      $('#stage-done').onclick=()=>answer(true);
    }else if(stage==='read'){
      app.innerHTML=topbar()+'<section class="card">'+head+wordCard(w,true,true,true,'read-wave')+'<div class="notice">글자 조합 <span class="rule-chip">'+esc(targetLabel(w))+'</span>을 찾아 천천히 읽어요. 단어 확인을 위해 음성이 Safari 음성 인식 서비스로 전송될 수 있고, 앱은 음성을 저장하지 않습니다.</div>'+hintBox(item,w)+'<div class="btn-row"><button class="btn" id="read-mic">마이크로 읽기</button></div><p id="speech-status" class="muted" aria-live="polite">영어 단어를 또박또박 읽어 보세요.</p><div id="read-feedback" class="notice hidden" aria-live="polite"></div><div id="read-choices" class="btn-row hidden"></div></section>';
      const status=$('#speech-status'),feedback=$('#read-feedback'),choices=$('#read-choices');
      $('#read-mic').onclick=()=>beginReadCapture($('#read-mic'),$('#read-wave'),status,heard=>showPronunciationResult(w,heard,feedback,choices,'read',()=>answer(true),()=>{const button=$('#read-mic');button.classList.remove('hidden');button.click();}),()=>{const button=$('#read-mic');button.classList.remove('hidden');feedback.classList.add('hidden');choices.classList.add('hidden');},'마이크 없이 읽었어요',w.word);
    }else if(stage==='meaning'){
      const opts=shuffle([w,...meaningDistractors(w,3)]);
      app.innerHTML=topbar()+'<section class="card">'+head+wordCard(w,false,false,false)+'<h3>이 단어의 뜻은 무엇일까요?</h3>'+hintBox(item,w)+'<div class="choices">'+opts.map(x=>'<button class="choice" data-answer="'+esc(x.id)+'">'+esc(x.meaningKo)+'</button>').join('')+'</div></section>';
      bindChoices(w.id);
    }else if(stage==='match'){
      const opts=shuffle([w,...randomWords(w,3)]);
      app.innerHTML=topbar()+'<section class="card">'+head+wordCard(w,false,false,true)+'<h3>그림과 맞는 영어 단어를 골라요.</h3>'+hintBox(item,w)+'<div class="choices">'+opts.map(x=>'<button class="choice" data-answer="'+esc(x.id)+'">'+esc(x.word)+'</button>').join('')+'</div></section>';
      bindChoices(w.id);
    }else if(stage==='listen'){
      const opts=shuffle([w,...randomWords(w,3)]);
      app.innerHTML=topbar()+'<section class="card">'+head+wordCard(w,false,false,false)+'<h3>소리를 듣고 알맞은 단어를 골라요.</h3><div class="btn-row"><button class="btn secondary" id="speak">🔊 단어 음성 듣기</button></div><p class="muted" id="audio-status">음성을 끝까지 들으면 선택지가 열려요.</p>'+hintBox(item,w)+'<div class="choices">'+opts.map(x=>'<button class="choice" data-answer="'+esc(x.id)+'" disabled>'+esc(x.word)+'</button>').join('')+'</div></section>';
      bindChoices(w.id);
      $('#speak').onclick=async()=>{
        const btn=$('#speak'),status=$('#audio-status');btn.disabled=true;
        try{await speak(w.word);app.querySelectorAll('[data-answer]').forEach(x=>x.disabled=false);status.textContent='음성을 끝까지 들었어요. 알맞은 단어를 골라요.';}
        catch(_){status.textContent='이 기기에서 음성을 재생하지 못했어요. 음성 기능이 가능한 브라우저에서 다시 시도해 주세요.';}
        finally{btn.disabled=false;}
      };
    }else if(stage==='find'){
      const opts=shuffle([w.targetGrapheme,...randomPatterns(w.targetGrapheme,2)]);
      app.innerHTML=topbar()+'<section class="card">'+head+wordCard(w,true,false,true)+'<h3>오늘 배운 글자 조합을 골라요.</h3>'+hintBox(item,w)+'<div class="choices">'+opts.map(x=>'<button class="choice" data-pattern="'+esc(x)+'">'+esc(targetPatternLabel(x))+'</button>').join('')+'</div></section>';
      app.querySelectorAll('[data-pattern]').forEach(btn=>btn.onclick=()=>answer(btn.dataset.pattern===w.targetGrapheme));
    }else if(stage==='spell'){
      currentSpell=shuffle(w.word.split('').map((letter,i)=>({letter,i})));
      app.innerHTML=topbar()+'<section class="card">'+head+wordCard(w,false,true,true)+'<h3>글자를 순서대로 놓아 단어를 완성해요.</h3>'+hintBox(item,w)+'<div class="spell-answer" id="spell-answer">'+w.word.split('').map(()=>'<span class="spell-slot">·</span>').join('')+'</div><div class="letter-bank">'+currentSpell.map((x,i)=>'<button class="letter" data-letter="'+i+'">'+esc(x.letter)+'</button>').join('')+'</div><div class="btn-row"><button class="btn secondary" id="spell-reset">다시 하기</button><button class="btn" id="spell-check" disabled>완성 확인</button></div></section>';
      bindSpell(w);
    }else if(stage==='write'){
      renderWrite(w,item);return;
    }
  }
  function targetPatternLabel(t){
    const map={'th-voiceless':'th /θ/','th-voiced':'th /ð/','a_e':'a_e','i_e':'i_e','o_e':'o_e','u_e':'u_e'};
    return map[t]||t;
  }
  function randomPatterns(correct,n){
    const all=[...new Set(words.map(w=>w.targetGrapheme).filter(x=>x&&x!==correct))];
    return shuffle(all).slice(0,n);
  }
  function randomWords(w,n,distinctField){
    return shuffle(words.filter(x=>x.id!==w.id&&(!distinctField||x[distinctField]!==w[distinctField]))).slice(0,n);
  }
  function meaningDistractors(w,n){
    const keys=new Set(w.meaningKo.split(/[、,，/·]/).map(x=>normaliseSpeech(x)));
    return shuffle(words.filter(x=>x.id!==w.id&&!x.meaningKo.split(/[、,，/·]/).map(y=>normaliseSpeech(y)).some(y=>keys.has(y)))).slice(0,n);
  }
  function shuffle(a){
    const b=a.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;
  }
  function bindChoices(correctId){
    app.querySelectorAll('[data-answer]').forEach(btn=>btn.onclick=()=>answer(btn.dataset.answer===correctId));
  }
  function bindSpell(w){
    let picked=[];
    app.querySelectorAll('[data-letter]').forEach(btn=>btn.onclick=()=>{
      const i=Number(btn.dataset.letter);if(picked.includes(i))return;picked.push(i);btn.disabled=true;
      $('#spell-answer').innerHTML=picked.map(x=>'<span class="spell-slot">'+esc(currentSpell[x].letter)+'</span>').join('')+w.word.split('').slice(picked.length).map(()=>'<span class="spell-slot">·</span>').join('');
      $('#spell-check').disabled=picked.length!==w.word.length;
    });
    $('#spell-reset').onclick=()=>renderQuestion();
    $('#spell-check').onclick=()=>answer(picked.map(i=>currentSpell[i].letter).join('')===w.word);
  }
  function answer(correct){
    stopMicCapture();
    const item=currentItem();if(!item)return;
    const nextQueue=clone(queue);
    if(!correct){
      nextQueue[0].attempts=(nextQueue[0].attempts||0)+1;nextQueue[0].hadError=true;
      nextQueue.forEach(x=>{if(x.wordId===item.wordId)x.hadError=true;});
      if(persistSession(nextQueue))renderQuestion();
      toast('아직 다음 단계로 넘어가지 않아요. 같은 단계에서 다시 시도해요.');
      return;
    }
    nextQueue.shift();
    const lastForWord=!nextQueue.some(x=>x.wordId===item.wordId);
    const nextState=clone(state);
    if(lastForWord&&item.kind!=='free'&&item.kind!=='pseudo'){
      if(item.kind==='new'){
        const record=nextState.items[item.wordId];
        if(record){record.streak=0;record.reviews=0;record.intervalDays=0;record.dueAt=Date.now()+Scheduler.DAY;record.lastGradedSessionId=null;record.lastResult='formative';}
      }else Scheduler.grade(nextState,item.wordId,!item.hadError,Date.now(),session.id);
    }
    nextState.activeSession={...session,queue:clone(nextQueue)};
    if(!save(nextState))return;
    session=nextState.activeSession;queue=nextQueue;
    renderQuestion();
  }
  function renderWrite(w,item){
    const step=item.writeStep||0,labels=['1 / 3 · 점선 따라쓰기','2 / 3 · 가이드 안 직접 쓰기','3 / 3 · 독립 쓰기'];
    app.innerHTML=topbar()+'<section class="card">'+stageHeader(item)+wordCard(w,true,true,true)+'<h3>4선 영어 공책에 차례대로 써 봐요.</h3><div class="day-label"><span class="pill" id="write-stage-label">'+labels[step]+'</span><span class="muted">첫 글자: '+esc(w.word[0])+'</span></div><div class="notice">'+esc(strokeHint(w.word[0]))+'</div><div class="write-wrap"><canvas class="write-canvas" id="write-canvas" aria-label="영어 단어 쓰기 연습 영역"></canvas><div class="write-guide-arrow" aria-hidden="true" '+(step===0?'':'style="display:none"')+'></div><div class="write-tools"><button class="btn secondary small" id="clear-write">지우기</button><button class="btn" id="write-done" disabled>쓰기 완료</button></div></div><p class="muted">점선 따라쓰기 → 4선 안 직접 쓰기 → 힌트 없이 독립 쓰기. 필기 자동 인식은 하지 않아요.</p></section>';
    setupCanvas(w,step);$('#clear-write').onclick=clearCanvas;
    $('#write-done').onclick=async()=>{if(step<2){const q=clone(queue);q[0].writeStep=step+1;if(persistSession(q))renderQuestion();}else{const b=$('#write-done');b.disabled=true;b.textContent='획순을 따라가 봐요…';try{const played=await playStrokeOverlay(w.word);if(played)answer(true);else{toast('이 단어에는 아직 획순 경로가 없어요.');b.disabled=false;b.textContent='쓰기 완료';}}catch(_){toast('획순 표시를 재생하지 못했어요. 다시 시도해 주세요.');b.disabled=false;b.textContent='쓰기 완료';}}};
  }
  // Original hand-authored lowercase manuscript-style reference paths.
  // Instructional approximations only; not a certified handwriting standard.
  const STROKE_PATHS = {
    a:[['M70 52 C70 28 35 26 25 48 C15 72 37 88 57 75 C67 68 70 52 70 35'],['M70 35 L70 82']],
    b:[['M22 10 L22 82'],['M22 55 C22 30 70 27 72 55 C75 88 28 92 22 68']],
    c:[['M70 42 C55 24 25 28 20 54 C14 82 51 91 70 70']],
    d:[['M70 52 C70 28 35 26 25 48 C15 72 37 88 57 75 C67 68 70 52 70 35'],['M70 10 L70 82']],
    e:[['M22 55 L69 55 C70 32 40 22 25 40 C10 58 23 84 49 84 C58 84 66 80 72 74']],
    f:[['M24 82 L24 30 C24 8 50 4 63 15'],['M10 43 L54 43']],
    h:[['M22 10 L22 82'],['M22 55 C25 30 65 30 68 55 L68 82']],
    i:[['M40 42 L40 82'],['M40 18 L40 20']],
    k:[['M22 10 L22 82'],['M66 40 L25 62 L70 82']],
    l:[['M40 10 L40 82']],
    m:[['M15 82 L15 40'],['M15 55 C18 28 47 28 48 55 L48 82'],['M48 55 C52 28 80 28 82 55 L82 82']],
    o:[['M70 55 C70 30 28 25 22 52 C15 82 65 92 70 58 Z']],
    p:[['M22 42 L22 112'],['M22 55 C25 28 68 28 70 55 C74 84 26 90 22 66']],
    r:[['M22 82 L22 42'],['M22 58 C28 38 48 35 62 42']],
    s:[['M68 40 C50 25 22 33 25 50 C28 60 65 57 68 72 C70 91 35 91 20 78']],
    t:[['M40 18 L40 72 C40 86 54 88 64 80'],['M20 43 L62 43']],
    u:[['M22 40 L22 65 C22 90 60 90 68 65 L68 40'],['M68 40 L68 82']],
    w:[['M15 40 L30 82 L48 53 L65 82 L82 40']],
    y:[['M20 40 L40 82 L65 40'],['M40 82 L25 112']],
    g:[['M70 52 C70 28 35 26 25 48 C15 72 37 88 57 75 C67 68 70 52 70 35'],['M70 35 L70 92 C70 113 43 120 25 105']],
    j:[['M40 42 L40 94 C40 108 27 112 18 104'],['M40 18 L40 20']],
    n:[['M22 82 L22 42'],['M22 56 C26 30 67 30 68 56 L68 82']],
    q:[['M70 52 C70 28 35 26 25 48 C15 72 37 88 57 75 C67 68 70 52 70 35'],['M70 35 L70 112']],
    v:[['M15 40 L45 82 L75 40']],
    x:[['M20 40 L70 82'],['M70 40 L20 82']],
    z:[['M20 42 L70 42'],['M70 42 L20 82'],['M20 82 L70 82']]
  };
  async function playStrokeOverlay(word) {
    const letters=String(word||'').toLowerCase().split('');
    if(!letters.length || letters.some(ch=>!STROKE_PATHS[ch])) return false;
    const wrap=$('.write-wrap');
    if(!wrap||!$('#write-canvas')) return false;
    wrap.querySelector('.write-stroke-overlay')?.remove();
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
    svg.setAttribute('class','write-stroke-overlay');
    svg.setAttribute('viewBox','0 0 '+(letters.length*90)+' 220');
    svg.setAttribute('preserveAspectRatio','none');
    svg.setAttribute('aria-label','직접 쓴 글자 위에 획순을 순서대로 표시합니다.');
    letters.forEach((ch,index)=>STROKE_PATHS[ch].forEach((stroke,strokeIndex)=>{
      const path=document.createElementNS(ns,'path');
      path.setAttribute('d',stroke[0]);
      path.setAttribute('transform','translate('+(index*90+5)+',54)');
      path.setAttribute('class','write-stroke-path');
      path.setAttribute('data-letter',ch);
      path.setAttribute('data-stroke',String(strokeIndex+1));
      svg.appendChild(path);
    }));
    wrap.insertBefore(svg,wrap.querySelector('.write-tools'));
    for(const path of Array.from(svg.querySelectorAll('path'))){
      const length=path.getTotalLength();
      path.style.strokeDasharray=String(length);
      path.style.strokeDashoffset=String(length);
      await new Promise(resolve=>{
        const start=performance.now(),duration=420;
        const tick=now=>{
          const progress=Math.min(1,(now-start)/duration);
          path.style.strokeDashoffset=String(length*(1-progress));
          if(progress<1)requestAnimationFrame(tick);else resolve();
        };
        requestAnimationFrame(tick);
      });
      await new Promise(resolve=>setTimeout(resolve,90));
    }
    return true;
  }
  function strokeHint(letter){
    const h={a:'둥근 부분을 만들고 오른쪽 세로획을 내려요.',b:'세로획을 먼저 내리고 오른쪽 둥근 부분을 붙여요.',c:'오른쪽이 열린 둥근 선을 이어요.',d:'둥근 부분 뒤에 오른쪽 세로획을 올렸다 내려요.',e:'가운데 가로획에서 둥글게 연결해요.',f:'위쪽 곡선, 세로획, 가운데 가로획 순서예요.',g:'둥근 부분 뒤에 아래 꼬리를 내려요.',h:'세로획 뒤에 오른쪽 어깨를 만들어요.',i:'짧은 세로획 뒤에 점을 찍어요.',j:'아래로 꼬리를 내리고 위에 점을 찍어요.',k:'세로획 뒤에 위·아래 사선을 그어요.',l:'위에서 아래로 곧게 내려요.',m:'세로획 뒤에 둥근 어깨 두 개를 이어요.',n:'세로획 뒤에 둥근 어깨 하나를 만들어요.',o:'둥근 원을 이어 닫아요.',p:'세로획을 기준선 아래로 내리고 둥근 부분을 만들어요.',q:'둥근 부분 뒤에 아래 꼬리를 내려요.',r:'세로획 뒤에 짧은 어깨를 만들어요.',s:'위쪽 곡선에서 아래쪽 곡선으로 이어요.',t:'세로획 뒤에 가운데 가로획을 그어요.',u:'내려갔다 둥글게 올라와요.',v:'왼쪽 위에서 아래로, 오른쪽 위로 올려요.',w:'내려갔다 올라가는 선을 두 번 이어요.',x:'두 사선을 교차해요.',y:'내려갔다 올라온 뒤 아래 꼬리를 내려요.',z:'위 가로획, 대각선, 아래 가로획 순서예요.'};
    return '첫 글자 '+letter+' 획순 힌트: '+(h[letter.toLowerCase()]||'위에서 아래로 차분히 쓰고 기준선에 맞춰요.');
  }
  function setupCanvas(w,stage){
    const canvas=$('#write-canvas');if(!canvas)return;const ctx=canvas.getContext('2d');
    const resize=()=>{const r=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=r.width*dpr;canvas.height=r.height*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);drawGuides(ctx,r.width,r.height,String(w.word||''),stage);if(typeof canvas._inkLength==='number'){canvas._inkLength=0;canvas._hasInk=false;updateWriteActions();}};
    resize();window.addEventListener('resize',resize,{once:true});let drawing=false,last=null;
    canvas._inkLength=0;canvas._hasInk=false;
    const point=e=>{const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};};
    canvas.addEventListener('pointerdown',e=>{drawing=true;last=point(e);canvas.setPointerCapture(e.pointerId);ctx.beginPath();ctx.moveTo(last.x,last.y);});
    canvas.addEventListener('pointermove',e=>{if(!drawing)return;const p=point(e);canvas._inkLength+=Math.hypot(p.x-last.x,p.y-last.y);ctx.strokeStyle='#596f55';ctx.lineWidth=4;ctx.lineCap='round';ctx.lineJoin='round';ctx.lineTo(p.x,p.y);ctx.stroke();last=p;if(canvas._inkLength>=25){canvas._hasInk=true;updateWriteActions();}});
    const stop=()=>{drawing=false;last=null;};canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);canvas._redraw=()=>{resize();canvas._inkLength=0;canvas._hasInk=false;updateWriteActions();};
  }
  function drawGuides(ctx,w,h,word,stage){
    ctx.clearRect(0,0,w,h);ctx.strokeStyle='#d9dfd4';ctx.lineWidth=1;
    [h*.18,h*.39,h*.62,h*.84].forEach((y,i)=>{ctx.setLineDash(i===1?[5,5]:[]);ctx.strokeStyle=i===2?'#d65b55':'#6b9bc1';ctx.lineWidth=i===2?2.4:1.6;ctx.beginPath();ctx.moveTo(16,y);ctx.lineTo(w-16,y);ctx.stroke();});ctx.setLineDash([]);
    if(stage===0){ctx.save();const font='"Chalkboard SE","Comic Sans MS",sans-serif';ctx.font='700 100px '+font;const measure=ctx.measureText(word),xHeight=ctx.measureText('x').actualBoundingBoxAscent||52,fontSize=Math.min(h*.23*100/xHeight,(w-48)*100/Math.max(measure.width,1)),baseline=h*.62;ctx.font='700 '+fontSize+'px '+font;ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.strokeStyle='#bdc8b7';ctx.lineWidth=1.6;ctx.setLineDash([2,5]);ctx.strokeText(word,w/2,baseline);ctx.setLineDash([]);ctx.fillStyle='#7f9279';ctx.beginPath();ctx.arc(20,baseline,4,0,Math.PI*2);ctx.fill();ctx.font='11px sans-serif';ctx.textAlign='left';ctx.fillText('시작점',28,baseline-10);ctx.beginPath();ctx.moveTo(25,baseline);ctx.lineTo(42,baseline);ctx.lineTo(36,baseline-4);ctx.moveTo(42,baseline);ctx.lineTo(36,baseline+4);ctx.strokeStyle='#7f9279';ctx.lineWidth=1.5;ctx.stroke();ctx.restore();}
  }
  function updateWriteActions(){
    const c=$('#write-canvas'),done=$('#write-done');
    const enabled=!!c&&c._inkLength>=25;
    if(done)done.disabled=!enabled;
  }
  function clearCanvas(){const c=$('#write-canvas');if(c?._redraw)c._redraw();}
  function speak(text){
    return new Promise((resolve,reject)=>{
      if(!('speechSynthesis'in window)||typeof SpeechSynthesisUtterance==='undefined'){reject(new Error('speech unavailable'));return;}
      try{
        speechSynthesis.cancel();
        const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=.82;
        u.onend=()=>resolve(true);u.onerror=()=>reject(new Error('speech error'));
        speechSynthesis.speak(u);
      }catch(e){reject(e);}
    });
  }
  function renderSessionDone(){
    backAction=()=>renderHome();
    if(timer)clearInterval(timer);
    app.innerHTML=topbar()+'<section class="hero"><div class="eyebrow">오늘 학습 완료</div><h2>오늘도 한 걸음 나아갔어요.</h2><p class="muted">모든 단계가 순서대로 완료됐어요. 진행 중 저장된 기록은 다음 학습에도 이어집니다.</p><div class="stats"><div class="stat"><strong>'+state.studyDay+'</strong><span>현재 학습일</span></div><div class="stat"><strong>'+Object.keys(state.items).length+'</strong><span>학습 시작 단어</span></div><div class="stat"><strong>'+Scheduler.due(state,Date.now()).length+'</strong><span>다음 복습 대기</span></div></div><button class="btn" id="finish-day">학습일 저장</button></section>';
    $('#finish-day').onclick=finishSession;
  }
  function finishSession(){
    if(timer)clearInterval(timer);
    const next=clone(state);next.activeSession=null;
    if(!session?.free)next.studyDay=Math.min(42,next.studyDay+1);
    next.sessionsCompleted=(next.sessionsCompleted||0)+1;
    if(save(next)){session=null;queue=[];renderHome();}
  }
  function resumeSession(){
    session=state.activeSession;queue=clone(session.queue||[]);
    if(queue.length){renderQuestion();startTimer();}else renderSessionDone();
  }
  function init(){
    document.addEventListener('click',event=>{if(event.target.closest('#app-back'))backAction?.();});
    document.addEventListener('click',event=>{if(event.target.closest('#app-refresh'))Promise.resolve(navigator.serviceWorker?.getRegistration()).then(registration=>registration?.update()).catch(()=>{}).finally(()=>location.reload());});
    window.addEventListener('pagehide',stopMicCapture);
    fetch('./data/words.json').then(r=>{if(!r.ok)throw new Error('word data');return r.json();}).then(json=>{
      words=json.words||[];pseudoWords=json.pseudowords||[];
      if(words.length!==120)throw new Error('120 words required');
      state=Scheduler.read(localStorage);
      if(state.activeSession)resumeSession();
      else if(!state.welcomeSeen)renderWelcome();
      else if(!state.placementDone)renderPlacement();
      else if(!state.selectedWeek)renderLevelSelect();
      else renderHome();
      if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./service-worker.js').catch(()=>{});
    }).catch(()=>{app.innerHTML=topbar()+'<section class="hero"><h2>학습 자료를 불러오지 못했어요.</h2><p class="muted">data/words.json 파일이 index.html과 함께 있는지 확인해 주세요.</p></section>';});
  }
  init();
})();
