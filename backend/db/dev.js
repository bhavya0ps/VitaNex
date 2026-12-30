import { PGlite } from "@electric-sql/pglite";
import { remote, close } from "./cloud.js";
let db;
export const transaction = process.env.DATABASE_URL
  ? remote
  : (fn) => {
      if (process.env.VERCEL) throw Error("Local storage disabled");
      db ??= new PGlite(process.env.DB || "./.relay");
      return db.transaction(fn);
    };
export async function finish() {
  await db?.close();
  await close();
}
