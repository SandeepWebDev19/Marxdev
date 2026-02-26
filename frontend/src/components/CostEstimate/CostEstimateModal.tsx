import { useState, useEffect, useCallback } from "react";
import {
  fetchCostEstimate,
  type CostEstimateResult,
  type ComponentCost,
  type ModifierDetail,
} from "../../services/costEstimateService";
import { type JSONLDExport } from "../../utils/exportJSONLD";

type CostEstimateModalProps = {
  isOpen: boolean;
  onClose: () => void;
  getDiagramJSONLD: () => JSONLDExport;
};

type ModalState = "loading" | "empty" | "error" | "success";

function ChevronIcon({ isOpen }: { isOpen: boolean }) {
  return (
    <svg
      className={`w-5 h-5 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M19 9l-7 7-7-7"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      className="w-4 h-4 text-green-500"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M5 13l4 4L19 7"
      />
    </svg>
  );
}

function XIcon() {
  return (
    <svg
      className="w-4 h-4 text-gray-400"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M6 18L18 6M6 6l12 12"
      />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      className="w-5 h-5"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M6 18L18 6M6 6l12 12"
      />
    </svg>
  );
}

function LoadingSpinner() {
  return (
    <div className="flex flex-col items-center justify-center py-16">
      <div className="w-12 h-12 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
      <p className="mt-4 text-gray-500 text-sm">Calculating cost estimate...</p>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
        <svg
          className="w-8 h-8 text-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
          />
        </svg>
      </div>
      <h3 className="text-lg font-semibold text-gray-700 mb-2">
        No Components Found
      </h3>
      <p className="text-gray-500 text-sm max-w-xs">
        Add some components to your diagram first to estimate costs.
      </p>
    </div>
  );
}

function ErrorState({
  error,
  onRetry,
}: {
  error: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-4">
        <svg
          className="w-8 h-8 text-red-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
          />
        </svg>
      </div>
      <h3 className="text-lg font-semibold text-gray-700 mb-2">
        Estimation Failed
      </h3>
      <p className="text-gray-500 text-sm max-w-xs mb-4">{error}</p>
      <button
        onClick={onRetry}
        className="px-4 py-2 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 transition-colors"
      >
        Retry
      </button>
    </div>
  );
}

function formatCost(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

function CostCard({
  label,
  amount,
  isHighlighted = false,
}: {
  label: string;
  amount: number;
  isHighlighted?: boolean;
}) {
  return (
    <div
      className={`flex-1 p-4 rounded-xl border-2 transition-all ${
        isHighlighted
          ? "border-purple-300 bg-purple-50 shadow-md scale-105"
          : "border-gray-200 bg-white"
      }`}
    >
      {isHighlighted && (
        <span className="inline-block px-2 py-0.5 text-xs font-semibold text-purple-700 bg-purple-100 rounded-full mb-2">
          Recommended
        </span>
      )}
      <p
        className={`text-2xl font-bold ${isHighlighted ? "text-purple-700" : "text-gray-800"}`}
      >
        {formatCost(amount)}
        <span className="text-sm font-normal text-gray-500">/mo</span>
      </p>
      <p
        className={`text-sm mt-1 ${isHighlighted ? "text-purple-600" : "text-gray-500"}`}
      >
        {label}
      </p>
    </div>
  );
}

function CollapsibleSection({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors text-left"
      >
        <span className="font-medium text-gray-700">{title}</span>
        <ChevronIcon isOpen={isOpen} />
      </button>
      <div
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          isOpen ? "max-h-[500px] opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <div className="p-4 bg-white">{children}</div>
      </div>
    </div>
  );
}

function ComponentBreakdown({ components }: { components: ComponentCost[] }) {
  // Sort by medium cost descending
  const sortedComponents = [...components].sort(
    (a, b) => b.finalCost.medium - a.finalCost.medium,
  );

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200">
            <th className="text-left py-2 px-2 font-medium text-gray-600">
              Component
            </th>
            <th className="text-left py-2 px-2 font-medium text-gray-600">
              Type
            </th>
            <th className="text-right py-2 px-2 font-medium text-gray-600">
              Low
            </th>
            <th className="text-right py-2 px-2 font-medium text-gray-600">
              Medium
            </th>
            <th className="text-right py-2 px-2 font-medium text-gray-600">
              High
            </th>
            <th className="text-left py-2 px-2 font-medium text-gray-600">
              Modifiers
            </th>
          </tr>
        </thead>
        <tbody>
          {sortedComponents.map((component) => (
            <tr
              key={component.id}
              className="border-b border-gray-100 hover:bg-gray-50"
            >
              <td className="py-2 px-2 font-medium text-gray-800">
                {component.label || component.id}
              </td>
              <td className="py-2 px-2 text-gray-600">{component.type}</td>
              <td className="py-2 px-2 text-right text-gray-600">
                {formatCost(component.finalCost.low)}
              </td>
              <td className="py-2 px-2 text-right font-medium text-purple-700">
                {formatCost(component.finalCost.medium)}
              </td>
              <td className="py-2 px-2 text-right text-gray-600">
                {formatCost(component.finalCost.high)}
              </td>
              <td className="py-2 px-2">
                {component.modifiers.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {component.modifiers.map((mod) => (
                      <span
                        key={mod}
                        className="inline-block px-1.5 py-0.5 text-xs bg-purple-100 text-purple-700 rounded"
                      >
                        {mod}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-gray-400">-</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ModifiersApplied({ modifiers }: { modifiers: ModifierDetail[] }) {
  return (
    <div className="space-y-3">
      {modifiers.map((modifier) => (
        <div
          key={modifier.name}
          className="flex items-start gap-3 p-3 rounded-lg bg-gray-50"
        >
          <div className="mt-0.5">
            {modifier.applied ? <CheckIcon /> : <XIcon />}
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <span className="font-medium text-gray-800 capitalize">
                {modifier.name}
              </span>
              {modifier.applied && (
                <span className="text-sm font-medium text-green-600">
                  +{formatCost(modifier.addedCost)}
                </span>
              )}
            </div>
            <p className="text-sm text-gray-500 mt-0.5">{modifier.reason}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function ResultsDisplay({ result }: { result: CostEstimateResult }) {
  return (
    <div className="space-y-6">
      {/* Total Estimate Summary */}
      <div>
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Monthly Estimate
        </h3>
        <div className="flex gap-3">
          <CostCard label="Low" amount={result.totalCost.low} />
          <CostCard
            label="Medium"
            amount={result.totalCost.medium}
            isHighlighted
          />
          <CostCard label="High" amount={result.totalCost.high} />
        </div>
      </div>

      {/* Component Breakdown */}
      {result.components.length > 0 && (
        <CollapsibleSection
          title={`Component Breakdown (${result.components.length})`}
        >
          <ComponentBreakdown components={result.components} />
        </CollapsibleSection>
      )}

      {/* Modifiers Applied */}
      {result.modifiers.length > 0 && (
        <CollapsibleSection title="Modifiers Applied">
          <ModifiersApplied modifiers={result.modifiers} />
        </CollapsibleSection>
      )}
    </div>
  );
}

export default function CostEstimateModal({
  isOpen,
  onClose,
  getDiagramJSONLD,
}: CostEstimateModalProps) {
  const [state, setState] = useState<ModalState>("loading");
  const [result, setResult] = useState<CostEstimateResult | null>(null);
  const [error, setError] = useState<string>("");

  const fetchEstimate = useCallback(async () => {
    setState("loading");
    setError("");

    try {
      const jsonld = getDiagramJSONLD();

      // Check if diagram is empty
      if (!jsonld["@graph"] || jsonld["@graph"].length === 0) {
        setState("empty");
        return;
      }

      const data = await fetchCostEstimate(jsonld);
      setResult(data);
      setState("success");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "An unexpected error occurred",
      );
      setState("error");
    }
  }, [getDiagramJSONLD]);

  // Fetch estimate when modal opens
  useEffect(() => {
    if (isOpen) {
      fetchEstimate();
    }
  }, [isOpen, fetchEstimate]);

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-2xl max-h-[90vh] mx-4 bg-white rounded-2xl shadow-2xl overflow-hidden animate-scale-in">
        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-gray-100">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Cost Estimate</h2>
            <p className="text-sm text-gray-500 mt-1">
              Estimated monthly cloud hosting costs for this architecture
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-400 hover:text-gray-600"
            aria-label="Close modal"
          >
            <CloseIcon />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-180px)]">
          {state === "loading" && <LoadingSpinner />}
          {state === "empty" && <EmptyState />}
          {state === "error" && (
            <ErrorState error={error} onRetry={fetchEstimate} />
          )}
          {state === "success" && result && <ResultsDisplay result={result} />}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 bg-gray-50">
          <p className="text-xs text-gray-500 mb-3">
            Estimates are based on typical cloud hosting costs and may vary
            significantly based on provider, region, and actual usage.
          </p>
          <button
            onClick={onClose}
            className="w-full px-4 py-2.5 bg-purple-600 border-none text-white text-sm font-medium rounded-lg hover:bg-purple-700 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
