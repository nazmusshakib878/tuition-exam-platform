import {useState} from 'react';
import {Link} from 'react-router-dom';
import {LayoutDashboard,ListChecks,Settings,Users,LogOut,Pencil,Trash2,MessageCircle,Plus,Eye,ArrowLeft,FileSpreadsheet,Copy,ExternalLink,CheckCircle2} from 'lucide-react';
import {Field,Modal,Logo} from '../../components/common/ui.jsx';
import {useExams,useResults,useLocal} from '../../hooks/useStore.js';
import {waLink,CLASSES} from '../../utils/helpers.js';
import BulkImport from './BulkImport.jsx';

const NAV=[['dash','Dashboard',LayoutDashboard],['q','Questions',ListChecks],['set','Exams & Settings',Settings],['res','Results',Users]];
const emptyQ={text:'',options:['','','',''],correct:null};

export default function Admin(){
  const [authed,setAuthed]=useLocal('mcq.admin',false);
  const [tab,setTab]=useState('dash');
  const [exams,setExams]=useExams();
  const [selectedId,setSelectedId]=useLocal('mcq.selectedExam',exams[0]?.id||'set-01');
  const [results]=useResults();
  const [toast,setToast]=useState('');
  const flash=m=>{setToast(m);setTimeout(()=>setToast(''),2500)};

  if(!authed)return <Login onOk={()=>setAuthed(true)}/>;

  const currentExam=exams.find(e=>e.id===selectedId)||exams[0];
  const updateExam=(id,patch)=>setExams(prev=>prev.map(e=>e.id===id?{...e,...patch}:e));

  return <div className="min-h-screen md:flex">
    <aside className="sticky top-0 z-20 border-b border-line bg-white md:min-h-screen md:w-64 md:border-b-0 md:border-r">
      <div className="flex items-center justify-between px-3 py-2.5 sm:p-4 md:block">
        <Logo/>
        <div className="flex items-center gap-2 md:hidden">
          <Link to="/" className="inline-flex h-9 items-center gap-1 rounded-field border border-line px-2.5 text-xs font-medium text-navy hover:bg-bg">
            <ArrowLeft size={14}/>Student
          </Link>
          <button onClick={()=>setAuthed(false)} aria-label="Logout" className="inline-flex h-9 items-center gap-1 rounded-field border border-line px-2.5 text-xs font-medium text-mute hover:bg-bg">
            <LogOut size={14}/>
          </button>
        </div>
      </div>
      <nav className="flex gap-1 overflow-x-auto px-3 pb-2.5 md:flex-col md:pb-4">
        {NAV.map(([k,l,I])=><button key={k} onClick={()=>setTab(k)} className={`flex h-10 shrink-0 items-center gap-2 rounded-field px-3 text-xs font-medium sm:h-11 sm:gap-3 sm:text-sm ${tab===k?'bg-tint text-primary':'text-mute hover:bg-bg'}`}><I size={17}/>{l}</button>)}
        <Link to="/" className="hidden h-11 shrink-0 items-center gap-3 rounded-field px-3 text-sm font-medium text-mute hover:bg-bg md:flex"><ArrowLeft size={18}/>Student Portal</Link>
        <button onClick={()=>setAuthed(false)} className="hidden h-11 shrink-0 items-center gap-3 rounded-field px-3 text-sm font-medium text-mute hover:bg-bg md:flex"><LogOut size={18}/>Logout</button>
      </nav>
    </aside>

    <main className="min-w-0 flex-1 p-3 sm:p-6 md:p-8">
      {toast&&<div role="status" className="fixed right-4 top-4 z-50 rounded-field bg-ok px-4 py-2 text-sm font-medium text-white shadow">{toast}</div>}
      {tab==='dash'&&<Dash exams={exams} currentExam={currentExam} results={results} onGoBulk={()=>setTab('q')}/>}
      {tab==='q'&&currentExam&&<Questions exam={currentExam} exams={exams} onSelectExam={setSelectedId} setQs={qs=>updateExam(currentExam.id,{questions:qs})} onSaveBulk={(qs,meta)=>updateExam(currentExam.id,{questions:qs,...meta})} flash={flash}/>}
      {tab==='set'&&<ExamSets exams={exams} setExams={setExams} selectedId={currentExam?.id} onSelect={setSelectedId} flash={flash}/>}
      {tab==='res'&&<Results results={results}/>}
    </main>
  </div>;
}

