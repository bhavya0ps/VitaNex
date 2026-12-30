CREATE TABLE IF NOT EXISTS relay_users(id text PRIMARY KEY, hash text UNIQUE NOT NULL, role text NOT NULL, data jsonb NOT NULL);
CREATE INDEX IF NOT EXISTS directory ON relay_users(role,id);
CREATE TABLE IF NOT EXISTS relay_jobs(id serial PRIMARY KEY, sender text REFERENCES relay_users, recipient text REFERENCES relay_users, active boolean NOT NULL, data jsonb NOT NULL);
CREATE INDEX IF NOT EXISTS outgoing ON relay_jobs(sender,active,id DESC);
CREATE INDEX IF NOT EXISTS incoming ON relay_jobs(recipient,active,id DESC);
CREATE UNIQUE INDEX IF NOT EXISTS one_request ON relay_jobs(sender,recipient) WHERE active;
CREATE TABLE IF NOT EXISTS relay_audit(id bigserial PRIMARY KEY,actor text NOT NULL,event text NOT NULL, ticket integer,at_time timestamptz DEFAULT now());
CREATE INDEX IF NOT EXISTS activity ON relay_audit(actor,id DESC);
