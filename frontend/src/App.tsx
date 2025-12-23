import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Home from "./components/Home";
import EditorLayout from "./components/Canvas/EditorLayout";

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/maincanvas" element={<EditorLayout />} />
      </Routes>
    </Router>
  );
}

export default App;
