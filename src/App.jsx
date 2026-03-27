import { useState, useEffect, useRef, useCallback, useMemo } from "react";

// ─── Tokens ─────────────────────────────────────────────────────────
const T = {
  bg: { primary:"#FAFAF8", secondary:"#F3F2EE", card:"#FFFFFF", hover:"#F5F4F0", elevated:"#FFFEF9", border:"#DDD9D0", borderLight:"#EEECE6" },
  accent: { primary:"#3B4880", rose:"#B5446E", teal:"#2A7F6F", ochre:"#C27D38", slate:"#5C6A82" },
  text: { primary:"#1A1A1A", secondary:"#555550", muted:"#7A7870", inverse:"#FFFFFF" },
  status: { success:"#2A7F6F", running:"#C27D38", error:"#C0392B" },
  umap: ["#1B9E77","#D95F02","#7570B3","#E7298A","#66A61E","#E6AB02","#A6761D","#666666"],
  radius: { sm:6, md:10, lg:16 },
  font: { display:"'Libre Baskerville',Georgia,serif", body:"'Source Sans 3','Helvetica Neue',sans-serif", mono:"'JetBrains Mono','Fira Code',monospace" },
  shadow: { sm:"0 1px 3px rgba(0,0,0,0.05)", md:"0 2px 8px rgba(0,0,0,0.06)" },
};

const STEPS=[{id:1,label:"Query Parsing",short:"1"},{id:2,label:"Literature Mining",short:"2"},{id:3,label:"Dataset Discovery",short:"3"},{id:4,label:"Preprocessing",short:"4"},{id:5,label:"Model Inference",short:"5"},{id:6,label:"Results",short:"6"}];

const INIT_TFS=[
  {name:"CDX2",score:.94,targets:312,selected:true,desc:"Master regulator of intestinal identity. Directly activates MUC2, LYZ, FABP1.",top:["MUC2","LYZ","FABP1","VIL1","SI"]},
  {name:"GATA4",score:.87,targets:245,selected:true,desc:"Foregut endoderm TF. Co-regulates with HNF1A in proximal intestine.",top:["HNF1A","ONECUT1","HAND1","NKX2-5","TBX5"]},
  {name:"HNF4A",score:.82,targets:198,selected:true,desc:"Nuclear receptor for enterocyte lipid metabolism maturation.",top:["APOB","APOA4","FABP2","MTTP","CYP3A4"]},
  {name:"VIL1",score:.71,targets:87,selected:true,desc:"Brush border actin-binding protein.",top:["EZR","CDHR5","MYO1A","ANPEP","DPP4"]},
  {name:"KLF4",score:.65,targets:156,selected:false,desc:"Goblet cell differentiation. May compete with CDX2.",top:["MUC2","TFF3","SPDEF","AGR2","FCGBP"]},
];
const DATASETS=[
  {id:"GSE158702",title:"Fetal intestinal development",cells:50102,tissue:"Small intestine",year:2021,organism:"H. sapiens",format:"h5ad"},
  {id:"E-MTAB-9543",title:"Human intestine atlas",cells:428374,tissue:"Full GI tract",year:2022,organism:"H. sapiens",format:"h5ad"},
  {id:"GSE185224",title:"Organoid-derived enterocytes",cells:12847,tissue:"Intestinal organoid",year:2023,organism:"H. sapiens",format:"mtx"},
];
const INIT_CT=[{name:"Enterocytes",count:14201,pct:30},{name:"Goblet cells",count:6892,pct:14.5},{name:"Paneth cells",count:3834,pct:8.1},{name:"Stem cells",count:9107,pct:19.2},{name:"Transit-amplifying",count:10450,pct:22.1},{name:"Enteroendocrine",count:2612,pct:5.5},{name:"Tuft cells",count:306,pct:.6}];
const GSEA=[{tf:"CDX2",pathway:"Intestinal absorptive cell diff.",nes:2.41,fdr:.0003,targets:["MUC2","LYZ","FABP1"]},{tf:"GATA4",pathway:"Epithelial differentiation",nes:1.98,fdr:.003,targets:["HNF1A","ONECUT1"]},{tf:"HNF4A",pathway:"Lipid metabolism",nes:1.87,fdr:.007,targets:["APOB","APOA4"]},{tf:"ISX",pathway:"Carotenoid absorption",nes:1.43,fdr:.041,targets:["BCO1","SCARB1"]}];
const MARKERS=[["CDX2","VIL1","SI","FABP1"],["MUC2","TFF3","SPDEF","AGR2"],["LYZ","DEFA5","REG3A","CA7"],["LGR5","OLFM4","ASCL2","SOX9"],["MKI67","TOP2A","PCNA","CDK1"],["CHGA","GCG","SST","TPH1"],["DCLK1","TRPM5","POU2F3","GFI1B"]];

function genUMAP(){const cl=[{cx:150,cy:110,rx:50,ry:38,n:85},{cx:290,cy:85,rx:38,ry:32,n:42},{cx:95,cy:230,rx:32,ry:28,n:22},{cx:240,cy:195,rx:48,ry:42,n:58},{cx:360,cy:175,rx:42,ry:48,n:62},{cx:195,cy:300,rx:38,ry:32,n:32},{cx:370,cy:290,rx:28,ry:22,n:9}];const pts=[];cl.forEach((c,ci)=>{for(let i=0;i<c.n;i++){const a=Math.random()*Math.PI*2,r=Math.sqrt(Math.random());pts.push({x:c.cx+Math.cos(a)*r*c.rx+(Math.random()-.5)*10,y:c.cy+Math.sin(a)*r*c.ry+(Math.random()-.5)*10,c:ci})}});return pts;}

const CSS=`
@import url('https://fonts.googleapis.com/css2?family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&family=Source+Sans+3:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500&display=swap');
*{box-sizing:border-box;margin:0;padding:0}
::selection{background:#3B488022}
::-webkit-scrollbar{width:5px}::-webkit-scrollbar-track{background:transparent}::-webkit-scrollbar-thumb{background:#D0CFC9;border-radius:3px}
@keyframes pulseRose{0%{box-shadow:0 0 0 0 rgba(181,68,110,.3)}70%{box-shadow:0 0 0 8px rgba(181,68,110,0)}100%{box-shadow:0 0 0 0 rgba(181,68,110,0)}}
@keyframes fadeUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
@keyframes shimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}
@keyframes bounceCheck{0%{transform:scale(0)}60%{transform:scale(1.2)}100%{transform:scale(1)}}
@keyframes borderFlash{0%{border-left-color:#3B4880}40%{border-left-color:#2A7F6F}100%{border-left-color:#2A7F6F}}
@keyframes dotScatter{from{opacity:0;transform:translate(var(--dx),var(--dy)) scale(0)}to{opacity:.8;transform:translate(0,0) scale(1)}}
@media(prefers-reduced-motion:reduce){*{animation-duration:0.01ms!important;animation-iteration-count:1!important;transition-duration:0.01ms!important}}
button:focus-visible,input:focus-visible,[tabindex]:focus-visible{outline:2px solid #3B4880;outline-offset:2px;border-radius:4px}
`;

const geneLabel=g=>g.split("").join(" ");

