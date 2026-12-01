import {useState,useRef} from 'react';
import {ClipboardPaste,Trash2,FileText,Play,Upload,Download,CheckCircle2,AlertCircle,Pencil,Check,X,ArrowLeft} from 'lucide-react';
import {
  parseMcqText,
  parseCsvQuestions,
  validateQuestionSet,
  SAMPLE_INLINE_TEXT,
  SAMPLE_CSV_TEMPLATE,
} from '../../utils/mcqParser.js';
import {CLASSES} from '../../utils/helpers.js';

const MODES=[
  ['inline','Mode A: Inline Answers'],
  ['key','Mode B: Separate Answer Key'],
  ['none','Mode C: Without Answer Key'],
];

export default function BulkImport({examTitle,examSubject='',examClass='',onSaveAll,onBack,flash}){
  const [mode,setMode]=useState('inline');
  const [subject,setSubject]=useState(examSubject);
  const [cls,setCls]=useState(examClass);
  const [rawText,setRawText]=useState('');
  const [keyText,setKeyText]=useState('');
  const [parsed,setParsed]=useState([]);
  const [keyMeta,setKeyMeta]=useState(null);
  const [editingIdx,setEditingIdx]=useState(null);
  const [editDraft,setEditDraft]=useState(null);
  const [saving,setSaving]=useState(false);
  const [pasteErr,setPasteErr]=useState('');
  const fileRef=useRef(null);

  const validation=validateQuestionSet(parsed,mode==='key'?keyMeta:null,25);

  const handleParse=(textOverride=rawText,keyOverride=keyText,modeOverride=mode)=>{
    const {questions,keyMeta:km}=parseMcqText(textOverride,modeOverride,keyOverride);
    setParsed(questions);
    setKeyMeta(km);
    setEditingIdx(null);
    setEditDraft(null);
  };

  const handlePaste=async()=>{
    setPasteErr('');
    try{
      const clip=await navigator.clipboard.readText();
      if(!clip){setPasteErr('Clipboard খালি আছে।');return}
      setRawText(clip);
      handleParse(clip,keyText,mode);
    }catch{
      setPasteErr('ব্রাউজার থেকে সরাসরি পেস্ট অনুমোদিত নয় — অনুগ্রহ করে Ctrl+V দিয়ে পেস্ট করুন।');
    }
  };

  const handleSample=()=>{
    setPasteErr('');
    if(mode==='key'){
      const noAns=SAMPLE_INLINE_TEXT.replace(/^(?:উত্তর|Answer):.*$/gm,'').trim();
      const sampleKey='১-ক\n2-B';
      setRawText(noAns);
      setKeyText(sampleKey);
      handleParse(noAns,sampleKey,'key');
    }else{
      setRawText(SAMPLE_INLINE_TEXT);
      setKeyText('');
      handleParse(SAMPLE_INLINE_TEXT,'',mode);
    }
  };

  const handleClear=()=>{
    setRawText('');
    setKeyText('');
    setParsed([]);
    setKeyMeta(null);
    setEditingIdx(null);
    setEditDraft(null);
    setPasteErr('');
  };

  const handleFile=async(e)=>{
    const file=e.target.files?.[0];
    if(!file)return;
    const text=await file.text();
    if(file.name.toLowerCase().endsWith('.csv')){
      const csvQs=parseCsvQuestions(text);
      setParsed(csvQs);
      setKeyMeta(null);
      flash?.(`CSV থেকে ${csvQs.length}টি প্রশ্ন লোড হয়েছে`);
    }else{
      setRawText(text);
      handleParse(text,keyText,mode);
      flash?.('TXT ফাইল লোড হয়েছে');
    }
    e.target.value='';
  };

  const downloadSampleCsv=()=>{
    const blob=new Blob([SAMPLE_CSV_TEMPLATE],{type:'text/csv;charset=utf-8;'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url;
    a.download='sample-mcq-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveAll=()=>{
    if(!validation.ready||saving)return;
    setSaving(true);
    const base=Date.now();
    const finalQs=parsed.map((q,i)=>({
      id:base+i,
      text:q.text.trim(),
      options:q.options.map(o=>o.trim()),
      correct:q.correct,
    }));
    onSaveAll(finalQs,{subject:subject.trim(),cls});
  };

  const startEdit=(idx)=>{
    setEditingIdx(idx);
    setEditDraft({...parsed[idx],options:[...parsed[idx].options]});
  };

  const saveEdit=()=>{
    if(editingIdx===null||!editDraft)return;
    setParsed(parsed.map((q,i)=>i===editingIdx?editDraft:q));
    setEditingIdx(null);
    setEditDraft(null);
  };

  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <button type="button" onClick={onBack} className="mb-1 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
          <ArrowLeft size={16}/>Back to Question Management
        </button>
        <h1 className="text-xl font-bold text-navy sm:text-2xl">Bulk Question Import</h1>
        <p className="text-sm text-mute">Exam: <b className="text-navy">{examTitle}</b> — একসাথে ২৫টি MCQ কপি-পেস্ট করে সেভ করুন</p>
      </div>
    </div>

    <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
      {/* Left Column: Input & Controls */}
      <div className="card space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="label">Subject (বিষয়)</label>
            <input className="input h-10 text-sm" placeholder="যেমন: ICT, Physics" value={subject} onChange={e=>setSubject(e.target.value)}/>
          </div>
          <div>
            <label className="label">Class (শ্রেণি)</label>
            <select className="input h-10 text-sm" value={cls} onChange={e=>setCls(e.target.value)}>
              <option value="">সকল শ্রেণি (All)</option>
              {CLASSES.map(c=><option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className="label">Import Mode</label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {MODES.map(([k,l])=><button key={k} type="button" onClick={()=>{setMode(k);if(rawText)handleParse(rawText,keyText,k)}}
              className={`rounded-field border px-3 py-2.5 text-left text-xs font-semibold transition ${mode===k?'border-primary bg-tint text-primary':'border-line bg-white text-mute hover:bg-bg'}`}>
              {l}
            </button>)}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handlePaste} className="btn-ghost h-10 min-h-0 px-3 text-xs"><ClipboardPaste size={15}/>Paste Questions</button>
          <button type="button" onClick={handleSample} className="btn-ghost h-10 min-h-0 px-3 text-xs"><FileText size={15}/>Sample Format</button>
          <button type="button" onClick={handleClear} className="btn-ghost h-10 min-h-0 px-3 text-xs text-bad hover:bg-red-50"><Trash2 size={15}/>Clear All</button>
        </div>
        {pasteErr&&<p className="err">{pasteErr}</p>}

        <div>
          <label className="label">Paste 25 MCQ Questions Here</label>
          <textarea
            className="input h-64 py-3 font-sans text-sm leading-relaxed"
            placeholder="১। কম্পিউটারের জনক কে?&#10;ক. চার্লস ব্যাবেজ&#10;খ. বিল গেটস&#10;গ. অ্যালান টুরিং&#10;ঘ. স্টিভ জবস&#10;উত্তর: ক"
            value={rawText}
            onChange={e=>setRawText(e.target.value)}
          />
        </div>

        {mode==='key'&&<div>
          <label className="label">Separate Answer Key (যেমন: ১-ক বা 1-A, 2-B)</label>
          <textarea
            className="input h-28 py-3 font-sans text-sm"
            placeholder="১-ক&#10;২-খ&#10;৩-ঘ&#10;..."
            value={keyText}
            onChange={e=>setKeyText(e.target.value)}
          />
        </div>}

        <button type="button" onClick={()=>handleParse()} className="btn-primary w-full">
          <Play size={17}/>Parse Questions
        </button>

        {/* Secondary Free File Import */}
        <div className="border-t border-line pt-4">
          <div className="mb-2 text-xs font-semibold text-mute">Optional File Import (UTF-8 TXT / CSV)</div>
          <div className="flex flex-wrap gap-2">
            <input ref={fileRef} type="file" accept=".txt,.csv" className="hidden" onChange={handleFile}/>
            <button type="button" onClick={()=>fileRef.current?.click()} className="btn-ghost h-10 min-h-0 px-3 text-xs"><Upload size={15}/>Upload TXT / CSV</button>
            <button type="button" onClick={downloadSampleCsv} className="btn-ghost h-10 min-h-0 px-3 text-xs"><Download size={15}/>Sample CSV Template</button>
          </div>
        </div>
      </div>

      {/* Right Column: Validation & Smart Preview */}
      <div className="space-y-4">
        <div className="card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-navy">Import Validation Status</h2>
            <span className={`rounded-sm px-2.5 py-0.5 text-xs font-bold ${validation.ready?'bg-green-50 text-ok':'bg-tint text-primary'}`}>
              {validation.total} / {validation.requiredCount} Detected
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
            <div className="rounded-field bg-bg p-2.5"><div className="text-mute">Total Questions</div><div className="font-bold text-navy">{validation.total} / 25</div></div>
            <div className="rounded-field bg-bg p-2.5"><div className="text-mute">Valid Questions</div><div className="font-bold text-ok">{validation.validCount}</div></div>
            <div className="rounded-field bg-bg p-2.5"><div className="text-mute">With Issues</div><div className={`font-bold ${validation.issuesCount?'text-bad':'text-navy'}`}>{validation.issuesCount}</div></div>
            <div className="rounded-field bg-bg p-2.5"><div className="text-mute">Missing Answers</div><div className={`font-bold ${validation.missingAnswers?'text-bad':'text-navy'}`}>{validation.missingAnswers}</div></div>
            <div className="rounded-field bg-bg p-2.5"><div className="text-mute">Missing Options</div><div className={`font-bold ${validation.missingOptions?'text-bad':'text-navy'}`}>{validation.missingOptions}</div></div>
          </div>

          {validation.globalErrors.length>0&&<div className="space-y-1 rounded-field border border-red-200 bg-red-50 p-3 text-xs text-bad">
            {validation.globalErrors.map((err,i)=><div key={i} className="flex items-start gap-1.5"><AlertCircle size={14} className="mt-0.5 shrink-0"/><span>{err}</span></div>)}
          </div>}

          {validation.ready&&<div className="space-y-3 rounded-field border border-green-200 bg-green-50 p-3.5">
            <div className="flex items-center gap-2 text-sm font-bold text-ok"><CheckCircle2 size={18}/>Validation Status: Ready</div>
            <div className="grid grid-cols-2 gap-1 text-xs text-navy">
              <span>Total Questions: <b>25</b></span>
              <span>Total Options: <b>100</b></span>
              <span>Correct Answers: <b>25</b></span>
              <span>Total Marks: <b>25</b></span>
            </div>
            <button type="button" disabled={saving} onClick={handleSaveAll} className="btn w-full bg-ok text-white hover:bg-green-700">
              Save All 25 Questions
            </button>
          </div>}
        </div>

        {/* Question Preview Cards */}
        {parsed.length>0&&<div className="space-y-3">
          {parsed.map((q,idx)=>{
            const status=validation.perQuestion[idx];
            const isEditing=editingIdx===idx;
            return <div key={idx} className={`card space-y-2.5 ${status?.valid?'':'border-red-300'}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-sm bg-tint px-2 py-0.5 text-xs font-bold text-primary">#{q.num??idx+1}</span>
                  {status?.valid
                    ?<span className="inline-flex items-center gap-1 text-xs font-semibold text-ok"><CheckCircle2 size={13}/>Valid</span>
                    :<span className={`inline-flex items-center gap-1 text-xs font-semibold ${status?.statusLabel==='Missing Answer'?'text-amber-600':'text-bad'}`}><AlertCircle size={13}/>{status?.statusLabel||'Needs Fix'}</span>}
                </div>
                <div className="flex items-center gap-1.5">
                  {!isEditing&&<button type="button" onClick={()=>startEdit(idx)} className="rounded-sm border border-line p-1.5 text-mute hover:bg-tint" aria-label="Edit"><Pencil size={14}/></button>}
                  <button type="button" onClick={()=>{setParsed(parsed.filter((_,j)=>j!==idx));if(isEditing)setEditingIdx(null)}} className="rounded-sm border border-line p-1.5 text-bad hover:bg-red-50" aria-label="Delete"><Trash2 size={14}/></button>
                </div>
              </div>

              {isEditing&&editDraft?<div className="space-y-2">
                <textarea className="input h-20 py-2 text-sm" value={editDraft.text} onChange={e=>setEditDraft({...editDraft,text:e.target.value})}/>
                {editDraft.options.map((o,oi)=><div key={oi} className="flex items-center gap-2">
                  <input type="radio" name={`edit-ans-${idx}`} checked={editDraft.correct===oi} onChange={()=>setEditDraft({...editDraft,correct:oi})} className="h-4 w-4 accent-blue-600"/>
                  <input className="input h-10 text-sm" value={o} onChange={e=>setEditDraft({...editDraft,options:editDraft.options.map((x,j)=>j===oi?e.target.value:x)})}/>
                </div>)}
                <div className="flex gap-2">
                  <button type="button" onClick={saveEdit} className="btn-primary h-9 min-h-0 flex-1 text-xs"><Check size={14}/>Save</button>
                  <button type="button" onClick={()=>{setEditingIdx(null);setEditDraft(null)}} className="btn-ghost h-9 min-h-0 flex-1 text-xs"><X size={14}/>Cancel</button>
                </div>
              </div>:<>
                <p className="whitespace-pre-line text-sm font-semibold text-navy">{q.text||<span className="italic text-bad">(প্রশ্ন খালি)</span>}</p>
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {q.options.map((o,oi)=>{
                    const isCorrect=q.correct===oi;
                    return <button key={oi} type="button" onClick={()=>setParsed(parsed.map((item,j)=>j===idx?{...item,correct:oi}:item))}
                      className={`flex items-center gap-2 rounded-field border px-2.5 py-2 text-left text-xs transition ${isCorrect?'border-ok bg-green-50 font-semibold text-navy':'border-line bg-white hover:bg-bg'}`}>
                      <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold ${isCorrect?'bg-ok text-white':'bg-bg text-mute'}`}>{'ABCD'[oi]}</span>
                      <span className="truncate">{o||<em className="text-bad">খালি</em>}</span>
                    </button>;
                  })}
                </div>
              </>}

              {!status?.valid&&status?.issues?.length>0&&<div className="space-y-0.5 text-xs text-bad">
                {status.issues.map((iss,ii)=><div key={ii}>• {iss}</div>)}
              </div>}
            </div>;
          })}
        </div>}
      </div>
    </div>
  </div>;
}
