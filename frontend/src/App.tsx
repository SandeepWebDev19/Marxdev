import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { useState } from "react";

import Home from "./components/Home";
import EditorLayout from "./components/Canvas/EditorLayout";
import Header from "./components/Common/Header";
import Signup from "./components/User/Signup";
import ForgotPassword from "./components/User/ForgotPassword";
import Login from "./components/User/Login";
import ChatWidget from "./components/chat/ChatWidget";

function App() {
  // THIS controls chat open / close
  const [chatOpen, setChatOpen] = useState(false);

  return (
    <Router>
      {/* Header gets a button click handler */}
      <Header onChatClick={() => setChatOpen(true)} />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/maincanvas" element={<EditorLayout />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Routes>

      {/* Chat widget lives here */}
      <ChatWidget open={chatOpen} onClose={() => setChatOpen(false)} />
    </Router>
  );
}

export default App;