// ─── Pipeline Rail ──────────────────────────────────────────────
function PipelineRail({activeStep,completedSteps,onStepClick,staleFrom,onNewSession}){
  return(
    <nav role="navigation" aria-label="Pipeline progress" style={{width:220,minHeight:"100%",background:T.bg.card,borderRight:`1px solid ${T.bg.border}`,padding:"24px 0",display:"flex",flexDirection:"column",flexShrink:0}}>
      <div style={{padding:"0 20px 16px",borderBottom:`1px solid ${T.bg.borderLight}`}}>
        <span style={{fontFamily:T.font.body,fontSize:10,color:T.text.muted,textTransform:"uppercase",letterSpacing:1.2,fontWeight:600}}>Pipeline Progress</span>
      </div>
      <div style={{padding:"12px 16px",display:"flex",flexDirection:"column"}}>
        {STEPS.map((s,i)=>{
          const done=completedSteps.includes(s.id),active=activeStep===s.id,stale=staleFrom!==null&&s.id>=staleFrom&&done;
          return(<div key={s.id}>
            {i>0&&<div style={{display:"flex",justifyContent:"center",width:28}}><div style={{width:1.5,height:18,background:done&&!stale?T.status.success+"44":T.bg.border}}/></div>}
            <div onClick={()=>done&&onStepClick(s.id)} role="link" tabIndex={done?0:-1} aria-current={active?"step":undefined}
              style={{display:"flex",alignItems:"center",gap:12,padding:"5px 8px",borderRadius:T.radius.sm,cursor:done?"pointer":"default",transition:"background .15s",opacity:stale?.5:1}}
              onMouseEnter={e=>{if(done)e.currentTarget.style.background=T.bg.hover}} onMouseLeave={e=>{e.currentTarget.style.background="transparent"}}>
              <div style={{width:26,height:26,borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",border:`1.5px solid ${done&&!stale?T.status.success:active?T.accent.primary:T.bg.border}`,background:done&&!stale?T.status.success+"10":active?T.accent.primary+"08":"transparent",animation:active?"pulseRose 2s ease-in-out infinite":"none",flexShrink:0}}>
                {done&&!stale?<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={T.status.success} strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                :<span style={{fontFamily:T.font.body,fontSize:11,fontWeight:600,color:active?T.accent.primary:T.text.muted}}>{s.short}</span>}
              </div>
              <div style={{display:"flex",flexDirection:"column"}}>
                <span style={{fontFamily:T.font.body,fontSize:12.5,fontWeight:active?600:400,color:done&&!stale?T.status.success:active?T.accent.primary:T.text.muted}}>{s.label}</span>
                {stale&&<span style={{fontFamily:T.font.mono,fontSize:9,color:T.status.running,background:T.status.running+"14",padding:"1px 5px",borderRadius:3,marginTop:2,alignSelf:"flex-start"}}>outdated</span>}
              </div>
            </div>
          </div>);
        })}
      </div>
      <div style={{flex:1}}/>
      <div style={{padding:"14px 20px",borderTop:`1px solid ${T.bg.borderLight}`,display:"flex",flexDirection:"column",gap:8}}>
        <div>
          <span style={{fontFamily:T.font.body,fontSize:10,color:T.text.muted,textTransform:"uppercase",letterSpacing:1,fontWeight:600}}>Session</span>
          <div style={{fontFamily:T.font.mono,fontSize:10,color:T.text.secondary,marginTop:4}}>enterocyte_2026-03-26</div>
          <div style={{fontFamily:T.font.mono,fontSize:10,color:T.text.muted,background:T.bg.secondary,padding:"2px 6px",borderRadius:3,marginTop:6,display:"inline-block"}}>{completedSteps.length}/6</div>
        </div>
        <button onClick={onNewSession} tabIndex={0} style={{fontFamily:T.font.body,fontSize:11,fontWeight:500,color:T.accent.primary,background:T.bg.secondary,border:`1px solid ${T.accent.primary}25`,borderRadius:T.radius.sm,padding:"6px 0",cursor:"pointer",marginTop:4,transition:"all .15s"}}
          onMouseEnter={e=>{e.target.style.background=T.accent.primary+"0C";e.target.style.borderColor=T.accent.primary+"50"}}
          onMouseLeave={e=>{e.target.style.background=T.bg.secondary;e.target.style.borderColor=T.accent.primary+"25"}}>
          + New Session
        </button>
      </div>
    </nav>
  );
}

// ─── Agent Block ────────────────────────────────────────────────
function AgentBlock({agent,color,text,log,delay=0}){
  const[showLog,setShowLog]=useState(false);
  return(<div style={{display:"flex",gap:12,animation:`fadeUp .4s cubic-bezier(.16,1,.3,1) ${delay}ms both`}}>
    <div style={{width:6,height:6,borderRadius:"50%",background:color,marginTop:8,flexShrink:0}}/>
    <div style={{flex:1}}>
      <span style={{fontFamily:T.font.body,fontSize:11,color:T.text.muted,fontWeight:600,textTransform:"uppercase",letterSpacing:.6}}>{agent}</span>
      <p style={{fontFamily:T.font.body,fontSize:14,color:T.text.secondary,lineHeight:1.65,marginTop:3}}>{text}</p>
      <button onClick={()=>setShowLog(!showLog)} tabIndex={0}
        style={{fontFamily:T.font.body,fontSize:11,color:T.accent.slate,background:"none",border:"none",cursor:"pointer",marginTop:6,padding:"2px 0",display:"flex",alignItems:"center",gap:4}}>
        <span style={{transform:showLog?"rotate(90deg)":"rotate(0)",transition:"transform .15s",display:"inline-block",fontSize:10}}>▸</span>
        {showLog?"Hide log":"View log"}
      </button>
      {showLog&&<div style={{marginTop:6,padding:"8px 12px",background:T.bg.secondary,borderRadius:T.radius.sm,border:`1px solid ${T.bg.borderLight}`,fontFamily:T.font.mono,fontSize:11,color:T.text.muted,lineHeight:1.6,whiteSpace:"pre-wrap"}}>
        {log||`[${new Date().toISOString()}] Agent: ${agent}\nStatus: complete`}
      </div>}
    </div>
  </div>);
}

function UserMsg({text,delay=0}){
  return(<div style={{display:"flex",justifyContent:"flex-end",animation:`fadeUp .3s ease ${delay}ms both`}}>
    <div style={{background:T.accent.primary+"08",border:`1px solid ${T.accent.primary}18`,borderRadius:T.radius.md,padding:"12px 18px",maxWidth:"72%"}}>
      <p style={{fontFamily:T.font.body,fontSize:14,color:T.text.primary,lineHeight:1.55}}>{text}</p>
    </div>
  </div>);
}

// ─── HITL Card ──────────────────────────────────────────────────
function HITLCard({stepNum,title,desc,children,resolved,onApprove,onGoBack,summary,delay=0,stale}){
  const[collapsed,setCollapsed]=useState(false);
  const[flashing,setFlashing]=useState(false);
  useEffect(()=>{if(resolved&&!collapsed){setFlashing(true);const t=setTimeout(()=>{setFlashing(false);setCollapsed(true)},900);return()=>clearTimeout(t)}},[resolved]);
  if(collapsed)return(
    <div onClick={()=>setCollapsed(false)} tabIndex={0} role="button" aria-label={`Checkpoint ${stepNum}: ${summary}`}
      style={{background:T.bg.card,border:`1px solid ${stale?T.status.running+"40":T.status.success+"30"}`,borderLeft:`3px solid ${stale?T.status.running:T.status.success}`,borderRadius:T.radius.md,padding:"10px 18px",cursor:"pointer",display:"flex",alignItems:"center",gap:10,boxShadow:T.shadow.sm,opacity:stale?.6:1}}>
      {stale?<span style={{fontFamily:T.font.mono,fontSize:9,color:T.status.running,background:T.status.running+"14",padding:"2px 6px",borderRadius:3}}>outdated</span>
      :<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={T.status.success} strokeWidth="2.5" style={{animation:"bounceCheck .4s cubic-bezier(.34,1.56,.64,1) both"}}><polyline points="20 6 9 17 4 12"/></svg>}
      <span style={{fontFamily:T.font.body,fontSize:11,fontWeight:600,color:stale?T.status.running:T.status.success}}>Checkpoint {stepNum}</span>
      <span style={{fontFamily:T.font.body,fontSize:13,color:T.text.secondary}}>— {summary}</span>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={T.text.muted} strokeWidth="2" style={{marginLeft:"auto"}}><polyline points="6 9 12 15 18 9"/></svg>
    </div>);
  return(
    <div role="alertdialog" aria-label={`Checkpoint ${stepNum}: ${title}`} tabIndex={-1}
      style={{background:T.bg.card,borderLeft:`3px solid ${flashing?T.status.success:resolved?T.status.success:T.accent.rose}`,borderRadius:T.radius.md,padding:"24px 28px",boxShadow:T.shadow.md,border:`1px solid ${resolved?T.status.success+"30":T.accent.rose+"22"}`,animation:flashing?"borderFlash .3s ease both":`fadeUp .45s cubic-bezier(.16,1,.3,1) ${delay}ms both`,opacity:stale?.6:1}}>
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:6}}>
        {!resolved&&<div style={{width:8,height:8,borderRadius:"50%",background:T.accent.rose,animation:"pulseRose 2s ease-in-out infinite"}}/>}
        {resolved&&<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={T.status.success} strokeWidth="2.5" style={{animation:"bounceCheck .4s cubic-bezier(.34,1.56,.64,1) both"}}><polyline points="20 6 9 17 4 12"/></svg>}
        <span style={{fontFamily:T.font.body,fontSize:10,fontWeight:600,color:resolved?T.status.success:T.accent.rose,textTransform:"uppercase",letterSpacing:.8}}>Checkpoint {stepNum}</span>
      </div>
      <h3 style={{fontFamily:T.font.display,fontSize:18,color:T.text.primary,marginBottom:6,fontWeight:400}}>{title}</h3>
      {desc&&<p style={{fontFamily:T.font.body,fontSize:13,color:T.text.secondary,marginBottom:18,lineHeight:1.55}}>{desc}</p>}
      {children}
      {!resolved&&(
        <div style={{display:"flex",justifyContent:"flex-end",gap:10,marginTop:22,paddingTop:16,borderTop:`1px solid ${T.bg.borderLight}`}}>
          {onGoBack&&<button onClick={onGoBack} tabIndex={0} style={{fontFamily:T.font.body,fontSize:13,fontWeight:500,color:T.text.secondary,background:"transparent",border:`1px solid ${T.bg.border}`,borderRadius:T.radius.sm,padding:"8px 18px",cursor:"pointer"}}>← Back</button>}
          <button onClick={onApprove} tabIndex={0} style={{fontFamily:T.font.body,fontSize:13,fontWeight:600,color:T.text.inverse,background:T.accent.primary,border:"none",borderRadius:T.radius.sm,padding:"8px 24px",cursor:"pointer"}}>Approve & Continue →</button>
        </div>)}
    </div>);
}

