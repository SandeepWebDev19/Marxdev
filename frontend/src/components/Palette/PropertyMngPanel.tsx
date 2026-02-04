// import React, { useState, useRef, useEffect, useMemo } from "react";
// import { toPng } from "html-to-image";
// import "./PropertyMngPanel.css";

// // Types
// type SelectedItem = {
//   kind: "wam" | "link";
//   id?: string;
//   wamType?: string;
//   linkType?: string;
//   label?: string;
//   description?: string;
//   props?: Record<string, any>;
//   setLabel?: (label: string) => void;
//   setDescription?: (desc: string) => void;
//   setProp?: (key: string, value: any) => void;
// };

// type ModelSnapshot = {
//   nodes: any[];
//   edges: any[];
// };

// interface PropertyMngPanelProps {
//   selected: SelectedItem | null;
//   model: ModelSnapshot;
// }

// type SnackbarState = { message: string; type: "success" | "error" } | null;
// type NotifyFn = (message: string, type?: "success" | "error") => void;

// // Utility Functions
// function prettyWamType(t: string): string {
//   const types: Record<string, string> = {
//     service: "Service",
//     application: "Application",
//     dataProvider: "Data Provider",
//     processUnit: "Process Unit",
//     identityProvider: "Identity Provider",
//     securityRealm: "Security Realm",
//     aiService: "AI Service",
//     aiApplication: "AI Application",
//     dataset: "Dataset",
//     aiProcess: "AI Process",
//   };
//   return types[t] || t;
// }

// function prettyLinkType(t: string): string {
//   const types: Record<string, string> = {
//     legacy: "Legacy Relationship",
//     invocation: "Invocation",
//     trust: "Trust Relationship",
//   };
//   return types[t] || t;
// }

// function downloadText(
//   filename: string,
//   content: string,
//   mime: string = "text/plain",
// ): void {
//   const blob = new Blob([content], { type: mime });
//   const url = URL.createObjectURL(blob);
//   const a = document.createElement("a");
//   a.href = url;
//   a.download = filename;
//   a.click();
//   URL.revokeObjectURL(url);
// }

// function ttlEscape(s: string): string {
//   return String(s)
//     .replace(/\\/g, "\\\\")
//     .replace(/"/g, '\\"')
//     .replace(/\n/g, "\\n");
// }

// function buildExportJSON(model: ModelSnapshot): Record<string, any> {
//   return {
//     version: 1,
//     exportedAt: new Date().toISOString(),
//     nodes: model.nodes
//       .filter((n) => n?.type === "wam")
//       .map((n) => {
//         const nodeData = n.data ?? {};
//         const props = nodeData.props ?? {};
        
//         // Build comprehensive node info
//         const nodeInfo: any = {
//           id: n.id,
//           type: nodeData.wamType ?? "unknown",
//           label: nodeData.label ?? "",
//           description: nodeData.description ?? "",
//           position: n.position,
//           properties: {
//             // Common properties
//             ...props,
//           },
//         };

//         // Add AI/Dataset specific properties if present
//         if (["aiService", "aiApplication", "aiProcess", "dataset"].includes(nodeData.wamType ?? "")) {
//           nodeInfo.properties = {
//             ...nodeInfo.properties,
//             inputs: props.inputs ?? "",
//             outputs: props.outputs ?? "",
//             dataset: props.dataset ?? "",
//             modelName: props.modelName ?? "",
//             functionality: props.functionality ?? "",
//             biasConsiderations: props.biasConsiderations ?? "",
//           };
//         }

//         // Add service/endpoint properties if present
//         if (["service", "aiService"].includes(nodeData.wamType ?? "")) {
//           nodeInfo.properties = {
//             ...nodeInfo.properties,
//             endpoint: props.endpoint ?? "",
//             protocol: props.protocol ?? "HTTPS",
//           };
//         }

//         return nodeInfo;
//       }),
//     edges: model.edges.map((e) => {
//       const edgeData = e.data ?? {};
//       const props = edgeData.props ?? {};
      
//       // Find source and target node labels for reference
//       const sourceNode = model.nodes.find((n) => n.id === e.source);
//       const targetNode = model.nodes.find((n) => n.id === e.target);

//       const edgeInfo: any = {
//         id: e.id,
//         type: edgeData.linkType ?? "link",
//         from: e.source,
//         fromLabel: sourceNode?.data?.label ?? "",
//         to: e.target,
//         toLabel: targetNode?.data?.label ?? "",
//         description: edgeData.description ?? "",
//         properties: {
//           ...props,
//         },
//       };

//       // Add invocation-specific properties
//       if (edgeData.linkType === "invocation") {
//         edgeInfo.properties = {
//           ...edgeInfo.properties,
//           protocol: props.protocol ?? "HTTPS",
//         };
//       }

//       return edgeInfo;
//     }),
//   };
// }

// function buildExportTurtle(model: ModelSnapshot): string {
//   const BASE = "https://tucid/cpm/";
//   const wamNS = `${BASE}wam#`;
//   const exNS = `${BASE}diagram#`;

//   const lines: string[] = [];
//   lines.push(`@prefix wam: <${wamNS}> .`);
//   lines.push(`@prefix ex: <${exNS}> .`);
//   lines.push(`@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .`);
//   lines.push(`@prefix dct: <http://purl.org/dc/terms/> .`);
//   lines.push("");

//   for (const n of model.nodes.filter((x) => x?.type === "wam")) {
//     const id = `ex:${n.id}`;
//     const wamType = n.data?.wamType ?? "Unknown";
//     const label = n.data?.label ?? "";
//     const description = n.data?.description ?? "";
//     const props = n.data?.props ?? {};

//     lines.push(`${id} a wam:${wamType} ;`);
//     if (label) lines.push(`  rdfs:label "${ttlEscape(label)}" ;`);
//     if (description)
//       lines.push(`  dct:description "${ttlEscape(description)}" ;`);

//     for (const [k, v] of Object.entries(props)) {
//       if (v === undefined || v === null || v === "") continue;
//       const lit =
//         typeof v === "boolean" || typeof v === "number"
//           ? `"${String(v)}"`
//           : `"${ttlEscape(String(v))}"`;
//       lines.push(`  wam:${k} ${lit} ;`);
//     }

//     lines[lines.length - 1] = lines[lines.length - 1].replace(/;$/, ".");
//     lines.push("");
//   }

