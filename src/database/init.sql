CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL
);

CREATE TABLE villages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  x INTEGER NOT NULL,
  y INTEGER NOT NULL,
  last_update_timestamp INTEGER NOT NULL
);

CREATE TABLE resources (
  village_id INTEGER PRIMARY KEY REFERENCES villages(id),
  wood INTEGER NOT NULL,
  clay INTEGER NOT NULL,
  iron INTEGER NOT NULL
);

CREATE TABLE buildings (
  village_id INTEGER NOT NULL REFERENCES villages(id),
  building_type TEXT NOT NULL,
  level INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (village_id, building_type)
);