// ─── TF List ────────────────────────────────────────────────────
function TFList({tfs,onToggle,onSelect,selectedTF,onAdd}){
  const[adding,setAdding]=useState(false);const[newTF,setNewTF]=useState("");const ir=useRef(null);
  useEffect(()=>{if(adding&&ir.current)ir.current.focus()},[adding]);
  return(<div style={{borderRadius:T.radius.sm,border:`1px solid ${T.bg.border}`,overflow:"hidden"}}>
    <div style={{display:"grid",gridTemplateColumns:"32px 56px 1fr 80px",padding:"8px 14px",background:T.bg.secondary,borderBottom:`1px solid ${T.bg.border}`}}>
      <span/>{["Gene","Evidence Score","Targets"].map(h=><span key={h} style={{fontFamily:T.font.body,fontSize:10,color:T.text.muted,textTransform:"uppercase",letterSpacing:.8,fontWeight:600}}>{h}</span>)}
    </div>
    {tfs.map((tf,i)=>(<div key={tf.name} onClick={()=>onSelect(tf.name)} tabIndex={0} aria-label={`${geneLabel(tf.name)}, score ${tf.score}`}
      style={{display:"grid",gridTemplateColumns:"32px 56px 1fr 80px",padding:"11px 14px",borderBottom:`1px solid ${T.bg.borderLight}`,cursor:"pointer",transition:"background .12s",background:selectedTF===tf.name?T.accent.primary+"06":T.bg.card,alignItems:"center"}}
      onMouseEnter={e=>{if(selectedTF!==tf.name)e.currentTarget.style.background=T.bg.hover}} onMouseLeave={e=>{e.currentTarget.style.background=selectedTF===tf.name?T.accent.primary+"06":T.bg.card}}>
      <div onClick={e=>{e.stopPropagation();onToggle(tf.name)}} style={{display:"flex",alignItems:"center"}}>
        <div style={{width:16,height:16,borderRadius:3,border:`1.5px solid ${tf.selected?T.accent.primary:T.bg.border}`,background:tf.selected?T.accent.primary+"12":T.bg.card,display:"flex",alignItems:"center",justifyContent:"center"}}>
          {tf.selected&&<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke={T.accent.primary} strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}
        </div>
      </div>
      <span style={{fontFamily:T.font.mono,fontSize:13,color:T.text.primary,fontWeight:500,fontStyle:"italic"}}>{tf.name}</span>
      <div style={{display:"flex",alignItems:"center",gap:8}}>
        <div style={{width:64,height:5,borderRadius:2.5,background:T.bg.border,overflow:"hidden"}}><div style={{width:`${tf.score*100}%`,height:"100%",borderRadius:2.5,background:`linear-gradient(90deg,${T.accent.primary}55,${T.accent.primary})`}}/></div>
        <span style={{fontFamily:T.font.mono,fontSize:12,color:T.text.secondary}}>{tf.score.toFixed(2)}</span>
      </div>
      <span style={{fontFamily:T.font.body,fontSize:12,color:T.text.muted,textAlign:"right"}}>{tf.targets}</span>
    </div>))}
    <div style={{padding:"8px 14px",borderTop:`1px solid ${T.bg.border}`,background:T.bg.secondary}}>
      {!adding?<button onClick={()=>setAdding(true)} tabIndex={0} style={{fontFamily:T.font.body,fontSize:12,color:T.accent.slate,background:"none",border:"none",cursor:"pointer",display:"flex",alignItems:"center",gap:4}}><span style={{fontSize:14,fontWeight:300}}>+</span> Add TF manually…</button>
      :<div style={{display:"flex",gap:8,alignItems:"center"}}>
        <input ref={ir} value={newTF} onChange={e=>setNewTF(e.target.value.toUpperCase())} placeholder="e.g. ISX" onKeyDown={e=>{if(e.key==="Enter"&&newTF.trim()){onAdd(newTF.trim());setNewTF("");setAdding(false)}if(e.key==="Escape"){setAdding(false);setNewTF("")}}}
          style={{flex:1,fontFamily:T.font.mono,fontSize:12,padding:"5px 10px",border:`1px solid ${T.bg.border}`,borderRadius:T.radius.sm,background:T.bg.card,color:T.text.primary,outline:"none"}}/>
        <button onClick={()=>{if(newTF.trim()){onAdd(newTF.trim());setNewTF("");setAdding(false)}}} style={{fontFamily:T.font.body,fontSize:11,color:T.text.inverse,background:T.accent.primary,border:"none",borderRadius:T.radius.sm,padding:"5px 12px",cursor:"pointer"}}>Add</button>
        <button onClick={()=>{setAdding(false);setNewTF("")}} style={{fontFamily:T.font.body,fontSize:11,color:T.text.muted,background:"none",border:`1px solid ${T.bg.border}`,borderRadius:T.radius.sm,padding:"5px 10px",cursor:"pointer"}}>Cancel</button>
      </div>}
    </div>
  </div>);
}

