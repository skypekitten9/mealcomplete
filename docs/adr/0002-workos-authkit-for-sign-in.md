# Sign in through WorkOS AuthKit

WorkOS AuthKit runs sign-in for Mealcomplete on its hosted pages and sends its own emails, so we need no email provider or domain of our own, and it's free up to 1M monthly active users. How Users sign in (methods, limits, session length, sign-up) is WorkOS's job, and we trust its defaults.

## Considered Options

- **Better Auth on D1.** Keeps all data in our own database, but needs an email provider, a domain and sign-in limits of our own.

## Consequences

- **User identity data lives in the US.** WorkOS has no EU region. Everything the app owns (Meals, Usernames, the Admin flag) stays in D1 and refers to Users only by their WorkOS id. No email or name is copied.
- **Nothing syncs from WorkOS to D1.** A User deleted only in the WorkOS dashboard leaves their D1 data behind, so Users are deleted in the app, or by hand on both sides.
