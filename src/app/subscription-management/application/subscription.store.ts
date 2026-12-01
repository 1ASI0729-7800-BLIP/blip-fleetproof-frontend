import { Injectable, computed, inject } from "@angular/core";
import { IamStore } from "../../iam/application/iam.store";
import { ResourceStore } from "../../shared/application/resource.store";
import { MonitoringPlan } from "../domain/model/monitoring-plan";
import { Subscription } from "../domain/model/subscription.entity";
import { SubscriptionApi, SubscriptionData, SubscriptionsResponse } from "../infrastructure/subscription-api";

@Injectable({ providedIn: "root" })
export class SubscriptionStore extends ResourceStore<Subscription, SubscriptionData, SubscriptionsResponse> {
  private readonly iam = inject(IamStore);
  readonly current = computed(() => {
    const userId = this.iam.user()?.id;
    const subscriptions = this.items().filter((item) => item.userId === userId);
    return subscriptions.find((item) => item.active) ?? subscriptions[0];
  });

  constructor() {
    super(inject(SubscriptionApi));
  }

  forVehicle(vehicleId: number): Subscription | undefined {
    return this.items().find(item => item.vehicleId === vehicleId);
  }

  async activate(plan: MonitoringPlan, vehicleId: number): Promise<boolean> {
    const user = this.iam.user();
    if (!user || !vehicleId || this.loading() || this.saving()) return false;

    const saved = await this.save(new Subscription(
      this.forVehicle(vehicleId)?.id ?? this.items().find(item => !item.vehicleId)?.id ?? 0,
      user.id,
      plan.frequency,
      plan.vehicleLimit,
      "active",
      plan.amount,
      vehicleId,
    ));
    return saved !== null && this.iam.user()?.id === user.id;
  }

  loadForUser(): Promise<void> {
    const userId = this.iam.user()?.id;
    return userId === undefined ? Promise.resolve() : this.load({ userId });
  }
}
