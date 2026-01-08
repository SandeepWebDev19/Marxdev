import React, { useState, useRef, useEffect, useMemo } from 'react';

// Types
type SelectedItem = {
  kind: 'wam' | 'link';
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

// Utility Functions
function prettyWamType(t: string): string {
  switch (t) {
    case 'service': return 'Service';
    case 'application': return 'Application';
    case 'dataProvider': return 'Data Provider';
    case 'processUnit': return 'Process Unit';
    case 'identityProvider': return 'Identity Provider';
    case 'securityRealm': return 'Security Realm';
    case 'aiService': return 'AI Service';
    case 'aiApplication': return 'AI Application';
    case 'dataset': return 'Dataset';
    case 'aiProcess': return 'AI Process';
    default: return t;
  }
}

function downloadText(filename: string, content: string, mime: string = 'text/plain'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function ttlEscape(s: string): string {
  return String(s)
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n');
}

function buildExportJSON(model: ModelSnapshot): Record<string, any> {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    nodes: model.nodes
      .filter((n) => n?.type === 'wam')
      .map((n) => ({
        id: n.id,
        type: n.data?.wamType ?? 'unknown',
        label: n.data?.label ?? '',
        description: n.data?.description ?? '',
        props: n.data?.props ?? {},
        position: n.position,
      })),
    edges: model.edges.map((e) => ({
      id: e.id,
      type: e.data?.linkType ?? 'link',
      from: e.source,
      to: e.target,
      description: e.data?.description ?? '',
      props: e.data?.props ?? {},
    })),
  };
}

function buildExportTurtle(model: ModelSnapshot): string {
  const BASE = 'https://tucid/cpm/';
  const wamNS = `${BASE}wam#`;
  const exNS = `${BASE}diagram#`;

  const lines: string[] = [];
  lines.push(`@prefix wam: <${wamNS}> .`);
  lines.push(`@prefix ex: <${exNS}> .`);
  lines.push(`@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .`);
  lines.push(`@prefix dct: <http://purl.org/dc/terms/> .`);
  lines.push('');

  for (const n of model.nodes.filter((x) => x?.type === 'wam')) {
    const id = `ex:${n.id}`;
    const wamType = n.data?.wamType ?? 'Unknown';
    const label = n.data?.label ?? '';
    const description = n.data?.description ?? '';
    const props = n.data?.props ?? {};

    lines.push(`${id} a wam:${wamType} ;`);
    if (label) lines.push(`  rdfs:label "${ttlEscape(label)}" ;`);
    if (description) lines.push(`  dct:description "${ttlEscape(description)}" ;`);

    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null || v === '') continue;
      const lit =
        typeof v === 'boolean' || typeof v === 'number'
          ? `"${String(v)}"`
          : `"${ttlEscape(String(v))}"`;
      lines.push(`  wam:${k} ${lit} ;`);
    }

    lines[lines.length - 1] = lines[lines.length - 1].replace(/;$/, '.');
    lines.push('');
  }

  for (const e of model.edges) {
    const edgeId = `ex:${e.id}`;
    const s = `ex:${e.source}`;
    const t = `ex:${e.target}`;
    const linkType = e.data?.linkType ?? 'link';
    const description = e.data?.description ?? '';
    const props = e.data?.props ?? {};

    lines.push(`${edgeId} a wam:${linkType} ;`);
    lines.push(`  wam:from ${s} ;`);
    lines.push(`  wam:to ${t} ;`);
    if (description) lines.push(`  dct:description "${ttlEscape(description)}" ;`);

    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null || v === '') continue;
      const lit =
        typeof v === 'boolean' || typeof v === 'number'
          ? `"${String(v)}"`
          : `"${ttlEscape(String(v))}"`;
      lines.push(`  wam:${k} ${lit} ;`);
    }

    lines[lines.length - 1] = lines[lines.length - 1].replace(/;$/, '.');
    lines.push('');
  }

  return lines.join('\n');
}

// Element Tab Component
interface ElementTabProps {
  selected: SelectedItem | null;
}