function Login({onOk}){
  const [f,setF]=useState({u:'',p:''});
  const [e,setE]=useState('');
  return <div className="grid min-h-screen place-items-center p-4">
    <form className="card w-full max-w-sm space-y-4 p-6 sm:p-7" onSubmit={ev=>{ev.preventDefault();f.u==='nazmus878'&&f.p==='108228'?onOk():setE('ইউজারনেম বা পাসওয়ার্ড সঠিক নয়।')}}>
      <Logo/>
      <h1 className="text-2xl font-bold text-navy">Admin Login</h1>
      <Field label="Email or Username"><input className="input" value={f.u} onChange={x=>setF({...f,u:x.target.value})} autoComplete="username"/></Field>
      <Field label="Password" error={e}><input type="password" className="input" value={f.p} onChange={x=>setF({...f,p:x.target.value})} autoComplete="current-password"/></Field>
      <button className="btn-primary w-full">Login</button>
      <Link to="/" className="block py-1 text-center text-sm font-medium text-primary">← Student portal</Link>
    </form>
  </div>;
}

const Head=({t,s,children})=><div className="mb-5 flex flex-col justify-between gap-3 sm:mb-6 sm:flex-row sm:items-end">
  <div><h1 className="text-xl font-bold text-navy sm:text-2xl">{t}</h1><p className="text-sm text-mute sm:text-base">{s}</p></div>
  {children}
</div>;

function Dash({exams,currentExam,results,onGoBulk}){
  const students=new Set(results.map(r=>r.phone)).size;
  const activeCount=exams.filter(e=>e.active).length;
  return <>
    <Head t="Dashboard" s="Manage your examination platform.">
      <button className="btn-primary w-full sm:w-auto" onClick={onGoBulk}><FileSpreadsheet size={18}/>Bulk Question Import</button>
    </Head>
    <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {[['Exam Sets',exams.length],['Active Exams',activeCount],['Total Students',students],['Current Questions',`${currentExam?.questions?.length||0}/25`]].map(([l,v])=>
        <div key={l} className="card">
          <div className="text-xs text-mute sm:text-sm">{l}</div>
          <div className="mt-1 text-xl font-bold text-navy sm:text-2xl">{v}</div>
        </div>
      )}
    </div>
    <h2 className="mb-3 font-semibold text-navy">Recent Results</h2>
    <ResTable rows={results.slice(0,5)}/>
  </>;
}

