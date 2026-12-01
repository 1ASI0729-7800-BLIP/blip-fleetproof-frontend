import { TestBed } from "@angular/core/testing";
import { of } from "rxjs";
import { IamStore } from "../../iam/application/iam.store";
import { SubscriptionApi } from "../infrastructure/subscription-api";
import { Subscription } from "../domain/model/subscription.entity";
import { individualPlans } from "../domain/model/monitoring-plan";
import { SubscriptionStore } from "./subscription.store";

describe("Subscriptions by plate", () => {
  let store: SubscriptionStore;
  let api: {create: jasmine.Spy; update: jasmine.Spy};
  beforeEach(() => {
    api={create:jasmine.createSpy().and.callFake((s:Subscription)=>of(new Subscription(20,s.userId,s.plan,1,s.status,s.amount,s.vehicleId))),update:jasmine.createSpy().and.callFake((s:Subscription)=>of(s))};
    TestBed.configureTestingModule({providers:[SubscriptionStore,{provide:IamStore,useValue:{user:()=>({id:1})}},{provide:SubscriptionApi,useValue:api}]});
    store=TestBed.inject(SubscriptionStore);
  });
  it("adds a second plate without overwriting the first plan",async()=>{
    store.items.set([new Subscription(1,1,"weekly",1,"active",9,10)]);
    expect(await store.activate(individualPlans[1],11)).toBeTrue();
    expect(api.create).toHaveBeenCalled();expect(api.update).not.toHaveBeenCalled();
    expect(store.forVehicle(10)?.plan).toBe("weekly");expect(store.forVehicle(11)?.plan).toBe("monthly");
  });
  it("updates only the plan belonging to the selected plate",async()=>{
    store.items.set([new Subscription(1,1,"weekly",1,"active",9,10),new Subscription(2,1,"monthly",1,"active",25,11)]);
    await store.activate(individualPlans[2],10);
    expect(api.update.calls.first().args[0].id).toBe(1);expect(store.forVehicle(11)?.plan).toBe("monthly");
  });
  it("binds a legacy unassigned plan instead of discarding it",async()=>{
    store.items.set([new Subscription(3,1,"monthly",1,"active",25)]);
    await store.activate(individualPlans[1],10);
    expect(api.update.calls.first().args[0].id).toBe(3);expect(store.forVehicle(10)?.id).toBe(3);
  });
});
