/* ───── chess facts: every sentence below is computed from the position or an engine line ───── */
const VAL={p:1,n:3,b:3,r:5,q:9,k:0};
const UN={p:'un peó',n:'un cavall',b:'un alfil',r:'una torre',q:'la dama'};
const EL={p:'el peó',n:'el cavall',b:"l'alfil",r:'la torre',q:'la dama',k:'el rei'};
const DEL={p:'del peó',n:'del cavall',b:"de l'alfil",r:'de la torre',q:'de la dama',k:'del rei'};
const CATP={K:'R',Q:'D',R:'T',B:'A',N:'C'};
const cat=s=>s.replace(/[KQRBN]/g,c=>CATP[c]);
const newGame=fen=>{const g=new Chess();if(fen)g.load(fen);return g};
const mvObj=u=>({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});
const other=c=>c==='w'?'b':'w';
const SQF=s=>s.charCodeAt(0)-97,SQR=s=>+s[1]-1,SQ=(f,r)=>f<0||f>7||r<0||r>7?null:'abcdefgh'[f]+(r+1);
const RAYS={b:[[1,1],[1,-1],[-1,1],[-1,-1]],r:[[1,0],[-1,0],[0,1],[0,-1]]};RAYS.q=RAYS.b.concat(RAYS.r);
/* squares attacked by the piece on sq (blocked by any piece, blocker included) */
function attacksOf(g,sq){
  const p=g.get(sq);if(!p)return[];const f=SQF(sq),r=SQR(sq),o=[];
  if(p.type==='p'){const d=p.color==='w'?1:-1;return[SQ(f-1,r+d),SQ(f+1,r+d)].filter(Boolean)}
  if(p.type==='n')return[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]].map(d=>SQ(f+d[0],r+d[1])).filter(Boolean);
  if(p.type==='k')return RAYS.q.map(d=>SQ(f+d[0],r+d[1])).filter(Boolean);
  for(const[df,dr]of RAYS[p.type])for(let i=1;i<8;i++){const s=SQ(f+df*i,r+dr*i);if(!s)break;o.push(s);if(g.get(s))break}
  return o;
}
function allPieces(g,color){const o=[];for(let f=0;f<8;f++)for(let r=0;r<8;r++){const s=SQ(f,r),p=g.get(s);if(p&&(!color||p.color===color))o.push([s,p])}return o}
const attackers=(g,sq,color)=>allPieces(g,color).filter(([s])=>attacksOf(g,s).includes(sq)).map(x=>x[0]);
/* pin or skewer against king/queen made by the slider on sq */
function pinBy(g,sq){
  const p=g.get(sq);if(!p||!RAYS[p.type])return null;
  for(const[df,dr]of RAYS[p.type]){let first=null;for(let i=1;i<8;i++){const s=SQ(SQF(sq)+df*i,SQR(sq)+dr*i);if(!s)break;const q=g.get(s);if(!q)continue;if(q.color===p.color)break;
    if(!first){if(q.type==='k'||q.type==='p')break;first=[s,q]}else{if(q.type==='k'||(q.type==='q'&&first[1].type!=='q'&&VAL[p.type]<9))return{sq:first[0],type:first[1].type,behind:q.type};break}}}
  return null;
}
/* enemy pieces really threatened by the piece on sq */
function threatsOf(g,sq){
  const p=g.get(sq);if(!p)return[];const def=other(p.color);
  return attacksOf(g,sq).map(s=>[s,g.get(s)]).filter(([s,q])=>q&&q.color===def&&(q.type==='k'||VAL[q.type]>VAL[p.type]||!attackers(g,s,def).length)).map(([s,q])=>({sq:s,type:q.type}));
}
/* replay an engine line; returns captures and SAN */
function replay(fen,ucis,max=9){
  const g=newGame(fen),me=g.turn(),out=[];
  for(const u of ucis.slice(0,max)){const m=g.move(mvObj(u));if(!m)break;out.push({san:m.san,color:m.color,cap:m.captured||null,promo:m.promotion||null,to:m.to,from:m.from,piece:m.piece,flags:m.flags,fen:g.fen(),check:g.in_check(),mate:g.in_checkmate()})}
  return{me,moves:out};
}
/* material result of a line for `side`, cut at a quiet point; returns lists of what each side loses net */
function material(rep,side){
  let ms=rep.moves,n=ms.length;
  /* do not stop in the middle of an exchange */
  if(n>1&&ms[n-1].cap){const z=newGame(ms[n-1].fen);if(attackers(z,ms[n-1].to,other(ms[n-1].color)).length)n--}
  let bal=0;const lost=[],won=[];let last=0,run=[];
  for(let i=0;i<n;i++){const m=ms[i];if(m.cap){(m.color===side?won:lost).push(m.cap);bal+=(m.color===side?1:-1)*VAL[m.cap];last=i+1}if(m.promo){bal+=(m.color===side?1:-1)*(VAL[m.promo]-1);last=i+1}}
  const L=lost.slice(),W=won.slice();
  for(const t of ['q','r','b','n','p']){for(let i=L.length-1;i>=0;i--){if(L[i]!==t)continue;let j=W.findIndex(x=>x===t);if(j<0&&(t==='b'||t==='n'))j=W.findIndex(x=>x==='b'||x==='n');if(j>=0){L.splice(i,1);W.splice(j,1)}}}
  return{bal,lost:L,won:W,last};
}
function listP(a){const c={};a.forEach(t=>c[t]=(c[t]||0)+1);const PL={p:'peons',n:'cavalls',b:'alfils',r:'torres',q:'dames'};
  const o=['q','r','b','n','p'].filter(t=>c[t]).map(t=>c[t]>1?`${{2:/[pnb]/.test(t)?'dos':'dues'}[c[t]]||c[t]} ${PL[t]}`:UN[t]);return o.length>1?o.slice(0,-1).join(', ')+' i '+o[o.length-1]:o[0]||''}
