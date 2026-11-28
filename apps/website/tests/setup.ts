import { beforeEach } from "vite-plus/test";
import { resetDatabase } from "./database";

beforeEach(async () => {
  await resetDatabase();
});
