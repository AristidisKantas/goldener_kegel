// Small database adapter: PostgreSQL (pg) in production, PGlite (in-process Postgres)
// for local development and tests. Both speak the same SQL.
import { MIGRATIONS } from "./schema.js";

export async function createDb(cfg) {
  if (cfg.databaseUrl) return createPgDb(cfg);
  if (cfg.pgliteDir && !cfg.isProduction) return createPgliteDb(cfg);
  throw new Error("No database configured (set DATABASE_URL)");
}

async function createPgDb(cfg) {
  const { default: pg } = await import("pg");
  const pool = new pg.Pool({
    connectionString: cfg.databaseUrl,
    ssl: cfg.databaseSsl ? { rejectUnauthorized: false } : undefined,
    max: 8,
  });
  pool.on("error", (err) => console.error("[db] idle client error", err.message));

  return {
    kind: "pg",
    async query(sql, params) {
      const res = await pool.query(sql, params);
      return res.rows;
    },
    async tx(fn) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const q = async (sql, params) => (await client.query(sql, params)).rows;
        const result = await fn(q);
        await client.query("COMMIT");
        return result;
      } catch (err) {
        await client.query("ROLLBACK").catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    },
    async exec(sql) {
      await pool.query(sql);
    },
    async close() {
      await pool.end();
    },
  };
}

// PGlite: statements without parameters go through exec() so multi-statement SQL works.
async function run(target, sql, params) {
  if (params === undefined) {
    const results = await target.exec(sql);
    return results.length ? results[results.length - 1].rows : [];
  }
  return (await target.query(sql, params)).rows;
}

async function createPgliteDb(cfg) {
  const { PGlite } = await import("@electric-sql/pglite");
  const { btree_gist } = await import("@electric-sql/pglite/contrib/btree_gist");
  const options = { extensions: { btree_gist } };
  if (cfg.pgliteDir !== "memory") options.dataDir = cfg.pgliteDir;
  const db = await PGlite.create(options);

  return {
    kind: "pglite",
    async query(sql, params) {
      return run(db, sql, params);
    },
    async tx(fn) {
      return db.transaction(async (tx) => fn((sql, params) => run(tx, sql, params)));
    },
    async exec(sql) {
      await db.exec(sql);
    },
    async close() {
      await db.close();
    },
  };
}

export async function migrate(db) {
  await db.exec("CREATE EXTENSION IF NOT EXISTS btree_gist");
  await db.exec(
    "CREATE TABLE IF NOT EXISTS schema_migrations (version integer PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())"
  );
  const applied = new Set((await db.query("SELECT version FROM schema_migrations")).map((r) => r.version));
  for (const m of MIGRATIONS) {
    if (applied.has(m.version)) continue;
    await db.tx(async (q) => {
      await q(m.sql);
      await q("INSERT INTO schema_migrations (version) VALUES ($1)", [m.version]);
    });
    console.log(`[db] applied migration ${m.version}`);
  }
}
