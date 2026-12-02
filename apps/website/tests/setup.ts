import { beforeAll, beforeEach } from "vite-plus/test";
import { resetDatabase } from "./database";
import { request } from "./http";

// The first files to start wait on Vite transforming the whole app, a one-time cost they share
// that on a slow machine (CI) passes the 5s test timeout. Every file's isolate also loads the app
// once. Pay both here, under the hook timeout, rather than in whichever test happens to run first.
beforeAll(async () => {
  await resetDatabase();
  await request("/meals");
}, 30_000);

beforeEach(async () => {
  await resetDatabase();
});
