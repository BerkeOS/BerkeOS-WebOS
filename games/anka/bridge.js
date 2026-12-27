(()=>{
const os=(t,d)=>{if(parent!==window)parent.postMessage({anka:t,...d},location.protocol==='file:'?'*':location.origin)};
const win1=win_;
win_=function(q){win1(q);os('task',{i:Q.indexOf(q)});if(Q.every(a=>a.done))os('win')};
addEventListener('message',e=>{
    if(e.source!==parent||(location.protocol!=='file:'&&e.origin!==location.origin))return;
    const d=e.data||{};
    if(d.os!=='visible')return;
    for(const k in K)K[k]=false;
    if(d.on&&innerWidth&&innerHeight)onresize();
    R.setAnimationLoop(d.on?loop:null);
});
})();
