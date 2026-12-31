import { readFileSync, writeFileSync } from "node:fs";

const catalog = JSON.parse(readFileSync(new URL("../src/config/house-catalog.json", import.meta.url), "utf8"));
const target = new URL("../db/house-catalog.sql", import.meta.url);
const quote = (value) => "'" + String(value).replaceAll("'", "''") + "'";
const ids = new Set();
if (catalog.length !== 4 || catalog.reduce((n, h) => n + h.domains.length, 0) !== 15) {
  throw new Error("Expected four houses and fifteen domains.");
}

let sql = `-- Generated from src/config/house-catalog.json by npm run catalog:sql.
-- Run after db/schema.sql. Re-running updates the supplied catalog entries.
begin;
create table if not exists recruitment_houses (
  id text primary key,
  name text not null,
  identity text not null,
  summary text not null,
  sort_order integer not null
);
create table if not exists recruitment_domains (
  id text primary key,
  house_id text not null references recruitment_houses(id),
  label text not null,
  blurb text not null,
  sort_order integer not null
);
create index if not exists recruitment_domains_house_idx on recruitment_domains(house_id);
alter table recruitment_houses enable row level security;
alter table recruitment_domains enable row level security;

`;
for (const [i, house] of catalog.entries()) {
  if (ids.has(house.id)) throw new Error("Duplicate house ID: " + house.id);
  ids.add(house.id);
  sql += `insert into recruitment_houses (id, name, identity, summary, sort_order) values (${[quote(house.id), quote(house.name), quote(house.identity[0]), quote(house.summary), i].join(", ")})
on conflict (id) do update set name = excluded.name, identity = excluded.identity, summary = excluded.summary, sort_order = excluded.sort_order;
`;
  for (const [j, domain] of house.domains.entries()) {
    if (ids.has(domain.id)) throw new Error("Duplicate domain ID: " + domain.id);
    ids.add(domain.id);
    sql += `insert into recruitment_domains (id, house_id, label, blurb, sort_order) values (${[quote(domain.id), quote(house.id), quote(domain.label), quote(domain.blurb), j].join(", ")})
on conflict (id) do update set house_id = excluded.house_id, label = excluded.label, blurb = excluded.blurb, sort_order = excluded.sort_order;
`;
  }
}
sql += "commit;\n";
if (process.argv.includes("--check")) {
  if (readFileSync(target, "utf8").replaceAll("\r\n", "\n") !== sql) {
    throw new Error("House catalog SQL is out of date. Run npm run catalog:sql.");
  }
} else {
  writeFileSync(target, sql);
}
