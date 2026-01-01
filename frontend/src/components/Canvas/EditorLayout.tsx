import { useState } from "react";
import WamPalette from "../Palette/WamPalette";
import MainCanvas, { type LinkTool } from "./MainCanvas";
import "./EditorLayout.css";

export default function EditorLayout() {
  // Legacy is the default link type
  const [activeLinkTool, setActiveLinkTool] = useState<LinkTool>("legacy");

  return (
    <div className="editorShell">
      {/* LEFT PANEL */}
      <aside className="leftPanel">
        <WamPalette
          activeLinkTool={activeLinkTool}
          onSelectLinkTool={setActiveLinkTool}
        />
      </aside>

      {/* CANVAS */}
      <main className="centerCanvas">
        <MainCanvas activeLinkTool={activeLinkTool} />
      </main>
    </div>
  );
}

