export type PlanFrequency = "weekly" | "monthly" | "annual";

export interface MonitoringPlan {
  frequency: PlanFrequency;
  amount: number;
  vehicleLimit: number;
}

export const individualPlans: readonly MonitoringPlan[] = [
  { frequency: "weekly", amount: 9, vehicleLimit: 1 },
  { frequency: "monthly", amount: 25, vehicleLimit: 1 },
  { frequency: "annual", amount: 190, vehicleLimit: 1 },
];

export const BUSINESS_MINIMUM = 5;
export const BUSINESS_DISCOUNT = 0.20;

export function monitoringPlans(company: boolean, registeredVehicles: number): readonly MonitoringPlan[] {
  const multiplier = company && registeredVehicles >= BUSINESS_MINIMUM ? 1 - BUSINESS_DISCOUNT : 1;
  return individualPlans.map(plan => ({ ...plan, amount: Math.round(plan.amount * multiplier * 100) / 100 }));
}

export const fleetPlans = monitoringPlans(true, BUSINESS_MINIMUM);
