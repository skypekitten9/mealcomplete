# Cloudflare one-time setup

Manual steps to rebuild the production environment from scratch. The environment already exists, so you only need these when recreating it.

1. Create a Cloudflare account (the free Workers plan is enough).
2. Create a Cloudflare API token, limited to this account, with only the "Workers Scripts: Edit" and "D1: Edit" permissions.
3. Create the production database in the EU jurisdiction, which can't be changed later: `vp exec --filter website wrangler d1 create mealcomplete-prod --jurisdiction eu`. Then put its name and ID in the `d1_databases` binding in `apps/website/wrangler.jsonc`.
4. Add the GitHub Actions secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` to the repo.
5. Protect `main`: require a pull request, block force-pushes, don't exempt admins, and require the "Check and test" status check.
