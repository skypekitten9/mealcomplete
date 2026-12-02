/**
 * What differs between the fake and WorkOS. Everything else (the D1 User row, the Username step
 * gate, return paths) is shared and lives outside the implementations.
 */
export interface Session {
  userId: string | null;
  /** Set-Cookie headers the response must carry, such as a refreshed or ended session. */
  headers: Headers;
}

export interface AuthImplementation {
  readSession(request: Request): Promise<Session>;
  /** Returns the fake sign-in form's data, or throws a redirect to a hosted sign-in page. */
  signInPage(returnTo: string): Promise<{ returnTo: string }>;
  signIn(request: Request, returnTo: string): Promise<Response>;
  callback(request: Request): Promise<Response>;
  signOut(request: Request): Promise<Response>;
  /** Deletes the user from the identity provider, throwing if it couldn't. */
  deleteUser(userId: string): Promise<void>;
  /**
   * Set-Cookie headers that end the session here, without visiting the provider's logout page:
   * after account deletion there's no provider session left to end.
   */
  endSession(request: Request): Promise<Headers>;
}