// ─── Dataset Table ──────────────────────────────────────────────
function DSTable({datasets,selected,onSelect,onDetail,detailId}){
  const[sortKey,setSortKey]=useState(null);const[sortDir,setSortDir]=useState(1);
  const sorted=useMemo(()=>{if(!sortKey)return datasets;return[...datasets].sort((a,b)=>{const va=a[sortKey],vb=b[sortKey];return(typeof va==="number"?va-vb:String(va).localeCompare(String(vb)))*sortDir})},[datasets,sortKey,sortDir]);
  const hdr=(l,k)=>(<button onClick={()=>{sortKey===k?setSortDir(d=>d*-1):(setSortKey(k),setSortDir(1))}} style={{fontFamily:T.font.body,fontSize:10,color:T.text.muted,textTransform:"uppercase",letterSpacing:.8,fontWeight:600,background:"none",border:"none",cursor:"pointer",display:"flex",alignItems:"center",gap:3,padding:0}}>{l}{sortKey===k&&<span style={{fontSize:8}}>{sortDir===1?"▲":"▼"}</span>}</button>);
  return(<div style={{borderRadius:T.radius.sm,border:`1px solid ${T.bg.border}`,overflow:"hidden"}}>
    <div style={{display:"grid",gridTemplateColumns:"24px 100px 1fr 74px 90px 44px",gap:8,padding:"8px 14px",background:T.bg.secondary,borderBottom:`1px solid ${T.bg.border}`}}>
      <span/>{hdr("Accession","id")}{hdr("Title","title")}{hdr("Cells","cells")}{hdr("Tissue","tissue")}{hdr("Year","year")}
    </div>
    {sorted.map((d,i)=>(<div key={d.id} onClick={()=>onDetail(d.id)} tabIndex={0}
      style={{display:"grid",gridTemplateColumns:"24px 100px 1fr 74px 90px 44px",gap:8,padding:"11px 14px",borderBottom:i<sorted.length-1?`1px solid ${T.bg.borderLight}`:"none",cursor:"pointer",transition:"background .12s",background:detailId===d.id?T.accent.slate+"08":T.bg.card}}
      onMouseEnter={e=>e.currentTarget.style.background=T.bg.hover} onMouseLeave={e=>{e.currentTarget.style.background=detailId===d.id?T.accent.slate+"08":T.bg.card}}>
      <div onClick={e=>{e.stopPropagation();onSelect(d.id)}} style={{display:"flex",alignItems:"center"}}>
        <div style={{width:15,height:15,borderRadius:"50%",border:`1.5px solid ${selected===d.id?T.accent.primary:T.bg.border}`,display:"flex",alignItems:"center",justifyContent:"center"}}>
          {selected===d.id&&<div style={{width:7,height:7,borderRadius:"50%",background:T.accent.primary}}/>}
        </div>
      </div>
      <span style={{fontFamily:T.font.mono,fontSize:12,color:T.accent.slate}}>{d.id}</span>
      <span style={{fontFamily:T.font.body,fontSize:13,color:T.text.primary}}>{d.title}</span>
      <span style={{fontFamily:T.font.mono,fontSize:12,color:T.text.secondary}}>{d.cells.toLocaleString()}</span>
      <span style={{fontFamily:T.font.body,fontSize:12,color:T.text.secondary}}>{d.tissue}</span>
      <span style={{fontFamily:T.font.mono,fontSize:12,color:T.text.muted}}>{d.year}</span>
    </div>))}
  </div>);
}

// ─── UMAP ───────────────────────────────────────────────────────
function UMAPViz({cellTypes,setCellTypes,onClusterClick,selectedCluster,hiddenClusters,toggleHidden}){
  const[pts]=useState(()=>genUMAP());const[vis,setVis]=useState(false);
  const[zoom,setZoom]=useState(1);const[pan,setPan]=useState({x:0,y:0});
  const[dragging,setDragging]=useState(false);const[dragStart,setDragStart]=useState(null);
  const[editing,setEditing]=useState(null);const[editVal,setEditVal]=useState("");
  const svgRef=useRef(null);const containerRef=useRef(null);
  useEffect(()=>{setTimeout(()=>setVis(true),150)},[]);

  // Use non-passive wheel listener to allow preventDefault without React warning
  useEffect(()=>{
    const el=containerRef.current;if(!el)return;
    const onWheel=e=>{e.preventDefault();setZoom(z=>Math.max(.5,Math.min(3,z+(e.deltaY>0?-.1:.1))))};
    el.addEventListener("wheel",onWheel,{passive:false});
    return()=>el.removeEventListener("wheel",onWheel);
  },[]);

  const onDown=e=>{setDragging(true);setDragStart({x:e.clientX-pan.x,y:e.clientY-pan.y})};
  const onMove=e=>{if(dragging&&dragStart)setPan({x:e.clientX-dragStart.x,y:e.clientY-dragStart.y})};
  const onUp=()=>{setDragging(false);setDragStart(null)};
  const resetView=()=>{setZoom(1);setPan({x:0,y:0})};
  const exportSVG=()=>{if(!svgRef.current)return;const blob=new Blob([svgRef.current.outerHTML],{type:"image/svg+xml"});const u=URL.createObjectURL(blob);const a=document.createElement("a");a.href=u;a.download="umap_export.svg";a.click();URL.revokeObjectURL(u)};
  const startRename=(i,e)=>{e.stopPropagation();setEditing(i);setEditVal(cellTypes[i].name)};
  const commitRename=()=>{if(editing!==null&&editVal.trim())setCellTypes(p=>p.map((c,i)=>i===editing?{...c,name:editVal.trim()}:c));setEditing(null)};

  return(<div style={{display:"flex",gap:20,alignItems:"flex-start"}}>
    <div ref={containerRef} style={{border:`1px solid ${T.bg.border}`,borderRadius:T.radius.sm,padding:8,flex:"1 1 auto",background:T.bg.card,position:"relative",overflow:"hidden"}}>
      <svg ref={svgRef} viewBox="0 0 460 380" style={{width:"100%",height:"auto",cursor:dragging?"grabbing":"grab",display:"block"}}
        onMouseDown={onDown} onMouseMove={onMove} onMouseUp={onUp} onMouseLeave={onUp}>
        <rect width="460" height="380" fill="#FDFCFA" rx="3"/>
        <g transform={`translate(${pan.x/2},${pan.y/2}) scale(${zoom})`} style={{transformOrigin:"230px 190px"}}>
          {[92,185,278].map(y=><line key={y} x1="30" y1={y} x2="430" y2={y} stroke={T.bg.border} strokeWidth=".5"/>)}
          {[130,230,330].map(x=><line key={x} x1={x} y1="15" x2={x} y2="350" stroke={T.bg.border} strokeWidth=".5"/>)}
          {vis&&pts.map((p,i)=>{if(hiddenClusters.has(p.c))return null;const cx=230,cy=190;
            return(<circle key={i} cx={p.x} cy={p.y} r={selectedCluster===p.c?3.5:2.5} fill={T.umap[p.c]} opacity={selectedCluster!==null&&selectedCluster!==p.c?.15:.8}
              style={{"--dx":`${cx-p.x}px`,"--dy":`${cy-p.y}px`,animation:`dotScatter .8s cubic-bezier(.16,1,.3,1) ${i*1.5}ms both`,cursor:"pointer",transition:"opacity .25s"}}
              onClick={()=>onClusterClick(p.c)}/>)})}
        </g>
        <text x="230" y="374" textAnchor="middle" style={{fontFamily:T.font.body,fontSize:11,fill:T.text.muted}}>UMAP-1</text>
        <text x="10" y="190" textAnchor="middle" style={{fontFamily:T.font.body,fontSize:11,fill:T.text.muted}} transform="rotate(-90 10 190)">UMAP-2</text>
      </svg>
      <div style={{position:"absolute",top:12,right:12,display:"flex",gap:4}}>
        <button onClick={resetView} title="Reset view" style={{width:26,height:26,borderRadius:T.radius.sm,background:T.bg.card,border:`1px solid ${T.bg.border}`,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,color:T.text.muted}}>⟲</button>
        <button onClick={exportSVG} title="Export SVG" style={{width:26,height:26,borderRadius:T.radius.sm,background:T.bg.card,border:`1px solid ${T.bg.border}`,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,color:T.text.muted}}>SVG</button>
      </div>
      <div style={{position:"absolute",bottom:12,left:12,fontFamily:T.font.mono,fontSize:10,color:T.text.muted,background:T.bg.card+"DD",padding:"2px 6px",borderRadius:3}}>{Math.round(zoom*100)}%</div>
    </div>
    <div style={{minWidth:160,display:"flex",flexDirection:"column",gap:2,paddingTop:4}}>
      <span style={{fontFamily:T.font.body,fontSize:10,color:T.text.muted,textTransform:"uppercase",letterSpacing:.8,fontWeight:600,marginBottom:6}}>Cell Types</span>
      {cellTypes.map((ct,i)=>(<div key={i} style={{display:"flex",alignItems:"center",gap:8,padding:"4px 8px",borderRadius:3,cursor:"pointer",background:selectedCluster===i?T.umap[i]+"12":"transparent",opacity:hiddenClusters.has(i)?.35:1}}>
        <div onClick={e=>{e.stopPropagation();toggleHidden(i)}} title="Click to show/hide" style={{width:10,height:10,borderRadius:2,background:hiddenClusters.has(i)?T.bg.border:T.umap[i],flexShrink:0,cursor:"pointer",border:`1px solid ${T.umap[i]}`}}/>
        {editing===i?<input autoFocus value={editVal} onChange={e=>setEditVal(e.target.value)} onBlur={commitRename} onKeyDown={e=>{if(e.key==="Enter")commitRename();if(e.key==="Escape")setEditing(null)}}
          style={{fontFamily:T.font.body,fontSize:12,color:T.text.primary,border:`1px solid ${T.accent.primary}`,borderRadius:3,padding:"1px 4px",width:110,outline:"none",background:T.bg.card}}/>
        :<span onClick={()=>onClusterClick(i)} onDoubleClick={e=>startRename(i,e)} title="Double-click to rename"
          style={{fontFamily:T.font.body,fontSize:12,color:selectedCluster===i?T.text.primary:T.text.secondary,whiteSpace:"nowrap",cursor:"pointer"}}>{ct.name}</span>}
        <span style={{fontFamily:T.font.mono,fontSize:10,color:T.text.muted,marginLeft:"auto"}}>{ct.pct}%</span>
      </div>))}
      <div style={{marginTop:6,padding:"5px 8px",background:T.bg.secondary,borderRadius:3}}>
        <span style={{fontFamily:T.font.mono,fontSize:10,color:T.text.muted}}>{cellTypes.reduce((a,b)=>a+b.count,0).toLocaleString()} cells · {cellTypes.length} clusters</span>
      </div>
      <p style={{fontFamily:T.font.body,fontSize:11,color:T.accent.ochre,marginTop:4,lineHeight:1.4}}>⚠ Double-click name to rename</p>
    </div>
  </div>);
}

