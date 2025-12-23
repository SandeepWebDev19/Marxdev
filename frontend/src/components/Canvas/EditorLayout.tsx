import WamPalette from "../Palette/WamPalette";
import MainCanvas from "./MainCanvas";
import "./EditorLayout.css";

export default function EditorLayout() {
  return (
    <div className="editorShell">
      <aside className="leftPanel">
        <WamPalette />
      </aside>

      <main className="centerCanvas">
        <MainCanvas />
      </main>
    </div>
  );
}
