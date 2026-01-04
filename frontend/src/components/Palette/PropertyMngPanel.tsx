import { useEffect, useMemo, useState } from "react";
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
  const [desc, setDesc] = useState("");

  const props = useMemo<Record<string, any>>(() => {
    if (!selected) return {};
    return (selected as any).props ?? {};
  }, [selected]);

  useEffect(() => {
    if (!selected) {
      setName("");
      setDesc("");
      return;
    }
    if (selected.kind === "wam") {
      setName(selected.label ?? "");
      setDesc((selected as any).description ?? "");
    } else {
      setName("");
      setDesc((selected as any).description ?? "");
    }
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

  const setPropSafe = (k: string, v: any) => {
    // both link and wam branches have setProp in the updated SelectedItem
    (selected as any).setProp(k, v);
  };

  return (
    <div className="ppWrap">
      <div className="ppTitle">Element Properties</div>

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

      <div className="ppSection">
        <div className="ppLabel">Type</div>
        <div className="ppReadOnly">{typeText}</div>
      </div>

      <div className="ppSection">
        <div className="ppLabel">Description</div>
        <textarea
          className="ppInput"
          style={{ height: 90, paddingTop: 8, paddingBottom: 8 }}
          value={desc}
          onChange={(e) => {
            const v = e.target.value;
            setDesc(v);
            (selected as any).setDescription(v);
          }}
          placeholder="Explain this element for non-technical stakeholders"
        />
        <div className="ppHint">
          Human-readable description used for documentation and communication.
        </div>
      </div>

      {/* show one key field for Services */}
      {selected.kind === "wam" && (selected.wamType === "service" || selected.wamType === "aiService") && (
        <div className="ppSection">
          <div className="ppLabel">Endpoint</div>
          <input
            className="ppInput"
            value={props.endpoint ?? ""}
            onChange={(e) => setPropSafe("endpoint", e.target.value)}
            placeholder="https://api.example.com/..."
          />
        </div>
      )}

      {selected.kind === "link" && selected.linkType === "invocation" && (
        <div className="ppSection">
          <div className="ppLabel">Protocol</div>
          <select
            className="ppSelect"
            value={props.protocol ?? "HTTPS"}
            onChange={(e) => setPropSafe("protocol", e.target.value)}
          >
            <option value="HTTP">HTTP</option>
            <option value="HTTPS">HTTPS</option>
            <option value="SOAP">SOAP</option>
          </select>
        </div>
      )}
    </div>
  );
}
