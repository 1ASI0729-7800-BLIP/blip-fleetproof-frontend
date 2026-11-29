import { Component, inject, ChangeDetectionStrategy, signal } from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { BaseForm } from "../../../shared/presentation/components/base-form";
import { LanguageSwitcher } from "../../../shared/presentation/components/language-switcher";
import { UI_IMPORTS } from "../../../shared/presentation/ui-imports";
import { AccountType } from "../../domain/model/user.entity";
import { IamStore } from "../../application/iam.store";

@Component({
  imports: [...UI_IMPORTS, ReactiveFormsModule, RouterLink, LanguageSwitcher],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <div class="login-page">
      <div class="auth-shell">
        <aside class="auth-intro">
          <div class="auth-intro-brand">
            <span class="brand-logo"><img src="assets/fleetproof-logo.png" alt="FleetProof" /></span>
          </div>
          <span class="auth-kicker">{{ "auth.platformLabel" | translate }}</span>
          <h1>{{ (register ? "auth.registrationHero" : "auth.signInHero") | translate }}</h1>
          <p>{{ (register ? "auth.registrationCopy" : "auth.signInCopy") | translate }}</p>
          <div class="auth-benefits">
            <div><lucide-icon name="shield-check" /><span>{{ "auth.benefitRisk" | translate }}</span></div>
            <div><lucide-icon name="activity" /><span>{{ "auth.benefitTelemetry" | translate }}</span></div>
            <div><lucide-icon name="clipboard-check" /><span>{{ "auth.benefitCases" | translate }}</span></div>
          </div>
        </aside>

        <section class="auth-panel">
          <div class="auth-panel-top">
            <span>{{ "auth.secureAccess" | translate }}</span>
            <app-language-switcher />
          </div>

          <div class="auth-mobile-brand">
            <span class="brand-logo"><img src="assets/fleetproof-logo.png" alt="FleetProof" /></span>
          </div>

          <span class="auth-eyebrow">{{ (register ? "auth.createWorkspace" : "auth.welcomeBack") | translate }}</span>
          <h2>{{ pageTitleKey() | translate }}</h2>
          <p class="auth-subtitle">{{ (register ? "auth.registrationSubtitle" : "auth.welcome") | translate }}</p>

        <form [formGroup]="form" (ngSubmit)="submit()">
          @if (register) {
            <mat-form-field appearance="outline">
              <mat-label>{{ "common.name" | translate }}</mat-label>
              <input matInput formControlName="name" autocomplete="name" />
              <mat-error>{{ "common.required" | translate }}</mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>{{ "auth.accountType" | translate }}</mat-label>
              <mat-select formControlName="accountType" (selectionChange)="setAccountType($event.value)">
                <mat-option value="personal">{{ "auth.personal" | translate }}</mat-option>
                <mat-option value="company">{{ "auth.company" | translate }}</mat-option>
              </mat-select>
              <mat-error>{{ "common.required" | translate }}</mat-error>
            </mat-form-field>
            @if (form.controls.accountType.value === "company") {
              <mat-form-field appearance="outline">
                <mat-label>{{ "common.organization" | translate }}</mat-label>
                <input matInput formControlName="organization" autocomplete="organization" />
                <mat-error>{{ "common.required" | translate }}</mat-error>
              </mat-form-field>
            }
          }

          <mat-form-field appearance="outline">
            <mat-label>{{ "common.email" | translate }}</mat-label>
            <input matInput formControlName="email" type="email" autocomplete="email" />
            <mat-error>{{ "common.invalid" | translate }}</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>{{ "common.password" | translate }}</mat-label>
            <input
              matInput
              formControlName="password"
              [type]="passwordVisible() ? 'text' : 'password'"
              [attr.autocomplete]="register ? 'new-password' : 'current-password'"
            />
            <button
              mat-icon-button
              matSuffix
              type="button"
              (click)="passwordVisible.update(value => !value)"
              [attr.aria-label]="(passwordVisible() ? 'auth.hidePassword' : 'auth.showPassword') | translate"
              [title]="(passwordVisible() ? 'auth.hidePassword' : 'auth.showPassword') | translate"
            >
              <lucide-icon [name]="passwordVisible() ? 'eye-off' : 'eye'" size="19" />
            </button>
            <mat-error>{{ "auth.passwordRule" | translate }}</mat-error>
          </mat-form-field>

          @if (store.error()) {
            <p class="error" role="alert">{{ store.error()! | translate }}</p>
          }

          <button class="auth-submit" mat-flat-button type="submit" [disabled]="store.busy()">
            {{ (store.busy() ? "common.loading" : register ? "auth.signUp" : "auth.signIn") | translate }}
          </button>
        </form>

          <p class="auth-foot">
            {{ (register ? "auth.hasAccount" : "auth.noAccount") | translate }}
            <a [routerLink]="register ? '/sign-in' : '/sign-up'">
              {{ (register ? "auth.signIn" : "auth.signUp") | translate }}
            </a>
          </p>
        </section>
      </div>
    </div>
  `,
})
export class AuthView extends BaseForm {
  readonly store = inject(IamStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly register = !!this.route.snapshot.data["register"];
  readonly passwordVisible = signal(false);

  readonly form = this.fb.nonNullable.group({
    name: [
      "",
      this.register ? [Validators.required, Validators.pattern(/\S/)] : [],
    ],
    accountType: this.fb.nonNullable.control<AccountType | "">(
      "", this.register ? Validators.required : [],
    ),
    organization: [""],
    email: ["", [Validators.required, Validators.email]],
    password: ["", [Validators.required, Validators.minLength(8)]],
  });

  pageTitleKey(): string {
    if (!this.register) return "auth.signIn";
    return this.form.controls.accountType.value === "company"
      ? "auth.companyRegistration"
      : "auth.personalRegistration";
  }

  setAccountType(type: AccountType): void {
    const organization = this.form.controls.organization;
    organization.setValidators(type === "company" ? [Validators.required, Validators.pattern(/\S/)] : []);
    organization.updateValueAndValidity();
  }

  async submit(): Promise<void> {
    if (!this.validateForm(this.form)) {
      return;
    }

    const { accountType, ...data } = this.form.getRawValue();
    if (this.register && !accountType) return;
    const ok = this.register && accountType
      ? await this.store.register({ ...data, accountType })
      : await this.store.signIn(data);

    if (ok) {
      const target = this.route.snapshot.queryParamMap.get("returnUrl");
      await this.router.navigateByUrl(
        target && target.startsWith("/") && !target.startsWith("//")
          ? target
          : "/dashboard",
      );
    }
  }
}
