const D='০১২৩৪৫৬৭৮৯';
export const bn=(n)=>String(n).replace(/\d/g,d=>D[d]);
export const pad=(n)=>String(n).padStart(2,'0');
export const validName=(s)=>s.trim().length>=3&&/^[\p{L}\p{M}.\s'-]+$/u.test(s.trim());
export const validPhone=(s)=>/^01[3-9]\d{8}$/.test(s.trim());
export const waLink=(phone,r)=>{const p='88'+phone.replace(/\D/g,'');
const t=`Assalamu Alaikum,\n\nআপনার পরীক্ষার ফলাফল:\n\nনাম: ${r.name}\nশ্রেণি: ${r.cls}\nমোট প্রশ্ন: ২৫\nসঠিক উত্তর: ${bn(r.correct)}\nভুল উত্তর: ${bn(r.wrong)}\nপ্রাপ্ত নম্বর: ${bn(r.marks)}\nশতকরা হার: ${bn(Math.round(r.marks/25*100))}%\n\nধন্যবাদ।`;
return `https://wa.me/${p}?text=${encodeURIComponent(t)}`};
export const CLASSES=['অষ্টম শ্রেণি','একাদশ শ্রেণি','দ্বাদশ শ্রেণি'];