//   for (const e of model.edges) {
//     const edgeId = `ex:${e.id}`;
//     const s = `ex:${e.source}`;
//     const t = `ex:${e.target}`;
//     const linkType = e.data?.linkType ?? "link";
//     const description = e.data?.description ?? "";
//     const props = e.data?.props ?? {};

//     lines.push(`${edgeId} a wam:${linkType} ;`);
//     lines.push(`  wam:from ${s} ;`);
//     lines.push(`  wam:to ${t} ;`);
//     if (description)
//       lines.push(`  dct:description "${ttlEscape(description)}" ;`);

//     for (const [k, v] of Object.entries(props)) {
//       if (v === undefined || v === null || v === "") continue;
//       const lit =
//         typeof v === "boolean" || typeof v === "number"
//           ? `"${String(v)}"`
//           : `"${ttlEscape(String(v))}"`;
//       lines.push(`  wam:${k} ${lit} ;`);
//     }

//     lines[lines.length - 1] = lines[lines.length - 1].replace(/;$/, ".");
//     lines.push("");
//   }

//   return lines.join("\n");
// }

// function buildExportJSONLD(model: ModelSnapshot): Record<string, any> {
//   const BASE = "https://tucid/cpm/";
//   const wamNS = `${BASE}wam#`;
//   const exNS = `${BASE}diagram#`;

//   const graph: any[] = [];

//   for (const n of model.nodes.filter((x) => x?.type === "wam")) {
//     const wamType = n.data?.wamType ?? "Unknown";
//     const nodeObj: any = {
//       "@id": `ex:${n.id}`,
//       "@type": `wam:${wamType}`,
//       "rdfs:label": n.data?.label || undefined,
//       "dct:description": n.data?.description || undefined,
//     };

//     const props = n.data?.props ?? {};
//     for (const [k, v] of Object.entries(props)) {
//       if (v === undefined || v === null || v === "") continue;
//       nodeObj[`wam:${k}`] = v;
//     }
//     graph.push(nodeObj);
//   }

//   for (const e of model.edges) {
//     const linkType = e.data?.linkType ?? "link";
//     const edgeObj: any = {
//       "@id": `ex:${e.id}`,
//       "@type": `wam:${linkType}`,
//       "wam:from": { "@id": `ex:${e.source}` },
//       "wam:to": { "@id": `ex:${e.target}` },
//       "dct:description": e.data?.description || undefined,
//     };

//     const props = e.data?.props ?? {};
//     for (const [k, v] of Object.entries(props)) {
//       if (v === undefined || v === null || v === "") continue;
//       edgeObj[`wam:${k}`] = v;
//     }
//     graph.push(edgeObj);
//   }

//   return {
//     "@context": {
//       wam: wamNS,
//       ex: exNS,
//       rdfs: "http://www.w3.org/2000/01/rdf-schema#",
//       dct: "http://purl.org/dc/terms/",
//     },
//     "@graph": graph,
//   };
// }

// // Minimal Snackbar UI (no external libs)
// function Snackbar({
//   value,
//   onClose,
// }: {
//   value: SnackbarState;
//   onClose: () => void;
// }) {
//   if (!value) return null;

//   const isSuccess = value.type === "success";

//   return (
//     <div
//       role="status"
//       aria-live="polite"
//       className={`ppSnackbar ${isSuccess ? "success" : "error"}`}
//       onClick={onClose}
//       title="Click to dismiss"
//     >
//       <span className="ppSnackbarMsg">{value.message}</span>
//       <button className="ppSnackbarClose" onClick={onClose} aria-label="Close">
//         ✕
//       </button>
//     </div>
//   );
// }

// // Element Tab Component (unchanged features)
// function ElementTab({ selected }: { selected: SelectedItem | null }) {
//   const [name, setName] = useState("");
//   const [description, setDescription] = useState("");
//   const [endpoint, setEndpoint] = useState("");
//   const [protocol, setProtocol] = useState("HTTPS");

//   // New AI & Cost fields
//   const [inputs, setInputs] = useState("");
//   const [outputs, setOutputs] = useState("");
//   const [dataset, setDataset] = useState("");
//   const [modelName, setModelName] = useState("");
//   const [functionality, setFunctionality] = useState("Inference");
//   const [bias, setBias] = useState("");

//   const props = useMemo(() => selected?.props ?? {}, [selected]);

//   useEffect(() => {
//     if (!selected) {
//       setName("");
//       setDescription("");
//       setEndpoint("");
//       setInputs("");
//       setOutputs("");
//       setDataset("");
//       setModelName("");
//       setFunctionality("Inference");
//       setBias("");
//       return;
//     }
//     setName(selected.label ?? "");
//     setDescription(selected.description ?? "");
//     setEndpoint((props as any).endpoint ?? "");
//     setProtocol((props as any).protocol ?? "HTTPS");

//     // Load new props
//     setInputs((props as any).inputs ?? "");
//     setOutputs((props as any).outputs ?? "");
//     setDataset((props as any).dataset ?? "");
//     setModelName((props as any).modelName ?? "");
//     setFunctionality((props as any).functionality ?? "Inference");
//     setBias((props as any).biasConsiderations ?? "");
//   }, [selected, props]);

//   const typeText =
//     selected?.kind === "wam"
//       ? prettyWamType(selected.wamType ?? "Unknown")
//       : prettyLinkType(selected?.linkType ?? "link");

//   if (!selected)
//     return <div className="ppEmpty">Select an element on the canvas</div>;

//   return (
//     <div>
//       {selected.kind === "wam" && (
//         <div className="ppSection">
//           <label className="ppLabel">Label</label>
//           <input
//             type="text"
//             placeholder="Write a label"
//             value={name}
//             onChange={(e) => {
//               setName(e.target.value);
//               selected.setLabel?.(e.target.value);
//             }}
//             className="ppInput"
//           />
//         </div>
//       )}

//       <div className="ppSection">
//         <label className="ppLabel">Type</label>
//         <div className="ppReadOnly">{typeText}</div>
//       </div>

//       <div className="ppSection">
//         <label className="ppLabel">Description</label>
//         <textarea
//           placeholder="Describe: What it is, what it does, interactions, and any security/AI relevance..."
//           value={description}
//           onChange={(e) => {
//             setDescription(e.target.value);
//             selected.setDescription?.(e.target.value);
//           }}
//           className="ppInput"
//           style={{ height: "100px" }}
//         />
//         <p className="ppHint">
//           Required: Explain role, responsibility, and interactions (ENFIELD
//           Descriptive Language).
//         </p>
//       </div>

