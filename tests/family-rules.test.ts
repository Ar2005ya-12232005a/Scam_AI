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
    await save(parent);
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

interface Report { status: string; at?: string; total?: number; results?: { scenarioId: string; missed: string[]; finishedAt: string }[] }
const newKey = async (user = child) => (await as<{ k: string }>(user, "select create_report_key() as k"))[0].k;
const report = async (user: string | null, key: string | null = null) => (await as<{ r: Report }>(user, "select family_report($1) as r", [key]))[0].r;

describe("private report links", () => {
  it("opens the report anywhere, even signed out, and keeps working after the invite runs out", async () => {
    await accept(parent, await newInvite());
    await save(parent);
    const key = await newKey();
    await db.exec("update family_invites set expires_at = now() - interval '1 day'");
    for (const found of [await report(null, key), await report(stranger, key), await report(child)]) {
      expect(found).toMatchObject({ status: "joined", total: 1, results: [{ scenarioId: "arrest-a", missed: ["fear"] }] });
    }
  });

  it("tells a stranger, the parent or a guessed key nothing", async () => {
    await accept(parent, await newInvite());
    await save(parent);
    expect(await report(null)).toEqual({ status: "none" });
    expect(await report(stranger)).toEqual({ status: "none" });
    expect(await report(parent)).toEqual({ status: "none" });
    expect(await report(null, "0".repeat(32))).toEqual({ status: "invalid" });
    // The parent's link must never open the report.
    expect(await report(null, await newInvite())).toEqual({ status: "invalid" });
    expect(await accept(stranger, await newKey())).toBe("invalid");
  });

  it("shows nothing through any link once the parent stops", async () => {
    await accept(parent, await newInvite());
    await save(parent);
    const key = await newKey();
    await as(parent, "select stop_sharing()");
    expect(await report(null, key)).toEqual({ status: "stopped" });
    expect(await report(child)).toEqual({ status: "stopped" });
  });

  it("says where the invite stands", async () => {
    const key = await newKey();
    expect(await report(null, key)).toEqual({ status: "none" });
    const token = await newInvite();
    expect((await report(null, key)).status).toBe("waiting");
    await db.exec("update family_invites set expires_at = now() - interval '1 second'");
    expect(await report(null, key)).toEqual({ status: "expired" });
    await db.exec("update family_invites set expires_at = now() + interval '1 day'");
    await accept(parent, token);
    expect(await report(null, key)).toMatchObject({ status: "joined", total: 0, results: [] });
  });

  it("follows the child's own parent, never two mixed", async () => {
    const key = await newKey();
    await accept(parent, await newInvite());
    await save(parent);
    await accept(stranger, await newInvite());
    expect(await report(null, key)).toMatchObject({ status: "joined", total: 0 });
  });

  it("keeps the newest 50 rounds in order, and counts them all", async () => {
    await accept(parent, await newInvite());
    await db.exec(`insert into results (parent_id, scenario_id, lang, truth, trust, ended_by, seen, missed, finished_at)
      select '${parent}', 'round-' || n, 'hi', 'scam', 'calibrated', 'stop', '{}', '{}', now() + n * interval '1 minute' from generate_series(1, 60) n`);
    const found = await report(child);
    expect(found.total).toBe(60);
    expect(found.results).toHaveLength(50);
    expect([found.results![0].scenarioId, found.results![49].scenarioId]).toEqual(["round-11", "round-60"]);
  });

  it("keeps only the newest five, and gives no way round the functions", async () => {
    const pause = () => new Promise((resolve) => setTimeout(resolve, 3));
    const first = await newKey();
    for (let i = 0; i < 5; i++) { await pause(); await newKey(); }
    expect((await report(null, first)).status).toBe("invalid");
    await expect(as(child, "select * from family_report_keys")).rejects.toThrow(/permission denied/);
    await expect(as(null, "select create_report_key()")).rejects.toThrow(/permission denied/);
  });
});

describe("a link opened by mistake", () => {
  it("can still be used by the real parent, until a practice is saved", async () => {
    const token = await newInvite();
    expect(await accept(stranger, token)).toBe("ok");
    expect(await accept(parent, token)).toBe("ok");
    await save(parent);
    expect(await report(child)).toMatchObject({ status: "joined", total: 1 });
    await expect(save(stranger)).rejects.toThrow(/row-level security/);
    expect(await accept(stranger, token)).toBe("invalid");
  });
  it("is closed to others after the parent stops sharing", async () => {
    const token = await newInvite();
    await accept(parent, token);
    await as(parent, "select stop_sharing()");
    expect(await accept(stranger, token)).toBe("invalid");
    expect(await accept(parent, token)).toBe("ok");
  });
});
