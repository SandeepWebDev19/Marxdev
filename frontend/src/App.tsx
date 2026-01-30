import { BrowserRouter as Router, Routes, Route, useLocation } from "react-router-dom";
import { useState } from "react";

import Home from "./components/Home";
import EditorLayout from "./components/Canvas/EditorLayout";
import Header from "./components/Common/Header";
import Signup from "./components/User/Signup";
import ForgotPassword from "./components/User/ForgotPassword";
import Login from "./components/User/Login";
import ChatWidget from "./components/Chat/ChatWidget";
import type { AiDiagram } from "./components/Canvas/MainCanvas";

function AppContent() {
  const [chatOpen, setChatOpen] = useState(false);
  const [aiDiagram, setAiDiagram] = useState<AiDiagram | null>(null);
  const location = useLocation();

  // 🔥 key: Header click triggers validation run inside EditorLayout
  const [validateNonce, setValidateNonce] = useState(0);

  // Hide header on auth pages
  const authPages = ['/login', '/signup', '/forgot-password', '/otp', '/new-password'];
  const showHeader = !authPages.includes(location.pathname);

  return (
    <>
      {showHeader && (
        <Header
          onChatClick={() => setChatOpen(true)}
          onValidationClick={() => setValidateNonce((n) => n + 1)}
        />
      )}

      <Routes>
        <Route path="/" element={<Home />} />
        <Route
          path="/maincanvas"
          element={<EditorLayout externalDiagram={aiDiagram} validateNonce={validateNonce} />}
        />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Routes>

      <ChatWidget
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        onApplyDiagram={(d: AiDiagram) => {
          setAiDiagram(d);
          setChatOpen(false);
        }}
      />
    </>
  );
}

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;
