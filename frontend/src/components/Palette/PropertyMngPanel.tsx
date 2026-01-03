import { useEffect, useState } from "react";
import type { SelectedItem } from "../Canvas/MainCanvas";
import "./PropertyMngPanel.css";

function prettyWamType(t: string) {
  switch (t) {
    case "service": return "Service";
    case "application": return "Application";
    case "dataProvider": return "Data Provider";
    case "processUnit": return "Process Unit";
    case "identityProvider": return "Identity Provider";
    case "securityRealm": return "Security Realm";
    case "aiService": return "AI Service";
    case "aiApplication": return "AI Application";
    case "dataset": return "Dataset";
    case "aiProcess": return "AI Process";
    default: return t;
  }
}

function prettyLinkType(t: string) {
  switch (t) {
    case "legacy": return "Legacy Relationship";
    case "invocation": return "Invocation";
    case "trust": return "Trust Relationship";
    default: return t;
  }
}

export default function PropertyMngPanel({ selected }: { selected: SelectedItem }) {
  const [name, setName] = useState("");

  useEffect(() => {
    if (!selected) {
      setName("");
      return;
    }
    setName(selected.kind === "wam" ? selected.label : "");
  }, [selected]);

  if (!selected) {
    return (
      <div className="ppWrap">
        <div className="ppTitle">Element Properties</div>
        <div className="ppEmpty">Select an element on the canvas.</div>
      </div>
    );
  }

  const typeText =
    selected.kind === "wam"
      ? prettyWamType(selected.wamType)
      : prettyLinkType(selected.linkType);

  return (
    <div className="ppWrap">
      <div className="ppTitle">Element Properties</div>

      {/* LABEL (editable) — only for WAM nodes */}
      {selected.kind === "wam" && (
        <div className="ppSection">
          <div className="ppLabel">Label</div>
          <input
            className="ppInput"
            value={name}
            onChange={(e) => {
              const v = e.target.value;
              setName(v);
              selected.setLabel(v);
            }}
            placeholder="Type a label"
          />
        </div>
      )}

      {/* TYPE (read-only) */}
      <div className="ppSection">
        <div className="ppLabel">Type</div>
        <div className="ppReadOnly">{typeText}</div>
      </div>
    </div>
  );
}
