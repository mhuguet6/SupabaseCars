-- Reference data for tracks + tire compounds.
-- Safe to re-run: uses ON CONFLICT (name) DO NOTHING so duplicates skip.

insert into public.tire_compounds (name, color) values
  ('Soft',         '#EF4444'),
  ('Medium',       '#FACC15'),
  ('Hard',         '#FFFFFF'),
  ('Intermediate', '#22C55E'),
  ('Wet',          '#3B82F6')
on conflict (name) do nothing;

insert into public.tracks (name, country, length_m, sector_count) values
  ('Bahrain International Circuit',  'Bahrain',       5412, 3),
  ('Jeddah Corniche Circuit',        'Saudi Arabia',  6174, 3),
  ('Albert Park',                    'Australia',     5278, 3),
  ('Suzuka Circuit',                 'Japan',         5807, 3),
  ('Shanghai International Circuit', 'China',         5451, 3),
  ('Miami International Autodrome',  'USA',           5412, 3),
  ('Imola',                          'Italy',         4909, 3),
  ('Monaco',                         'Monaco',        3337, 3),
  ('Circuit de Barcelona-Catalunya', 'Spain',         4657, 3),
  ('Circuit Gilles Villeneuve',      'Canada',        4361, 3),
  ('Red Bull Ring',                  'Austria',       4318, 3),
  ('Silverstone',                    'United Kingdom', 5891, 3),
  ('Hungaroring',                    'Hungary',       4381, 3),
  ('Spa-Francorchamps',              'Belgium',       7004, 3),
  ('Zandvoort',                      'Netherlands',   4259, 3),
  ('Monza',                          'Italy',         5793, 3),
  ('Baku City Circuit',              'Azerbaijan',    6003, 3),
  ('Marina Bay',                     'Singapore',     4940, 3),
  ('Circuit of the Americas',        'USA',           5513, 3),
  ('Autódromo Hermanos Rodríguez',   'Mexico',        4304, 3),
  ('Interlagos',                     'Brazil',        4309, 3),
  ('Las Vegas Strip Circuit',        'USA',           6201, 3),
  ('Lusail International Circuit',   'Qatar',         5419, 3),
  ('Yas Marina Circuit',             'UAE',           5281, 3),
  -- iconic non-F1
  ('Nürburgring Nordschleife',       'Germany',      20832, 3),
  ('Mount Panorama (Bathurst)',      'Australia',     6213, 3),
  ('Laguna Seca',                    'USA',           3602, 3),
  ('Circuit de la Sarthe (Le Mans)', 'France',       13626, 3),
  ('Daytona International Speedway', 'USA',           5729, 3)
on conflict (name) do nothing;