// ─── SLURM Card (with explicit Continue button after completion) ─
function SLURMCard({onComplete,tfNames}){
  const[pct,setPct]=useState(0);const[currentTF,setCurrentTF]=useState(0);const[jobDone,setJobDone]=useState(false);
  const submitted=useRef(new Date().toLocaleString());
  useEffect(()=>{const iv=setInterval(()=>{setPct(p=>{const n=p+Math.random()*3+1;setCurrentTF(Math.min(Math.floor(n/(100/tfNames.length)),tfNames.length-1));if(n>=100){clearInterval(iv);setJobDone(true);return 100}return n})},320);return()=>clearInterval(iv)},[]);
  return(<div style={{background:T.bg.card,border:`1px solid ${jobDone?T.status.success+"30":T.bg.border}`,borderLeft:`3px solid ${jobDone?T.status.success:T.status.running}`,borderRadius:T.radius.md,padding:"20px 24px",boxShadow:T.shadow.sm,animation:"fadeUp .4s ease both"}}>
    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:14}}>
      <span style={{fontFamily:T.font.body,fontSize:11,fontWeight:600,color:jobDone?T.status.success:T.status.running,textTransform:"uppercase",letterSpacing:.6}}>{jobDone?"✓ Job Complete":"SLURM Job Running"}</span>
      <span style={{fontFamily:T.font.mono,fontSize:11,color:T.text.muted,marginLeft:"auto"}}>Job #4829173</span>
    </div>
    <div style={{height:5,borderRadius:3,background:T.bg.border,overflow:"hidden",marginBottom:14}}>
      <div style={{height:"100%",borderRadius:3,width:`${Math.min(pct,100)}%`,background:jobDone?T.status.success:`linear-gradient(90deg,${T.status.running}88,${T.status.running})`,transition:"width .3s",backgroundSize:jobDone?"100%":"200% 100%",animation:jobDone?"none":"shimmer 2s linear infinite"}}/>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"6px 16px",marginBottom:14,fontSize:12}}>
      {[["Submitted",submitted.current],["ETA",jobDone?"—":"~12 hrs"],["Resource","1× A100 80GB · 256 GB RAM"],["Processing",jobDone?"All TFs complete":`TF ${currentTF+1}/${tfNames.length} (${tfNames[currentTF]})`]].map(([k,v])=>(
        <div key={k} style={{display:"flex",justifyContent:"space-between"}}>
          <span style={{fontFamily:T.font.body,color:T.text.muted}}>{k}</span>
          <span style={{fontFamily:T.font.mono,color:T.text.primary,fontVariantNumeric:"tabular-nums"}}>{v}</span>
        </div>))}
    </div>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
      {jobDone
        ?<button onClick={onComplete} tabIndex={0} style={{fontFamily:T.font.body,fontSize:13,fontWeight:600,color:T.text.inverse,background:T.status.success,border:"none",borderRadius:T.radius.sm,padding:"8px 24px",cursor:"pointer",width:"100%"}}>Continue to Analysis →</button>
        :<><button style={{fontFamily:T.font.body,fontSize:11,color:T.text.secondary,background:T.bg.secondary,border:`1px solid ${T.bg.border}`,borderRadius:T.radius.sm,padding:"5px 12px",cursor:"pointer"}}>Refresh</button>
          <span style={{fontFamily:T.font.mono,fontSize:14,color:T.text.primary,fontVariantNumeric:"tabular-nums",fontWeight:600}}>{Math.min(Math.round(pct),100)}%</span>
          <button style={{fontFamily:T.font.body,fontSize:11,color:T.status.error,background:T.bg.card,border:`1px solid ${T.status.error}30`,borderRadius:T.radius.sm,padding:"5px 12px",cursor:"pointer"}}>Cancel</button>
        </>}
    </div>
  </div>);
}

// ─── Results Table ──────────────────────────────────────────────
function ResultsTable({results,onSelect,selectedTF}){
  const mx=Math.max(...results.map(r=>r.nes));
  return(<div style={{borderRadius:T.radius.sm,border:`1px solid ${T.bg.border}`,overflow:"hidden"}}>
    <div style={{display:"grid",gridTemplateColumns:"52px 1fr 68px 60px 1fr",gap:8,padding:"8px 14px",background:T.bg.secondary,borderBottom:`1px solid ${T.bg.border}`}}>
      {["TF","Top Pathway","NES","FDR","Leading Edge"].map(h=><span key={h} style={{fontFamily:T.font.body,fontSize:10,color:T.text.muted,textTransform:"uppercase",letterSpacing:.8,fontWeight:600}}>{h}</span>)}
    </div>
    {results.map((r,i)=>{const h=r.nes/mx;return(
      <div key={r.tf} onClick={()=>onSelect(r.tf)} tabIndex={0}
        style={{display:"grid",gridTemplateColumns:"52px 1fr 68px 60px 1fr",gap:8,padding:"12px 14px",borderBottom:i<results.length-1?`1px solid ${T.bg.borderLight}`:"none",cursor:"pointer",transition:"background .12s",background:selectedTF===r.tf?T.accent.primary+"06":T.bg.card}}
        onMouseEnter={e=>e.currentTarget.style.background=T.bg.hover} onMouseLeave={e=>{e.currentTarget.style.background=selectedTF===r.tf?T.accent.primary+"06":T.bg.card}}>
        <span style={{fontFamily:T.font.mono,fontSize:13,color:T.text.primary,fontWeight:500,fontStyle:"italic"}}>{r.tf}</span>
        <span style={{fontFamily:T.font.body,fontSize:13,color:T.text.secondary}}>{r.pathway}</span>
        <div style={{display:"flex",alignItems:"center",gap:5}}>
          <div style={{width:4,height:14,borderRadius:2,background:`hsl(${h*35+10},55%,48%)`}}/>
          <span style={{fontFamily:T.font.mono,fontSize:13,fontWeight:600,color:T.text.primary}}>{r.nes.toFixed(2)}</span>
        </div>
        <span style={{fontFamily:T.font.mono,fontSize:12,color:r.fdr<.05?T.status.success:T.text.muted,fontWeight:r.fdr<.05?600:400}}>{r.fdr<.001?"<0.001":r.fdr.toFixed(3)}</span>
        <div style={{display:"flex",gap:4,flexWrap:"wrap"}}>{r.targets.map(t=><span key={t} style={{fontFamily:T.font.mono,fontSize:11,fontStyle:"italic",color:T.accent.slate,background:T.accent.slate+"0C",padding:"1px 7px",borderRadius:3}}>{t}</span>)}</div>
      </div>);})}
    <div style={{padding:"10px 14px",background:T.bg.secondary,borderTop:`1px solid ${T.bg.border}`,display:"flex",gap:16}}>
      {["View full GSEA plots","Download report as PDF","Re-run with different TFs"].map(l=>(<button key={l} style={{fontFamily:T.font.body,fontSize:11,color:T.accent.slate,background:"none",border:"none",cursor:"pointer",display:"flex",alignItems:"center",gap:3}}><span style={{fontSize:10}}>▸</span>{l}</button>))}
    </div>
  </div>);
}

