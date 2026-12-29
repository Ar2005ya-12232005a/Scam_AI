import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

/** Runs the real schema.sql and invites.sql on an in-memory Postgres, with a stand-in for Supabase auth. */
const schema = readFileSync("supabase/schema.sql", "utf8");
const invites = readFileSync("supabase/invites.sql", "utf8");
const parent = "00000000-0000-4000-8000-000000000001";
const child = "00000000-0000-4000-8000-000000000002";
const stranger = "00000000-0000-4000-8000-000000000003";

let db: PGlite;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    -- Supabase grants everything by default, so the schema has to take it away.
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant all on functions to anon, authenticated;
  `);
  await db.exec(schema);
  await db.exec(invites);
  await db.exec(invites); // It says it is safe to run twice.
}, 30_000);
afterAll(() => db.close());

// Deleting the users empties every table, so each test starts clean.
beforeEach(async () => {
  await db.exec(`truncate auth.users cascade; insert into auth.users values ('${parent}'), ('${child}'), ('${stranger}');`);
});

async function as<T>(user: string | null, sql: string, params: unknown[] = []): Promise<T[]> {
  await db.exec(`reset role; select set_config('request.uid', '${user ?? ""}', false); set role ${user ? "authenticated" : "anon"};`);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec("reset role");
  }
}

const newCode = async (user = parent) => (await as<{ code: string }>(user, "select * from create_family_code()"))[0].code;
const join = async (user: string, code: string) => (await as<{ r: string }>(user, "select join_family($1) as r", [code]))[0].r;
const results = (user: string) => as(user, "select * from results");
const save = (user: string, scenario = "arrest-a", seen = "{fear}") =>
  as(user, `insert into results (scenario_id, lang, truth, trust, ended_by, key_step_id, seen, missed, finished_at)
            values ($1, 'hi', 'scam', 'blind', 'script_end', 'arrest', $2, '{fear}', now())`, [scenario, seen]);

describe("family access rules", () => {
  it("shows results to the parent and linked child, never to a stranger", async () => {
    const code = await newCode();
    await save(parent);
    expect(await results(child)).toHaveLength(0);
    expect(await join(child, code.toLowerCase())).toBe("ok");
    expect(await results(parent)).toHaveLength(1);
    expect(await results(child)).toHaveLength(1);
    expect(await results(stranger)).toHaveLength(0);
    expect(await as(stranger, "select id from family_links")).toHaveLength(0);
  });

  it("stops at once, and deletes what was shared", async () => {
    await join(child, await newCode());
    await save(parent);
    await as(parent, "select stop_sharing()");
    expect(await results(child)).toHaveLength(0);
    expect(await results(parent)).toHaveLength(0);
    await expect(save(parent)).rejects.toThrow(/row-level security/);
  });

  it("cuts a child off when only the link is revoked", async () => {
    await join(child, await newCode());
    await save(parent);
    await db.exec("update family_links set revoked_at = now()");
    expect(await results(parent)).toHaveLength(1);
    expect(await results(child)).toHaveLength(0);
  });

  it("lets a code work once, for someone else, within 15 minutes", async () => {
    const code = await newCode();
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);
    expect(await join(parent, code)).toBe("invalid");
    expect(await join(child, code)).toBe("ok");
    expect(await join(stranger, code)).toBe("invalid");

    const late = await newCode();
    await db.exec("update family_links set expires_at = now() - interval '1 second' where child_id is null");
    expect(await join(stranger, late)).toBe("invalid");
  });

  it("cancels an unused code when a new one is made, and keeps the linked child", async () => {
    await join(child, await newCode());
    await save(parent);
    const old = await newCode();
    await newCode();
    expect(await join(stranger, old)).toBe("invalid");
    expect(await results(child)).toHaveLength(1);
  });

  it("blocks guessing after 5 wrong tries, even with the right code", async () => {
    const code = await newCode();
    for (let i = 0; i < 5; i++) expect(await join(stranger, `WRONG${i}`)).toBe("invalid");
    expect(await join(stranger, code)).toBe("too_many");
    expect(await join(child, code)).toBe("ok");
  });

  it("links a child to one parent at a time", async () => {
    await join(child, await newCode(parent));
    await save(parent);
    await join(child, await newCode(stranger));
    expect(await results(child)).toHaveLength(0);
  });

  it("stores nothing without consent, for someone else, or that looks like text", async () => {
    await expect(save(parent)).rejects.toThrow(/row-level security/);
    await newCode();
    await expect(save(parent, "I told him my PIN")).rejects.toThrow(/check constraint/);
    await expect(save(parent, "arrest-a", "{fear,anything}")).rejects.toThrow(/check constraint/);
    await expect(as(stranger, `insert into results (parent_id) values ('${parent}')`)).rejects.toThrow(/permission denied/);
  });

  it("gives no way round the functions", async () => {
    await newCode();
    await expect(as(parent, "select code_hash from family_links")).rejects.toThrow(/permission denied/);
    await expect(as(child, `insert into family_links (parent_id, child_id, expires_at) values ('${parent}', '${child}', now())`)).rejects.toThrow(/permission denied/);
    await expect(as(child, `update family_links set child_id = '${child}'`)).rejects.toThrow(/permission denied/);
    await expect(as(child, "select * from join_attempts")).rejects.toThrow(/permission denied/);
    await expect(as(child, "delete from join_attempts")).rejects.toThrow(/permission denied/);
    await expect(as(child, "select hash_family_code('x')")).rejects.toThrow(/permission denied/);
    for (const sql of ["select * from results", "select create_family_code()", "select join_family('x')", "select stop_sharing()"]) {
      await expect(as(null, sql)).rejects.toThrow(/permission denied/);
    }
  });
});

const newInvite = async (user = child) => (await as<{ token: string }>(user, "select * from create_family_invite()"))[0].token;
const accept = async (user: string, token: string) => (await as<{ r: string }>(user, "select accept_family_invite($1) as r", [token]))[0].r;

describe("family invite links", () => {
  it("shares nothing until the parent agrees, then only with the sender", async () => {
    const token = await newInvite();
    await expect(save(parent)).rejects.toThrow(/row-level security/);
    expect(await accept(parent, token)).toBe("ok");
    await save(parent);
    expect(await results(child)).toHaveLength(1);
    expect(await results(stranger)).toHaveLength(0);
  });

  it("works for one person, within 7 days, and never for the sender", async () => {
    const token = await newInvite();
    expect(await accept(child, token)).toBe("own");
    expect(await accept(parent, "0".repeat(32))).toBe("invalid");
    expect(await accept(parent, token)).toBe("ok");
    expect(await accept(stranger, token)).toBe("invalid");

    const late = await newInvite();
    await db.exec("update family_invites set expires_at = now() - interval '1 second'");
    expect(await accept(stranger, late)).toBe("invalid");
  });

  it("lets the parent stop, and agree again later", async () => {
    const token = await newInvite();
    await accept(parent, token);
    await save(parent);
    await as(parent, "select stop_sharing()");
    expect(await results(child)).toHaveLength(0);
    await expect(save(parent)).rejects.toThrow(/row-level security/);
    expect(await accept(parent, token)).toBe("ok");
    await save(parent);
    expect(await results(child)).toHaveLength(1);
  });

  it("shows the sender one parent at a time", async () => {
    await accept(parent, await newInvite());
    await save(parent);
    const second = await newInvite();
    expect(await results(child)).toHaveLength(1);
    await accept(stranger, second);
    expect(await results(child)).toHaveLength(0);
  });

  it("keeps only the newest five links", async () => {
    // The test database counts whole milliseconds, so links made at once would tie.
    const later = async () => { await new Promise((resolve) => setTimeout(resolve, 3)); return newInvite(); };
    const first = await later();
    const second = await later();
    for (let i = 0; i < 4; i++) await later();
    expect(await accept(parent, first)).toBe("invalid");
    expect(await accept(parent, second)).toBe("ok");
  });

  it("gives no way round the functions", async () => {
    await newInvite();
    await expect(as(child, "select * from family_invites")).rejects.toThrow(/permission denied/);
    await expect(as(parent, "delete from family_invites")).rejects.toThrow(/permission denied/);
    for (const sql of ["select create_family_invite()", "select accept_family_invite('x')"]) {
      await expect(as(null, sql)).rejects.toThrow(/permission denied/);
    }
  });
});