function Questions({exam,exams,onSelectExam,setQs,onSaveBulk,flash}){
  const qs=exam.questions||[];
  const [f,setF]=useState(null);
  const [err,setErr]=useState('');
  const [del,setDel]=useState(null);
  const [bulkMode,setBulkMode]=useState(false);

  if(bulkMode){
    return <BulkImport
      examTitle={exam.title}
      examSubject={exam.subject||''}
      examClass={exam.cls||''}
      flash={flash}
      onBack={()=>setBulkMode(false)}
      onSaveAll={(items,meta)=>{
        onSaveBulk(items,meta);
        setBulkMode(false);
        flash('All 25 questions saved!');
      }}
    />;
  }

  const save=()=>{
    if(!f.text.trim()||f.options.some(o=>!o.trim())||f.correct==null){
      setErr('প্রশ্ন, চারটি অপশন এবং সঠিক উত্তর আবশ্যক।');
      return;
    }
    if(f.id)setQs(qs.map(q=>q.id===f.id?f:q));
    else setQs([...qs,{...f,id:Date.now()}]);
    setF(null);setErr('');flash('Question saved');
  };

  return <>
    <Head t="Question Management" s={`${exam.title}: ${qs.length} / 25 questions${qs.length!==25?' — exactly 25 are needed to publish':''}`}>
      <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
        <button className="btn-primary w-full sm:w-auto" onClick={()=>setBulkMode(true)}><FileSpreadsheet size={18}/>Bulk Question Import</button>
        <button className="btn-ghost w-full sm:w-auto" onClick={()=>{setErr('');setF(emptyQ)}}><Plus size={18}/>Add Single</button>
      </div>
    </Head>

    {exams.length>1&&<div className="mb-4 flex items-center gap-2">
      <label className="text-xs font-medium text-mute">Active Set:</label>
      <select className="input h-10 max-w-xs text-sm" value={exam.id} onChange={e=>onSelectExam(e.target.value)}>
        {exams.map(ex=><option key={ex.id} value={ex.id}>{ex.title} ({ex.questions?.length||0}/25)</option>)}
      </select>
    </div>}

    {qs.length===0?<div className="card py-12 text-center text-mute">No questions yet. Use <b>Bulk Question Import</b> to paste 25 MCQs at once.</div>:<>
      <div className="space-y-3 md:hidden">
        {qs.map((q,i)=><div key={q.id} className="card space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <span className="rounded-sm bg-tint px-2 py-0.5 text-xs font-bold text-primary">#{i+1}</span>
            <span className="rounded-sm bg-green-50 px-2 py-0.5 text-xs font-semibold text-ok">Correct: {'ABCD'[q.correct]}</span>
          </div>
          <p className="text-sm font-medium text-navy">{q.text}</p>
          <div className="flex gap-2 pt-1">
            <button onClick={()=>{setErr('');setF(q)}} className="btn-ghost h-10 min-h-0 flex-1 text-xs"><Pencil size={14}/>Edit</button>
            <button onClick={()=>setDel(q)} className="btn-ghost h-10 min-h-0 flex-1 text-xs text-bad hover:bg-red-50"><Trash2 size={14}/>Delete</button>
          </div>
        </div>)}
      </div>

      <div className="hidden overflow-x-auto rounded-card border border-line bg-white md:block">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-bg text-mute"><tr>{['#','Question','Options','Correct','Actions'].map(h=><th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">{qs.map((q,i)=><tr key={q.id}>
            <td className="px-4 py-3">{i+1}</td>
            <td className="max-w-md px-4 py-3">{q.text}</td>
            <td className="px-4 py-3">4</td>
            <td className="px-4 py-3 font-semibold text-ok">{'ABCD'[q.correct]}</td>
            <td className="px-4 py-3"><div className="flex gap-2">
              <button aria-label="Edit" onClick={()=>{setErr('');setF(q)}} className="rounded-sm border border-line p-2 hover:bg-tint"><Pencil size={16}/></button>
              <button aria-label="Delete" onClick={()=>setDel(q)} className="rounded-sm border border-line p-2 text-bad hover:bg-red-50"><Trash2 size={16}/></button>
            </div></td>
          </tr>)}</tbody>
        </table>
      </div>
    </>}

    {f&&<Modal title={f.id?'Edit Question':'Add New Question'} onClose={()=>setF(null)}>
      <div className="space-y-3">
        <Field label="Question Text"><textarea className="input h-24 py-3" value={f.text} onChange={e=>setF({...f,text:e.target.value})}/></Field>
        {f.options.map((o,i)=><div key={i} className="flex items-center gap-3">
          <input type="radio" name="correct" aria-label={`Correct answer ${'ABCD'[i]}`} checked={f.correct===i} onChange={()=>setF({...f,correct:i})} className="h-5 w-5 shrink-0 accent-blue-600"/>
          <input className="input" placeholder={`Option ${'ABCD'[i]}`} value={o} onChange={e=>setF({...f,options:f.options.map((x,j)=>j===i?e.target.value:x)})}/>
        </div>)}
        <p className="text-xs text-mute">Select the radio button next to the correct answer.</p>
        {err&&<p className="err" role="alert">{err}</p>}
        <div className="flex gap-3 pt-1">
          <button className="btn-ghost flex-1" onClick={()=>setF(null)}>Cancel</button>
          <button className="btn-primary flex-1" onClick={save}>Save Question</button>
        </div>
      </div>
    </Modal>}

    {del&&<Modal title="Delete this question?" onClose={()=>setDel(null)}>
      <p className="mb-5 text-sm text-mute sm:text-base">{del.text}</p>
      <div className="flex gap-3">
        <button className="btn-ghost flex-1" onClick={()=>setDel(null)}>Cancel</button>
        <button className="btn-danger flex-1" onClick={()=>{setQs(qs.filter(q=>q.id!==del.id));setDel(null);flash('Question deleted')}}>Delete</button>
      </div>
    </Modal>}
  </>;
}

