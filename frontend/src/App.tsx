import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Home from "./components/Home";
import EditorLayout from "./components/Canvas/EditorLayout";
import Header from "./components/Common/Header";
import Signup from "./components/User/Signup";
import ForgotPassword from "./components/User/ForgotPassword";
import Login from "./components/User/Login";

function App() {
  return (
    <Router>
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/maincanvas" element={<EditorLayout />} />
        {/* <Route path="/" element={<Navigate to="/login" replace />} /> */}
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Routes>
    </Router>
  );
}

export default App;


