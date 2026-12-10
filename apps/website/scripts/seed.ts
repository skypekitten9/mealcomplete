import { getPlatformProxy } from "wrangler";
import { seed } from "../app/modules/seed/index.server";

const proxy = await getPlatformProxy<Env>({
  configPath: `${import.meta.dirname}/../wrangler.jsonc`,
});
try {
  await seed(proxy.env.DB);
  console.log("Seeded the local database.");
} finally {
  await proxy.dispose();
}