function ExamSets({exams,setExams,selectedId,onSelect,flash}){
  const [creating,setCreating]=useState(false);
  const [draft,setDraft]=useState({title:'',subject:'',cls:'',duration:20,active:false});

  const createSet=()=>{
    if(!draft.title.trim())return;
    const id=`set-${Date.now().toString().slice(-5)}`;
    const newExam={
      id,
      title:draft.title.trim(),
      subject:draft.subject.trim(),
      cls:draft.cls,
      duration:Math.max(1,+draft.duration||20),
      active:false,
      passMark:null,
      questions:[],
      createdAt:new Date().toISOString().slice(0,10),
    };
    setExams([newExam,...exams]);
    onSelect(id);
    setCreating(false);
    setDraft({title:'',subject:'',cls:'',duration:20,active:false});
    flash('New exam set created');
  };

  const togglePublish=(ex)=>{
    if(!ex.active&&(ex.questions?.length||0)!==25){
      flash('Publish করতে হলে ঠিক ২৫টি প্রশ্ন থাকতে হবে।');
      return;
    }
    setExams(exams.map(item=>item.id===ex.id?{...item,active:!item.active}:item));
    flash(ex.active?'Exam unpublished':'Exam published!');
  };

  const examUrl=(id)=>`${window.location.origin}/?exam=${id}`;

  const copyLink=async(id)=>{
    try{
      await navigator.clipboard.writeText(examUrl(id));
      flash('Exam link copied!');
    }catch{
      flash(examUrl(id));
    }
  };

  return <>
    <Head t="Examination Sets" s="Create, publish, and share separate examination sets.">
      <button className="btn-primary w-full sm:w-auto" onClick={()=>setCreating(true)}><Plus size={18}/>Create Exam Set</button>
    </Head>

    <div className="space-y-3">
      {exams.map(ex=>{
        const qCount=ex.questions?.length||0;
        const canPub=qCount===25;
        const url=examUrl(ex.id);
        const waShare=`https://wa.me/?text=${encodeURIComponent(`${ex.title}\nপরীক্ষায় অংশগ্রহণ করতে নিচের লিংকে ক্লিক করুন:\n${url}`)}`;
        return <div key={ex.id} className={`card space-y-3 ${selectedId===ex.id?'border-primary':''}`}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-navy">{ex.title}</h2>
                <span className={`rounded-sm px-2 py-0.5 text-xs font-semibold ${ex.active?'bg-green-50 text-ok':'bg-bg text-mute'}`}>
                  {ex.active?'Published':'Draft'}
                </span>
              </div>
              <p className="text-xs text-mute">
                {ex.cls?`${ex.cls} • `:''}{ex.subject?`${ex.subject} • `:''}Duration: {ex.duration} min • Questions: <b>{qCount}/25</b> • ID: {ex.id}
              </p>
            </div>
            <button onClick={()=>onSelect(ex.id)} className={`rounded-field border px-3 py-1.5 text-xs font-semibold ${selectedId===ex.id?'border-primary bg-tint text-primary':'border-line text-mute hover:bg-bg'}`}>
              {selectedId===ex.id?'Selected':'Select'}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button onClick={()=>togglePublish(ex)} disabled={!ex.active&&!canPub} className={`btn h-9 min-h-0 px-3 text-xs ${ex.active?'btn-ghost':'bg-ok text-white hover:bg-green-700'}`}>
              <CheckCircle2 size={14}/>{ex.active?'Unpublish':'Publish Exam'}
            </button>
            <a href={`/?exam=${ex.id}`} target="_blank" rel="noreferrer" className="btn-ghost h-9 min-h-0 px-3 text-xs"><ExternalLink size={14}/>Preview Exam</a>
            <button onClick={()=>copyLink(ex.id)} className="btn-ghost h-9 min-h-0 px-3 text-xs"><Copy size={14}/>Copy Link</button>
            <a href={waShare} target="_blank" rel="noreferrer" className="btn-ghost h-9 min-h-0 px-3 text-xs text-ok hover:bg-green-50"><MessageCircle size={14}/>Share WhatsApp</a>
          </div>
          {!canPub&&<p className="text-xs text-bad">Publish করার জন্য ২৫টি প্রশ্ন যোগ করুন (বর্তমানে {qCount}টি আছে)।</p>}
        </div>;
      })}
    </div>

    {creating&&<Modal title="Create New Examination Set" onClose={()=>setCreating(false)}>
      <div className="space-y-4">
        <Field label="Exam Title"><input className="input" placeholder="e.g. ICT Model Test — Set 02" value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></Field>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Subject (বিষয়)"><input className="input" placeholder="e.g. ICT" value={draft.subject} onChange={e=>setDraft({...draft,subject:e.target.value})}/></Field>
          <Field label="Class (শ্রেণি)">
            <select className="input" value={draft.cls} onChange={e=>setDraft({...draft,cls:e.target.value})}>
              <option value="">সকল শ্রেণি (All)</option>
              {CLASSES.map(c=><option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Exam Duration (minutes)"><input type="number" min="1" className="input" value={draft.duration} onChange={e=>setDraft({...draft,duration:e.target.value})}/></Field>
        <div className="flex gap-3">
          <button className="btn-ghost flex-1" onClick={()=>setCreating(false)}>Cancel</button>
          <button className="btn-primary flex-1" onClick={createSet}>Create Set</button>
        </div>
      </div>
    </Modal>}
  </>;
}

function ResTable({rows,onView}){
  if(rows.length===0)return <div className="card py-12 text-center text-mute">No results yet.</div>;
  return <>
    <div className="space-y-3 md:hidden">
      {rows.map(r=><div key={r.id} className="card space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="font-semibold text-navy">{r.name}</div>
            <div className="text-xs text-mute">{r.cls} • {r.phone}{r.examTitle?` • ${r.examTitle}`:''}</div>
          </div>
          <span className="rounded-sm bg-tint px-2.5 py-1 text-sm font-bold text-primary">{r.marks}/25</span>
        </div>
        <div className="flex items-center justify-between text-xs text-mute">
          <span>Correct: <b className="text-ok">{r.correct}</b> | Wrong: <b className="text-bad">{r.wrong}</b></span>
          <span>{r.date}</span>
        </div>
        <div className="flex gap-2 pt-1">
          {onView&&<button onClick={()=>onView(r)} className="btn-ghost h-10 min-h-0 flex-1 text-xs"><Eye size={14}/>Details</button>}
          <a href={waLink(r.phone,r)} target="_blank" rel="noreferrer" className="btn-ghost h-10 min-h-0 flex-1 text-xs text-ok hover:bg-green-50"><MessageCircle size={14}/>WhatsApp</a>
        </div>
      </div>)}
    </div>

    <div className="hidden overflow-x-auto rounded-card border border-line bg-white md:block">
      <table className="w-full min-w-[860px] text-left text-sm">
        <thead className="bg-bg text-mute"><tr>{['Student Name','WhatsApp Number','Class','Marks','Correct','Wrong','Date','Action'].map(h=><th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-line">{rows.map(r=><tr key={r.id}>
          <td className="px-4 py-3 font-medium">{r.name}</td>
          <td className="px-4 py-3">{r.phone}</td>
          <td className="px-4 py-3">{r.cls}</td>
          <td className="px-4 py-3 font-semibold">{r.marks}/25</td>
          <td className="px-4 py-3 text-ok">{r.correct}</td>
          <td className="px-4 py-3 text-bad">{r.wrong}</td>
          <td className="px-4 py-3">{r.date}</td>
          <td className="px-4 py-3"><div className="flex gap-2">
            {onView&&<button aria-label="View details" onClick={()=>onView(r)} className="rounded-sm border border-line p-2 hover:bg-tint"><Eye size={16}/></button>}
            <a aria-label="Send via WhatsApp" href={waLink(r.phone,r)} target="_blank" rel="noreferrer" className="rounded-sm border border-line p-2 text-ok hover:bg-green-50"><MessageCircle size={16}/></a>
          </div></td>
        </tr>)}</tbody>
      </table>
    </div>
  </>;
}

function Results({results}){
  const [q,setQ]=useState('');
  const [c,setC]=useState('');
  const [v,setV]=useState(null);
  const rows=results.filter(r=>r.name.includes(q.trim())&&(!c||r.cls===c));
  return <>
    <Head t="Student Results" s="Review submissions and send results via WhatsApp."/>
    <div className="mb-4 flex flex-col gap-3 sm:flex-row">
      <input className="input sm:max-w-xs" placeholder="Search by student name" value={q} onChange={e=>setQ(e.target.value)}/>
      <select className="input sm:max-w-xs" value={c} onChange={e=>setC(e.target.value)}><option value="">All classes</option>{CLASSES.map(x=><option key={x}>{x}</option>)}</select>
    </div>
    <ResTable rows={rows} onView={setV}/>
    {v&&<Modal title="Result Details" onClose={()=>setV(null)}>
      <dl className="divide-y divide-line text-sm">
        {[['Name',v.name],['WhatsApp',v.phone],['Class',v.cls],['Marks',`${v.marks} / 25 (${Math.round(v.marks/25*100)}%)`],['Correct',v.correct],['Wrong',v.wrong],['Submitted',v.date]].map(([k,x])=>
          <div key={k} className="flex justify-between py-2"><dt className="text-mute">{k}</dt><dd className="font-medium">{x}</dd></div>
        )}
      </dl>
    </Modal>}
  </>;
}