function ElementTab({ selected }: ElementTabProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [endpoint, setEndpoint] = useState('');
  const [protocol, setProtocol] = useState('HTTPS');

  const props = useMemo<Record<string, any>>(() => {
    if (!selected) return {};
    return selected.props ?? {};
  }, [selected]);

  useEffect(() => {
    if (!selected) {
      setName('');
      setDescription('');
      setEndpoint('');
      return;
    }

    setName(selected.label ?? '');
    setDescription(selected.description ?? '');
    setEndpoint(props.endpoint ?? '');
    setProtocol(props.protocol ?? 'HTTPS');
  }, [selected, props]);

  const typeText = !selected
    ? ''
    : selected.kind === 'wam'
    ? prettyWamType(selected.wamType ?? 'Unknown')
    : 'Link';

  if (!selected) {
    return (
      <div className="text-center py-8 text-gray-500">
        <p>Select an element on the canvas</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Label - only for WAM nodes */}
      {selected.kind === 'wam' && (
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Label</label>
          <input
            type="text"
            placeholder="Write a label"
            value={name}
            onChange={(e) => {
              const v = e.target.value;
              setName(v);
              selected.setLabel?.(v);
            }}
            className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
          />
        </div>
      )}

      {/* Type */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">Type</label>
        <div className="w-full border border-gray-300 rounded px-3 py-2 text-sm bg-gray-100 text-gray-700">
          {typeText}
        </div>
      </div>

      {/* Description */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">Description</label>
        <textarea
          placeholder="Explain this element for non-technical stakeholders"
          value={description}
          onChange={(e) => {
            const v = e.target.value;
            setDescription(v);
            selected.setDescription?.(v);
          }}
          className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500 h-24 resize-none"
        />
        <p className="text-xs text-gray-500 mt-1">
          Human-readable description used for documentation and communication.
        </p>
      </div>

      {/* Service Endpoint */}
      {selected.kind === 'wam' &&
        (selected.wamType === 'service' || selected.wamType === 'aiService') && (
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Endpoint</label>
            <input
              type="text"
              placeholder="https://api.example.com/..."
              value={endpoint}
              onChange={(e) => {
                setEndpoint(e.target.value);
                selected.setProp?.('endpoint', e.target.value);
              }}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
            />
          </div>
        )}

      {/* Protocol for Invocation links */}
      {selected.kind === 'link' && selected.linkType === 'invocation' && (
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Protocol</label>
          <select
            value={protocol}
            onChange={(e) => {
              setProtocol(e.target.value);
              selected.setProp?.('protocol', e.target.value);
            }}
            className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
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

// Diagram Tab Component
function DiagramTab() {
  const [diagramName, setDiagramName] = useState('');
  const [diagramType, setDiagramType] = useState('Architecture Diagram');
  const [layout, setLayout] = useState('Hierarchical');
  const [zoomLevel, setZoomLevel] = useState(100);
  const [gridSpacing, setGridSpacing] = useState(0);

  const handleReset = () => {
    setDiagramName('');
    setDiagramType('Architecture Diagram');
    setLayout('Hierarchical');
    setZoomLevel(100);
    setGridSpacing(0);
    alert('Diagram settings reset to defaults!');
  };

  const handleApply = () => {
    alert(
      `Applied settings:\nName: ${diagramName}\nType: ${diagramType}\nLayout: ${layout}\nZoom: ${zoomLevel}%\nGrid: ${gridSpacing}px`
    );
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-gray-700 mb-3">Diagram Properties</h3>
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-2">Diagram Name</label>
            <input
              type="text"
              placeholder="Enter diagram name"
              value={diagramName}
              onChange={(e) => setDiagramName(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-2">Diagram Type</label>
            <select
              value={diagramType}
              onChange={(e) => setDiagramType(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
            >
              <option>Architecture Diagram</option>
              <option>Flow Diagram</option>
              <option>Component Diagram</option>
              <option>Sequence Diagram</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-2">Layout</label>
            <select
              value={layout}
              onChange={(e) => setLayout(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
            >
              <option>Hierarchical</option>
              <option>Flowchart</option>
              <option>Circular</option>
              <option>Grid</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-2">
              Zoom Level: <span className="text-blue-600 font-semibold">{zoomLevel}%</span>
            </label>
            <input
              type="range"
              min="50"
              max="200"
              value={zoomLevel}
              onChange={(e) => setZoomLevel(parseInt(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-2">Grid Spacing</label>
            <input
              type="number"
              placeholder="Enter grid spacing"
              value={gridSpacing}
              onChange={(e) => setGridSpacing(parseInt(e.target.value) || 0)}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
              min="0"
            />
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={handleReset}
          className="flex-1 bg-gray-400 hover:bg-gray-500 text-white font-semibold py-2 rounded transition"
        >
          Reset
        </button>
        <button
          onClick={handleApply}
          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded transition"
        >
          Apply
        </button>
      </div>
    </div>
  );
}

// Export Tab Component
interface ExportTabProps {
  model: ModelSnapshot;
}

function ExportTab({ model }: ExportTabProps) {
  const [exportFormat, setExportFormat] = useState('json');
  const [filename, setFilename] = useState('diagram');

  const handleExport = () => {
    try {
      let dataStr = '';
      let downloadFilename = '';
      let mimeType = 'text/plain';

      if (exportFormat === 'json') {
        const payload = buildExportJSON(model);
        dataStr = JSON.stringify(payload, null, 2);
        downloadFilename = `${filename}.json`;
        mimeType = 'application/json';
      } else if (exportFormat === 'csv') {
        dataStr = `Type,Diagram Export\nFilename,${filename}\nExported At,${new Date().toLocaleString()}`;
        downloadFilename = `${filename}.csv`;
        mimeType = 'text/csv';
      } else if (exportFormat === 'pdf') {
        dataStr = `Diagram Export\nFilename: ${filename}\nExported At: ${new Date().toLocaleString()}`;
        downloadFilename = `${filename}.pdf`;
        mimeType = 'application/pdf';
      } else if (exportFormat === 'xml') {
        dataStr = `<?xml version="1.0"?>\n<diagram>\n  <filename>${filename}</filename>\n  <exportedAt>${new Date().toLocaleString()}</exportedAt>\n</diagram>`;
        downloadFilename = `${filename}.xml`;
        mimeType = 'application/xml';
      } else if (exportFormat === 'turtle') {
        dataStr = buildExportTurtle(model);
        downloadFilename = `${filename}.ttl`;
        mimeType = 'text/turtle';
      } else if (exportFormat === 'png') {
        const canvas = document.createElement('canvas');
        canvas.width = 800;
        canvas.height = 600;
        const ctx = canvas.getContext('2d');

        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          ctx.fillStyle = '#000000';
          ctx.font = 'bold 24px Arial';
          ctx.fillText('Diagram Export', 50, 100);
          ctx.font = '16px Arial';
          ctx.fillText(`Name: ${filename}`, 50, 150);
          ctx.fillText(`Exported: ${new Date().toLocaleString()}`, 50, 200);

          canvas.toBlob((blob) => {
            if (blob) {
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `${filename}.png`;
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
              URL.revokeObjectURL(url);
              alert(`✓ PNG file exported as ${filename}.png`);
            }
          });
        }
        return;
      }

      downloadText(downloadFilename, dataStr, mimeType);
      alert(`✓ File exported as ${downloadFilename}`);
    } catch (error) {
      console.error('Export error:', error);
      alert('Error during export. Check console for details.');
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-gray-700 mb-3">Export Settings</h3>

        <div className="mb-3">
          <label className="block text-xs font-semibold text-gray-600 mb-2">Format</label>
          <select
            value={exportFormat}
            onChange={(e) => setExportFormat(e.target.value)}
            className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
          >
            <option value="json">JSON Format</option>
            <option value="csv">CSV Format</option>
            <option value="pdf">PDF Format</option>
            <option value="xml">XML Format</option>
            <option value="turtle">Turtle/N3 Format</option>
            <option value="png">PNG Format</option>
          </select>
        </div>

        <div className="mb-4">
          <label className="block text-xs font-semibold text-gray-600 mb-2">Filename</label>
          <input
            type="text"
            placeholder="Enter filename"
            value={filename}
            onChange={(e) => setFilename(e.target.value || 'diagram')}
            className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      <button
        onClick={handleExport}
        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded transition duration-200 flex items-center justify-center gap-2"
      >
        ⬇ Export
      </button>

      <div className="mt-4 p-3 bg-blue-50 rounded border border-blue-200 text-xs text-gray-700">
        <p className="font-semibold mb-2">Available Formats:</p>
        <ul className="list-disc list-inside space-y-1">
          <li>JSON - Data structure format</li>
          <li>CSV - Spreadsheet format</li>
          <li>PDF - Document format</li>
          <li>XML - Markup format</li>
          <li>Turtle/N3 - RDF format</li>
          <li>PNG - Image format</li>
        </ul>
      </div>
    </div>
  );
}

// Main PropertyPanel Component
interface PropertyMngPanelProps {
  selected: SelectedItem | null;
  model: ModelSnapshot;
}

export default function PropertyMngPanel({
  selected,
  model,
}: PropertyMngPanelProps) {
  const [activeTab, setActiveTab] = useState<'element' | 'diagram' | 'export'>('element');
  const [isOpen, setIsOpen] = useState(true);
  const [panelWidth, setPanelWidth] = useState(384);
  const panelRef = useRef<HTMLDivElement>(null);

  const handleMouseDown = (event: React.MouseEvent) => {
    const startX = event.clientX;
    const startWidth = panelWidth;

    const handleMouseMove = (e: MouseEvent) => {
      const diff = startX - e.clientX;
      const newWidth = Math.max(300, Math.min(700, startWidth + diff));
      setPanelWidth(newWidth);
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed right-4 top-4 bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded shadow-lg transition z-40"
      >
        ☰ Panel
      </button>
    );
  }

  return (
    <div
      ref={panelRef}
      style={{ 
        width: `${panelWidth}px`,
        minWidth: '300px',
        maxWidth: '700px'
      }}
      className="bg-white shadow-lg border-l border-gray-200 flex flex-col h-full overflow-hidden relative"
    >
      {/* Close Button */}
      <button
        onClick={() => setIsOpen(false)}
        className="absolute top-4 right-4 bg-gray-300 hover:bg-gray-400 text-gray-800 rounded-full w-8 h-8 flex items-center justify-center transition z-10"
        title="Close panel"
      >
        ✕
      </button>

      {/* Scrollable Content */}
      <div className="overflow-y-auto flex-1 p-6">
        {/* Header */}
        <h2 className="text-lg font-bold mb-6 flex items-center gap-2 text-gray-800 pr-6">
          <span>⚙️</span>
          Property Panel
        </h2>

        {/* Tabs */}
        <div className="flex gap-0 mb-6 border-b border-gray-300">
          <button
            onClick={() => setActiveTab('element')}
            className={`flex-1 py-3 text-xs font-semibold text-center border-b-2 transition whitespace-nowrap ${
              activeTab === 'element'
                ? 'text-blue-600 border-blue-600'
                : 'text-gray-600 border-transparent hover:text-gray-800'
            }`}
          >
            Element
          </button>
          <button
            onClick={() => setActiveTab('diagram')}
            className={`flex-1 py-3 text-xs font-semibold text-center border-b-2 transition whitespace-nowrap ${
              activeTab === 'diagram'
                ? 'text-blue-600 border-blue-600'
                : 'text-gray-600 border-transparent hover:text-gray-800'
            }`}
          >
            Diagram
          </button>
          <button
            onClick={() => setActiveTab('export')}
            className={`flex-1 py-3 text-xs font-semibold text-center border-b-2 transition whitespace-nowrap ${
              activeTab === 'export'
                ? 'text-blue-600 border-blue-600'
                : 'text-gray-600 border-transparent hover:text-gray-800'
            }`}
          >
            Export
          </button>
        </div>

        {/* Tab Content */}
        <div>
          {activeTab === 'element' && <ElementTab selected={selected} />}
          {activeTab === 'diagram' && <DiagramTab />}
          {activeTab === 'export' && <ExportTab model={model} />}
        </div>
      </div>

      {/* Resize Handle */}
      <div
        onMouseDown={handleMouseDown}
        className="absolute left-0 top-0 bottom-0 w-1 bg-gray-300 hover:bg-blue-500 cursor-col-resize transition"
        title="Drag to resize panel"
      />
    </div>
  );
}