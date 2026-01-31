import "./ValidationPanel.css";

export type ValidationResult = {
  valid: boolean;
  errors: string[];
};

type Props = {
  open: boolean;
  onClose: () => void;
  result: ValidationResult | null;
  loading: boolean;
};

function prettifyError(msg: string) {
  let s = msg;

  // Remove node ids: Node "node_xxx" (Type) -> Type
  s = s.replace(/Node\s+"[^"]+"\s+\(([^)]+)\)/g, "$1");

  // If it was using name/id in quotes:
  s = s.replace(/Element\s+"[^"]+"\s+\(([^)]+)\)/g, "$1");

  // Make it a bit nicer
  s = s.replace(/\s+/g, " ").trim();
  return s;
}

function suggestionFromError(msg: string) {
  const m = msg.toLowerCase();

  if (m.includes("must contain at least one") && m.includes("realm")) {
    return "Add a Security Realm to the diagram.";
  }
  if (m.includes("must be contained") && m.includes("contains")) {
    return "Move the element inside a Security Realm (container) so it becomes part of that realm.";
  }
  if (m.includes("trust must") && m.includes("realm")) {
    return "Trust edges are only allowed between Security Realms. Connect Realm → Realm or change edge type.";
  }
  if (m.includes("invocation must")) {
    return "Invocation is only allowed: Application → Service or Service → Service. Change source/target types or edge type.";
  }
  if (m.includes("legacy must")) {
    return "Legacy is only allowed: Application/Service → DataProvider/Dataset/ProcessingUnit/AIProcess. Change the target or edge type.";
  }
  if (m.includes("identityprovider") && (m.includes("invocation") || m.includes("legacy") || m.includes("trust"))) {
    return "Identity Provider must not participate in Invocation/Legacy/Trust. Remove those edges (Contains is allowed).";
  }
  return "Update the diagram according to the rule described.";
}

export default function ValidationPanel({ open, onClose, result, loading }: Props) {
  if (!open) return null;

  return (
    <div className="valOverlay" role="dialog" aria-modal="true">
      <div className="valPanel">
        <div className="valHeader">
          <div>
            <div className="valTitle">Validation</div>
            <div className="valSubtitle">
              {loading
                ? "Running rule checks…"
                : !result
                ? "Click Validation to run checks."
                : result.valid
                ? "✅ WAM-compliant"
                : `❌ ${result.errors.length} issue(s) found`}
            </div>
          </div>

          <button className="valClose" onClick={onClose} aria-label="Close validation panel">
            ✕
          </button>
        </div>

        <div className="valBody">
          {loading ? (
            <div className="valLoading">Validating…</div>
          ) : !result ? (
            <div className="valEmpty">No results yet.</div>
          ) : result.valid ? (
            <div className="valSuccess">
              <div className="valSuccessIcon">✅</div>
              <div>
                <div className="valSuccessTitle">All checks passed</div>
                <div className="valSuccessText">No WAM rule violations detected.</div>
              </div>
            </div>
          ) : (
            <div className="valList">
              {result.errors.map((err: string, idx: number) => (
                <div className="valCard" key={idx}>
                  <div className="valCardTop">
                    <div className="valBadge">Violation</div>
                    <div className="valIndex">#{idx + 1}</div>
                  </div>

                  <div className="valMsg">{prettifyError(err)}</div>

                  <div className="valFixTitle">How to fix</div>
                  <div className="valFix">{suggestionFromError(err)}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="valFooter">
          <button className="valFooterBtn" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
