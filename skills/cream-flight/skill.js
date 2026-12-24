// 奶油云岛飞行棋 · 书香 · MIT
// 相对航程 -1 停机坪，0..51 环线，52..57 私人跑道，58 抵达。
const FlightRules = (() => {
  const fresh = (g=1, first=0, cards=[1,2]) => ({
    g, n:0, b:Array(8).fill(-1), p:first, d:0, r:0, a:-1, l:first, w:-1, count:0, votes:0,
    hand:cards.slice(), shield:[0,0], six:0, used:0, fx:0, gift:0, impact:0
  });
  const team=i=>Math.floor(i/4);
  const cell=(i,pos)=>(pos+team(i)*26+1)%52;
  const finished=(s,p)=>s.b.filter((v,i)=>team(i)===p && v===58).length;
  const boost=v=>v===16?12:(v>0 && v<=44 && v%4===0?4:0);
  const giftTile=k=>[2,6,10,16,20,24,28,32,36,42,46,50].includes(k);
  const choices=s=>s.b.map((v,i)=>i).filter(i=>s.w<0 && s.d>0 && team(i)===s.p && s.b[i]<58 &&
    (s.b[i]>=0 || s.d>=5 || s.used===2));
  function victims(s,i,v) {
    const hits=[];
    if (v>=0 && v<52) s.b.forEach((u,j)=>{
      if (team(i)!==team(j) && u>=0 && u<52 && cell(i,v)===cell(j,u)) hits.push(j);
    });
    return hits;
  }
  // Pass a blockade by bouncing back. A direct landing is adjudicated separately.
  function route(start,roll,s,i) {
    if (start<0) return [0];
    const steps=[];
    let v=start, dir=1, bounced=false;
    for(let j=1;j<=roll;j++) {
      if (v===58) dir=-1;
      if (v===0 && dir<0) dir=1;
      v+=dir;
      steps.push(v);
      if (s && j<roll && victims(s,i,v).length>=2) {dir*=-1;bounced=true;}
    }
    if (!bounced && boost(v) && (!s || victims(s,i,v).length<2)) {
      const target=v+boost(v);
      steps.push(target);
      if (target===16 && (!s || victims(s,i,target).length<2)) steps.push(28);
    }
    return steps;
  }
  const within=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
  // Cards 1 shield, 2 takeoff pass, 3 chosen die, 4 tailwind. Only the host draws.
  function apply(old,player,action,die,card=1) {
    if (player!==old.p || old.w>=0 || !within(card,1,4)) return null;
    const s={...old,b:old.b.slice(),hand:old.hand.slice(),shield:old.shield.slice(),
      n:old.n+1,l:player,a:action,fx:0,gift:0,impact:0};
    if (action<=-2) {
      const id=s.hand[player];
      if (!id || old.d || old.used || !within(action,-8,-2)) return null;
      if (id===3 ? action===-2 : action!==-2) return null;
      if (id===1 && s.shield[player]) return null;
      if (id===2 && !s.b.some((v,i)=>team(i)===player && v<0)) return null;
      if (id===4 && !s.b.some((v,i)=>team(i)===player && v>=0 && v<58)) return null;
      s.hand[player]=0; s.used=id;
      if (id===1) s.shield[player]=1;
      if (id!==3) return s;
      die=-action-2;
    }
    if (action<0) {
      if (old.d || !within(die,1,6)) return null;
      s.d=s.r=die; s.count++;
      s.six=die===6?s.six+1:0;
      if (s.six===3) {
        s.b=s.b.map((v,i)=>team(i)===player?-1:v);
        s.six=0; s.d=0; s.fx=3; s.p=1-player;s.used=0;
      } else if (!choices(s).length) {
        s.d=0; s.p=1-player; s.used=0;
      }
    } else {
      if (!choices(old).includes(action)) return null;
      const start=s.b[action], path=route(start,s.d+(s.used===4?2:0),s,action);
      const end=path.at(-1), hits=victims(old,action,end);
      s.impact=end;
      if (hits.length && s.shield[1-player]) {
        s.shield[1-player]=0; s.fx=1;
      } else {
        for(const i of hits) s.b[i]=-1;
        s.b[action]=hits.length>1?-1:end;
        if (hits.length>1) s.fx=2;
        if (!s.hand[player] && s.b[action]>=0 && end<52 && giftTile(cell(action,end))) {
          s.hand[player]=card; s.gift=card;
        }
      }
      if (finished(s,player)===4) s.w=player;
      else if (s.d!==6) s.p=1-player;
      s.d=0; s.used=0;
    }
    return s;
  }
  function best(s) {
    let score=-Infinity, best=-1;
    for (const i of choices(s)) {
      const v=s.b[i], next=apply(s,s.p,i,1), end=next.b[i];
      const value=(end===58?120:0)+(next.fx===2?-55:0)+(next.gift?15:0)+
        (next.fx===1?0:victims(s,i,end).length*70)+(v<0?28:0)+(end-v)*2+end*.3;
      if (value>score) {best=i;score=value;}
    }
    return best;
  }
  function valid(s) {
    const pair=(a,max)=>Array.isArray(a) && a.length===2 && a.every(v=>within(v,0,max));
    return s && within(s.g,1,2147483647) && within(s.n,0,1000000) &&
      within(s.count,0,s.n) && within(s.d,0,6) && within(s.r,0,6) &&
      within(s.a,-8,7) && within(s.l,0,1) && within(s.w,-1,1) && within(s.p,0,1) &&
      within(s.votes,0,3) && Array.isArray(s.b) && s.b.length===8 &&
      s.b.every(v=>within(v,-1,58)) && (!s.d || (s.d===s.r && s.a<0 && choices(s).length>0)) &&
      pair(s.hand,4) && pair(s.shield,1) && within(s.used,0,4) && within(s.six,0,2) &&
      within(s.fx,0,3) && within(s.gift,0,4) && within(s.impact,0,58) &&
      [0,1].every(p=>(s.w===p)===(finished(s,p)===4));
  }
  return {boost,giftTile,fresh,team,cell,finished,choices,route,victims,apply,best,valid};
})();
if (typeof module!=='undefined' && module.exports) module.exports=FlightRules;

