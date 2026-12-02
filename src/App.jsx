import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AfterhoursApp } from './afterhours/AfterhoursApp.jsx';

function WritingRedirect() {
  return <Navigate to="/blog" replace />;
}

function LegacyWritingGuard() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    if (pathname === '/writing') navigate('/blog', { replace: true });
  }, [pathname, navigate]);
  return null;
}

export function App() {
  return (
  <>
    <LegacyWritingGuard />
    <Routes>
      <Route path="/" element={<AfterhoursApp />} />
      <Route path="/about" element={<AfterhoursApp />} />
      <Route path="/blog" element={<AfterhoursApp />} />
      <Route path="/writing" element={<WritingRedirect />} />
      <Route path="/posts/:slug" element={<AfterhoursApp />} />
      <Route path="*" element={<AfterhoursApp />} />
    </Routes>
  </>
  );
}