export const SCHEMA = `
CREATE TABLE IF NOT EXISTS agents (
  id    INTEGER PRIMARY KEY,
  name  TEXT NOT NULL,
  model TEXT NOT NULL,
  role  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ailments (
  id          INTEGER PRIMARY KEY,
  agent_id    INTEGER NOT NULL REFERENCES agents(id),
  title       TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 100),
  description TEXT NOT NULL DEFAULT '' CHECK (length(description) <= 1000),
  severity    TEXT NOT NULL CHECK (severity IN ('mild', 'moderate', 'severe')),
  status      TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  reported_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS ailments_agent_id ON ailments(agent_id);
`

export const MVP_SCHEMA = `
CREATE TABLE IF NOT EXISTS therapies (
  id               INTEGER PRIMARY KEY,
  name             TEXT NOT NULL,
  description      TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0)
);

CREATE TABLE IF NOT EXISTS therapy_treats (
  therapy_id INTEGER NOT NULL REFERENCES therapies(id),
  phrase     TEXT NOT NULL CHECK (phrase = lower(phrase) AND length(phrase) > 0),
  PRIMARY KEY (therapy_id, phrase)
);

CREATE TABLE IF NOT EXISTS appointments (
  id         INTEGER PRIMARY KEY,
  agent_id   INTEGER NOT NULL REFERENCES agents(id),
  therapy_id INTEGER NOT NULL REFERENCES therapies(id),
  starts_at  TEXT NOT NULL,
  status     TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'cancelled')),
  booked_at  TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS appointments_agent_id ON appointments(agent_id);
CREATE INDEX IF NOT EXISTS appointments_starts_at ON appointments(starts_at);
`
