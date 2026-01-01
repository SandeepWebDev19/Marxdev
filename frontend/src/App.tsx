import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Home from "./components/Home";
import EditorLayout from "./components/Canvas/EditorLayout";
import Header from "./components/Common/Header";

function App() {
  return (
    <Router>
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/maincanvas" element={<EditorLayout />} />
      </Routes>
    </Router>
  );
}

export default App;
