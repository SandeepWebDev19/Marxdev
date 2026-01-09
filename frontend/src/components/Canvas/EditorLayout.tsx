import { useState } from "react";
import WamPalette from "../Palette/WamPalette";
import MainCanvas, { type LinkTool, type SelectedItem, type AiDiagram } from "./MainCanvas";
import PropertiesPanel from "../Palette/PropertyMngPanel";
import "./EditorLayout.css";

type EditorLayoutProps = {
  externalDiagram: AiDiagram | null;
};

export default function EditorLayout({ externalDiagram }: EditorLayoutProps) {
  const [activeLinkTool, setActiveLinkTool] = useState<LinkTool>("legacy");
  const [selected, setSelected] = useState<SelectedItem>(null);
  const [model, setModel] = useState<{ nodes: any[]; edges: any[] }>({ nodes: [], edges: [] });

  return (
    <div className="editorShell">
      <aside className="leftPanel">
        <WamPalette />
      </aside>

      <main className="centerCanvas">
        <MainCanvas
          activeLinkTool={activeLinkTool}
          onActivateLinkTool={setActiveLinkTool}
          onSelectionChange={setSelected}
          onModelChange={setModel}
          externalDiagram={externalDiagram}
        />
      </main>

      <aside className="rightPanel">
        <PropertiesPanel selected={selected} model={model} />
      </aside>
    </div>
  );
}



// import { useState } from "react";
// import WamPalette from "../Palette/WamPalette";
// import MainCanvas, { type LinkTool, type SelectedItem } from "./MainCanvas";
// import PropertiesPanel from "../Palette/PropertyMngPanel";
// import "./EditorLayout.css";

// export default function EditorLayout() {
//   const [activeLinkTool, setActiveLinkTool] = useState<LinkTool>("legacy");

//   const [selected, setSelected] = useState<SelectedItem>(null);
//   const [model, setModel] = useState<{ nodes: any[]; edges: any[] }>({ nodes: [], edges: [] });

//   return (
//     <div className="editorShell">
//       <aside className="leftPanel">
//         <WamPalette />
//       </aside>

//       <main className="centerCanvas">
//         <MainCanvas
//           activeLinkTool={activeLinkTool}
//           onActivateLinkTool={setActiveLinkTool}
//           onSelectionChange={setSelected}
//           onModelChange={setModel}
//         />
//       </main>

//       <aside className="rightPanel">
//         <PropertiesPanel selected={selected} model={model} />
//       </aside>
//     </div>
//   );
// }
