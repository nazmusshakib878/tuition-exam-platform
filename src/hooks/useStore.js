import {useState,useEffect} from 'react';
import {sampleQuestions,sampleSettings,sampleResults} from '../data/sample.js';

// localStorage = demo/non-production persistence only.
// In production, move exams, answer keys, and scoring to a secure backend.
export function useLocal(key,init){
  const [v,setV]=useState(()=>{
    try{
      const s=localStorage.getItem(key);
      return s?JSON.parse(s):init;
    }catch{
      return init;
    }
  });
  useEffect(()=>{
    try{localStorage.setItem(key,JSON.stringify(v))}catch{}
  },[key,v]);
  return [v,setV];
}

const DEFAULT_EXAMS=[
  {
    id:'set-01',
    title:sampleSettings.title,
    duration:sampleSettings.duration,
    active:sampleSettings.active,
    passMark:sampleSettings.passMark,
    questions:sampleQuestions,
    createdAt:new Date().toISOString().slice(0,10),
  },
];

export const useExams=()=>useLocal('mcq.exams',DEFAULT_EXAMS);
export const useQuestions=()=>useLocal('mcq.questions',sampleQuestions);
export const useSettings=()=>useLocal('mcq.settings',sampleSettings);
export const useResults=()=>useLocal('mcq.results',sampleResults);