//       {selected.kind === "wam" &&
//         ["aiService", "aiApplication", "aiProcess", "dataset"].includes(
//           selected.wamType ?? "",
//         ) && (
//           <>
//             <div className="ppSection">
//               <label className="ppLabel">Inputs</label>
//               <input
//                 type="text"
//                 placeholder="Data types, files, etc."
//                 value={inputs}
//                 onChange={(e) => {
//                   setInputs(e.target.value);
//                   selected.setProp?.("inputs", e.target.value);
//                 }}
//                 className="ppInput"
//               />
//             </div>
//             <div className="ppSection">
//               <label className="ppLabel">Outputs</label>
//               <input
//                 type="text"
//                 placeholder="Results, predictions, etc."
//                 value={outputs}
//                 onChange={(e) => {
//                   setOutputs(e.target.value);
//                   selected.setProp?.("outputs", e.target.value);
//                 }}
//                 className="ppInput"
//               />
//             </div>

//             {["aiService", "aiApplication", "aiProcess"].includes(
//               selected.wamType ?? "",
//             ) && (
//               <>
//                 <div className="ppSection">
//                   <label className="ppLabel">Model & AI Functionality</label>
//                   <select
//                     value={functionality}
//                     onChange={(e) => {
//                       setFunctionality(e.target.value);
//                       selected.setProp?.("functionality", e.target.value);
//                     }}
//                     className="ppSelect"
//                     style={{ marginBottom: "8px" }}
//                   >
//                     <option value="Inference">Inference</option>
//                     <option value="Training">Training</option>
//                     <option value="Fine-tuning">Fine-tuning</option>
//                     <option value="RAG">RAG</option>
//                     <option value="Generation">Generation</option>
//                     <option value="Other">Other</option>
//                   </select>
//                   <input
//                     type="text"
//                     placeholder="Model Name (e.g. GPT-4)"
//                     value={modelName}
//                     onChange={(e) => {
//                       setModelName(e.target.value);
//                       selected.setProp?.("modelName", e.target.value);
//                     }}
//                     className="ppInput"
//                   />
//                 </div>
//                 <div className="ppSection">
//                   <label className="ppLabel">Dataset / Data Source Used</label>
//                   <input
//                     type="text"
//                     placeholder="Training or inference data source"
//                     value={dataset}
//                     onChange={(e) => {
//                       setDataset(e.target.value);
//                       selected.setProp?.("dataset", e.target.value);
//                     }}
//                     className="ppInput"
//                   />
//                 </div>
//                 <div className="ppSection">
//                   <label className="ppLabel">
//                     Bias & Impact Considerations
//                   </label>
//                   <textarea
//                     placeholder="Potential fairness issues, risks, etc."
//                     value={bias}
//                     onChange={(e) => {
//                       setBias(e.target.value);
//                       selected.setProp?.("biasConsiderations", e.target.value);
//                     }}
//                     className="ppInput"
//                     style={{ height: "80px" }}
//                   />
//                 </div>
//               </>
//             )}
//           </>
//         )}

//       {selected.kind === "wam" &&
//         (selected.wamType === "service" ||
//           selected.wamType === "aiService") && (
//           <div className="ppSection">
//             <label className="ppLabel">Endpoint</label>
//             <input
//               type="text"
//               placeholder="https://api.example.com/..."
//               value={endpoint}
//               onChange={(e) => {
//                 setEndpoint(e.target.value);
//                 selected.setProp?.("endpoint", e.target.value);
//               }}
//               className="ppInput"
//             />
//           </div>
//         )}

//       {selected.kind === "link" && selected.linkType === "invocation" && (
//         <div className="ppSection">
//           <label className="ppLabel">Protocol</label>
//           <select
//             value={protocol}
//             onChange={(e) => {
//               setProtocol(e.target.value);
//               selected.setProp?.("protocol", e.target.value);
//             }}
//             className="ppSelect"
//           >
//             <option value="HTTP">HTTP</option>
//             <option value="HTTPS">HTTPS</option>
//             <option value="SOAP">SOAP</option>
//           </select>
//         </div>
//       )}
//     </div>
//   );
// }

// // Diagram Tab Component - UPDATED: Save button now exports JSON
// function DiagramTab({ notify, model }: { notify: NotifyFn; model: ModelSnapshot }) {
//   const [diagramName, setDiagramName] = useState("");
//   const [diagramType, setDiagramType] = useState("Architecture Diagram");
//   const [layout, setLayout] = useState("Hierarchical");

//   const handleSaveJSON = () => {
//     try {
//       const exportData = buildExportJSON(model);
//       const timestamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, -5);
//       const filename = `diagram-${timestamp}.json`;
      
//       const dataStr = JSON.stringify(exportData, null, 2);
//       downloadText(filename, dataStr, "application/json");
//       notify(`Diagram saved as ${filename}`, "success");
//     } catch (error) {
//       console.error("Save error:", error);
//       notify("Error during save", "error");
//     }
//   };

//   return (
//     <div>
//       <div className="ppSection">
//         <h3 className="ppLabel">Diagram Properties</h3>

//         <div style={{ marginTop: "12px" }}>
//           <label className="ppLabel">Diagram Name</label>
//           <input
//             type="text"
//             placeholder="Enter diagram name"
//             value={diagramName}
//             onChange={(e) => setDiagramName(e.target.value)}
//             className="ppInput"
//           />
//         </div>

//         <div style={{ marginTop: "12px" }}>
//           <label className="ppLabel">Diagram Type</label>
//           <select
//             value={diagramType}
//             onChange={(e) => setDiagramType(e.target.value)}
//             className="ppSelect"
//           >
//             <option>Architecture Diagram</option>
//             <option>Flow Diagram</option>
//             <option>Component Diagram</option>
//             <option>Sequence Diagram</option>
//           </select>
//         </div>

//         <div style={{ marginTop: "12px" }}>
//           <label className="ppLabel">Layout</label>
//           <select
//             value={layout}
//             onChange={(e) => setLayout(e.target.value)}
//             className="ppSelect"
//           >
//             <option>Hierarchical</option>
//             <option>Flowchart</option>
//             <option>Circular</option>
//             <option>Grid</option>
//           </select>
//         </div>
//       </div>

