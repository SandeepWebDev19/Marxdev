import MainCanvas from "./MainCanvas";
import "./EditorShell.css";

export default function EditorShell() {
  return (
    <div className="app">
      <aside className="sidebar left">
        <div className="panel">
          <h3>WAM Elements</h3>
          <p>Palette goes here.</p>
        </div>
      </aside>

      <main className="canvas">
        <MainCanvas />
      </main>

      <aside className="sidebar right">
        <div className="panel">
          <h3>Properties</h3>
          <p>Selected node properties go here.</p>
        </div>
      </aside>
    </div>
  );
}
