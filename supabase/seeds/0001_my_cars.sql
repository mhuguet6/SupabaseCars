-- Personal car collection seed.
--
-- IMPORTANT: only run this once. There is no unique constraint on car name,
-- so running it twice produces duplicates. To re-seed: first run
--   delete from public.cars where user_id = (
--     select id from auth.users where email = 'mhuguet@robotix.es'
--   );
-- then run this file.
--
-- The insert uses a subquery to resolve user_id from your email, so you
-- don't have to copy any UUIDs around.

with me as (
  select id from auth.users where email = 'mhuguet@robotix.es'
)
insert into public.cars
  (user_id, name, manufacturer, model, year, color, category, drivetrain,
   power_hp, weight_kg, notes)
select me.id, v.* from me, (values
  ('Red Comet',       'Porsche',       '911 GT3 RS',              2023, 'Red',    'Track',                 'RWD',  518, 1450, 'High grip track car, excellent for lap time comparisons.'),
  ('Silver Arrow',    'Mercedes-AMG',  'GT Black Series',         2021, 'Silver', 'Track',                 'RWD',  720, 1540, 'Powerful front-engine track car.'),
  ('Blue Thunder',    'BMW',           'M4 Competition',          2022, 'Blue',   'Sports Coupe',          'RWD',  503, 1725, 'Good all-around performance car.'),
  ('Midnight Bull',   'Lamborghini',   'Huracán STO',             2021, 'Black',  'Supercar',              'RWD',  631, 1430, 'Aggressive aero and track-focused setup.'),
  ('Yellow Falcon',   'Ferrari',       '488 Pista',               2019, 'Yellow', 'Supercar',              'RWD',  711, 1385, 'Very fast acceleration and strong braking.'),
  ('White Ghost',     'McLaren',       '720S',                    2020, 'White',  'Supercar',              'RWD',  710, 1419, 'Lightweight and very aerodynamic.'),
  ('Green Viper',     'Dodge',         'Viper ACR',               2017, 'Green',  'Track',                 'RWD',  645, 1536, 'Raw track car with huge aero.'),
  ('Orange Flame',    'Chevrolet',     'Corvette Z06',            2023, 'Orange', 'Sports Car',            'RWD',  670, 1561, 'Mid-engine American performance car.'),
  ('Black Panther',   'Audi',          'R8 V10 Performance',      2022, 'Black',  'Supercar',              'AWD',  602, 1595, 'Strong AWD launch and stable handling.'),
  ('Purple Storm',    'Nissan',        'GT-R Nismo',              2020, 'Purple', 'Sports Car',            'AWD',  600, 1725, 'Heavy but very fast AWD car.'),
  ('Crimson Rocket',  'Toyota',        'GR Supra',                2022, 'Red',    'Sports Coupe',          'RWD',  382, 1542, 'Good beginner car for tuning and lap practice.'),
  ('Ice Blade',       'Honda',         'Civic Type R',            2023, 'White',  'Hot Hatch',             'FWD',  315, 1430, 'Great for learning FWD handling.'),
  ('Neon Fox',        'Hyundai',       'Elantra N',               2023, 'Blue',   'Sport Sedan',           'FWD',  276, 1495, 'Affordable performance sedan.'),
  ('Grey Shark',      'Ford',          'Mustang Dark Horse',      2024, 'Grey',   'Muscle Car',            'RWD',  500, 1780, 'Good for power and traction comparisons.'),
  ('Golden Lion',     'Peugeot',       '508 PSE',                 2022, 'Gold',   'Sport Sedan',           'AWD',  355, 1850, 'Hybrid AWD sports sedan.'),
  ('Blue Samurai',    'Subaru',        'WRX STI',                 2021, 'Blue',   'Rally Sedan',           'AWD',  310, 1545, 'Good for rally-style sessions.'),
  ('Red Dragon',      'Mazda',         'MX-5 Miata',              2021, 'Red',    'Lightweight Roadster',  'RWD',  181, 1058, 'Low power but excellent handling.'),
  ('Silver Bullet',   'Lotus',         'Emira',                   2023, 'Silver', 'Sports Car',            'RWD',  400, 1405, 'Lightweight car for corner speed analysis.'),
  ('Carbon Wolf',     'Aston Martin',  'Vantage F1 Edition',      2022, 'Green',  'Sports Car',            'RWD',  528, 1570, 'Good grand touring race-style car.'),
  ('Storm Chaser',    'Alpine',        'A110 R',                  2023, 'Blue',   'Lightweight Sports Car','RWD',  300, 1082, 'Very light and agile.'),
  ('Night Fury',      'Bugatti',       'Chiron',                  2020, 'Black',  'Hypercar',              'AWD', 1479, 1995, 'Extreme top speed but very heavy.'),
  ('Aqua Spear',      'Koenigsegg',    'Jesko',                   2022, 'Blue',   'Hypercar',              'RWD', 1280, 1420, 'Extreme performance car for telemetry testing.'),
  ('Solaris',         'Pagani',        'Huayra BC',               2019, 'Gold',   'Hypercar',              'RWD',  745, 1218, 'Lightweight hypercar with advanced aero.'),
  ('Shadow Edge',     'Rimac',         'Nevera',                  2023, 'Grey',   'Electric Hypercar',     'AWD', 1914, 2150, 'Electric car, great for acceleration data.'),
  ('Electric Storm',  'Tesla',         'Model S Plaid',           2022, 'White',  'Electric Sedan',        'AWD', 1020, 2162, 'Very fast straight-line acceleration.'),
  ('Cyber Wolf',      'Porsche',       'Taycan Turbo S',          2023, 'Grey',   'Electric Sedan',        'AWD',  750, 2295, 'Heavy EV with strong launch performance.'),
  ('Orange Bolt',     'KTM',           'X-Bow GT-XR',             2023, 'Orange', 'Track Toy',             'RWD',  493, 1250, 'Extreme lightweight track-focused car.'),
  ('Track Bee',       'Ariel',         'Atom 4',                  2021, 'Yellow', 'Track Toy',             'RWD',  320,  595, 'Very light, perfect for acceleration and handling tests.'),
  ('Black Kart',      'Caterham',      'Seven 620R',              2021, 'Black',  'Track Toy',             'RWD',  310,  610, 'Simple lightweight car with raw telemetry feel.'),
  ('Final Boss',      'Ferrari',       'SF90 Stradale',           2022, 'Red',    'Hybrid Supercar',       'AWD',  986, 1600, 'Hybrid AWD supercar for advanced performance analysis.')
) as v(name, manufacturer, model, year, color, category, drivetrain, power_hp, weight_kg, notes);
