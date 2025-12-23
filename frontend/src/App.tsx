import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Home from "./components/Home";
import MainCanvas from "./components/Canvas/MainCanvas";

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/maincanvas" element={<MainCanvas />} />
      </Routes>
    </Router>
  );
}

export default App;