// ─── Context Panel ──────────────────────────────────────────────
function CtxPanel({type,data,show,cellTypes,onClose}){
  if(!show)return null;
  return(<div style={{width:320,minHeight:"100%",background:T.bg.card,borderLeft:`1px solid ${T.bg.border}`,padding:22,overflowY:"auto",animation:"fadeUp .2s ease both",flexShrink:0}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
      <span style={{fontFamily:T.font.body,fontSize:10,color:T.text.muted,textTransform:"uppercase",letterSpacing:1,fontWeight:600}}>{type||"Inspector"}</span>
      <button onClick={onClose} aria-label="Close panel" style={{cursor:"pointer",padding:4,borderRadius:3,background:"none",border:"none"}}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={T.text.muted} strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
    </div>
    {!type&&<div style={{textAlign:"center",paddingTop:60}}>
      <p style={{fontFamily:T.font.body,fontSize:13,color:T.text.muted}}>Select an item to inspect</p>
    </div>}
    {type==="TF"&&(()=>{const tf=INIT_TFS.find(t=>t.name===data);if(!tf)return<p style={{fontFamily:T.font.body,fontSize:13,color:T.text.muted}}>Manually added TF — no metadata.</p>;return(<>
      <h3 style={{fontFamily:T.font.display,fontSize:20,color:T.text.primary,fontWeight:400}}><em>{tf.name}</em></h3>
      <div style={{display:"flex",gap:6,margin:"8px 0 16px"}}><span style={{fontFamily:T.font.mono,fontSize:10,color:T.accent.primary,background:T.accent.primary+"0C",padding:"2px 8px",borderRadius:3}}>Score {tf.score}</span><span style={{fontFamily:T.font.mono,fontSize:10,color:T.accent.slate,background:T.accent.slate+"0C",padding:"2px 8px",borderRadius:3}}>{tf.targets} targets</span></div>
      <p style={{fontFamily:T.font.body,fontSize:13,color:T.text.secondary,lineHeight:1.6,marginBottom:18}}>{tf.desc}</p>
      <div style={{borderTop:`1px solid ${T.bg.borderLight}`,paddingTop:14}}><span style={{fontFamily:T.font.body,fontSize:10,color:T.text.muted,textTransform:"uppercase",letterSpacing:.8,fontWeight:600,display:"block",marginBottom:8}}>Top Targets</span>
        <div style={{display:"flex",flexWrap:"wrap",gap:4}}>{tf.top.map(g=><span key={g} style={{fontFamily:T.font.mono,fontSize:11,fontStyle:"italic",color:T.text.primary,background:T.bg.secondary,padding:"3px 8px",borderRadius:3}}>{g}</span>)}</div></div>
    </>)})()}
    {type==="Dataset"&&(()=>{const ds=DATASETS.find(d=>d.id===data);if(!ds)return null;return(<>
      <h3 style={{fontFamily:T.font.display,fontSize:18,color:T.text.primary,fontWeight:400}}>{ds.title}</h3>
      <span style={{fontFamily:T.font.mono,fontSize:12,color:T.accent.slate,display:"block",marginTop:4,marginBottom:18}}>{ds.id}</span>
      {[["Organism",ds.organism],["Tissue",ds.tissue],["Cells",ds.cells.toLocaleString()],["Year",ds.year],["Format",ds.format]].map(([k,v])=>(<div key={k} style={{display:"flex",justifyContent:"space-between",padding:"8px 0",borderBottom:`1px solid ${T.bg.borderLight}`}}><span style={{fontFamily:T.font.body,fontSize:12,color:T.text.muted}}>{k}</span><span style={{fontFamily:T.font.mono,fontSize:12,color:T.text.primary}}>{v}</span></div>))}
    </>)})()}
    {type==="Cluster"&&data!==null&&(()=>{const ct=cellTypes[data];if(!ct)return null;const mk=MARKERS[data]||[];return(<>
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:4}}><div style={{width:12,height:12,borderRadius:3,background:T.umap[data]}}/><h3 style={{fontFamily:T.font.display,fontSize:18,color:T.text.primary,fontWeight:400}}>{ct.name}</h3></div>
      <div style={{marginTop:8,marginBottom:18}}><span style={{fontFamily:T.font.mono,fontSize:13,color:T.text.primary}}>{ct.count.toLocaleString()} cells</span><span style={{fontFamily:T.font.body,fontSize:12,color:T.text.muted,marginLeft:8}}>({ct.pct}%)</span></div>
      <div style={{borderTop:`1px solid ${T.bg.borderLight}`,paddingTop:14}}><span style={{fontFamily:T.font.body,fontSize:10,color:T.text.muted,textTransform:"uppercase",letterSpacing:.8,fontWeight:600,display:"block",marginBottom:8}}>Marker Genes</span>
        <div style={{display:"flex",flexWrap:"wrap",gap:4}}>{mk.map(g=><span key={g} style={{fontFamily:T.font.mono,fontSize:11,fontStyle:"italic",color:T.text.primary,background:T.bg.secondary,padding:"3px 8px",borderRadius:3}}>{g}</span>)}</div></div>
    </>)})()}
    {type==="GSEA"&&(()=>{const r=GSEA.find(g=>g.tf===data);if(!r)return null;return(<>
      <h3 style={{fontFamily:T.font.display,fontSize:18,color:T.text.primary,fontWeight:400}}><em>{r.tf}</em> Perturbation</h3>
      <span style={{fontFamily:T.font.body,fontSize:13,color:T.text.secondary,display:"block",marginTop:4,marginBottom:18}}>{r.pathway}</span>
      <div style={{border:`1px solid ${T.bg.border}`,borderRadius:T.radius.sm,padding:14,marginBottom:18,background:"#FDFCFA"}}>
        <span style={{fontFamily:T.font.body,fontSize:10,color:T.text.muted,textTransform:"uppercase",letterSpacing:.8,display:"block",marginBottom:10,fontWeight:600}}>Enrichment Score</span>
        <svg viewBox="0 0 220 85" style={{width:"100%"}}><line x1="0" y1="42" x2="220" y2="42" stroke={T.bg.border} strokeWidth=".5" strokeDasharray="2,2"/><path d={`M0,42 C${18+r.nes*13},${42-r.nes*15} ${72},${42-r.nes*17} ${110},${42-r.nes*13} S${185},46 220,42`} fill="none" stroke={T.accent.primary} strokeWidth="1.5"/><circle cx={110} cy={42-r.nes*13} r="3" fill={T.accent.primary}/><text x={117} y={42-r.nes*13-5} style={{fontFamily:T.font.mono,fontSize:8,fill:T.accent.primary}}>NES {r.nes}</text></svg>
      </div>
      {[["NES",r.nes.toFixed(2)],["FDR",r.fdr<.001?"<0.001":r.fdr.toFixed(3)],["Gene Set","MSigDB Hallmark 2020"]].map(([k,v])=>(<div key={k} style={{display:"flex",justifyContent:"space-between",padding:"8px 0",borderBottom:`1px solid ${T.bg.borderLight}`}}><span style={{fontFamily:T.font.body,fontSize:12,color:T.text.muted}}>{k}</span><span style={{fontFamily:T.font.mono,fontSize:12,color:T.text.primary,fontWeight:500}}>{v}</span></div>))}
      <div style={{marginTop:16}}><span style={{fontFamily:T.font.body,fontSize:10,color:T.text.muted,textTransform:"uppercase",letterSpacing:.8,fontWeight:600,display:"block",marginBottom:8}}>Leading Edge</span>
        <div style={{display:"flex",flexWrap:"wrap",gap:4}}>{r.targets.map(g=><span key={g} style={{fontFamily:T.font.mono,fontSize:11,fontStyle:"italic",color:T.accent.primary,background:T.accent.primary+"0C",padding:"3px 8px",borderRadius:3}}>{g}</span>)}</div></div>
    </>)})()}
  </div>);
}

