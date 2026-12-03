import { beforeAll, beforeEach } from "vite-plus/test";
import { resetDatabase } from "./database";
import { request } from "./http";

beforeAll(async () => {
  await resetDatabase();
  await request("/meals");
}, 30_000);

beforeEach(async () => {
  await resetDatabase();
});
