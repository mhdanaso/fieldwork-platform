const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { PGlite } = require("@electric-sql/pglite");

// Execute both real migrations against a disposable PostgreSQL engine.
// These fixtures never connect to Supabase or use production credentials.
const db = new PGlite();
const owner = "00000000-0000-4000-8000-000000000001";
const professional = "00000000-0000-4000-8000-000000000002";
const outsider = "00000000-0000-4000-8000-000000000003";
const brief = "00000000-0000-4000-8000-000000000010";
const otherBrief = "00000000-0000-4000-8000-000000000011";
async function actor(id, role = "authenticated") {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id || ""]);
  await db.exec(`set role ${role}`);
}
before(async () => {
  await db.exec(`create role anon; create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    insert into auth.users values ('${owner}'), ('${professional}'), ('${outsider}');`);
  await db.exec(readFileSync("supabase/migrations/001_community.sql", "utf8"));
  await db.exec(readFileSync("supabase/migrations/002_brief_messages.sql", "utf8"));
  await db.query("insert into public.briefs(id,owner_id,title,description,category,amount) values ($1,$2,$3,$4,'Development',100),($5,$6,$3,$4,'Development',100)", [brief, owner, "A project for message tests", "A sufficiently detailed description for this isolated project.", otherBrief, outsider]);
  await db.query("insert into public.work_requests(brief_id,member_id,introduction,proposed_wallet) values ($1,$2,$3,$4),($5,$2,$3,$4)", [brief, professional, "An application with enough context for this isolated test.", "0x2000000000000000000000000000000000000002", otherBrief]);
});
after(async () => { await db.close(); });

test("the client and applicant can exchange and read confirmed messages", async () => {
  await actor(owner);
  const sent = await db.query("insert into public.brief_messages(brief_id,member_id,sender_id,body) values ($1,$2,$3,$4) returning *", [brief, professional, owner, "Can we confirm the deliverables?"]);
  assert.equal(sent.rows.length, 1);
  assert.ok(sent.rows[0].created_at);
  await actor(professional);
  assert.equal((await db.query("select body from public.brief_messages where brief_id=$1", [brief])).rows[0].body, "Can we confirm the deliverables?");
  await db.query("insert into public.brief_messages(brief_id,member_id,sender_id,body) values ($1,$2,$3,$4)", [brief, professional, professional, "Yes, three responsive pages."]);
  await actor(owner);
  assert.equal((await db.query("select * from public.brief_messages where brief_id=$1", [brief])).rows.length, 2);
});

test("a third account cannot read or send into another application's conversation", async () => {
  await actor(outsider);
  assert.equal((await db.query("select * from public.brief_messages where brief_id=$1", [brief])).rows.length, 0);
  await assert.rejects(db.query("insert into public.brief_messages(brief_id,member_id,sender_id,body) values ($1,$2,$3,'Intruding')", [brief, professional, outsider]), /row-level security/);
});

test("an applicant's conversations with separate clients stay isolated", async () => {
  await actor(outsider);
  await db.query("insert into public.brief_messages(brief_id,member_id,sender_id,body) values ($1,$2,$3,'Separate client conversation')", [otherBrief, professional, outsider]);
  await actor(owner);
  assert.equal((await db.query("select * from public.brief_messages where brief_id=$1", [otherBrief])).rows.length, 0);
  await actor(professional);
  assert.equal((await db.query("select * from public.brief_messages where brief_id=$1", [otherBrief])).rows.length, 1);
});

test("participants cannot forge senders, timestamps, IDs, or a nonexistent application", async () => {
  await actor(owner);
  await assert.rejects(db.query("insert into public.brief_messages(brief_id,member_id,sender_id,body) values ($1,$2,$2,'Forged')", [brief, professional]), /row-level security/);
  await assert.rejects(db.query("insert into public.brief_messages(brief_id,member_id,sender_id,body,created_at) values ($1,$2,$3,'Backdated',now())", [brief, professional, owner]), /permission denied/);
  await assert.rejects(db.query("insert into public.brief_messages(id,brief_id,member_id,sender_id,body) values (gen_random_uuid(),$1,$2,$3,'Forged ID')", [brief, professional, owner]), /permission denied/);
  await assert.rejects(db.query("insert into public.brief_messages(brief_id,member_id,sender_id,body) values ($1,$2,$3,'No application')", [brief, outsider, owner]), /row-level security|foreign key/);
});

test("message content must be nonempty and at most 2,000 characters", async () => {
  await actor(owner);
  for (const body of ["   ", "x".repeat(2001)]) await assert.rejects(db.query("insert into public.brief_messages(brief_id,member_id,sender_id,body) values ($1,$2,$3,$4)", [brief, professional, owner, body]), /check constraint/);
});

test("messages are immutable and anonymous access has no privileges", async () => {
  await actor(owner);
  await assert.rejects(db.exec("update public.brief_messages set body='Edited'"), /permission denied/);
  await assert.rejects(db.exec("delete from public.brief_messages"), /permission denied/);
  await actor(null, "anon");
  await assert.rejects(db.exec("select * from public.brief_messages"), /permission denied/);
  await assert.rejects(db.query("insert into public.brief_messages(brief_id,member_id,sender_id,body) values ($1,$2,$3,'Anonymous')", [brief, professional, owner]), /permission denied/);
});
