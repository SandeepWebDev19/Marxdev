import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";
import { useState } from "react";
import "./App.css";

import EditorLayout from "./components/Canvas/EditorLayout";
import Header from "./components/Common/Header";
import Signup from "./components/User/Signup";
import ForgotPassword from "./components/User/ForgotPassword";
import Login from "./components/User/Login";
import MyDiagrams from "./components/User/MyDiagrams";
import ChatWidget from "./components/chat/ChatWidget";
import type { AiDiagram } from "./components/Canvas/MainCanvas";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/Common/ProtectedRoute";
import IntegrationsPage from "./components/Integrations/IntegrationsPage";

function AppContent() {
  const [chatOpen, setChatOpen] = useState(false);
  const [aiDiagram, setAiDiagram] = useState<AiDiagram | null>(null);
  const location = useLocation();

  //key: Header click triggers validation run inside EditorLayout
  const [validateNonce, setValidateNonce] = useState(0);
  // Cost estimate trigger
  const [costEstimateNonce, setCostEstimateNonce] = useState(0);

  // Hide header on auth pages
  const authPages = [
    "/login",
    "/signup",
    "/forgot-password",
    "/otp",
    "/new-password",
  ];
  const showHeader = !authPages.includes(location.pathname);

  return (
    <>
      {showHeader && (
        <Header
          onChatClick={() => setChatOpen(true)}
          onValidationClick={() => setValidateNonce((n) => n + 1)}
          onCostEstimateClick={() => setCostEstimateNonce((n) => n + 1)}
        />
      )}

      <Routes>
        {/* Protected routes - require login */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <EditorLayout
                externalDiagram={aiDiagram}
                validateNonce={validateNonce}
                costEstimateNonce={costEstimateNonce}
              />
            </ProtectedRoute>
          }
        />
        <Route
          path="/maincanvas"
          element={
            <ProtectedRoute>
              <EditorLayout
                externalDiagram={aiDiagram}
                validateNonce={validateNonce}
                costEstimateNonce={costEstimateNonce}
              />
            </ProtectedRoute>
          }
        />

        <Route
          path="/my-diagrams"
          element={
            <ProtectedRoute>
              <MyDiagrams onLoadDiagram={(d) => setAiDiagram(d)} />
            </ProtectedRoute>
          }
        />

        <Route
          path="/integrations"
          element={
            <ProtectedRoute>
              <IntegrationsPage />
            </ProtectedRoute>
          }
        />

        {/* Public routes */}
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
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </Router>
  );
}

export default App;
