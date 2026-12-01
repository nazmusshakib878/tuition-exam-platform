import {Routes,Route,Navigate} from 'react-router-dom';
import Student from './pages/student/Student.jsx';import Admin from './pages/admin/Admin.jsx';
export default function App(){return <Routes><Route path="/" element={<Student/>}/><Route path="/admin/*" element={<Admin/>}/><Route path="*" element={<Navigate to="/"/>}/></Routes>}
