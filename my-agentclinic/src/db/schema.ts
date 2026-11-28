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
