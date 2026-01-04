import { useEffect, useMemo, useState } from "react";
import type { SelectedItem } from "../Canvas/MainCanvas";
import "./PropertyMngPanel.css";

type ModelSnapshot = { nodes: any[]; edges: any[] };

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

function downloadText(filename: string, content: string, mime = "text/plain") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function ttlEscape(s: string) {
  return String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n");
}

function buildExportJSON(model: ModelSnapshot) {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    nodes: model.nodes
      .filter((n) => n?.type === "wam")
      .map((n) => ({
        id: n.id,
        type: n.data?.wamType ?? "unknown",
        label: n.data?.label ?? "",
        description: n.data?.description ?? "",
        props: n.data?.props ?? {},
        position: n.position,
      })),
    edges: model.edges.map((e) => ({
      id: e.id,
      type: e.data?.linkType ?? "link",
      from: e.source,
      to: e.target,
      description: e.data?.description ?? "",
      props: e.data?.props ?? {},
    })),
  };
}

function buildExportTurtle(model: ModelSnapshot) {
  const BASE = "https://tucid/cpm/";
  const wamNS = `${BASE}wam#`;
  const exNS = `${BASE}diagram#`;

  const lines: string[] = [];
  lines.push(`@prefix wam: <${wamNS}> .`);
  lines.push(`@prefix ex: <${exNS}> .`);
  lines.push(`@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .`);
  lines.push(`@prefix dct: <http://purl.org/dc/terms/> .`);
  lines.push("");

  for (const n of model.nodes.filter((x) => x?.type === "wam")) {
    const id = `ex:${n.id}`;
    const wamType = n.data?.wamType ?? "Unknown";
    const label = n.data?.label ?? "";
    const description = n.data?.description ?? "";
    const props = n.data?.props ?? {};

    lines.push(`${id} a wam:${wamType} ;`);
    if (label) lines.push(`  rdfs:label "${ttlEscape(label)}" ;`);
    if (description) lines.push(`  dct:description "${ttlEscape(description)}" ;`);

    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null || v === "") continue;
      const lit =
        typeof v === "boolean" || typeof v === "number"
          ? `"${String(v)}"`
          : `"${ttlEscape(String(v))}"`;
      lines.push(`  wam:${k} ${lit} ;`);
    }

    // replace trailing ";" with "."
    lines[lines.length - 1] = lines[lines.length - 1].replace(/;$/, ".");
    lines.push("");
  }

  for (const e of model.edges) {
    const edgeId = `ex:${e.id}`;
    const s = `ex:${e.source}`;
    const t = `ex:${e.target}`;
    const linkType = e.data?.linkType ?? "link";
    const description = e.data?.description ?? "";
    const props = e.data?.props ?? {};

    lines.push(`${edgeId} a wam:${linkType} ;`);
    lines.push(`  wam:from ${s} ;`);
    lines.push(`  wam:to ${t} ;`);
    if (description) lines.push(`  dct:description "${ttlEscape(description)}" ;`);

    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null || v === "") continue;
      const lit =
        typeof v === "boolean" || typeof v === "number"
          ? `"${String(v)}"`
          : `"${ttlEscape(String(v))}"`;
      lines.push(`  wam:${k} ${lit} ;`);
    }

    lines[lines.length - 1] = lines[lines.length - 1].replace(/;$/, ".");
    lines.push("");
  }

  return lines.join("\n");
}

export default function PropertyMngPanel({
  selected,
  model,
}: {
  selected: SelectedItem;
  model: ModelSnapshot;
}) {
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");

  // Always compute props safely (hooks must be unconditional)
  const props = useMemo<Record<string, any>>(() => {
    if (!selected) return {};
    return selected.props ?? {};
  }, [selected]);

  useEffect(() => {
    if (!selected) {
      setName("");
      setDesc("");
      return;
    }

    if (selected.kind === "wam") {
      setName(selected.label ?? "");
    } else {
      setName("");
    }

    setDesc(selected.description ?? "");
  }, [selected]);

  const typeText = !selected
    ? ""
    : selected.kind === "wam"
    ? prettyWamType(selected.wamType)
    : prettyLinkType(selected.linkType);

  const setPropSafe = (k: string, v: any) => {
    if (!selected) return;
    selected.setProp(k, v);
  };

  const canEdit = !!selected;

  return (
    <div className="ppWrap">
      <div className="ppTitle">Element Properties</div>

      {/* Export buttons (always visible) */}
      <div className="ppSection">
        <div className="ppLabel">Export</div>
        <div className="ppRow">
          <button
            className="ppBtn"
            onClick={() => {
              const payload = buildExportJSON(model);
              downloadText(
                "wam-diagram.json",
                JSON.stringify(payload, null, 2),
                "application/json"
              );
            }}
          >
            Export JSON
          </button>

          <button
            className="ppBtn"
            onClick={() => {
              const ttl = buildExportTurtle(model);
              downloadText("wam-diagram.ttl", ttl, "text/turtle");
            }}
          >
            Export Turtle/N3
          </button>
        </div>
        <div className="ppHint">Exports include descriptions and element properties.</div>
      </div>

      {!selected && <div className="ppEmpty">Select an element on the canvas.</div>}

      {selected && (
        <>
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

          {/* DESCRIPTION */}
          <div className="ppSection">
            <div className="ppLabel">Description</div>
            <textarea
              className="ppInput"
              style={{ height: 90, paddingTop: 8, paddingBottom: 8 }}
              value={desc}
              onChange={(e) => {
                const v = e.target.value;
                setDesc(v);
                selected.setDescription(v);
              }}
              placeholder="Explain this element for non-technical stakeholders"
              disabled={!canEdit}
            />
            <div className="ppHint">
              Human-readable description used for documentation and communication.
            </div>
          </div>

          {/* Example: show one key field for Services */}
          {selected.kind === "wam" &&
            (selected.wamType === "service" || selected.wamType === "aiService") && (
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

          {/* Example: Invocation link */}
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
        </>
      )}
    </div>
  );
}