if (typeof document!=='undefined') (() => {
  'use strict';
  const R=FlightRules, $=id=>document.getElementById(id), sdk=window.KuroSkill;
  const labels=['蜜桃','薄荷'], colors=['#fa896c','#66c9b5'];
  const cards=['空行囊','泡泡盾','起飞券','如意骰','顺风翼'];
  const tips=['落在问号格可获得道具','抵挡下一次撞击，反弹来机','本次任意点数均可起飞','选定本次点数，6 点也计算连掷','已起飞的飞机本次多飞两步'];
  const randomCard=()=>1+crypto.getRandomValues(new Uint8Array(1))[0]%4;
  const newGame=(first=0)=>R.fresh(gameNumber(),first,[randomCard(),randomCard()]);
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let s=R.fresh(1,0,[randomCard(),randomCard()]), room=null, mode='solo', side=0, invite='', ready=!sdk, stage=false;
  let stopped=false, busy=false, pending=false, effectId=0, effectTimer, botTimer, retryTimer;
  let note='', onlineRoom='', lastSync=0, previousGame=0, face=5, cursor=false;
  let totals=[0,0,0,0], exits=[], lastAction=-1000;
  const optional=async fn=>{try {return await fn();} catch {return null;}};
  const ring=[];
  for (let q=0; q<4; q++) for (let [x,y] of [[0,-7],[1,-7],[2,-7],[2,-6],[2,-5],[2,-4],[2,-3],[3,-2],[4,-2],[5,-2],[6,-2],[7,-2],[7,-1]]) {
    for (let k=0;k<q;k++) [x,y]=[-y,x];
    ring.push([240+x*29.6,240+y*29.6]);
  }
  function point(i,v) {
    const t=R.team(i), side=t ? 1 : -1;
    if (v===-1) return [(t?394:86)+(i%2?23:-23),(t?394:86)+(i%4>1?23:-23)];
    if (v===58) return [240,240];
    if (v>=52) return [240,240+side*29.6*(58-v)];
    return ring[R.cell(i,v)];
  }
  const star='M0-13 4-5 13-4 7 3 8 12 0 8-8 12-7 3-13-4-4-5Z';
  function pilot(x,y,dog) {
    const face=dog?'#fffef3':'#ffc16c';
    return '<g transform="translate('+x+' '+y+')" stroke="#644431" stroke-width="3.3" stroke-linejoin="round" stroke-linecap="round">'+
      '<path d="M-43 25Q-64 25-61 11Q-58 1-43 6Q-40-9-24-4H28Q39-11 43 4Q63 0 63 13Q63 25 46 25Z" fill="#fffdf0" stroke="#d9b894" stroke-width="2"/>'+
      (dog?'<path d="M-23-30Q-53-33-45 2Q-37 16-22-4M23-30Q53-33 45 2Q37 16 22-4" fill="#d59158"/>':
        '<path d="M-33-19L-34-44Q-33-52-11-32M33-19L34-44Q33-52 11-32" fill="#ffb764"/>')+
      '<path d="M-34-6Q-36-34 0-34Q36-34 34-6Q38 21 0 20Q-38 21-34-6Z" fill="'+face+'"/>'+
      '<path d="M-34-15Q-32-42 0-40Q33-41 34-15Q4-29-34-15Z" fill="#a46a46"/>'+
      '<g fill="#9cdee0"><rect x="-27" y="-36" width="24" height="17" rx="7"/><rect x="3" y="-36" width="24" height="17" rx="7"/></g>'+
      '<path d="M-21-28l5-4M10-28l5-4" stroke="white"/>'+
      '<path d="M-14-6v3M14-6v3M-3-2h6l-3 3Z M0 1Q-4 8-9 4M0 1Q4 8 9 4" fill="none"/>'+
      '<path d="M-25 3h6M19 3h6" stroke="#f78d79" stroke-width="5"/>'+
      '<path d="M-30 15Q-21 8-15 15Q-9 25-23 25Q-36 25-30 15M30 15Q21 8 15 15Q9 25 23 25Q36 25 30 15" fill="'+face+'"/>'+
      '<text y="48" font-size="15" stroke="none">'+(dog?'薄荷小队':'蜜桃小队')+'</text></g>';
  }
  function drawBoard() {
    let art='<rect x="7" y="7" width="466" height="466" rx="22" stroke="#d0a46a" stroke-dasharray="4 6" stroke-width="2" fill="none"/>';
    art+=pilot(394,84,false)+pilot(86,392,true);
    for (let t=0;t<2;t++) {
      const c=t?394:86;
      art+='<rect x="'+(c-58)+'" y="'+(c-58)+'" width="116" height="116" rx="28" fill="'+colors[t]+'" stroke="#704b37" stroke-width="2.8"/>';
      for(let j=0;j<4;j++) {
        const [x,y]=point(t*4+j,-1);
        art+='<circle cx="'+x+'" cy="'+y+'" r="20" fill="#fff8e8" stroke="#754e39" stroke-width="1.8"/>';
      }
    }
    const fills=['#fff6e2','#ffb6a1','#ffe796','#a9e3ce'];
    for (let k=0;k<52;k++) {
      const [x,y]=ring[k], t=[0,1].findIndex(p=>{const v=(k-1-p*26+52)%52;return v===0 || R.boost(v)>0;});
      const step=t<0?-1:(k-1-t*26+52)%52;
      const turn=[0,13,26,39].includes(k);
      let sign='';
      if (step===0) sign='<path d="M-10 0H10M2-7L10 0 2 7" stroke="#62412e" stroke-width="3.6" fill="none" transform="rotate('+(t*180)+')"/>';
      else if (step===16) sign='<text y="4" font-size="12">+12</text>';
      else if (R.boost(step)) sign='<path d="'+star+'" transform="scale(.69)" fill="#fff9cb" stroke="#946038" stroke-width="2"/>';
      else if (R.giftTile(k)) sign='<text y="6" font-size="18" fill="#a45125">?</text>';
      else if (turn) sign='<path d="M-5-4L0 3 5-4" stroke="#bd8d62" stroke-width="3" fill="none" transform="rotate('+(k*90/13)+')"/>';
      else sign='<circle r="3" fill="#ac7846" opacity=".46"/>';
      art+='<g transform="translate('+x+' '+y+')" stroke-linecap="round"><rect x="-13" y="-13" width="26" height="26" rx="8" fill="'+(R.giftTile(k)?"#ffda76":fills[t<0?0:1+t*2])+'" stroke="#98684a" stroke-width="2.1"/>'+sign+'</g>';
    }
    for(let i=0;i<12;i++) {
      const t=Math.floor(i/6),[x,y]=point(t*4,52+i%6);
      art+='<g transform="translate('+x+' '+y+') rotate('+(t*180)+')"><rect x="-12" y="-12" width="24" height="24" rx="8" fill="'+colors[t]+'" stroke="#835336" stroke-width="2"/><path d="M-6-3L0 3 6-3" fill="none" stroke="#fff8e4" stroke-linecap="round" stroke-width="4"/></g>';
    }
    art+='<g transform="translate(240 240)" fill="#ffd359" stroke="#754529" stroke-linejoin="round"><path d="'+star+'" transform="scale(1.46)" stroke-width="1.4"/><path d="M-5-1v2M5-1v2M-2 4Q0 7 2 4" stroke-width="2.5" stroke-linecap="round"/></g>';
    for(const d of [-1,1]) {
      art+='<text x="'+(240+130*d)+'" y="245" font-size="15">'+(d<0?'同色 ★ +4':'飞跃 +12')+'</text>';
    }
    for (const t of [0,1]) {
      const [a,b]=point(t*4,16), [x,y]=point(t*4,28);
      const ctrlX=t?83:397, ctrlY=t?176:304;
      art='<path d="M'+a+' '+b+' Q'+ctrlX+' '+ctrlY+' '+x+' '+y+'" fill="none" stroke="'+colors[t]+'" stroke-width="3" stroke-dasharray="5 5"/>'+art;
    }
    $('board').innerHTML=art;
    for(let i=0;i<8;i++) {
      const b=document.createElement('button');
      b.id='jet'+i; b.className='plane';
      b.setAttribute('aria-label',labels[R.team(i)]+(1+i%4)+'号机');
      b.innerHTML='<svg viewBox="0 0 44 44"><g transform="rotate('+(R.team(i)?-48:48)+' 22 22)" stroke="#573824" stroke-width="2.3" stroke-linejoin="round"><path d="M17 15L17 9Q22-3 27 9V15L40 25V30L27 26L26 34L31 38V41L22 39L13 41V38L18 34L17 26L4 30V25Z" fill="'+colors[R.team(i)]+'"/><path d="M19 12Q22 8 25 12" stroke="#fff6d9" fill="none" stroke-linecap="round"/></g><circle cx="22" cy="22" r="8" fill="#fff9e9"/><text x="22" y="26.5" text-anchor="middle" font-weight="900" font-size="13" fill="#553421">'+(i%4+1)+'</text></svg>';
      b.onclick=()=>act(i);
      $('fleet').appendChild(b);
    }
  }
  function position(i,v,offset=0) {
    const [x,y]=point(i,v), b=$('jet'+i);
    b.classList.toggle('docked',v===-1);
    b.style.left=(x+offset)/4.8+'%';
    b.style.top=y/4.8+'%';
    b.hidden=v===58;
  }
  function dice(n) {
    const pips=[[],[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]];
    $('die').innerHTML=pips[n].map(p=>'<i style="grid-area:'+Math.ceil(p/3)+' / '+(1+(p-1)%3)+'"></i>').join('');
  }
  const online=()=>mode==='live' || mode==='sync' || mode==='lost';
  const mine=()=>ready && !stopped && !busy && !pending && !invite &&
    ['live','solo'].includes(mode) && s.w<0 && s.p===side;
  function render() {
    if (stopped) return;
    $('mode').textContent=({solo:'电脑陪练',live:'串门对战',sync:'同步中',lost:'已离线'})[mode];
    for(let t=0;t<2;t++) {
      const row=$('team'+t);
      row.classList.toggle('active',s.p===t);
      row.querySelector('b').textContent=labels[t]+' · '+(side===t?'我':online()?'对方':'电脑');
      row.querySelector('span').textContent=(s.shield[t]?'盾 ':'')+R.finished(s,t)+' / 4';
    }
    $('round').textContent=s.six===2?'双 6 警报':'第 '+Math.max(1,s.count)+' 掷';
    $('prop').hidden=!stage;
    $('prop').setAttribute('aria-pressed',String(cursor));
    dice(s.r||face);
    const held=s.hand[side];
    $('item').textContent=(s.used && s.p===side?'已用 · '+cards[s.used]:held?'使用 · '+cards[held]:'? 格拾取道具');
    $('item').title=tips[held];
    $('item').disabled=!mine() || !!s.d || !!s.used || !held;
    const options=R.choices(s);
    s.b.forEach((v,i)=>{
      const b=$('jet'+i), free=mine() && options.includes(i);
      b.disabled=!free;
      b.classList.toggle('free',free);
      const stack=s.b.map((_,j)=>j).filter(j=>v>=0 && v<58 && s.b[j]===v && R.team(i)===R.team(j));
      const offset=stack.length<2?0:(stack.indexOf(i)-(stack.length-1)/2)*Math.min(13,28/(stack.length-1));
      position(i,v,offset);
      b.style.zIndex=free?4:1;
    });
    const disconnected=mode==='lost'||mode==='sync', over=s.w>=0;
    $('turn').textContent=disconnected?'等待同步':over?(s.w===side?'你赢啦！':'对方率先到达'):
      s.p===side?(s.d?'选一架飞机':'轮到你啦'):(online()?'对方回合':'电脑回合');
    $('notice').textContent=disconnected?'已保留当前棋局':pending?'等待房主确认…':note||
      (s.d?'掷出 '+s.d+' 点，点击亮起的飞机':'5 或 6 起飞，6 可连掷');
    const actBtn=$('act');
    actBtn.textContent=over?'再来一局':busy?'飞行中…':s.p!==side?'等待行动':s.d?'飞 '+(R.best(s)%4+1)+' 号机':'掷骰子';
    actBtn.disabled=over ? (busy || disconnected || !!(s.votes & (1<<side))) : !mine();
    if (over && actBtn.disabled && s.votes) actBtn.textContent='等对方同意';
    $('connect').textContent=invite==='sent'?'取消邀请':invite==='got'?'查看邀请':online()?'对局选项':room?'邀请串门好友':'如何联机';
    const a=online()?2:0;
    $('stats').textContent=(online()?'串门':'练习')+'  '+totals[a]+' 胜 · '+totals[a+1]+' 负';
    planBot();
  }
  function dialog(title,info,actions) {
    $('title').textContent=title;
    $('info').textContent=info;
    $('sheet').hidden=false;
    $('options').replaceChildren();
    for (const [name,fn] of actions) {
      const btn=document.createElement('button');
      btn.textContent=name;
      btn.onclick=()=>{$('sheet').hidden=true; if(fn) fn();};
      $('options').appendChild(btn);
    }
    $('options').firstChild.focus();
  }
  $('rules').onclick=()=>dialog('云岛飞行指南',
    '① 5 或 6 起飞，6 可连掷。连续第三个 6 会让本队全部飞机返航，包括已抵达的飞机。\n② 顺时针走。同色星格跳 4 格，同色 +12 格跨海飞行。跳到 +12 可连飞。\n③ 落在对方单机格可撞回对方。同队叠机形成路障，越过时折返，正好撞上则双方同归。\n④ 绕一圈后进入本色跑道，终点多走的步数退回。四架先到中央星星即胜。\n⑤ 掷骰前使用道具。背包空时，最终落在问号格获得一件随机道具。\n\n书香  ·  奶油云岛飞行棋', [['知道了']]);
  $('item').onclick=()=>{
    const id=s.hand[side];
    if (!mine() || !id || s.d || s.used) return;
    if (id===3) return dialog('如意骰','选一个点数作为本次掷骰结果。连续 6 点仍会触发返航。',[
      ['取消'],...[1,2,3,4,5,6].map(n=>[String(n),()=>act(-2-n)])]);
    const can=R.apply(s,side,-2,1);
    dialog(cards[id],tips[id]+(can?'。使用后本次不能再用其他道具。':'。当前不满足使用条件，道具将保留。'),
      can?[['留着',null],['使用',()=>act(-2)]]:[['知道了']]);
  };
  function jelly(node,scale=1) {
    if (reduced || !node?.animate) return;
    node.animate([
      {transform:'scale(1)'},{transform:'scale(1.18,.74)',offset:.19},
      {transform:'translateY(-'+(13*scale)+'px) scale(.86,1.2)',offset:.48},
      {transform:'scale(1.2,.79)',offset:.74},{transform:'scale(.94,1.06)',offset:.91},
      {transform:'scale(1)'}],{duration:420,easing:'ease-in-out'});
  }
  function burst(i,v,label,color) {
    if (reduced) return;
    const [x,y]=point(i,v);
    const chip=document.createElement('b');
    chip.className='pop';
    chip.style.left=Math.max(78,Math.min(402,x))/4.8+'%';
    chip.style.top=Math.max(94,y)/4.8+'%';
    chip.style.background=color;
    chip.textContent=label;
    $('map').appendChild(chip);
    chip.onanimationend=()=>chip.remove();
    for (let j=0;j<8;j++) {
      const dot=document.createElement('i');
      dot.className='confetti';
      dot.style.cssText='left:'+x/4.8+'%;top:'+y/4.8+'%;background:'+(j%2?color:'#ffcf53');
      $('map').appendChild(dot);
      const a=j*Math.PI/4;
      const anim=dot.animate([{transform:'scale(.4)'},{transform:'translate('+42*Math.cos(a)+'px,'+(42*Math.sin(a)-12)+'px) rotate(180deg)',offset:.6},
        {transform:'translate('+62*Math.cos(a)+'px,'+(54*Math.sin(a)+6)+'px) rotate(300deg)',opacity:0}],{duration:550});
      anim.onfinish=()=>dot.remove();
    }
  }
  function save() {
    if (sdk) optional(()=>sdk.storage.set('flight',{totals:totals.slice(),cursor}));
  }
  function cheer(kind,peer=false) {
    if (!stage || stopped) return;
    optional(()=>peer?sdk.visit.playPeerMotion(kind,{progress:.55}):sdk.pet.playMotion(kind,{progress:.55}));
    if (kind==='celebrate' || kind==='catch') optional(()=>sdk.overlay.spawnVfx({
      kind:kind==='celebrate'?'star':'heart', x:.55,y:.24,color:'#ffb544'
    }));
  }
  function cancelEffects() {
    effectId++; clearTimeout(effectTimer); clearTimeout(botTimer);
    $('die').classList.remove('rolling');
    busy=false;
  }
  function install(next, animate=true) {
    const old=s;
    cancelEffects();
    pending=false; s=next; note='';
    if (s.w>=0 && old.w<0 && s.g===old.g) {
      totals[(online()?2:0)+(s.w===side?0:1)]++;
      save();
    }
    if (s.votes) note=s.votes&(1<<side)?'已请求重开，等待对方同意':'对方请求重开，请在对局选项确认';
    else if (s.w>=0) note=labels[s.w]+'队全员抵达星星岛';
    else if (s.fx===3) note='连续三个 6！'+labels[s.l]+'全队返航';
    else if (s.a===-2) note=labels[s.l]+'使用了'+cards[s.used];
    else if (s.r && s.a<0 && !s.d) note=labels[s.l]+'掷出 '+s.r+' 点，未能起飞';
    else if (s.a>=0) note=labels[s.l]+(s.a%4+1)+' 号飞了 '+s.r+' 点'+(s.r===6?'，再掷一次':'');
    if (!animate || next.g!==old.g || next.n!==old.n+1 || next.votes) return render();
    const id=effectId;
    const peer=online() && s.l!==side;
    busy=true;
    function finish() {
      if (id!==effectId) return;
      busy=false; $('die').classList.remove('rolling');
      if (s.w>=0) cheer('celebrate',peer);
      render();
    }
    if (s.a===-2) {
      render(); jelly($('item')); effectTimer=setTimeout(finish,280);
    } else if (s.a<0) {
      cheer('pounce',peer);
      render();
      $('die').classList.add('rolling');
      if (s.fx===3) burst(0,58,'三连 6 · 返航',colors[s.l]);
      effectTimer=setTimeout(finish,reduced?30:340);
    } else {
      const i=s.a, from=old.b[i], path=R.route(from,s.r+(old.used===4?2:0),old,i);
      const impacted=R.victims(old,i,s.impact);
      if (s.w<0) {
        const hits=R.victims(old,i,s.b[i]);
        const reason=hits.length?'送回对方 '+hits.length+' 架':s.b[i]===58?'抵达星星岛':from===-1?'顺利起飞':
          path.length>s.r?'顺风跳跃 +'+(path.at(-1)-path.at(-2)):from+s.r>58?'越过终点，往返滑行':'前进 '+s.r+' 格';
        note=s.fx===1?'泡泡盾挡下了撞击':s.fx===2?'撞到叠机，双方返航':s.gift?'抽到 '+cards[s.gift]+'！':labels[s.l]+(i%4+1)+' 号 · '+(old.used===4?'顺风加速':reason)+(s.r===6?'，再掷一次':'');
      }
      render();
      if (reduced) return finish();
      for (const k of impacted) position(k,old.b[k]);
      const jet=$('jet'+i);
      jet.style.zIndex=7; jet.style.transition='none'; position(i,from);
      jet.getBoundingClientRect(); jet.style.transition='';
      let j=0;
      function step() {
        if(id!==effectId) return;
        if (j===path.length) {
          const hit=R.victims(old,i,s.impact).length;
          const banner=s.fx===1?'泡泡盾！':s.fx===2?'双方返航':s.gift?'获得 '+cards[s.gift]:s.b[i]===58?'抵达！':hit?'撞机！':from<0?'起飞！':path.length>s.r && old.used!==4?'顺风飞跃':'';
          finish();
          jelly(jet.querySelector('svg'));
          if (banner) burst(i,s.impact,banner,s.gift?'#ffe192':colors[s.l]);
          if (s.gift && s.l===side) jelly($('item'));
          if (hit && s.fx!==1) for (const k of R.victims(old,i,s.impact)) jelly($('jet'+k).querySelector('svg'));
          return;
        }
        const v=path[j++];
        const jump=from<0 || Math.abs(v-(j===1?from:path[j-2]))>1;
        jet.style.transitionDuration=jump?'.32s':'.125s';
        jet.querySelector('svg').animate([
          {transform:'scale(1.17,.78)'},{transform:'translateY(-'+(jump?34:8)+'px) scale(.91,1.14)',offset:.5},
          {transform:'scale(1.12,.84)'},{transform:'scale(1)'}],{duration:jump?342:148});
        position(i,v===58?57:v);
        if (v===58) {jet.style.left='50%';jet.style.top='50%';}
        if (stage) {
          const [x,y]=point(i,v);
          optional(()=>sdk.pet.setLookAt(x/240-1,1-y/240));
        }
        effectTimer=setTimeout(step,jump?345:150);
      }
      step();
      cheer(s.b[i]===58?'celebrate':'chase',peer);
    }
  }
  function planBot() {
    clearTimeout(botTimer);
    if (mode==='solo' && s.p===1 && s.w<0 && !busy && !invite && !stopped)
      botTimer=setTimeout(()=>{
        let choice=s.d?R.best(s):-1;
        if (!s.d && s.hand[1] && !s.used) {
          const pick=s.hand[1]===3?(s.six===2?-7:-8):-2;
          if (R.apply(s,1,pick,1)) choice=pick;
        }
        hostMove(1,choice);
      },reduced?330:740);
  }
  function roll() {
    // Rejection sampling keeps all six faces equally likely.
    let value;
    do {value=crypto.getRandomValues(new Uint8Array(1))[0];} while (value>=252);
    return value%6+1;
  }
  function hostMove(p,i) {
    if (stopped || busy || !['live','solo'].includes(mode) || (online() && side!==0)) return;
    const next=R.apply(s,p,i,i===-1?roll():0,randomCard());
    if (!next) return;
    install(next);
    if (online()) publish();
  }
  function act(i) {
    if (!mine() || performance.now()-lastAction<220) return;
    lastAction=performance.now();
    if (side===0) return hostMove(0,i);
    pending=true; render();
    send({t:'act',g:s.g,n:s.n,i});
  }
  $('act').onclick=()=>s.w>=0?requestReset():act(s.d?R.best(s):-1);
  // One authority per room. The guest submits only a numbered plane or a roll request.
  // Every reply contains the full board, so a lost frame never needs to be replayed.
  const gameNumber=()=>1+Math.floor(Math.random()*2147483646);
  function send(msg) {
    if (!room || stopped || !online()) return;
    optional(()=>sdk.visit.send(msg)).then(result=>{
      if (!result || result.ok===false) {
        if (stopped || !online()) return;
        pending=false; note='消息未送达，正在重试同步'; render();
      }
    });
  }
  function publish() {
    if (mode==='live' && side===0) send({t:'state',...s});
  }
  function begin() {
    if (!room || stopped || online()) return;
    cancelEffects(); invite=''; pending=false; $('sheet').hidden=true;
    side=room.role==='guest'?1:0; onlineRoom=room.roomId;
    mode=side?'sync':'live'; previousGame=0;
    install(newGame(),false);
    lastSync=Date.now();
    if (side) send({t:'hello'}); else publish();
  }
  function solo(msg='') {
    cancelEffects(); mode='solo'; side=0; pending=false; invite=''; onlineRoom='';
    $('sheet').hidden=true;
    s=newGame(); note=msg;
    render();
  }
  function resetVote(p) {
    if (side!==0 || mode!=='live' || (s.votes & (1<<p))) return;
    const votes=s.votes|(1<<p);
    if (votes===3) {
      const old=s.g;
      previousGame=old;
      install(newGame(1-s.l),false);
    } else install({...s,votes,n:s.n+1},false);
    publish();
    if (p!==side && votes!==3) resetOffer();
  }
  function requestReset() {
    if (mode==='solo') return solo();
    if (mode!=='live') return;
    if (side) send({t:'again',g:s.g,n:s.n});
    else resetVote(0);
  }
  function resetOffer() {
    dialog('再飞一局？','对方想重新开局。同意后，当前棋局将结束。',[
      ['继续本局',()=>{
        if (side) send({t:'keep',g:s.g});
        else {install({...s,votes:0,n:s.n+1},false);publish();}
      }],['同意重开',requestReset]]);
  }
  function receive(m) {
    if (!m || typeof m!=='object' || !room || !online() || stopped || mode==='lost') return;
    if (!side) {
      if (m.t==='hello') return publish();
      if (m.g!==s.g) return;
      if (m.t==='keep' && s.votes===1) {
        install({...s,votes:0,n:s.n+1},false);publish();
      } else if (m.t==='again') resetVote(1);
      else if (m.t==='act') {
        if (m.n!==s.n || s.p!==1 || busy || !Number.isInteger(m.i) ||
            !R.apply(s,1,m.i,1)) return publish();
        hostMove(1,m.i);
      }
      return;
    }
    if (m.t!=='state' || !R.valid(m) || m.g===previousGame) return;
    const changed=m.g!==s.g;
    if (changed && mode!=='sync' && !s.votes && m.n!==0) return;
    if (!changed && m.n<s.n) return;
    lastSync=Date.now();
    mode='live';
    if (!changed && m.n===s.n) {
      if (pending) {pending=false; note='已同步，可以重新操作';render();}
      else if ($('mode').textContent!=='串门对战') render();
      return;
    }
    if (changed) {previousGame=s.g;$('sheet').hidden=true;}
    const offer=m.votes===1 && s.votes!==1;
    const next=R.fresh();
    for (const key of Object.keys(next)) next[key]=m[key];
    install(next,!changed && s.votes===m.votes);
    if (offer) resetOffer();
  }
  function updateRoom(next) {
    if (stopped) return;
    room=next;
    if (!room) {
      invite=''; $('sheet').hidden=true;
      if (online()) {mode='lost';cancelEffects();pending=false;}
      return render();
    }
    if (online() && (room.roomId!==onlineRoom || (room.role==='guest')!==Boolean(side))) {
      solo('串门房间已变更');
    }
    if (mode==='lost') {
      mode=side?'sync':'live'; lastSync=Date.now();
      if (side) send({t:'hello'}); else publish();
    } else if (room.autoJoined && !online()) begin();
    render();
  }
  function showInvite() {
    dialog('收到飞行邀请','串门伙伴邀请你来一局飞行棋。接受后将结束当前练习。',[
      ['暂不参加',()=>reply(false)],['一起起飞',()=>reply(true)]]);
  }
  async function reply(accept) {
    if (!room || invite!=='got') return;
    const result=await optional(()=>accept?sdk.visit.acceptInvite():sdk.visit.declineInvite());
    if (result?.ok && accept) begin();
    else {invite=''; note=result?.ok?'已婉拒邀请':'邀请已失效'; render();}
  }
  async function connect() {
    if (stopped) return;
    if (online()) {
      const options=[['返回'],['退出对局',()=>{
        if (room) optional(()=>sdk.visit.exit('leave'));
        solo('已退出双人对局');
      }]];
      if (mode==='live') options.push(['重开申请',requestReset]);
      return dialog('双人对局',mode==='live'?'双方同意后重新发机。退出将通知对方。':'串门连接中断，回到原房间可继续。',options);
    }
    if (invite==='got') return showInvite();
    if (!room) return dialog('邀请串门好友','双方打开 KuroCat，进入同一个串门房间。打开这个技能，点击「邀请串门好友」，对方接受后即可对战。\n\n开发目录跨机联调需要互为好友。普通浏览器可直接练习。',[['知道了']]);
    if (invite==='sent') {
      invite=''; note='已取消邀请'; render();
      return optional(()=>sdk.visit.cancelInvite());
    }
    invite='sent'; note='等待对方接受邀请'; render();
    const result=await optional(()=>sdk.visit.invite({t:'flight',v:1}));
    if (!result?.ok && invite==='sent') {invite=''; note='邀请失败，请检查串门连接'; render();}
  }
  $('connect').onclick=connect;
  function watch(api,event,fn) {
    const off=api.on(event,fn);
    if (typeof off==='function') exits.push(off);
  }
  function bindVisit() {
    const v=sdk.visit;
    watch(v,'roomChanged',updateRoom);
    watch(v,'invite',()=>{
      if (online()) return;
      invite='got'; render();showInvite();
    });
    watch(v,'inviteReply',e=>{
      if (invite!=='sent') return;
      if (e?.accept) begin();
      else {invite=''; note='对方暂时不便参加';render();}
    });
    watch(v,'inviteCancel',()=>{
      if (!online()) {invite='';$('sheet').hidden=true;note='邀请已撤回';render();}
    });
    watch(v,'msg',receive);
    watch(v,'exit',()=>{if(online()) solo('对方已离开，切换至练习');});
    watch(v,'error',()=>{pending=false;invite='';note='串门通信异常，请检查连接';render();});
    retryTimer=setInterval(()=>{
      if (stopped || !side || !room || !online()) return;
      if (Date.now()-lastSync>7500 && mode==='live') {mode='sync';pending=false;render();}
      send({t:'hello'});
    },2100);
  }

  // The prop is projected by KuroCat. It never changes the operating system pointer.
  async function updateProp() {
    if (!stage || stopped) return;
    if (!cursor) return optional(()=>sdk.overlay.clearCursorProp());
    const icon='<svg xmlns="'+$('board').namespaceURI+'" viewBox="0 0 64 64"><path stroke="#684331" stroke-width="3" stroke-linejoin="round" fill="#ff9977" d="M4 23L59 5 42 55 27 35 18 45 20 31Z"/><path fill="#fff5d6" stroke="#684331" stroke-width="2" d="M4 23L59 5 20 31Z M18 45L27 35 59 5 20 31Z"/></svg>';
    const ok=await optional(()=>sdk.overlay.setCursorProp({style:'custom',physics:'fixed',size:.72,
      color:'#ff9977',rod:false,imageDataUrl:'data:image/svg+xml;base64,'+btoa(icon)}));
    if (!ok || ok.ok===false) {cursor=false;note='光标挂件暂不可用';render();}
  }
  $('prop').onclick=async()=>{cursor=!cursor;render();await updateProp();save();};
  function release(reason) {
    if (stopped) return;
    stopped=true;cancelEffects();clearInterval(retryTimer);
    document.getAnimations().forEach(a=>a.cancel()); document.body.hidden=true;
    for (const off of exits.splice(0)) optional(off);
    if (online() && room) optional(()=>sdk.visit.exit('end'));
    if (invite==='sent') optional(()=>sdk.visit.cancelInvite());
    if (stage) {
      optional(()=>sdk.overlay.clearCursorProp());
      optional(()=>sdk.pet.clearPose());
      optional(()=>sdk.visit.clearPeerPose());
      optional(()=>sdk.stage.setClickThrough(false));
      if (reason!=='released') optional(()=>sdk.stage.release());
    }
    stage=false;
  }
  function resize() {
    document.documentElement.style.setProperty('--zoom',Math.min(innerWidth/688,innerHeight/536,1));
  }
  async function attachStage() {
    const acquired=await optional(()=>sdk.stage.acquire({restoreOnRelease:true,hidePeripherals:false}));
    if (!acquired?.ok) return;
    if (stopped) return optional(()=>sdk.stage.release());
    stage=true;
    const area=await optional(()=>sdk.stage.getScreenState());
    if (stopped) return;
    if (area) {
      const {monitorLeft:L,monitorTop:T,monitorRight:B,monitorBottom:D,winX,winY,winW,winH}=area;
      const scale=Math.min(1,(B-L)/688,(D-T)/536);
      const width=Math.floor(688*scale), height=Math.floor(536*scale);
      const x=Math.round(Math.min(B-width,Math.max(L,winX-L>B-winX-winW?winX-width-6:winX+winW+6)));
      const y=Math.round(Math.max(T,Math.min(D-height,winY+winH-height)));
      await optional(()=>sdk.stage.setOverlayBounds({x,y,width,height}));
    }
    if (stopped) return;
    await optional(()=>sdk.stage.setClickThrough(false));
    await updateProp();
    render();
  }
  async function boot() {
    drawBoard();resize();render();
    window.addEventListener('resize',resize);
    if (!sdk) return;
    const init=await optional(()=>sdk.ready());
    if (!init) {ready=true;note='宿主未就绪，可本地练习';return render();}
    watch(sdk,'stageReleased',()=>release('released'));
    watch(sdk.pet,'privacyChanged',e=>{if(e?.active) release('privacy');});
    watch(sdk.pet,'interact',()=>cheer('catch'));
    window.addEventListener('pagehide',()=>release('close'),{once:true});
    bindVisit();
    const pref=await optional(()=>sdk.storage.get('flight'));
    if (pref && Array.isArray(pref.totals) && pref.totals.length===4 && pref.totals.every(n=>Number.isSafeInteger(n) && n>=0)) {
      totals=pref.totals; cursor=pref.cursor===true;
    }
    if (stopped) return;
    ready=true;
    updateRoom(await optional(()=>sdk.visit.getRoom()) || init.room);
    if (init.room?.autoJoined) begin();
    else if (init.room?.inviting && !online()) {
      invite='sent'; note='等待对方接受邀请'; render();
    }
    if (init.mode==='stage-overlay' && !init.loopbackRole) await attachStage();
  }
  boot();
})();
