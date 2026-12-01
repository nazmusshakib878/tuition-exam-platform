import {useState,useEffect,useRef,useCallback} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {Clock,ListChecks,Trophy,CheckCircle2,ChevronLeft,ChevronRight,FileText,Shield} from 'lucide-react';
import {Field,Modal,Logo} from '../../components/common/ui.jsx';
import {useExams,useResults} from '../../hooks/useStore.js';
import {bn,pad,validName,validPhone,CLASSES} from '../../utils/helpers.js';

function Shell({children,wide}){
  return <div className="min-h-screen">
    <header className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-3 sm:h-16 sm:px-4">
        <Logo/>
        <Link to="/admin" className="inline-flex h-9 items-center gap-1.5 rounded-field border border-line bg-bg px-3 text-xs font-semibold text-navy transition hover:bg-tint sm:h-10 sm:text-sm">
          <Shield size={15} className="text-primary"/>Admin
        </Link>
      </div>
    </header>
    <main className={`mx-auto px-3 py-4 sm:px-4 sm:py-8 ${wide?'max-w-3xl':'max-w-xl'}`}>{children}</main>
  </div>;
}

export default function Student(){
  const [searchParams]=useSearchParams();
  const [exams]=useExams();
  const [,setResults]=useResults();
  const examIdParam=searchParams.get('exam');
  const matchedByClass=info.cls
    ?(exams.find(e=>e.active&&e.questions?.length===25&&e.cls===info.cls)||exams.find(e=>e.active&&e.questions?.length===25&&!e.cls))
    :exams.find(e=>e.active&&e.questions?.length===25);
  const activeExam=(examIdParam?exams.find(e=>e.id===examIdParam):matchedByClass)||exams.find(e=>e.active)||exams[0]||{id:'none',title:'অনলাইন পরীক্ষা',duration:20,active:false,passMark:null,questions:[]};
  const qs=activeExam.questions||[];
  const settings=activeExam;

  const [step,setStep]=useState('welcome');const [info,setInfo]=useState({name:'',phone:'',cls:''});const [errors,setErrors]=useState({});
  const [answers,setAnswers]=useState({});const [cur,setCur]=useState(0);const [confirm,setConfirm]=useState(false);const [result,setResult]=useState(null);
  const [left,setLeft]=useState(0);const endAt=useRef(0);const done=useRef(false);
  const total=qs.length;
  const ready=settings.active&&total===25;

  const submit=useCallback(()=>{
    if(done.current)return;
    done.current=true;
    let correct=0;
    qs.forEach(q=>{if(answers[q.id]===q.correct)correct++});
    const r={id:Date.now(),examId:activeExam.id,examTitle:activeExam.title,...info,correct,wrong:total-correct,marks:correct,date:new Date().toISOString().slice(0,10)};
    setResults(p=>[r,...p]);
    setResult(r);
    setConfirm(false);
    setStep('result');
    window.scrollTo({top:0,behavior:'smooth'});
  },[activeExam.id,activeExam.title,answers,info,qs,setResults,total]);

  useEffect(()=>{
    if(step!=='exam')return;
    const t=setInterval(()=>{
      const s=Math.max(0,Math.round((endAt.current-Date.now())/1000));
      setLeft(s);
      if(s===0)submit();
    },1000);
    return()=>clearInterval(t);
  },[step,submit]);

  const begin=()=>{
    done.current=false;
    setAnswers({});
    setCur(0);
    endAt.current=Date.now()+settings.duration*60000;
    setLeft(settings.duration*60);
    setStep('exam');
    window.scrollTo({top:0,behavior:'smooth'});
  };

  const validate=()=>{
    const e={};
    if(!validName(info.name))e.name='সঠিক নাম লিখুন (কমপক্ষে ৩ অক্ষর)।';
    if(!validPhone(info.phone))e.phone='সঠিক WhatsApp নম্বর দিন (যেমন: 01712345678)।';
    if(!info.cls){
      e.cls='আপনার শ্রেণি নির্বাচন করুন।';
    }else if(examIdParam){
      if(activeExam.cls&&activeExam.cls!==info.cls){
        e.cls=`এই পরীক্ষাটি শুধুমাত্র ${activeExam.cls}-এর জন্য।`;
      }
    }else{
      const hasClassExam=exams.some(ex=>ex.active&&ex.questions?.length===25&&(ex.cls===info.cls||!ex.cls));
      if(!hasClassExam){
        e.cls=`এই মুহূর্তে ${info.cls}-এর জন্য কোনো পরীক্ষা চালু নেই।`;
      }
    }
    setErrors(e);
    return !Object.keys(e).length;
  };

  const jumpTo=(index)=>{
    setCur(index);
    window.scrollTo({top:0,behavior:'smooth'});
  };

  if(step==='welcome')return <Shell>
    <div className="rounded-main border border-line bg-white p-5 text-center shadow-sm sm:p-9">
      <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-card bg-tint text-primary sm:mb-5 sm:h-16 sm:w-16"><FileText size={30}/></div>
      <h1 className="text-2xl font-bold text-navy sm:text-4xl">আপনার পরীক্ষা শুরু করুন</h1>
      <p className="mx-auto mt-2.5 max-w-md text-sm text-mute sm:mt-3 sm:text-base">নির্ধারিত সময়ের মধ্যে {bn(total)}টি প্রশ্নের উত্তর দিয়ে আপনার পরীক্ষা সম্পন্ন করুন।</p>
      <div className="mt-6 grid grid-cols-3 gap-2 sm:mt-7 sm:gap-3">
        {[[ListChecks,'মোট প্রশ্ন',`${bn(total)}টি`],[Trophy,'পূর্ণমান',bn(total)],[Clock,'সময়',`${bn(settings.duration)} মিনিট`]].map(([I,l,v])=>
          <div key={l} className="rounded-card bg-tint p-3 sm:p-4">
            <I className="mx-auto mb-1 text-primary" size={20}/>
            <div className="text-xs text-mute sm:text-sm">{l}</div>
            <div className="text-sm font-bold text-navy sm:text-base">{v}</div>
          </div>
        )}
      </div>
      <button className="btn-primary mt-6 w-full text-base sm:mt-7 sm:w-auto sm:px-12 sm:text-lg" disabled={!ready} onClick={()=>setStep('form')}>পরীক্ষা শুরু করুন</button>
      <p className="mt-3 text-xs text-mute sm:text-sm">{ready?'পরীক্ষা শুরু করার আগে আপনার সঠিক তথ্য প্রদান করুন।':'এই মুহূর্তে কোনো পরীক্ষা চালু নেই। পরে আবার চেষ্টা করুন।'}</p>
    </div>
  </Shell>;

  if(step==='form')return <Shell>
    <form noValidate onSubmit={e=>{e.preventDefault();if(validate())setStep('rules')}} className="card space-y-4 sm:space-y-5 sm:p-8">
      <div>
        <h1 className="text-xl font-bold text-navy sm:text-2xl">শিক্ষার্থীর তথ্য</h1>
        <p className="text-sm text-mute sm:text-base">পরীক্ষায় অংশগ্রহণের জন্য নিচের তথ্যগুলো পূরণ করুন।</p>
      </div>
      <Field label="শিক্ষার্থীর নাম" error={errors.name}><input className="input" placeholder="আপনার সম্পূর্ণ নাম লিখুন" value={info.name} onChange={e=>setInfo({...info,name:e.target.value})} autoComplete="name"/></Field>
      <Field label="WhatsApp নম্বর" error={errors.phone}><input className="input" inputMode="numeric" maxLength={11} placeholder="01XXXXXXXXX" value={info.phone} onChange={e=>setInfo({...info,phone:e.target.value.replace(/\D/g,'')})}/></Field>
      <Field label="শ্রেণি" error={errors.cls}><select className="input" value={info.cls} onChange={e=>setInfo({...info,cls:e.target.value})}><option value="">আপনার শ্রেণি নির্বাচন করুন</option>{CLASSES.map(c=><option key={c}>{c}</option>)}</select></Field>
      <div className="flex gap-3 pt-1">
        <button type="button" className="btn-ghost px-4" onClick={()=>setStep('welcome')}><ChevronLeft size={18}/>ফিরে যান</button>
        <button className="btn-primary flex-1">পরবর্তী ধাপ</button>
      </div>
    </form>
  </Shell>;

  if(step==='rules')return <Shell>
    <div className="card space-y-5 sm:p-8">
      <h1 className="text-xl font-bold text-navy sm:text-2xl">পরীক্ষার নিয়মাবলি</h1>
      <ol className="list-decimal space-y-2.5 pl-5 text-sm sm:text-base">
        {[`পরীক্ষায় মোট ${bn(total)}টি প্রশ্ন থাকবে।`,'প্রতিটি প্রশ্নের জন্য একটি সঠিক উত্তর নির্বাচন করতে হবে।','নিচের নম্বর তালিকা থেকে যেকোনো প্রশ্নে সরাসরি গিয়ে উত্তর দেওয়া বা পরিবর্তন করা যাবে।','পরীক্ষার সময় শেষ হলে পরীক্ষা স্বয়ংক্রিয়ভাবে জমা হবে।','পরীক্ষা শেষ হলে Submit বাটনে ক্লিক করুন।'].map(t=><li key={t}>{t}</li>)}
      </ol>
      <div className="flex gap-3">
        <button type="button" className="btn-ghost px-4" onClick={()=>setStep('form')}><ChevronLeft size={18}/>ফিরে যান</button>
        <button className="btn-primary flex-1" onClick={begin}>পরীক্ষা শুরু করুন</button>
      </div>
    </div>
  </Shell>;

  if(step==='exam'){
    const q=qs[cur];
    const n=Object.keys(answers).length;
    const rem=total-n;
    const low=left<=60;
    const firstUnanswered=qs.findIndex(item=>answers[item.id]===undefined);

    return <div className="min-h-screen pb-8">
      <header className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-2 px-3 sm:h-16 sm:gap-3 sm:px-4">
          <div className="min-w-0">
            <div className="truncate py-0.5 text-sm font-bold leading-normal text-navy sm:text-base">{settings.title}</div>
            <div className="truncate py-0.5 text-xs leading-normal text-mute sm:text-sm">{info.name}</div>
          </div>
          <div className={`flex shrink-0 items-center gap-1.5 rounded-field px-2.5 py-1.5 text-sm font-bold tabular-nums sm:gap-2 sm:px-3 sm:py-2 sm:text-base ${low?'bg-red-50 text-bad':'bg-tint text-primary'}`} role="timer">
            <Clock size={16}/>{pad(Math.floor(left/60))}:{pad(left%60)}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-4 px-3 py-4 sm:space-y-5 sm:px-4 sm:py-6">
        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs sm:text-sm">
            <b>প্রশ্ন {bn(pad(cur+1))} / {bn(total)}</b>
            <span className="text-mute">উত্তর: <b className="text-primary">{bn(n)}</b> | বাকি: <b className="text-navy">{bn(rem)}</b></span>
          </div>
          <div className="h-2 rounded-full bg-line">
            <div className="h-2 rounded-full bg-primary transition-all duration-300" style={{width:`${n/total*100}%`}}/>
          </div>
        </div>

        <div className="rounded-main border border-line bg-white p-4 shadow-sm sm:p-7">
          <div className="inline-block rounded-sm bg-tint px-2.5 py-0.5 text-xs font-semibold leading-normal text-primary sm:text-sm">প্রশ্ন {bn(pad(cur+1))}</div>
          <h2 className="mb-4 mt-2 whitespace-pre-line text-lg font-semibold leading-relaxed text-navy sm:mb-5 sm:text-xl">{q.text}</h2>
          <div className="space-y-2.5 sm:space-y-3" role="radiogroup">
            {q.options.map((o,i)=>{
              const sel=answers[q.id]===i;
              return <button key={i} role="radio" aria-checked={sel} onClick={()=>setAnswers({...answers,[q.id]:i})}
                className={`flex min-h-[54px] w-full items-center gap-3 rounded-card border-2 px-3.5 py-3 text-left text-base transition active:scale-[0.99] sm:px-4 ${sel?'border-primary bg-tint font-medium text-navy':'border-line bg-white hover:border-blue-300 hover:bg-bg'}`}>
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold ${sel?'bg-primary text-white':'bg-bg text-mute'}`}>{'ABCD'[i]}</span>
                <span className="leading-snug">{o}</span>
              </button>;
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button className="btn-ghost w-full" disabled={cur===0} onClick={()=>jumpTo(cur-1)}>
            <ChevronLeft size={18}/>আগের প্রশ্ন
          </button>
          {cur<total-1
            ?<button className="btn-primary w-full" onClick={()=>jumpTo(cur+1)}>পরের প্রশ্ন<ChevronRight size={18}/></button>
            :<button className="btn w-full bg-ok text-white hover:bg-green-700" onClick={()=>setConfirm(true)}>পরীক্ষা জমা দিন</button>
          }
        </div>

        <section aria-label="প্রশ্ন নম্বর তালিকা" className="card space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-navy sm:text-base">প্রশ্নের তালিকা (১–{bn(total)})</h3>
              <p className="text-xs text-mute">যেকোনো নম্বরে চাপ দিয়ে সরাসরি সেই প্রশ্নে যান</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs leading-normal">
              <span className="inline-flex items-center gap-1.5 py-0.5 font-medium text-navy">
                <span className="inline-block h-3.5 w-3.5 shrink-0 rounded bg-primary"/>উত্তর দেওয়া ({bn(n)})
              </span>
              <span className="inline-flex items-center gap-1.5 py-0.5 font-medium text-mute">
                <span className="inline-block h-3.5 w-3.5 shrink-0 rounded border-2 border-slate-300 bg-white"/>বাকি ({bn(rem)})
              </span>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-2 sm:grid-cols-9">
            {qs.map((item,i)=>{
              const isAns=answers[item.id]!==undefined;
              const isCur=cur===i;
              return <button
                key={item.id}
                type="button"
                onClick={()=>jumpTo(i)}
                aria-label={`প্রশ্ন ${bn(i+1)} — ${isAns?'উত্তর দেওয়া হয়েছে':'উত্তর বাকি'}`}
                aria-current={isCur?'step':undefined}
                className={`flex h-11 items-center justify-center rounded-field text-sm font-bold transition active:scale-95 ${
                  isAns
                    ?'border border-primary bg-primary text-white shadow-sm'
                    :'border-2 border-slate-300 bg-white text-slate-600 hover:border-primary/60'
                } ${isCur?'ring-2 ring-navy ring-offset-2':''}`}
              >
                {bn(i+1)}
              </button>;
            })}
          </div>
        </section>

        <button className="btn-primary w-full" onClick={()=>setConfirm(true)}>পরীক্ষা জমা দিন</button>
      </main>

      {confirm&&<Modal title="আপনি কি নিশ্চিত যে পরীক্ষা জমা দিতে চান?" onClose={()=>setConfirm(false)}>
        <p className="mb-4 text-sm text-mute sm:text-base">
          আপনি <b className="text-navy">{bn(n)}</b>টি প্রশ্নের উত্তর দিয়েছেন।
          {rem>0&&<> এখনো <b className="text-bad">{bn(rem)}</b>টি প্রশ্ন বাকি আছে।</>}
        </p>
        {rem>0&&firstUnanswered!==-1&&<button type="button" className="btn-ghost mb-3 w-full text-sm text-primary" onClick={()=>{setConfirm(false);jumpTo(firstUnanswered)}}>
          প্রথম বাকি প্রশ্নে যান (প্রশ্ন {bn(firstUnanswered+1)})
        </button>}
        <div className="flex gap-3">
          <button className="btn-ghost flex-1" onClick={()=>setConfirm(false)}>ফিরে যান</button>
          <button className="btn-primary flex-1" onClick={submit}>জমা দিন</button>
        </div>
      </Modal>}
    </div>;
  }

  const pct=Math.round(result.marks/total*100);
  return <Shell>
    <div className="card space-y-5 text-center sm:space-y-6 sm:p-8">
      <CheckCircle2 className="mx-auto text-ok" size={48}/>
      <div>
        <h1 className="text-xl font-bold text-navy sm:text-2xl">পরীক্ষা সম্পন্ন হয়েছে!</h1>
        <p className="text-sm text-mute sm:text-base">আপনার পরীক্ষার ফলাফল নিচে দেওয়া হলো।</p>
      </div>
      <div className="rounded-main bg-tint p-5 sm:p-6">
        <div className="text-xs text-mute sm:text-sm">প্রাপ্ত নম্বর</div>
        <div className="text-4xl font-bold text-primary sm:text-5xl">{bn(result.marks)} / {bn(total)}</div>
        <div className="mt-1 text-lg font-semibold text-navy sm:text-xl">{bn(pct)}%</div>
        {settings.passMark!=null&&<div className={`mt-2 font-semibold ${result.marks>=settings.passMark?'text-ok':'text-bad'}`}>{result.marks>=settings.passMark?'পাস':'ফেল'}</div>}
      </div>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {[['মোট প্রশ্ন',bn(total),''],['সঠিক উত্তর',bn(result.correct),'text-ok'],['ভুল উত্তর',bn(result.wrong),'text-bad']].map(([l,v,c])=>
          <div key={l} className="rounded-card border border-line p-2.5 sm:p-3">
            <div className="text-xs text-mute">{l}</div>
            <div className={`text-lg font-bold sm:text-xl ${c}`}>{v}</div>
          </div>
        )}
      </div>
      <dl className="divide-y divide-line rounded-card border border-line text-left text-sm sm:text-base">
        {[['নাম',result.name],['WhatsApp',result.phone],['শ্রেণি',result.cls],['পরীক্ষা',settings.title]].map(([k,v])=>
          <div key={k} className="flex justify-between gap-4 px-3.5 py-2.5 sm:px-4">
            <dt className="text-mute">{k}</dt>
            <dd className="text-right font-medium">{v}</dd>
          </div>
        )}
      </dl>
    </div>
  </Shell>;
}
