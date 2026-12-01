# অনলাইন পরীক্ষা — MCQ Exam Platform (frontend)
Run: `npm install && npm run dev` → student: `/`, admin: `/admin` (demo login: admin / admin123).
Demo only: data lives in localStorage and answer keys are in the browser. For production, move auth, answer keys and scoring to Supabase (Edge Function / RPC) and never ship `correct` to students.
