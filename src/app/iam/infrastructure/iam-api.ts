import { Injectable, inject } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { firstValueFrom } from "rxjs";
import { environment } from "../../../environments/environment";
import { BaseApi } from "../../shared/infrastructure/base-api";
import { Credentials, Registration, User } from "../domain/model/user.entity";
import { UserAssembler, UserResource } from "./user-assembler";

export interface AuthenticationResult {
  user: User;
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: number;
}

interface AuthenticationResource {
  user: UserResource;
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: number;
}

/**
 * @description API service for Identity and Access Management (IAM).
 * Handles HTTP requests for authentication, registration, and user management.
 *
 * @author Gonzalo Samuel Quintanilla Pozo
 */
@Injectable({ providedIn: "root" })
export class IamApi extends BaseApi {
  private readonly http = inject(HttpClient);
  private readonly url =
    environment.platformProviderApiBaseUrl +
    environment.platformProviderUsersEndpointPath;
  private readonly assembler = new UserAssembler();

  /**
   * @param {Credentials} credentials
   * @returns {Promise<User | null>}
   */
  async signIn(credentials: Credentials): Promise<AuthenticationResult | null> {
    try {
      const authentication = await firstValueFrom(
        this.http.post<AuthenticationResource>(`${this.url}/sign-in`, {
          email: credentials.email.trim().toLowerCase(),
          password: credentials.password,
        }),
      );
      return {
        ...authentication,
        user: this.assembler.toEntityFromResource(authentication.user),
      };
    } catch {
      return null;
    }
  }

  /**
   * @param {Registration} data
   * @returns {Promise<User>}
   */
  async register(data: Registration): Promise<AuthenticationResult> {
    const email = data.email.trim().toLowerCase();
    try {
      const authentication = await firstValueFrom(
        this.http.post<AuthenticationResource>(this.url, {
          name: data.name.trim(),
          email,
          organization: data.accountType === "company" ? data.organization.trim() : "",
          accountType: data.accountType,
          password: data.password,
        }),
      );
      return {
        ...authentication,
        user: this.assembler.toEntityFromResource(authentication.user),
      };
    } catch (error: unknown) {
      if (typeof error === "object" && error !== null && "status" in error && error.status === 409)
        throw new Error("auth.emailTaken");
      throw error;
    }
  }

  /**
   * @param {User} user
   * @returns {Promise<User>}
   */
  async update(user: User): Promise<User> {
    const result = await firstValueFrom(
      this.http.patch<UserResource>(this.url + "/" + user.id, {
        name: user.name.trim(),
        organization: user.organization.trim(),
      }),
    );
    return this.assembler.toEntityFromResource(result);
  }

}
