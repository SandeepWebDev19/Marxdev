import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./components/Login";
//import Signup from "./components/Signup";

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* default → go to /login */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
