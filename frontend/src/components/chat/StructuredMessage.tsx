import { useState } from "react";
import type { AiChatResponse } from "./chatApi";

type StructuredMessageProps = {
    payload: AiChatResponse;
    onFixDiagram?: () => void;
    onApplyDiagram?: () => void;
    onExplain?: () => void;
    isFixing?: boolean;
};

export default function StructuredMessage({
    payload,
    onFixDiagram,
    onApplyDiagram,
    onExplain,
    isFixing,
}: StructuredMessageProps) {
    const [violationsOpen, setViolationsOpen] = useState(true);
    const [boundariesOpen, setBoundariesOpen] = useState(false);
    const [relationshipsOpen, setRelationshipsOpen] = useState(false);

    const diagram = payload.diagram || { nodes: [], edges: [] };
    const validation = payload.validation || { valid: true, errors: [] };
    const hasViolations = !validation.valid && validation.errors.length > 0;
    const canFix = hasViolations && onFixDiagram;
    const canApply = validation.valid && onApplyDiagram && diagram.nodes.length > 0;

    // Parse diagram for display
    const realms = diagram.nodes.filter((n: any) => n.type === "Realm");
    const edges = diagram.edges || [];

    // Group nodes by realm
    const nodesByRealm = new Map<string, any[]>();
    edges
        .filter((e: any) => e.type === "Contains")
        .forEach((e: any) => {
            const realm = realms.find((r: any) => r.id === e.from);
            if (realm) {
                if (!nodesByRealm.has(realm.id)) {
                    nodesByRealm.set(realm.id, []);
                }
                const node = diagram.nodes.find((n: any) => n.id === e.to);
                if (node) {
                    nodesByRealm.get(realm.id)!.push(node);
                }
            }
        });

    // Get relationship edges (non-Contains)
    const relationshipEdges = edges.filter((e: any) => e.type !== "Contains");

    return (
        <div>
            {/* Success Banner for Valid Diagrams */}
            {!hasViolations && validation.valid && (
                <div className="warningBanner" style={{ background: "#d1fae5", borderColor: "#10b981" }}>
                    <div className="warningIcon" style={{ color: "#059669" }}>✅</div>
                    <div className="warningContent">
                        <div className="warningTitle" style={{ color: "#065f46" }}>
                            Diagram is valid!
                        </div>
                        <div className="warningText" style={{ color: "#047857" }}>
                            All WAM rules are satisfied. You can view it on the canvas or get an explanation.
                        </div>
                    </div>
                </div>
            )}

            {/* Warning Banner for Invalid Diagrams */}
            {hasViolations && (
                <div className="warningBanner">
                    <div className="warningIcon">⚠️</div>
                    <div className="warningContent">
                        <div className="warningTitle">
                            Extracted diagram — {validation.errors.length} rule violation{validation.errors.length > 1 ? "s" : ""}
                        </div>
                        <div className="warningText">
                            You can fix automatically or review details below.
                        </div>
                    </div>
                </div>
            )}

            {/* Action Buttons */}
            <div className="actionButtons">
                {canFix && (
                    <button
                        className="actionBtn primary"
                        onClick={onFixDiagram}
                        disabled={isFixing}
                    >
                        {isFixing ? "Fixing..." : "Fix diagram"}
                    </button>
                )}
                {canApply && (
                    <button
                        className="actionBtn secondary"
                        onClick={onApplyDiagram}
                    >
                        View on canvas
                    </button>
                )}
                {onExplain && !hasViolations && (
                    <button
                        className="actionBtn secondary"
                        onClick={onExplain}
                    >
                        Explain
                    </button>
                )}
            </div>

            {/* Violations Section */}
            {hasViolations && (
                <div className="collapsibleSection">
                    <div
                        className="collapsibleHeader"
                        onClick={() => setViolationsOpen(!violationsOpen)}
                    >
                        <div className="collapsibleHeaderLeft">
                            <span className="collapsibleIcon">⚠️</span>
                            <span className="collapsibleTitle">Violations</span>
                            <span className="collapsibleBadge">{validation.errors.length}</span>
                        </div>
                        <span className={`collapsibleChevron ${violationsOpen ? "open" : ""}`}>
                            ▼
                        </span>
                    </div>
                    {violationsOpen && (
                        <div className="collapsibleContent">
                            {validation.errors.map((error: string, i: number) => (
                                <div key={i} className="ruleItem">
                                    <div className="ruleLabel">Rule:</div>
                                    <div className="ruleText">{error}</div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Security Boundaries Section */}
            {realms.length > 0 && (
                <div className="collapsibleSection">
                    <div
                        className="collapsibleHeader"
                        onClick={() => setBoundariesOpen(!boundariesOpen)}
                    >
                        <div className="collapsibleHeaderLeft">
                            <span className="collapsibleIcon">🔒</span>
                            <span className="collapsibleTitle">Security Boundaries</span>
                            <span className="collapsibleBadge success">{realms.length}</span>
                        </div>
                        <span className={`collapsibleChevron ${boundariesOpen ? "open" : ""}`}>
                            ▼
                        </span>
                    </div>
                    {boundariesOpen && (
                        <div className="collapsibleContent">
                            {realms.map((realm: any) => {
                                const contained = nodesByRealm.get(realm.id) || [];
                                return (
                                    <div key={realm.id} className="ruleItem">
                                        <div className="ruleLabel">{realm.name || realm.id}:</div>
                                        <div className="ruleText">
                                            {contained.length > 0
                                                ? contained.map((n: any) => n.type).join(", ")
                                                : "Empty"}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* Relationships Section */}
            {relationshipEdges.length > 0 && (
                <div className="collapsibleSection">
                    <div
                        className="collapsibleHeader"
                        onClick={() => setRelationshipsOpen(!relationshipsOpen)}
                    >
                        <div className="collapsibleHeaderLeft">
                            <span className="collapsibleIcon">🔗</span>
                            <span className="collapsibleTitle">Relationships</span>
                            <span className="collapsibleBadge success">{relationshipEdges.length}</span>
                        </div>
                        <span className={`collapsibleChevron ${relationshipsOpen ? "open" : ""}`}>
                            ▼
                        </span>
                    </div>
                    {relationshipsOpen && (
                        <div className="collapsibleContent">
                            {relationshipEdges.map((edge: any, i: number) => {
                                const fromNode = diagram.nodes.find((n: any) => n.id === edge.from);
                                const toNode = diagram.nodes.find((n: any) => n.id === edge.to);
                                return (
                                    <div key={i} className="ruleItem">
                                        <div className="ruleLabel">{edge.type}:</div>
                                        <div className="ruleText">
                                            {fromNode?.type || edge.from} → {toNode?.type || edge.to}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
