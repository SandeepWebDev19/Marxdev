import { useState } from "react";
import WamPalette from "../Palette/WamPalette";
import MainCanvas, { type LinkTool } from "./MainCanvas";
import "./EditorLayout.css";

export default function EditorLayout() {
  // Keep this only for internal edge styling (optional).
  // It is NOT used for palette highlighting anymore.
  const [activeLinkTool, setActiveLinkTool] = useState<LinkTool>("legacy");

  return (
    <div className="editorShell">
      <aside className="leftPanel">
        <WamPalette />
      </aside>

      <main className="centerCanvas">
        <MainCanvas
          activeLinkTool={activeLinkTool}
          onActivateLinkTool={setActiveLinkTool}
        />
      </main>
    </div>
  );
}