//       <div className="ppRow">
//         <button
//           onClick={() => {
//             setDiagramName("");
//             setDiagramType("Architecture Diagram");
//             setLayout("Hierarchical");
//             notify("Reset to defaults!", "success");
//           }}
//           className="ppBtn"
//         >
//           Reset
//         </button>

//         <button
//           onClick={() => {
//             notify(
//               `Applied: Name=${diagramName || "(empty)"} | Type=${diagramType} | Layout=${layout}`,
//               "success",
//             );
//           }}
//           className="ppBtn primary"
//         >
//           Apply
//         </button>
//       </div>

//       <button
//         onClick={handleSaveJSON}
//         className="ppBtn primary ppSaveImageBtn"
//         style={{ width: "100%", marginTop: "12px" }}
//       >
//         💾 Save JSON
//       </button>
//     </div>
//   );
// }

// // Export Tab Component (same behavior, replaces alert with notify)
// function ExportTab({
//   model,
//   notify,
// }: {
//   model: ModelSnapshot;
//   notify: NotifyFn;
// }) {
//   const [exportFormat, setExportFormat] = useState("json");
//   const [filename, setFilename] = useState("diagram");

//   const handleExport = () => {
//     try {
//       let dataStr = "";
//       let downloadFilename = "";
//       let mimeType = "text/plain";

//       if (exportFormat === "json") {
//         const exportData = buildExportJSON(model);
//         dataStr = JSON.stringify(exportData, null, 2);
//         downloadFilename = `${filename}.json`;
//         mimeType = "application/json";

//         downloadText(downloadFilename, dataStr, mimeType);
//         notify(`File exported as ${downloadFilename}`, "success");
//         return;
//       }

//       if (exportFormat === "csv") {
//         let csvContent = "Node ID,Type,Label,Description\n";
//         model.nodes
//           .filter((n) => n?.type === "wam")
//           .forEach((n) => {
//             csvContent += `"${n.id}","${n.data?.wamType || ""}","${n.data?.label || ""}","${
//               n.data?.description || ""
//             }"\n`;
//           });
//         csvContent += "\nEdge ID,Type,From,To,Description\n";
//         model.edges.forEach((e) => {
//           csvContent += `"${e.id}","${e.data?.linkType || ""}","${e.source}","${e.target}","${
//             e.data?.description || ""
//           }"\n`;
//         });

//         dataStr = csvContent;
//         downloadFilename = `${filename}.csv`;
//         mimeType = "text/csv";

//         downloadText(downloadFilename, dataStr, mimeType);
//         notify(`File exported as ${downloadFilename}`, "success");
//         return;
//       }

//       if (exportFormat === "xml") {
//         const xmlData = buildExportJSON(model);
//         let xmlStr = '<?xml version="1.0" encoding="UTF-8"?>\n<diagram>\n';
//         xmlStr += `  <filename>${filename}</filename>\n`;
//         xmlStr += `  <exportedAt>${new Date().toISOString()}</exportedAt>\n`;
//         xmlStr += `  <nodes count="${xmlData.nodes.length}">\n`;
//         xmlData.nodes.forEach((n: any) => {
//           xmlStr += `    <node id="${n.id}" type="${n.type}" label="${n.label}" />\n`;
//         });
//         xmlStr += "  </nodes>\n";
//         xmlStr += `  <edges count="${xmlData.edges.length}">\n`;
//         xmlData.edges.forEach((e: any) => {
//           xmlStr += `    <edge id="${e.id}" from="${e.from}" to="${e.to}" type="${e.type}" />\n`;
//         });
//         xmlStr += "  </edges>\n</diagram>";

//         dataStr = xmlStr;
//         downloadFilename = `${filename}.xml`;
//         mimeType = "application/xml";

//         downloadText(downloadFilename, dataStr, mimeType);
//         notify(`File exported as ${downloadFilename}`, "success");
//         return;
//       }

//       if (exportFormat === "turtle") {
//         dataStr = buildExportTurtle(model);
//         downloadFilename = `${filename}.ttl`;
//         mimeType = "text/turtle";

//         downloadText(downloadFilename, dataStr, mimeType);
//         notify(`File exported as ${downloadFilename}`, "success");
//         return;
//       }

//       if (exportFormat === "json-ld") {
//         const exportData = buildExportJSONLD(model);
//         dataStr = JSON.stringify(exportData, null, 2);
//         downloadFilename = `${filename}.jsonld`;
//         mimeType = "application/ld+json";

//         downloadText(downloadFilename, dataStr, mimeType);
//         notify(`File exported as ${downloadFilename}`, "success");
//         return;
//       }

//       if (exportFormat === "png") {
//         const viewport = document.querySelector(
//           ".react-flow__viewport",
//         ) as HTMLElement | null;

//         if (!viewport) {
//           notify("Diagram viewport not found", "error");
//           return;
//         }

//         toPng(viewport, {
//           pixelRatio: 2,
//           backgroundColor: "#ffffff",
//         })
//           .then((dataUrl) => {
//             const a = document.createElement("a");
//             a.href = dataUrl;
//             a.download = `${filename}.png`;
//             a.click();
//             notify(`PNG exported as ${filename}.png`, "success");
//           })
//           .catch((err) => {
//             console.error("PNG export failed:", err);
//             notify("Failed to export PNG", "error");
//           });

//         return;
//       }
//     } catch (error) {
//       console.error("Export error:", error);
//       notify("Error during export", "error");
//     }
//   };

//   return (
//     <div>
//       <div className="ppSection">
//         <label className="ppLabel">Format</label>
//         <select
//           value={exportFormat}
//           onChange={(e) => setExportFormat(e.target.value)}
//           className="ppSelect"
//         >
//           <option value="json">JSON</option>
//           <option value="csv">CSV</option>
//           <option value="xml">XML</option>
//           <option value="turtle">Turtle/N3</option>
//           <option value="json-ld">JSON-LD</option>
//           <option value="png">PNG</option>
//         </select>
//       </div>

//       <div className="ppSection">
//         <label className="ppLabel">Filename</label>
//         <input
//           type="text"
//           placeholder="Enter filename"
//           value={filename}
//           onChange={(e) => setFilename(e.target.value)}
//           className="ppInput"
//         />
//       </div>