// ═══════════════════════════════════════════════════════════════
export default function App(){
  const[step,setStep]=useState(1);const[done,setDone]=useState([]);const[staleFrom,setStaleFrom]=useState(null);
  const[tfs,setTfs]=useState(INIT_TFS);const[selDS,setSelDS]=useState(null);const[selCluster,setSelCluster]=useState(null);
  const[hiddenClusters,setHiddenClusters]=useState(new Set());const[cellTypes,setCellTypes]=useState(INIT_CT);
  const[ctxType,setCtxType]=useState(null);const[ctxData,setCtxData]=useState(null);const[ctxShow,setCtxShow]=useState(true);
  const[detDS,setDetDS]=useState(null);const[selTF,setSelTF]=useState(null);
  const[input,setInput]=useState("");const[chatMsgs,setChatMsgs]=useState([]);
  const[showInf,setShowInf]=useState(false);const[infDone,setInfDone]=useState(false);
  const[inputFocused,setInputFocused]=useState(false);
  const sr=useRef(null);const inputRef=useRef(null);const cardRefs=useRef({});

  const scroll=useCallback(()=>{setTimeout(()=>sr.current?.scrollTo({top:sr.current.scrollHeight,behavior:"smooth"}),120)},[]);
  const complete=s=>{setDone(p=>[...new Set([...p,s])]);setStep(s+1);setStaleFrom(null);scroll()};
  const goBack=from=>{setStep(from);setStaleFrom(from+1)};

  // Send user chat message
  const sendMsg=()=>{const txt=input.trim();if(!txt)return;setChatMsgs(p=>[...p,{from:"user",text:txt},{from:"agent",text:`Received: "${txt}". In a production system this would be processed by the orchestrator agent. For now, use the pipeline checkpoints above to proceed.`}]);setInput("");scroll()};

  // New session reset
  const newSession=()=>{setStep(1);setDone([]);setStaleFrom(null);setTfs(INIT_TFS);setSelDS(null);setSelCluster(null);setHiddenClusters(new Set());setCellTypes(INIT_CT);setCtxType(null);setCtxData(null);setDetDS(null);setSelTF(null);setShowInf(false);setInfDone(false);setChatMsgs([]);setInput("")};

  // Keyboard shortcuts
  useEffect(()=>{const h=e=>{
    if(e.key==="Escape"&&!e.target.closest("input")){setCtxShow(false);e.preventDefault()}
    if(e.ctrlKey&&e.key==="."){setCtxShow(p=>!p);e.preventDefault()}
    if(e.ctrlKey&&e.key==="k"){e.preventDefault();inputRef.current?.focus()}
  };window.addEventListener("keydown",h);return()=>window.removeEventListener("keydown",h)},[]);

  const scrollToStep=s=>{const el=cardRefs.current[s];if(el)el.scrollIntoView({behavior:"smooth",block:"center"})};
  const isStale=s=>staleFrom!==null&&s>=staleFrom;
  const selTFNames=tfs.filter(t=>t.selected).map(t=>t.name);
  const openCtx=(type,data)=>{setCtxType(type);setCtxData(data);setCtxShow(true)};
  const closeCtx=()=>{setCtxShow(false)};

  return(
    <div style={{width:"100%",height:"100vh",background:T.bg.primary,display:"flex",flexDirection:"column",fontFamily:T.font.body,color:T.text.primary,overflow:"hidden"}}>
      <style>{CSS}</style>

      <header style={{height:52,background:T.bg.card,borderBottom:`1px solid ${T.bg.border}`,display:"flex",alignItems:"center",padding:"0 24px",gap:16,flexShrink:0,boxShadow:"0 1px 2px rgba(0,0,0,.03)"}}>
        <h1 style={{fontFamily:T.font.display,fontSize:17,color:T.text.primary,fontWeight:400}}>AGI-Guided Differentiation</h1>
        <span style={{color:T.bg.border}}>|</span>
        <span style={{fontFamily:T.font.body,fontSize:13,color:T.text.secondary}}>iPSCs → Intestinal Enterocytes</span>
        <div style={{flex:1}}/>
        <span style={{fontFamily:T.font.mono,fontSize:11,color:T.text.muted,background:T.bg.secondary,padding:"3px 10px",borderRadius:3}}>Step {step}/6</span>
        <button onClick={()=>setCtxShow(p=>!p)} title="Toggle inspector (Ctrl+.)" style={{width:30,height:30,borderRadius:"50%",background:ctxShow?T.accent.primary+"0C":T.bg.secondary,border:`1px solid ${ctxShow?T.accent.primary+"30":T.bg.border}`,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"}}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={ctxShow?T.accent.primary:T.text.muted} strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="15" y1="3" x2="15" y2="21"/></svg>
        </button>
      </header>

      <div style={{flex:1,display:"flex",overflow:"hidden"}}>
        <PipelineRail activeStep={step} completedSteps={done} onStepClick={s=>{setStep(s);scrollToStep(s)}} staleFrom={staleFrom} onNewSession={newSession}/>

        <div ref={sr} style={{flex:1,overflowY:"auto",padding:"28px 36px",display:"flex",flexDirection:"column",gap:18}}>

          <UserMsg text="I want to differentiate human iPSCs into intestinal enterocytes. I'm interested in CDX2 and maybe a few other TFs."/>
          <AgentBlock agent="Orchestrator" color={T.accent.primary} text="Query parsed. Target: intestinal enterocytes from human iPSCs. Primary TF: CDX2. Initiating literature mining and dataset discovery." delay={80}/>

          <div ref={el=>cardRefs.current[1]=el}>
          {step<=1&&!done.includes(1)?
            <HITLCard stepNum={1} title="Confirm Query Parameters" desc="Verify parsed parameters before pipeline execution."
              onApprove={()=>complete(1)} summary="iPSC → enterocytes, TF: CDX2">
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10}}>
                {[["Source","Human iPSCs"],["Target","Intestinal enterocytes"],["Organ","Small intestine"]].map(([k,v])=>(
                  <div key={k} style={{background:T.bg.secondary,borderRadius:T.radius.sm,padding:"10px 14px",border:`1px solid ${T.bg.borderLight}`}}>
                    <span style={{fontFamily:T.font.body,fontSize:10,color:T.text.muted,textTransform:"uppercase",letterSpacing:.8,display:"block",marginBottom:4,fontWeight:600}}>{k}</span>
                    <span style={{fontFamily:T.font.body,fontSize:14,color:T.text.primary}}>{v}</span></div>))}
              </div>
            </HITLCard>
          :done.includes(1)?<HITLCard stepNum={1} title="Confirm Query Parameters" resolved summary="iPSC → enterocytes, TF: CDX2" stale={isStale(1)}/>:null}
          </div>

          {done.includes(1)&&<><AgentBlock agent="Literature Mining" color="#D95F02" text='PubMed (2019–2025): 47 papers, 5 TF candidates ranked by evidence.' delay={150} log={`PubMed API: "intestinal enterocyte differentiation TF"\n47 results, NER extraction, 3.2s`}/>
            <div ref={el=>cardRefs.current[2]=el}>{step<=2&&!done.includes(2)?
              <HITLCard stepNum={2} title="Review TF Candidates" desc="Toggle selection, click for details, use '+ Add TF' to add."
                onApprove={()=>complete(2)} onGoBack={()=>goBack(1)} summary={`${selTFNames.length} TFs: ${selTFNames.join(", ")}`}>
                <TFList tfs={tfs} onToggle={n=>setTfs(p=>p.map(t=>t.name===n?{...t,selected:!t.selected}:t))} onSelect={n=>{setSelTF(n);openCtx("TF",n)}} selectedTF={selTF}
                  onAdd={name=>{if(!tfs.find(t=>t.name===name))setTfs(p=>[...p,{name,score:0,targets:0,selected:true,desc:"Manually added.",top:[]}])}}/>
              </HITLCard>
            :done.includes(2)?<HITLCard stepNum={2} title="Review TF Candidates" resolved summary={`${selTFNames.length} TFs: ${selTFNames.join(", ")}`} stale={isStale(2)}/>:null}</div>
          </>}

          {done.includes(2)&&<><AgentBlock agent="Dataset Discovery" color="#7570B3" text="3 datasets found on GEO/ArrayExpress. Sort columns, click to inspect." delay={150}/>
            <div ref={el=>cardRefs.current[3]=el}>{step<=3&&!done.includes(3)?
              <HITLCard stepNum={3} title="Select Reference Dataset" desc="Choose dataset for perturbation analysis."
                onApprove={()=>{if(selDS)complete(3)}} summary={`Dataset: ${selDS}`}>
                <DSTable datasets={DATASETS} selected={selDS} onSelect={setSelDS} onDetail={id=>{setDetDS(id);openCtx("Dataset",id)}} detailId={detDS}/>
                {!selDS&&<p style={{fontFamily:T.font.body,fontSize:12,color:T.accent.ochre,marginTop:8}}>Select a dataset to continue.</p>}
              </HITLCard>
            :done.includes(3)?<HITLCard stepNum={3} title="Select Reference Dataset" resolved summary={`Dataset: ${selDS}`} stale={isStale(3)}/>:null}</div>
          </>}

          {done.includes(3)&&<><AgentBlock agent="Acquisition" color="#E7298A" text={`Downloaded ${selDS} (1.2 GB).`} delay={80}/>
            <AgentBlock agent="Preprocessing" color="#66A61E" text="47,382 cells retained. Leiden → 7 clusters. CellTypist annotations." delay={200} log={`scanpy QC → normalize → Leiden r=1.0 → CellTypist v1.6\n4m 12s`}/>
            <div ref={el=>cardRefs.current[4]=el}>{step<=4&&!done.includes(4)?
              <HITLCard stepNum={4} title="Verify Cell Type Annotations" desc="Click cluster to inspect. Double-click to rename. Toggle visibility."
                onApprove={()=>complete(4)} summary={`${cellTypes.length} clusters (47,382 cells)`}>
                <UMAPViz cellTypes={cellTypes} setCellTypes={setCellTypes} onClusterClick={i=>{setSelCluster(p=>p===i?null:i);openCtx("Cluster",i)}} selectedCluster={selCluster} hiddenClusters={hiddenClusters} toggleHidden={i=>setHiddenClusters(p=>{const n=new Set(p);n.has(i)?n.delete(i):n.add(i);return n})}/>
              </HITLCard>
            :done.includes(4)?<HITLCard stepNum={4} title="Verify Cell Type Annotations" resolved summary={`${cellTypes.length} clusters`} stale={isStale(4)}/>:null}</div>
          </>}

          {done.includes(4)&&!showInf&&<><AgentBlock agent="Perturbation" color={T.accent.ochre} text={`Template: ${selTFNames.length} TFs × 10k cells. Ready.`} delay={150}/>
            <div ref={el=>cardRefs.current[5]=el}>{step<=5&&!done.includes(5)&&
              <HITLCard stepNum={5} title="Submit GPU Inference" desc={`STATE model for ${selTFNames.length} TFs (~8–12 hrs on A100).`}
                onApprove={()=>setShowInf(true)} summary="Job completed">
                <div style={{background:T.bg.secondary,borderRadius:T.radius.sm,padding:"10px 14px",border:`1px solid ${T.bg.borderLight}`}}>
                  <code style={{fontFamily:T.font.mono,fontSize:12,color:T.text.secondary}}>{`sbatch run_inference_${selDS}.sh`}</code></div>
              </HITLCard>}</div>
          </>}

          {showInf&&!infDone&&<SLURMCard onComplete={()=>{setInfDone(true);complete(5);scroll()}} tfNames={selTFNames}/>}

          {done.includes(5)&&<><AgentBlock agent="Analysis" color={T.accent.primary} text="Log₂FC + GSEA prerank vs MSigDB Hallmark 2020." delay={150}/>
            <div ref={el=>cardRefs.current[6]=el}>
            <HITLCard stepNum={6} title="Perturbation Results" desc="Click row for details. Action links below."
              onApprove={()=>complete(6)} resolved={done.includes(6)} summary="CDX2 + HNF4A" stale={isStale(6)}>
              <ResultsTable results={GSEA} onSelect={tf=>{setSelTF(tf);openCtx("GSEA",tf)}} selectedTF={selTF}/>
              <div style={{marginTop:18,padding:"16px 20px",background:T.accent.primary+"06",borderLeft:`3px solid ${T.accent.primary}`,borderRadius:T.radius.sm}}>
                <span style={{fontFamily:T.font.body,fontSize:10,color:T.accent.primary,textTransform:"uppercase",letterSpacing:.8,fontWeight:600,display:"block",marginBottom:8}}>Recommended Protocol</span>
                <p style={{fontFamily:T.font.body,fontSize:14,color:T.text.primary,lineHeight:1.6}}><strong>Primary:</strong> <em style={{fontFamily:T.font.mono}}>CDX2</em> (NES 2.41)</p>
                <p style={{fontFamily:T.font.body,fontSize:14,color:T.text.primary,lineHeight:1.6,marginTop:4}}><strong>Maturation:</strong> <em style={{fontFamily:T.font.mono}}>HNF4A</em> day 8+ (NES 1.87)</p>
              </div>
            </HITLCard></div>
          </>}

          {done.includes(6)&&
            <div style={{background:T.bg.card,borderRadius:T.radius.md,padding:"24px 28px",border:`1px solid ${T.status.success}25`,boxShadow:T.shadow.md,animation:"fadeUp .5s ease both"}}>
              <h3 style={{fontFamily:T.font.display,fontSize:20,color:T.text.primary,fontWeight:400,marginBottom:6}}>Pipeline Complete</h3>
              <p style={{fontFamily:T.font.body,fontSize:14,color:T.text.secondary,lineHeight:1.6,marginBottom:18}}>All 6 checkpoints resolved.</p>
              <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                {["PDF Report","JSON Session","h5ad + CSVs","Protocol Card"].map(l=>(<button key={l} style={{fontFamily:T.font.body,fontSize:12,fontWeight:500,color:T.accent.primary,background:T.bg.card,border:`1px solid ${T.accent.primary}30`,borderRadius:T.radius.sm,padding:"8px 16px",cursor:"pointer"}}>{l}</button>))}
                <button onClick={newSession} style={{fontFamily:T.font.body,fontSize:12,fontWeight:600,color:T.text.inverse,background:T.accent.primary,border:"none",borderRadius:T.radius.sm,padding:"8px 20px",cursor:"pointer",marginLeft:8}}>+ New Session</button>
              </div>
            </div>}

          {/* Extra chat messages from input bar */}
          {chatMsgs.map((m,i)=>m.from==="user"?<UserMsg key={i} text={m.text}/>:<AgentBlock key={i} agent="Orchestrator" color={T.accent.primary} text={m.text}/>)}

          <div style={{height:48}}/>
        </div>

        <CtxPanel type={ctxType} data={ctxData} show={ctxShow} cellTypes={cellTypes} onClose={closeCtx}/>
      </div>

      {/* Input Bar — functional with Enter-to-send */}
      <div style={{height:56,background:T.bg.card,borderTop:`1px solid ${T.bg.border}`,display:"flex",alignItems:"center",padding:"0 24px",gap:10,flexShrink:0}}>
        <div style={{flex:1,display:"flex",alignItems:"center",background:T.bg.secondary,borderRadius:T.radius.sm,padding:"0 14px",height:38,border:`1px solid ${inputFocused?T.accent.primary+"60":T.bg.border}`,transition:"border-color .15s"}}>
          <input ref={inputRef} value={input} onChange={e=>setInput(e.target.value)}
            onFocus={()=>setInputFocused(true)} onBlur={()=>setInputFocused(false)}
            onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendMsg()}}}
            placeholder="Type a message… (Enter to send, Ctrl+K to focus)" style={{flex:1,background:"transparent",border:"none",outline:"none",fontFamily:T.font.body,fontSize:13,color:T.text.primary}}/>
          <button onClick={sendMsg} disabled={!input.trim()} title="Send" style={{background:"none",border:"none",cursor:input.trim()?"pointer":"default",padding:"2px 4px",display:"flex",alignItems:"center",opacity:input.trim()?1:.3}}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={T.accent.primary} strokeWidth="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
          </button>
        </div>
        {["Add TF","Change dataset","Re-run GSEA"].map(c=>(
          <button key={c} onClick={()=>{setInput(c);setTimeout(()=>inputRef.current?.focus(),50)}} style={{fontFamily:T.font.body,fontSize:11,color:T.text.muted,background:T.bg.secondary,border:`1px solid ${T.bg.border}`,borderRadius:14,padding:"5px 12px",cursor:"pointer",whiteSpace:"nowrap",transition:"all .12s"}}
            onMouseEnter={e=>{e.target.style.borderColor=T.text.muted;e.target.style.color=T.text.secondary}}
            onMouseLeave={e=>{e.target.style.borderColor=T.bg.border;e.target.style.color=T.text.muted}}>{c}</button>))}
      </div>
    </div>
  );
}
