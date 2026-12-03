export interface Session {
  userId: string | null;
  headers: Headers;
}

export interface AuthImplementation {
  readSession(request: Request): Promise<Session>;
  signInPage(returnTo: string): Promise<{ returnTo: string }>;
  signIn(request: Request, returnTo: string): Promise<Response>;
  callback(request: Request): Promise<Response>;
  signOut(request: Request): Promise<Response>;
  deleteUser(userId: string): Promise<void>;
  endSession(request: Request): Promise<Headers>;
}