//       <button
//         onClick={handleExport}
//         className="ppBtn primary"
//         style={{ width: "100%" }}
//       >
//         ⬇ Export
//       </button>

//       <div
//         className="ppHint"
//         style={{
//           marginTop: "16px",
//           padding: "12px",
//           background: "rgba(99, 102, 241, 0.1)",
//         }}
//       >
//         <strong>Formats:</strong>
//         <ul style={{ marginTop: "8px", paddingLeft: "16px", fontSize: "12px" }}>
//           <li>JSON - Full diagram data with nodes & edges</li>
//           <li>CSV - Nodes and edges in table format</li>
//           <li>XML - Structured diagram data</li>
//           <li>Turtle/N3 - RDF format</li>
//           <li>PNG - Canvas screenshot + diagram info</li>
//         </ul>
//       </div>
//     </div>
//   );
// }

// // Main Component - UPDATED: Removed close button, panel is now static and always visible
// export default function PropertyMngPanel({
//   selected,
//   model,
// }: PropertyMngPanelProps) {
//   const [activeTab, setActiveTab] = useState<"element" | "diagram" | "export">(
//     "element",
//   );
//   const panelRef = useRef<HTMLDivElement>(null);

//   // Snackbar state + auto-hide
//   const [snackbar, setSnackbar] = useState<SnackbarState>(null);

//   useEffect(() => {
//     if (!snackbar) return;
//     const t = window.setTimeout(() => setSnackbar(null), 3000);
//     return () => window.clearTimeout(t);
//   }, [snackbar]);

//   const notify: NotifyFn = (message, type = "success") => {
//     setSnackbar({ message, type });
//   };

//   return (
//     <div
//       ref={panelRef}
//       className="ppContainer"
//     >
//       <div className="ppContent">
//         <h2 className="ppTitle">⚙️ Properties</h2>

//         <div className="ppTabs">
//           <button
//             className={`ppTab ${activeTab === "element" ? "active" : ""}`}
//             onClick={() => setActiveTab("element")}
//           >
//             Element
//           </button>
//           <button
//             className={`ppTab ${activeTab === "diagram" ? "active" : ""}`}
//             onClick={() => setActiveTab("diagram")}
//           >
//             Diagram
//           </button>
//           <button
//             className={`ppTab ${activeTab === "export" ? "active" : ""}`}
//             onClick={() => setActiveTab("export")}
//           >
//             Export
//           </button>
//         </div>

//         {activeTab === "element" && <ElementTab selected={selected} />}
//         {activeTab === "diagram" && <DiagramTab notify={notify} model={model} />}
//         {activeTab === "export" && <ExportTab model={model} notify={notify} />}
//       </div>

//       {/* Snackbar overlay */}
//       <Snackbar value={snackbar} onClose={() => setSnackbar(null)} />
//     </div>
//   );
// }






import React, { useState, useRef, useEffect, useMemo } from "react";
import { toPng } from "html-to-image";
import "./PropertyMngPanel.css";

type SelectedItem = {
  kind: "wam" | "link";
  id?: string;
  wamType?: string;
  linkType?: string;
  label?: string;
  description?: string;
  props?: Record<string, any>;
  setLabel?: (label: string) => void;
  setDescription?: (desc: string) => void;
  setProp?: (key: string, value: any) => void;
};

type ModelSnapshot = {
  nodes: any[];
  edges: any[];
};

interface PropertyMngPanelProps {
  selected: SelectedItem | null;
  model: ModelSnapshot;
}

type SnackbarState = { message: string; type: "success" | "error" } | null;
type NotifyFn = (message: string, type?: "success" | "error") => void;

// Utility Functions
function prettyWamType(t: string): string {
  const types: Record<string, string> = {
    service: "Service",
    application: "Application",
    dataProvider: "Data Provider",
    processUnit: "Process Unit",
    identityProvider: "Identity Provider",
    securityRealm: "Security Realm",
    aiService: "AI Service",
    aiApplication: "AI Application",
    dataset: "Dataset",
    aiProcess: "AI Process",
  };
  return types[t] || t;
}

function prettyLinkType(t: string): string {
  const types: Record<string, string> = {
    legacy: "Legacy Relationship",
    invocation: "Invocation",
    trust: "Trust Relationship",
  };
  return types[t] || t;
}

function downloadText(
  filename: string,
  content: string,
  mime: string = "text/plain",
): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// Minimal Snackbar UI
function Snackbar({
  value,
  onClose,
}: {
  value: SnackbarState;
  onClose: () => void;
}) {
  if (!value) return null;

  const isSuccess = value.type === "success";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`ppSnackbar ${isSuccess ? "success" : "error"}`}
      onClick={onClose}
      title="Click to dismiss"
    >
      <span className="ppSnackbarMsg">{value.message}</span>
      <button className="ppSnackbarClose" onClick={onClose} aria-label="Close">
        ✕
      </button>
    </div>
  );
}

