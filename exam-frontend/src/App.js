// import React from 'react';
// import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
// import Home from './components/Home';
// import Login from './components/Login';
// import Signup from './components/Signup';
// import Dashboard from './components/Dashboard'; 
// import UploadPdf from './components/UploadPdf';
// import UploadDocx from './components/UploadDocx';
// import InsertQuestion from './components/InsertQuestion';
// import QuestionView from './components/QuestionView';
// import EditQuestion from './components/EditQuestion';
// import PromptBased from './components/PromptBased';
// import McqBased from './components/McqBased';
// import GenerateFromSyllabus from './components/GenerateFromSyllabus';
// import GenerateMcq from './components/GenerateMcq';

// function App() {
//   const isUserAuthenticated = !!localStorage.getItem('access_token');
//   // const isAuthenticated = !!localStorage.getItem("access_token");


//   return (
//     <Router>
//       <Routes>
//       <Route path="/" element={<Home />} />
//       <Route path="/signup" element={<Signup />} />
//         <Route path="/login" element={<Login />} />
//         <Route path="/dashboard" element={isUserAuthenticated ? <Dashboard /> : <Navigate to="/login" />} />
//         {/* UPLOADING */}
//         <Route path="/upload_pdf" element={isUserAuthenticated ? <UploadPdf /> : <Navigate to="/login" />} />
//         <Route path="/upload_docx" element={isUserAuthenticated ? <UploadDocx /> : <Navigate to="/login" />} />
//         {/* MANAGE QUESTIONS */}
//         <Route path="/insert" element={isUserAuthenticated ? <InsertQuestion /> : <Navigate to="/login" />} />
//         <Route path="/questions" element={<QuestionView />} />
//         <Route path="/delete" element={<EditQuestion />} />
//         {/* DASHBOARD */}
//         <Route path="/auto_generate_from_syllabus" element={<GenerateFromSyllabus/>} />
//         <Route path="/generate-prompt" element={<PromptBased/>} />
//         <Route path="/generate_mcq_from_syllabus" element={<GenerateMcq/>} />
//         <Route path="/generate-mcqs" element={<McqBased />} />
       
//         <Route path="*" element={<Navigate to="/login" />} />
//       </Routes>
//     </Router>
//   );
// }

// export default App;
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Home from './components/Home';
import Login from './components/Login';
import Signup from './components/Signup';
import Dashboard from './components/Dashboard';
import UploadPdf from './components/UploadPdf';
import UploadDocx from './components/UploadDocx';
import InsertQuestion from './components/InsertQuestion';
import QuestionView from './components/QuestionView';
import EditQuestion from './components/EditQuestion';
import PromptBased from './components/PromptBased';
import McqBased from './components/McqBased';
import GenerateFromSyllabus from './components/GenerateFromSyllabus';
import GenerateMcq from './components/GenerateMcq';
import PrivateRoute from './components/PrivateRoute'; // <-- NEW

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />

        {/* PROTECTED ROUTES */}
        <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
        <Route path="/upload_pdf" element={<PrivateRoute><UploadPdf /></PrivateRoute>} />
        <Route path="/upload_docx" element={<PrivateRoute><UploadDocx /></PrivateRoute>} />
        <Route path="/insert" element={<PrivateRoute><InsertQuestion /></PrivateRoute>} />
        <Route path="/questions" element={<PrivateRoute><QuestionView /></PrivateRoute>} />
        <Route path="/delete" element={<PrivateRoute><EditQuestion /></PrivateRoute>} />
        <Route path="/auto_generate_from_syllabus" element={<PrivateRoute><GenerateFromSyllabus /></PrivateRoute>} />
        <Route path="/generate-prompt" element={<PrivateRoute><PromptBased /></PrivateRoute>} />
        <Route path="/generate_mcq_from_syllabus" element={<PrivateRoute><GenerateMcq /></PrivateRoute>} />
        <Route path="/generate-mcqs" element={<PrivateRoute><McqBased /></PrivateRoute>} />

        {/* Catch-all: redirect to login */}
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </Router>
  );
}

export default App;
