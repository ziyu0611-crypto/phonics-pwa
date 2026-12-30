(function (root) {
  'use strict';
  const DAY = 86400000;
  const STEPS = [1, 3, 7, 7];
  const SESSION_MS = 20 * 60 * 1000;
  const MAX_NEW = 4;
  function freshState() {
    return {schemaVersion:2,welcomeSeen:false,placementDone:false,placementPassed:false,remediationRemaining:0,
      studyDay:1,sessionsCompleted:0,items:{},activeSession:null};
  }
  function read(storage) {
    try {
      const value=JSON.parse(storage.getItem('phonicsPwa.state.v2')||'null');
      if(value&&value.schemaVersion===2&&value.items&&Number.isInteger(value.studyDay)){
        if(!('activeSession' in value)) value.activeSession=null;
        return value;
      }
    } catch (_) {}
    return freshState();
  }
  function write(storage,state) {
    storage.setItem('phonicsPwa.state.v2',JSON.stringify(state));
    return true;
  }
  function due(state,now) {
    return Object.values(state.items).filter(x=>!x.mastered&&x.introducedAt&&x.dueAt<=now)
      .sort((a,b)=>a.dueAt-b.dueAt||a.wordId.localeCompare(b.wordId));
  }
  function grade(state,wordId,correct,now,sessionId) {
    const item=state.items[wordId]||(state.items[wordId]={wordId,introducedAt:now,dueAt:now,
      intervalDays:0,streak:0,lapses:0,reviews:0,mastered:false,lastGradedSessionId:null});
    if(item.lastGradedSessionId===sessionId)return item;
    item.lastGradedSessionId=sessionId;item.reviews+=1;item.lastResult=correct?'correct':'wrong';item.lastSeenAt=now;
    if(!correct){item.streak=0;item.lapses+=1;item.intervalDays=1;item.dueAt=now+DAY;item.mastered=false;return item;}
    item.streak+=1;
    item.intervalDays=STEPS[Math.min(item.streak-1,STEPS.length-1)];
    item.dueAt=now+item.intervalDays*DAY;
    item.mastered=item.streak>=4;
    return item;
  }
  function plan(words,state,now,elapsedMs) {
    const dueItems=due(state,now),dueWordIds=dueItems.map(x=>x.wordId);
    const remainingMs=Math.max(0,SESSION_MS-Math.max(0,elapsedMs||0));
    const newLimit=dueItems.length>=12?0:(dueItems.length>=8?2:MAX_NEW);
    const known=new Set(Object.keys(state.items));
    const selectedWeek=Number.isInteger(state.selectedWeek)&&state.selectedWeek>=1&&state.selectedWeek<=6?state.selectedWeek:1;
    const fresh=words.filter(w=>w.kind==='real'&&!known.has(w.id)&&w.week===selectedWeek)
      .sort((a,b)=>a.day-b.day||a.id.localeCompare(b.id)).slice(0,newLimit);
    const nextState=JSON.parse(JSON.stringify(state));
    fresh.forEach(w=>{nextState.items[w.id]={wordId:w.id,introducedAt:now,dueAt:now,
      intervalDays:0,streak:0,lapses:0,reviews:0,mastered:false,lastGradedSessionId:null};});
    return {state:nextState,dueWordIds,newWordIds:fresh.map(w=>w.id),remainingMs,
      deadlineAt:now+remainingMs,newLimit,dueCount:dueWordIds.length};
  }
  function timeLeft(session,now){return Math.max(0,session.deadlineAt-now);}
  root.PhonicsSchedulerV2={DAY,STEPS,SESSION_MS,MAX_NEW,freshState,read,write,due,grade,plan,timeLeft};
})(window);