// Element Tab Component
function ElementTab({ selected }: { selected: SelectedItem | null }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [endpoint, setEndpoint] = useState("");
  const [protocol, setProtocol] = useState("HTTPS");
  const [inputs, setInputs] = useState("");
  const [outputs, setOutputs] = useState("");
  const [dataset, setDataset] = useState("");
  const [modelName, setModelName] = useState("");
  const [functionality, setFunctionality] = useState("Inference");
  const [bias, setBias] = useState("");

  const props = useMemo(() => selected?.props ?? {}, [selected]);

  useEffect(() => {
    if (!selected) {
      setName("");
      setDescription("");
      setEndpoint("");
      setInputs("");
      setOutputs("");
      setDataset("");
      setModelName("");
      setFunctionality("Inference");
      setBias("");
      return;
    }
    setName(selected.label ?? "");
    setDescription(selected.description ?? "");
    setEndpoint((props as any).endpoint ?? "");
    setProtocol((props as any).protocol ?? "HTTPS");
    setInputs((props as any).inputs ?? "");
    setOutputs((props as any).outputs ?? "");
    setDataset((props as any).dataset ?? "");
    setModelName((props as any).modelName ?? "");
    setFunctionality((props as any).functionality ?? "Inference");
    setBias((props as any).biasConsiderations ?? "");
  }, [selected, props]);

  const typeText =
    selected?.kind === "wam"
      ? prettyWamType(selected.wamType ?? "Unknown")
      : prettyLinkType(selected?.linkType ?? "link");

  if (!selected)
    return <div className="ppEmpty">Select an element on the canvas</div>;

  return (
    <div>
      {selected.kind === "wam" && (
        <div className="ppSection">
          <label className="ppLabel">Label</label>
          <input
            type="text"
            placeholder="Write a label"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              selected.setLabel?.(e.target.value);
            }}
            className="ppInput"
          />
        </div>
      )}

      <div className="ppSection">
        <label className="ppLabel">Type</label>
        <div className="ppReadOnly">{typeText}</div>
      </div>

      <div className="ppSection">
        <label className="ppLabel">Description</label>
        <textarea
          placeholder="Describe: What it is, what it does, interactions, and any security/AI relevance..."
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            selected.setDescription?.(e.target.value);
          }}
          className="ppInput"
          style={{ height: "100px" }}
        />
        <p className="ppHint">
          Required: Explain role, responsibility, and interactions (ENFIELD
          Descriptive Language).
        </p>
      </div>

      {selected.kind === "wam" &&
        ["aiService", "aiApplication", "aiProcess", "dataset"].includes(
          selected.wamType ?? "",
        ) && (
          <>
            <div className="ppSection">
              <label className="ppLabel">Inputs</label>
              <input
                type="text"
                placeholder="Data types, files, etc."
                value={inputs}
                onChange={(e) => {
                  setInputs(e.target.value);
                  selected.setProp?.("inputs", e.target.value);
                }}
                className="ppInput"
              />
            </div>
            <div className="ppSection">
              <label className="ppLabel">Outputs</label>
              <input
                type="text"
                placeholder="Results, predictions, etc."
                value={outputs}
                onChange={(e) => {
                  setOutputs(e.target.value);
                  selected.setProp?.("outputs", e.target.value);
                }}
                className="ppInput"
              />
            </div>

            {["aiService", "aiApplication", "aiProcess"].includes(
              selected.wamType ?? "",
            ) && (
              <>
                <div className="ppSection">
                  <label className="ppLabel">Model & AI Functionality</label>
                  <select
                    value={functionality}
                    onChange={(e) => {
                      setFunctionality(e.target.value);
                      selected.setProp?.("functionality", e.target.value);
                    }}
                    className="ppSelect"
                    style={{ marginBottom: "8px" }}
                  >
                    <option value="Inference">Inference</option>
                    <option value="Training">Training</option>
                    <option value="Fine-tuning">Fine-tuning</option>
                    <option value="RAG">RAG</option>
                    <option value="Generation">Generation</option>
                    <option value="Other">Other</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Model Name (e.g. GPT-4)"
                    value={modelName}
                    onChange={(e) => {
                      setModelName(e.target.value);
                      selected.setProp?.("modelName", e.target.value);
                    }}
                    className="ppInput"
                  />
                </div>
                <div className="ppSection">
                  <label className="ppLabel">Dataset / Data Source Used</label>
                  <input
                    type="text"
                    placeholder="Training or inference data source"
                    value={dataset}
                    onChange={(e) => {
                      setDataset(e.target.value);
                      selected.setProp?.("dataset", e.target.value);
                    }}
                    className="ppInput"
                  />
                </div>
                <div className="ppSection">
                  <label className="ppLabel">
                    Bias & Impact Considerations
                  </label>
                  <textarea
                    placeholder="Potential fairness issues, risks, etc."
                    value={bias}
                    onChange={(e) => {
                      setBias(e.target.value);
                      selected.setProp?.("biasConsiderations", e.target.value);
                    }}
                    className="ppInput"
                    style={{ height: "80px" }}
                  />
                </div>
              </>
            )}
          </>
        )}

      {selected.kind === "wam" &&
        (selected.wamType === "service" ||
          selected.wamType === "aiService") && (
          <div className="ppSection">
            <label className="ppLabel">Endpoint</label>
            <input
              type="text"
              placeholder="https://api.example.com/..."
              value={endpoint}
              onChange={(e) => {
                setEndpoint(e.target.value);
                selected.setProp?.("endpoint", e.target.value);
              }}
              className="ppInput"
            />
          </div>
        )}

      {selected.kind === "link" && selected.linkType === "invocation" && (
        <div className="ppSection">
          <label className="ppLabel">Protocol</label>
          <select
            value={protocol}
            onChange={(e) => {
              setProtocol(e.target.value);
              selected.setProp?.("protocol", e.target.value);
            }}
            className="ppSelect"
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

// Diagram Tab Component - SAVE TO DATABASE
function DiagramTab({ 
  notify, 
  model, 
}: { 
  notify: NotifyFn; 
  model: ModelSnapshot;
}) {
  const [diagramName, setDiagramName] = useState("");
  const [diagramDescription, setDiagramDescription] = useState("");
  const [diagramType, setDiagramType] = useState("Architecture Diagram");
  const [layout, setLayout] = useState("Hierarchical");
  const [isSaving, setIsSaving] = useState(false);
  const [tags, setTags] = useState("");

  const handleSaveToDatabase = async () => {
    // Validation
    if (!diagramName || !diagramName.trim()) {
      notify("❌ Please enter a diagram name", "error");
      return;
    }

    if (!model || !model.nodes || model.nodes.length === 0) {
      notify("❌ Please add elements to the canvas first", "error");
      return;
    }

    setIsSaving(true);
    try {
      console.log("📊 Saving diagram to database...");
      console.log("Canvas model:", model);

      // Parse tags
      const tagArray = tags
        .split(",")
        .map((tag: string) => tag.trim())
        .filter((tag: string) => tag.length > 0);

      // Create payload
      const payload = {
        name: diagramName.trim(),
        description: diagramDescription.trim(),
        type: diagramType,
        layout: layout,
        nodes: model.nodes,      // All canvas nodes
        edges: model.edges || [], // All canvas edges
        tags: tagArray,
      };

      console.log("📤 Sending to API:", payload);

      // Send to backend
      const response = await fetch('/api/save-diagram', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to save diagram');
      }

      const result = await response.json();
      console.log("✅ Diagram saved:", result);

      notify(
        `✅ Diagram "${diagramName.trim()}" with ${model.nodes.length} elements saved!`,
        "success"
      );

      // Reset form
      setDiagramName("");
      setDiagramDescription("");
      setTags("");
      setDiagramType("Architecture Diagram");
      setLayout("Hierarchical");

    } catch (error) {
      console.error("❌ Save error:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      notify(`❌ ${errorMessage}`, "error");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div>
      <div className="ppSection">
        <h3 className="ppLabel">Diagram Properties</h3>

        <div style={{ marginTop: "12px" }}>
          <label className="ppLabel">Diagram Name *</label>
          <input
            type="text"
            placeholder="Enter diagram name"
            value={diagramName}
            onChange={(e) => setDiagramName(e.target.value)}
            className="ppInput"
          />
        </div>

        <div style={{ marginTop: "12px" }}>
          <label className="ppLabel">Description</label>
          <textarea
            placeholder="Describe your diagram"
            value={diagramDescription}
            onChange={(e) => setDiagramDescription(e.target.value)}
            className="ppInput"
            style={{ height: "60px", resize: "none" }}
          />
        </div>

        <div style={{ marginTop: "12px" }}>
          <label className="ppLabel">Tags</label>
          <input
            type="text"
            placeholder="Separate with commas"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            className="ppInput"
          />
        </div>

        <div style={{ marginTop: "12px" }}>
          <label className="ppLabel">Diagram Type</label>
          <select
            value={diagramType}
            onChange={(e) => setDiagramType(e.target.value)}
            className="ppSelect"
          >
            <option>Architecture Diagram</option>
            <option>Flow Diagram</option>
            <option>Component Diagram</option>
            <option>Sequence Diagram</option>
          </select>
        </div>

        <div style={{ marginTop: "12px" }}>
          <label className="ppLabel">Layout</label>
          <select
            value={layout}
            onChange={(e) => setLayout(e.target.value)}
            className="ppSelect"
          >
            <option>Hierarchical</option>
            <option>Flowchart</option>
            <option>Circular</option>
            <option>Grid</option>
          </select>
        </div>
      </div>

      <button
        onClick={handleSaveToDatabase}
        className="ppBtn primary ppSaveImageBtn"
        style={{ width: "100%", marginTop: "12px" }}
        disabled={isSaving || !diagramName.trim()}
        title={!diagramName.trim() ? "Please enter a diagram name" : "Save diagram to database"}
      >
        {isSaving ? "💾 Saving..." : "💾 Save"}
      </button>

      {model && model.nodes && (
        <div className="ppHint" style={{ marginTop: "12px" }}>
          📊 Canvas: {model.nodes.length} element(s), {model.edges?.length || 0} connection(s)
        </div>
      )}
    </div>
  );
}

// Export Tab Component - ALL FORMATS
function ExportTab({
  model,
  notify,
}: {
  model: ModelSnapshot;
  notify: NotifyFn;
}) {
  const [exportFormat, setExportFormat] = useState("json");
  const [filename, setFilename] = useState("diagram");

  // Helper functions for different formats
  function ttlEscape(s: string): string {
    return String(s)
      .replace(/\\/g, "\\\\")
      .replace(/"/g, '\\"')
      .replace(/\n/g, "\\n");
  }

  function buildTurtle(): string {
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
      if (description)
        lines.push(`  dct:description "${ttlEscape(description)}" ;`);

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
      if (description)
        lines.push(`  dct:description "${ttlEscape(description)}" ;`);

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

  function buildJsonLd(): Record<string, any> {
    const BASE = "https://tucid/cpm/";
    const wamNS = `${BASE}wam#`;
    const exNS = `${BASE}diagram#`;

    const graph: any[] = [];

    for (const n of model.nodes.filter((x) => x?.type === "wam")) {
      const wamType = n.data?.wamType ?? "Unknown";
      const nodeObj: any = {
        "@id": `ex:${n.id}`,
        "@type": `wam:${wamType}`,
        "rdfs:label": n.data?.label || undefined,
        "dct:description": n.data?.description || undefined,
      };

      const props = n.data?.props ?? {};
      for (const [k, v] of Object.entries(props)) {
        if (v === undefined || v === null || v === "") continue;
        nodeObj[`wam:${k}`] = v;
      }
      graph.push(nodeObj);
    }

    for (const e of model.edges) {
      const linkType = e.data?.linkType ?? "link";
      const edgeObj: any = {
        "@id": `ex:${e.id}`,
        "@type": `wam:${linkType}`,
        "wam:from": { "@id": `ex:${e.source}` },
        "wam:to": { "@id": `ex:${e.target}` },
        "dct:description": e.data?.description || undefined,
      };

      const props = e.data?.props ?? {};
      for (const [k, v] of Object.entries(props)) {
        if (v === undefined || v === null || v === "") continue;
        edgeObj[`wam:${k}`] = v;
      }
      graph.push(edgeObj);
    }

    return {
      "@context": {
        wam: wamNS,
        ex: exNS,
        rdfs: "http://www.w3.org/2000/01/rdf-schema#",
        dct: "http://purl.org/dc/terms/",
      },
      "@graph": graph,
    };
  }

  const handleExport = () => {
    try {
      let dataStr = "";
      let downloadFilename = "";
      let mimeType = "text/plain";

      if (exportFormat === "json") {
        const exportData = {
          version: 1,
          exportedAt: new Date().toISOString(),
          nodes: model.nodes.filter((n) => n?.type === "wam"),
          edges: model.edges,
        };
        dataStr = JSON.stringify(exportData, null, 2);
        downloadFilename = `${filename}.json`;
        mimeType = "application/json";
      } else if (exportFormat === "csv") {
        let csvContent = "Node ID,Type,Label,Description\n";
        model.nodes
          .filter((n) => n?.type === "wam")
          .forEach((n) => {
            csvContent += `"${n.id}","${n.data?.wamType || ""}","${
              n.data?.label || ""
            }","${n.data?.description || ""}"\n`;
          });
        csvContent += "\nEdge ID,Type,From,To,Description\n";
        model.edges.forEach((e) => {
          csvContent += `"${e.id}","${e.data?.linkType || ""}","${
            e.source
          }","${e.target}","${e.data?.description || ""}"\n`;
        });
        dataStr = csvContent;
        downloadFilename = `${filename}.csv`;
        mimeType = "text/csv";
      } else if (exportFormat === "xml") {
        let xmlStr = '<?xml version="1.0" encoding="UTF-8"?>\n<diagram>\n';
        xmlStr += `  <metadata>\n`;
        xmlStr += `    <filename>${filename}</filename>\n`;
        xmlStr += `    <exportedAt>${new Date().toISOString()}</exportedAt>\n`;
        xmlStr += `  </metadata>\n`;
        xmlStr += `  <nodes count="${
          model.nodes.filter((n) => n?.type === "wam").length
        }">\n`;
        model.nodes
          .filter((n) => n?.type === "wam")
          .forEach((n) => {
            xmlStr += `    <node id="${n.id}" type="${n.data?.wamType || ""}" label="${
              n.data?.label || ""
            }">\n`;
            xmlStr += `      <description>${n.data?.description || ""}</description>\n`;
            const props = n.data?.props || {};
            for (const [k, v] of Object.entries(props)) {
              if (v) {
                xmlStr += `      <property key="${k}">${String(v)}</property>\n`;
              }
            }
            xmlStr += `    </node>\n`;
          });
        xmlStr += "  </nodes>\n";
        xmlStr += `  <edges count="${model.edges.length}">\n`;
        model.edges.forEach((e) => {
          xmlStr += `    <edge id="${e.id}" from="${e.source}" to="${
            e.target
          }" type="${e.data?.linkType || ""}"><description>${
            e.data?.description || ""
          }</description></edge>\n`;
        });
        xmlStr += "  </edges>\n</diagram>";
        dataStr = xmlStr;
        downloadFilename = `${filename}.xml`;
        mimeType = "application/xml";
      } else if (exportFormat === "turtle") {
        dataStr = buildTurtle();
        downloadFilename = `${filename}.ttl`;
        mimeType = "text/turtle";
      } else if (exportFormat === "json-ld") {
        const jsonldData = buildJsonLd();
        dataStr = JSON.stringify(jsonldData, null, 2);
        downloadFilename = `${filename}.jsonld`;
        mimeType = "application/ld+json";
      } else if (exportFormat === "png") {
        const viewport = document.querySelector(
          ".react-flow__viewport"
        ) as HTMLElement | null;

        if (!viewport) {
          notify("Diagram viewport not found", "error");
          return;
        }

        toPng(viewport, {
          pixelRatio: 2,
          backgroundColor: "#ffffff",
        })
          .then((dataUrl) => {
            const a = document.createElement("a");
            a.href = dataUrl;
            a.download = `${filename}.png`;
            a.click();
            notify(`PNG exported as ${filename}.png`, "success");
          })
          .catch((err) => {
            console.error("PNG export failed:", err);
            notify("Failed to export PNG", "error");
          });

        return;
      }

      if (dataStr) {
        downloadText(downloadFilename, dataStr, mimeType);
        notify(`✅ Exported as ${downloadFilename}`, "success");
      }
    } catch (error) {
      console.error("Export error:", error);
      notify("❌ Export failed", "error");
    }
  };

  return (
    <div>
      <div className="ppSection">
        <label className="ppLabel">Format</label>
        <select
          value={exportFormat}
          onChange={(e) => setExportFormat(e.target.value)}
          className="ppSelect"
        >
          <option value="json">JSON</option>
          <option value="csv">CSV</option>
          <option value="xml">XML</option>
          <option value="turtle">Turtle/N3</option>
          <option value="json-ld">JSON-LD</option>
          <option value="png">PNG</option>
        </select>
      </div>

      <div className="ppSection">
        <label className="ppLabel">Filename</label>
        <input
          type="text"
          placeholder="Enter filename"
          value={filename}
          onChange={(e) => setFilename(e.target.value)}
          className="ppInput"
        />
      </div>

      <button
        onClick={handleExport}
        className="ppBtn primary"
        style={{ width: "100%" }}
      >
        ⬇ Export
      </button>

      <div
        className="ppHint"
        style={{
          marginTop: "16px",
          padding: "12px",
          background: "rgba(99, 102, 241, 0.1)",
        }}
      >
        <strong>📋 Formats:</strong>
        <ul style={{ marginTop: "8px", paddingLeft: "16px", fontSize: "12px" }}>
          <li>
            <strong>JSON</strong> - Full diagram data with all nodes & edges
          </li>
          <li>
            <strong>CSV</strong> - Spreadsheet format (nodes and edges tables)
          </li>
          <li>
            <strong>XML</strong> - Structured hierarchical format
          </li>
          <li>
            <strong>Turtle/N3</strong> - RDF format for semantic web
          </li>
          <li>
            <strong>JSON-LD</strong> - Linked data JSON format
          </li>
          <li>
            <strong>PNG</strong> - Visual diagram screenshot
          </li>
        </ul>
      </div>
    </div>
  );
}

// Main Component
export default function PropertyMngPanel({
  selected,
  model,
}: PropertyMngPanelProps) {
  const [activeTab, setActiveTab] = useState<"element" | "diagram" | "export">(
    "element",
  );
  const panelRef = useRef<HTMLDivElement>(null);
  const [snackbar, setSnackbar] = useState<SnackbarState>(null);

  useEffect(() => {
    if (!snackbar) return;
    const t = window.setTimeout(() => setSnackbar(null), 4000);
    return () => window.clearTimeout(t);
  }, [snackbar]);

  const notify: NotifyFn = (message, type = "success") => {
    setSnackbar({ message, type });
  };

  return (
    <div ref={panelRef} className="ppContainer">
      <div className="ppContent">
        <h2 className="ppTitle">⚙️ Properties</h2>

        <div className="ppTabs">
          <button
            className={`ppTab ${activeTab === "element" ? "active" : ""}`}
            onClick={() => setActiveTab("element")}
          >
            Element
          </button>
          <button
            className={`ppTab ${activeTab === "diagram" ? "active" : ""}`}
            onClick={() => setActiveTab("diagram")}
          >
            Diagram
          </button>
          <button
            className={`ppTab ${activeTab === "export" ? "active" : ""}`}
            onClick={() => setActiveTab("export")}
          >
            Export
          </button>
        </div>

        {activeTab === "element" && <ElementTab selected={selected} />}
        {activeTab === "diagram" && <DiagramTab notify={notify} model={model} />}
        {activeTab === "export" && <ExportTab model={model} notify={notify} />}
      </div>

      <Snackbar value={snackbar} onClose={() => setSnackbar(null)} />
    </div>
  );
}