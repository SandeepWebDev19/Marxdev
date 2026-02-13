/**
 * Cost Estimate API Service
 * Handles communication with the backend cost estimation endpoint
 */

const API_BASE =
  (import.meta.env.VITE_API_BASE as string | undefined) ??
  "http://localhost:5000";

export type ComponentCost = {
  id: string;
  label: string;
  type: string;
  baseCost: {
    low: number;
    medium: number;
    high: number;
  };
  modifiers: string[];
  finalCost: {
    low: number;
    medium: number;
    high: number;
  };
};

export type ModifierDetail = {
  name: string;
  applied: boolean;
  addedCost: number;
  reason: string;
};

export type CostEstimateResult = {
  totalCost: {
    low: number;
    medium: number;
    high: number;
  };
  components: ComponentCost[];
  modifiers: ModifierDetail[];
  currency: string;
};

export type CostEstimateError = {
  error: string;
  details?: string;
};

/**
 * Fetches cost estimate from the backend API
 * @param diagram - The JSON-LD representation of the diagram
 * @returns Promise with the cost estimate result
 * @throws Error if the API call fails
 */
export async function fetchCostEstimate(diagram: object): Promise<CostEstimateResult> {
  const response = await fetch(`${API_BASE}/api/cost/estimate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ diagram }),
  });

  if (!response.ok) {
    let errorMessage = "Failed to estimate cost";
    try {
      const errorData = await response.json();
      errorMessage = errorData.error || errorMessage;
    } catch {
      // If response is not JSON, use status text
      errorMessage = response.statusText || errorMessage;
    }
    throw new Error(errorMessage);
  }

  const result = await response.json();
  const data = result.data;

  // Transform backend response to match frontend types
  return {
    totalCost: data.totalEstimate,
    components: (data.componentBreakdown ?? []).map(
      (c: { id: string; label: string; type: string; tierCosts: { low: number; medium: number; high: number }; appliedModifiers: string[]; defaultEstimate: number }) => ({
        id: c.id,
        label: c.label,
        type: c.type,
        baseCost: { low: c.defaultEstimate, medium: c.defaultEstimate, high: c.defaultEstimate },
        modifiers: c.appliedModifiers ?? [],
        finalCost: c.tierCosts,
      })
    ),
    modifiers: (data.modifierBreakdown ?? []).map(
      (m: { modifier: string; applied: boolean; cost: number; reason: string }) => ({
        name: m.modifier,
        applied: m.applied,
        addedCost: m.cost,
        reason: m.reason,
      })
    ),
    currency: data.metadata?.currency ?? "USD",
  };
}
