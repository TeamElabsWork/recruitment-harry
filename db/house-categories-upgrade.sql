-- Apply to an existing database created with the earlier house categories.
-- Existing application values are retained for review.
begin;
alter table applications drop constraint if exists applications_house_check;
alter table applications add constraint applications_house_check
  check (house in ('ravenclaw', 'hufflepuff', 'gryffindor', 'slytherin',
                   'software', 'hardware', 'creativity', 'outreach'));
commit;
