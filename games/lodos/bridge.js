(()=>{
const os=(t,d)=>{if(parent!==window)parent.postMessage({lodos:t,...d},location.protocol==='file:'?'*':location.origin)};
const check1=check;
check=function(){const before=score;check1();if(score>before)os('score',{score})};
const release=()=>{for(const k in K)K[k]=0;stick={x:0,y:0};for(const id in pt)delete pt[id]};
addEventListener('blur',release);
let hidden=false,resumeMusic=false;
addEventListener('message',e=>{
    if(e.source!==parent||(location.protocol!=='file:'&&e.origin!==location.origin))return;
    const d=e.data||{};
    if(d.os!=='visible'||d.on!==hidden)return;
    hidden=!d.on;
    release();
    if(hidden){
        cancelAnimationFrame(raf);
        resumeMusic=!!mu;
        if(mu)music();
    }else{
        if(innerWidth&&innerHeight)onresize();
        last=performance.now();
        raf=requestAnimationFrame(loop);
        if(resumeMusic&&!mu)music();
    }
});
})();
