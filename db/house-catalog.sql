-- Generated from src/config/house-catalog.json by npm run catalog:sql.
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

insert into recruitment_houses (id, name, identity, summary, sort_order) values ('ravenclaw', 'Ravenclaw', 'Discover', 'Curiosity drives students to find patterns, investigate flaws and solve puzzles.', 0)
on conflict (id) do update set name = excluded.name, identity = excluded.identity, summary = excluded.summary, sort_order = excluded.sort_order;
insert into recruitment_domains (id, house_id, label, blurb, sort_order) values ('ai', 'ravenclaw', 'AI / ML', 'Explore intelligent systems and learning from data.', 0)
on conflict (id) do update set house_id = excluded.house_id, label = excluded.label, blurb = excluded.blurb, sort_order = excluded.sort_order;
insert into recruitment_domains (id, house_id, label, blurb, sort_order) values ('data', 'ravenclaw', 'Data Science & Analytics', 'Find patterns and meaning in data.', 1)
on conflict (id) do update set house_id = excluded.house_id, label = excluded.label, blurb = excluded.blurb, sort_order = excluded.sort_order;
insert into recruitment_domains (id, house_id, label, blurb, sort_order) values ('cyber', 'ravenclaw', 'Cyber Security', 'Explore the discipline of cyber security.', 2)
on conflict (id) do update set house_id = excluded.house_id, label = excluded.label, blurb = excluded.blurb, sort_order = excluded.sort_order;
insert into recruitment_domains (id, house_id, label, blurb, sort_order) values ('competitive', 'ravenclaw', 'Competitive Programming', 'Solve programming challenges under time constraints.', 3)
on conflict (id) do update set house_id = excluded.house_id, label = excluded.label, blurb = excluded.blurb, sort_order = excluded.sort_order;
insert into recruitment_houses (id, name, identity, summary, sort_order) values ('hufflepuff', 'Hufflepuff', 'Build', 'Patient teamwork turns a sensor on a desk into an app someone can use. Build brings hardware and software teams together.', 1)
on conflict (id) do update set name = excluded.name, identity = excluded.identity, summary = excluded.summary, sort_order = excluded.sort_order;
insert into recruitment_domains (id, house_id, label, blurb, sort_order) values ('web', 'hufflepuff', 'Web Development', 'Build websites and web applications.', 0)
on conflict (id) do update set house_id = excluded.house_id, label = excluded.label, blurb = excluded.blurb, sort_order = excluded.sort_order;
insert into recruitment_domains (id, house_id, label, blurb, sort_order) values ('app', 'hufflepuff', 'App Development', 'Create applications for mobile devices.', 1)
on conflict (id) do update set house_id = excluded.house_id, label = excluded.label, blurb = excluded.blurb, sort_order = excluded.sort_order;
insert into recruitment_domains (id, house_id, label, blurb, sort_order) values ('java', 'hufflepuff', 'Java', 'Build applications with the Java language.', 2)
on conflict (id) do update set house_id = excluded.house_id, label = excluded.label, blurb = excluded.blurb, sort_order = excluded.sort_order;
insert into recruitment_domains (id, house_id, label, blurb, sort_order) values ('cloud', 'hufflepuff', 'Cloud Computing', 'Build and operate cloud-based services.', 3)
on conflict (id) do update set house_id = excluded.house_id, label = excluded.label, blurb = excluded.blurb, sort_order = excluded.sort_order;
insert into recruitment_domains (id, house_id, label, blurb, sort_order) values ('iot', 'hufflepuff', 'IoT & Embedded Systems', 'Connect sensors and devices with software.', 4)
on conflict (id) do update set house_id = excluded.house_id, label = excluded.label, blurb = excluded.blurb, sort_order = excluded.sort_order;
insert into recruitment_houses (id, name, identity, summary, sort_order) values ('gryffindor', 'Gryffindor', 'Create', 'Creative courage means pitching an unusual design or choosing the shot that tells the story.', 2)
on conflict (id) do update set name = excluded.name, identity = excluded.identity, summary = excluded.summary, sort_order = excluded.sort_order;
insert into recruitment_domains (id, house_id, label, blurb, sort_order) values ('uiux', 'gryffindor', 'UI/UX & Graphic Design', 'Shape useful interfaces and visual identities.', 0)
on conflict (id) do update set house_id = excluded.house_id, label = excluded.label, blurb = excluded.blurb, sort_order = excluded.sort_order;
insert into recruitment_domains (id, house_id, label, blurb, sort_order) values ('video', 'gryffindor', 'Video Editing', 'Bring footage together to tell a story.', 1)
on conflict (id) do update set house_id = excluded.house_id, label = excluded.label, blurb = excluded.blurb, sort_order = excluded.sort_order;
insert into recruitment_domains (id, house_id, label, blurb, sort_order) values ('photo', 'gryffindor', 'Photography', 'Capture stories through light and composition.', 2)
on conflict (id) do update set house_id = excluded.house_id, label = excluded.label, blurb = excluded.blurb, sort_order = excluded.sort_order;
insert into recruitment_houses (id, name, identity, summary, sort_order) values ('slytherin', 'Slytherin', 'Lead', 'Ambition and resourcefulness help students pitch ideas, win partners and draw a crowd. Leading starts with taking initiative, including for first-years.', 3)
on conflict (id) do update set name = excluded.name, identity = excluded.identity, summary = excluded.summary, sort_order = excluded.sort_order;
insert into recruitment_domains (id, house_id, label, blurb, sort_order) values ('venture', 'slytherin', 'Entrepreneurship', 'Pitch ideas and explore opportunities.', 0)
on conflict (id) do update set house_id = excluded.house_id, label = excluded.label, blurb = excluded.blurb, sort_order = excluded.sort_order;
insert into recruitment_domains (id, house_id, label, blurb, sort_order) values ('social', 'slytherin', 'Social Media & PR', 'Share the society''s story and connect with its audience.', 1)
on conflict (id) do update set house_id = excluded.house_id, label = excluded.label, blurb = excluded.blurb, sort_order = excluded.sort_order;
insert into recruitment_domains (id, house_id, label, blurb, sort_order) values ('marketing', 'slytherin', 'Marketing & Event Management', 'Plan campaigns and bring campus events to life.', 2)
on conflict (id) do update set house_id = excluded.house_id, label = excluded.label, blurb = excluded.blurb, sort_order = excluded.sort_order;
commit;
