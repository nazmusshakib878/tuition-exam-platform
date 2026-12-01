import {X} from 'lucide-react';
export const Field=({label,error,children})=><div><label className="label">{label}</label>{children}{error&&<p className="err" role="alert">{error}</p>}</div>;
export function Modal({title,children,onClose}){return <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy/50 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true">
<div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-main bg-white p-5 pb-6 sm:rounded-main sm:p-6"><div className="mb-3 flex items-start justify-between gap-3"><h2 className="text-lg font-bold text-navy">{title}</h2>
{onClose&&<button onClick={onClose} aria-label="বন্ধ করুন" className="grid h-9 w-9 shrink-0 place-items-center rounded-sm text-mute hover:bg-bg"><X size={20}/></button>}</div>{children}</div></div>}
export const Logo=()=><div className="flex items-center gap-2.5 sm:gap-3"><div className="grid h-9 w-9 shrink-0 place-items-center rounded-sm bg-primary font-bold text-white sm:h-10 sm:w-10">প</div>
<div className="leading-tight"><div className="text-sm font-bold text-navy sm:text-base">অনলাইন পরীক্ষা</div><div className="text-[11px] text-mute sm:text-xs">Online Examination Portal</div></div></div>;
