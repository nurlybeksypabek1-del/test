-- Example expert profiles so the Experts page is not empty on day one.
-- They are marked as examples on the site. Replace them with real, verified experts
-- in the Admin panel (or delete them) before you announce the platform.
-- Contact fields are left empty on purpose: fill them in only with the expert's consent.

insert into public.experts (slug, display_name, headline, country, languages, focus, bio, is_published, is_example, sort_order)
values
  ('portfolio-reviewer', 'Portfolio reviewer', 'Engineering portfolio and Think Award', 'Europe', array['English', 'German'],
   array['Engineering portfolio', 'Think', 'Design'],
   'Reviews how a team shows iterations, testing data and decisions on 15 pages.', true, true, 10),
  ('outreach-mentor', 'Outreach mentor', 'Connect, Reach and Sustain', 'Americas', array['English', 'Spanish'],
   array['Connect', 'Reach', 'Sustain'],
   'Helps teams turn a list of outreach events into evidence of impact that judges can follow.', true, true, 20),
  ('control-software', 'Control & software coach', 'Control and Innovate', 'Asia', array['English', 'Mandarin'],
   array['Control', 'Innovate', 'Autonomous'],
   'Coaches teams on explaining sensors, localisation and code decisions in plain words.', true, true, 30),
  ('interview-coach', 'Interview coach', 'Judging interview flow and Inspire', 'Central Asia', array['English', 'Russian', 'Kazakh'],
   array['Interview flow', 'Inspire', 'Teamwork'],
   'Runs mock panels: who speaks when, handing over answers, and using the full time well.', true, true, 40)
on conflict (slug) do nothing;
