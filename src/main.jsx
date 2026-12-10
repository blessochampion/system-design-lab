import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {version} from '../package.json';
import {curriculum,lessons,findLesson,searchCurriculum} from './content/curriculum.mjs';
import {loadPreferences,savePreferences} from './content/preferences.mjs';
import ExperimentFrame from './components/ExperimentFrame.jsx';
import CapacityPreview from './lessons/CapacityPreview.jsx';
import BankAccountPlayground from './lessons/BankAccountPlayground.jsx';
import './style.css';
function storage(){try{return window.localStorage}catch{return null}}
function App(){
 const [prefs,setPrefs]=useState(()=>loadPreferences(storage()));
 const [search,setSearch]=useState('');
 const [expanded,setExpanded]=useState(()=>({[prefs.lesson.split('.')[0]]:true}));
 const [preview,setPreview]=useState(null);
 const main=useRef(null);
 useLayoutEffect(()=>{if(preview==='bank')main.current.focus()},[preview]);
 const selected=findLesson(prefs.lesson)||lessons[0];
 const index=lessons.indexOf(selected);
 const chapter=curriculum.find(c=>c.id===selected.id.split('.')[0]);
 useEffect(()=>{document.documentElement.dataset.theme=prefs.theme;savePreferences(storage(),prefs)},[prefs]);
 function navigate(id){setPreview(null);setPrefs(p=>({...p,lesson:id}));setExpanded(p=>({...p,[id.split('.')[0]]:true}));window.scrollTo(0,0)}
 return <><a className="skip" href="#main">Skip to lesson</a><div className="shell"><aside><div className="brand"><span>◈</span> systems.lab<small>FIRST PRINCIPLES / v{version}</small></div><label className="search-label" htmlFor="search">Find a concept</label><input id="search" className="search" placeholder="Search curriculum…" value={search} onChange={e=>setSearch(e.target.value)}/><button className="preview-link engine-demo-link" aria-current={preview==='bank'?'page':undefined} onClick={()=>setPreview('bank')}>Experimental bank account engine demo</button><div className="nav-title">CURRICULUM · {curriculum.length} CHAPTERS</div><nav aria-label="Curriculum">{searchCurriculum(search).map(c=><div key={c.id} className="chapter"><button className="chapter-toggle" aria-expanded={!!expanded[c.id]||!!search} onClick={()=>setExpanded(p=>({...p,[c.id]:!p[c.id]}))}><span>{c.id}</span>{c.title}<span>{expanded[c.id]||search?'−':'+'}</span></button>{(expanded[c.id]||search)&&<div className="lesson-list">{c.lessons.map(l=><button key={l.id} aria-current={!preview&&selected.id===l.id?'page':undefined} className={!preview&&selected.id===l.id?'active':''} onClick={()=>navigate(l.id)}>{l.title}</button>)}</div>}</div>)}{!searchCurriculum(search).length&&<p>No matching topics.</p>}</nav><button className="preview-link" aria-current={preview==='capacity'?'page':undefined} onClick={()=>{setPreview('capacity');window.scrollTo(0,0)}}>Open legacy capacity lab ↗</button></aside><main id="main" ref={main} tabIndex={-1}><header><span>LEARNING WORKSPACE</span><label>Theme <select value={prefs.theme} onChange={e=>setPrefs(p=>({...p,theme:e.target.value}))}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></label></header>{preview==='bank'?<BankAccountPlayground/>:preview==='capacity'?<ExperimentFrame title="Capacity playground" description="Preserved from v0.1; not part of the completed curriculum yet."><CapacityPreview/></ExperimentFrame>:<><p className="eyebrow">CHAPTER {chapter.id} / {selected.id}</p><h1>{selected.title}</h1><p className="intro">{chapter.title} · Lesson {index+1} of {lessons.length}</p><section className="panel"><p className="eyebrow">PLANNED LESSON</p><h2>Coming in a future chapter update</h2><p>We're building the curriculum in order. This page reserves the lesson's place in the learning path; content and experiments are not yet implemented.</p><p className="note">No lesson completion is recorded until the lesson is ready.</p></section><section className="panel"><h2>How you will learn</h2><div className="learning-flow">{['Understand','Predict','Experiment','Explain','Apply'].map((x,i)=><div key={x}><small>0{i+1}</small><strong>{x}</strong></div>)}</div></section><div className="lesson-footer"><button disabled={index===0} onClick={()=>navigate(lessons[index-1].id)}>← Previous</button><button disabled={index===lessons.length-1} onClick={()=>navigate(lessons[index+1].id)}>Next →</button></div></>}<footer>System Design Lab · Local-first · Foundation release</footer></main></div></>}
createRoot(document.getElementById('root')).render(<App/>);