function matText(m,verb){ /* verb: 'Perds' ... ; m from the loser's side */
  if(m.lost.length===1&&m.lost[0]==='r'&&m.won.length===1&&'nb'.includes(m.won[0]))return`${verb} la qualitat (torre per ${m.won[0]==='n'?'cavall':'alfil'})`;
  return`${verb} ${listP(m.lost)}${m.won.length?` a canvi ${/^u|^l/.test(listP(m.won))?(listP(m.won).startsWith('la')?'de ':"d'"):'de '}${listP(m.won)}`:''}`;
}
function seqText(fen,ucis,n){
  const g=newGame(fen);let num=+fen.split(' ')[5]||1,s='',first=true;
  for(const u of ucis.slice(0,n)){const w=g.turn()==='w',m=g.move(mvObj(u));if(!m)break;s+=(w?`${num}.`:first?`${num}…`:'')+cat(m.san)+' ';if(!w)num++;first=false}
  return s.trim();
}
const winp=cp=>100/(1+Math.exp(-0.00368208*Math.max(-1500,Math.min(1500,cp))));
/* loss in centipawns plus score of the best move, both from the mover's side */
function severity(loss,best){
  const d=winp(best)-winp(best-loss);
  if(loss<=30||d<2.5)return'ok';if(d<7)return'imp';if(d<15)return'err';return'bad';
}
/* WHY is this move bad?  who: 'jo' (the user played it) or 'rival' */
function whyBad(fen,u,pv,bestPv,loss,best,who){
  const T=who==='jo'?{perd:'Perds',deixes:'Deixes',permets:'Permets',poss:'el teu',rep:'el rival'}:{perd:'Perd',deixes:'Deixa',permets:'Permet',poss:'el seu',rep:'tu'};
  const g=newGame(fen),side=g.turn(),histCastle=fen.split(' ')[2],moveNo=+fen.split(' ')[5];
  const m=g.move(mvObj(u));if(!m)return[];
  const after=g.fen(),out=[];
  const rep=replay(after,pv,9),r1=rep.moves[0];
  const mateI=rep.moves.findIndex(x=>x.mate&&x.color!==side);
  const mat=material(rep,side);const own=m.captured?VAL[m.captured]:0;
  const net=mat.bal+own;
  const san1=r1?cat(r1.san):'';
  if(mateI>=0)out.push(`${T.permets} mat en ${Math.ceil((mateI+1)/2)}.`);
  let matShown=false;
  if(mateI<0&&best-loss<-1500)out.push(`${T.permets} un atac de mat.`);
  else if(mateI<0&&net<=-1&&loss>=60){
    const mm=Object.assign({},mat,{lost:mat.lost.slice(),won:mat.won.slice()});if(m.captured)mm.won.push(m.captured);
    for(const t of ['q','r','b','n','p']){const i=mm.lost.indexOf(t),j=mm.won.indexOf(t);if(i>=0&&j>=0){mm.lost.splice(i,1);mm.won.splice(j,1)}}
    if(mm.lost.length){out.push(matText(mm,T.perd)+'.');matShown=true}
  }
  if(r1){
    const ga=newGame(r1.fen);
    if(r1.to===m.to&&r1.cap&&r1.cap!=='p'&&matShown&&!attackers(g,m.to,side).length)out.push(`${T.deixes} ${EL[m.piece]} sense defensa a ${m.to}.`);
    else{
      const th=threatsOf(ga,r1.to);
      if(th.length>=2)out.push(`${san1} ataca dues coses alhora: ${th.slice(0,2).map(t=>EL[t.type]+' '+(t.type==='k'?'':'de '+t.sq)).join(' i ').replace(/ +/g,' ').trim()}.`);
      else{const p=pinBy(ga,r1.to),before=pinBy(g,r1.from);
        if(p&&!(before&&before.sq===p.sq))out.push(`${san1} clava ${EL[p.type]} de ${p.sq} contra ${EL[p.behind]}.`);
        else if(r1.check&&loss>=60&&mateI<0)out.push(`${san1} és escac i ${who==='jo'?'has de':'el rival ha de'} respondre.`);
        else if(th.length===1&&th[0].type!=='k'&&!r1.cap)out.push(`${san1} ataca ${EL[th[0].type]} de ${th[0].sq} i guanya un temps.`);}
    }
    /* the reply was already a threat */
    if(r1.cap&&r1.to!==m.to&&matShown){const parts=fen.split(' ');parts[1]=other(side);parts[3]='-';const gn=new Chess();if(gn.load(parts.join(' '))&&gn.move(mvObj(pv[0])))out.push(`${san1} ja era una amenaça i ${who==='jo'?"no l'has aturat":"no l'ha aturat"}.`)}
  }
  if(m.piece==='k'&&!/[kq]/.test(m.flags)&&(side==='w'?/[KQ]/:/[kq]/).test(histCastle))out.push(who==='jo'?"Ja no podràs enrocar.":'Ja no pot enrocar.');
  else if((side==='w'?/[KQ]/:/[kq]/).test(histCastle)&&rep.moves.slice(0,5).some(x=>x.color===side&&x.piece==='k'&&!/[kq]/.test(x.flags)))out.push(who==='jo'?'El rei haurà de moure i perds l\'enroc.':'El seu rei haurà de moure i perd l\'enroc.');
  if(out.length<2&&!matShown){
    const home=side==='w'?'1':'8';
    const undev=allPieces(g,side).filter(([s,p])=>'nb'.includes(p.type)&&s[1]===home).length;
    if(r1&&r1.piece==='p'&&/^[cde][45]$/.test(r1.to)&&!r1.cap)out.push(`${T.deixes} que ${who==='jo'?'el rival ':''}${r1.to[0]==='c'?(who==='jo'?'ataqui':'ataquis'):(who==='jo'?'agafi':'agafis')} el centre amb ${san1}.`);
    if(m.piece==='q'&&moveNo<=8&&undev>=2&&/[kq]/i.test(histCastle))out.push('La dama surt massa aviat i es pot convertir en un blanc.');
    else if('nb'.includes(m.piece)&&m.from[1]!==home&&!m.captured&&undev>=2)out.push(`Mou dues vegades la mateixa peça i encara ${undev===1?'queda una peça':`queden ${undev} peces`} per desenvolupar.`);
    else if(m.piece==='p'&&/^[agh]/.test(m.to)&&!m.captured&&moveNo<=12&&/[kq]/i.test(histCastle))out.push('És una jugada de peó al costat: gasta un temps i no ajuda al centre.');
    else if(m.piece==='p'&&m.from===(side==='w'?'f2':'f7')&&/[kKqQ]/.test(histCastle))out.push('Obre la diagonal cap al rei.');
  }
  if(!matShown&&mateI<0&&bestPv&&bestPv.length){
    const bm=replay(fen,bestPv,9),bmat=material(bm,side);
    if(bmat.bal-net>=1&&bmat.won.length&&loss>=70)out.push(who==='jo'?`Deixes escapar ${listP(bmat.won)}: hi havia una jugada millor.`:`Tenia una jugada que guanyava ${listP(bmat.won)}.`);
  }
  if(!out.length)out.push(loss>=90?(who==='jo'?'No perds material de cop, però el rival queda clarament millor.':'No perd material de cop, però quedes clarament millor.'):(who==='jo'?'No és cap desastre, però el rival surt més còmode.':'No és cap desastre, però surts més còmode.'));
  return out.slice(0,3);
}
/* what does a good move do? purely factual */
function describe(fen,u){
  const g=newGame(fen),side=g.turn(),wasCheck=g.in_check(),m=g.move(mvObj(u));if(!m)return'';
  const out=[],home=side==='w'?'1':'8';
  if(m.flags.includes('k'))out.push('Enroc curt: rei segur i torre en joc');
  else if(m.flags.includes('q'))out.push('Enroc llarg: la torre entra a la columna d');
  else if(m.captured)out.push(`Captura ${EL[m.captured]} de ${m.to}`);
  else if('nb'.includes(m.piece)&&m.from[1]===home)out.push(`Desenvolupa ${EL[m.piece]}`);
  else if(m.piece==='p'&&/^[cdef][45]$/.test(m.to))out.push('Lluita pel centre');
  else if(m.piece==='p'&&(m.to==='g3'||m.to==='g6'||m.to==='b3'||m.to==='b6'))out.push("Prepara el fianchetto de l'alfil");
  if(g.in_check())out.push('fa escac');else if(wasCheck&&!m.captured)out.push("para l'escac");
  const th=threatsOf(g,m.to).filter(t=>t.type!=='k');if(th.length)out.push(`ataca ${th.slice(0,2).map(t=>EL[t.type]+' de '+t.sq).join(' i ')}`);
  const p=pinBy(g,m.to);if(p)out.push(`clava ${EL[p.type]} de ${p.sq}`);
  if(!out.length&&m.piece==='r'){const f=m.to[0];const pw=allPieces(g).filter(([s,q])=>q.type==='p'&&s[0]===f);out.push(pw.length?`Posa la torre a la columna ${f}`:`Ocupa la columna oberta ${f}`)}
  if(!out.length){const at=attacksOf(g,m.to).filter(s=>/^[cdef][3-6]$/.test(s)&&(side==='w'?+s[1]>=4:+s[1]<=5));if(at.length&&m.piece!=='k')out.push(`Controla ${at.slice(0,2).join(' i ')}`)}
  if(!out.length)return'';
  const s=out.join(', ');return s[0].toUpperCase()+s.slice(1)+'.';
}
/* ───── live engine: Stockfish 19 lite in a worker; asm build as fallback ───── */
const Eng={w:null,state:'off',q:[],cur:null,
  start(){if(this.state!=='off')return;this.state='load';this._boot('stockfish-19-lite-single.js',()=>this._boot('stockfish-19-asm.js',()=>{this.state='fail';this._flush();this.onstate&&this.onstate()}))},
  _boot(src,fail){
    let done=false,w;const bad=()=>{if(done)return;done=true;try{w&&w.terminate()}catch(e){}fail()};
    try{w=new Worker(src)}catch(e){fail();return}
    const to=setTimeout(bad,25000);w.onerror=e=>{e.preventDefault&&e.preventDefault();clearTimeout(to);if(!done)bad();else this._crash()};
    w.onmessage=e=>{const l=typeof e.data==='string'?e.data:'';if(!done){if(l.includes('uciok')){done=true;clearTimeout(to);this.w=w;this.state='ready';w.postMessage('setoption name Hash value 16');this.onstate&&this.onstate();this._next()}return}this._line(l)};
    w.postMessage('uci');
  },
  _crash(){this.state='fail';if(this.cur){this.cur.res(null);this.cur=null}this._flush();this.onstate&&this.onstate()},
  _flush(){this.q.splice(0).forEach(j=>j.res(null))},
  _line(l){const c=this.cur;if(!c)return;
    if(l.startsWith('info')&&l.includes(' pv ')){const mp=+(l.match(/multipv (\d+)/)||[0,1])[1],s=l.match(/score (cp|mate) (-?\d+)/);if(!s||/lowerbound|upperbound/.test(l))return;
      c.lines[mp-1]={cp:s[1]==='cp'?+s[2]:(+s[2]>0?3000-+s[2]:-3000-+s[2]),mate:s[1]==='mate'?+s[2]:null,pv:l.split(' pv ')[1].trim().split(' ')}}
    else if(l.startsWith('bestmove')){this.cur=null;c.res({lines:c.lines.filter(Boolean),best:l.split(' ')[1]});this._next()}},
  _next(){if(this.cur||this.state!=='ready'||!this.q.length)return;const c=this.cur=this.q.shift(),w=this.w;
    w.postMessage(`setoption name MultiPV value ${c.mpv||1}`);
    w.postMessage(`setoption name UCI_LimitStrength value ${c.elo?'true':'false'}`);if(c.elo)w.postMessage(`setoption name UCI_Elo value ${c.elo}`);
    w.postMessage('position fen '+c.fen);w.postMessage(`go movetime ${c.ms||600}`)},
  /* scores are from the side to move; resolves null if there is no engine */
  ask(fen,o={}){this.start();if(this.state==='fail')return Promise.resolve(null);
    const g=newGame(fen);if(g.game_over())return Promise.resolve({lines:[{cp:g.in_checkmate()?-3000:0,mate:g.in_checkmate()?0:null,pv:[]}],best:null});
    return new Promise(res=>{this.q.push(Object.assign({fen,res,lines:[]},o));this._next()})},
  clear(){this._flush();if(this.cur&&this.w)this.w.postMessage('stop')}
};
