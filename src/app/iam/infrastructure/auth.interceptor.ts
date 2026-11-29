import { HttpInterceptorFn } from "@angular/common/http";

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const accessToken = sessionStorage.getItem("fleetproof.accessToken");
  if (!accessToken || request.url.includes("/users/sign-in")) return next(request);
  return next(
    request.clone({
      setHeaders: { Authorization: `Bearer ${accessToken}` },
    }),
  );
};
