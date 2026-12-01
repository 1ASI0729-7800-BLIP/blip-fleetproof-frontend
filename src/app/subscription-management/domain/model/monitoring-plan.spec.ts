import { monitoringPlans } from "./monitoring-plan";

describe("Per-plate tariffs", () => {
  it("keeps individual prices regardless of vehicle count", () => {
    expect(monitoringPlans(false, 10).map(p => p.amount)).toEqual([9, 25, 190]);
  });
  it("requires five registered company vehicles before applying a discount", () => {
    expect(monitoringPlans(true, 4).map(p => p.amount)).toEqual([9, 25, 190]);
    expect(monitoringPlans(true, 5).map(p => p.amount)).toEqual([7.2, 20, 152]);
  });
});
