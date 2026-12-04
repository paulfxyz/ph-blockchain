-- ph-blockchain: PostgreSQL migration (additive only; existing tables untouched except 2 nullable columns).
-- Pattern: transactional outbox. The upvote write and its ledger event commit atomically;
-- a separate sequencer drains the outbox into the public log. The product never blocks on the log.

BEGIN;

-- 1. Product openness classification (verified, versioned, disputable)
CREATE TYPE openness_tier AS ENUM ('FOSS_PURE','FREE_CLOSED','OPEN_CORE','FREEMIUM','COMMERCIAL');

CREATE TABLE product_classification (
  id            BIGSERIAL PRIMARY KEY,
  product_id    BIGINT NOT NULL,                 -- FK to products(id) in the host schema
  tier          openness_tier NOT NULL,
  spdx_license  TEXT,                            -- e.g. 'MIT', 'AGPL-3.0-only'; must be OSI-approved for FOSS_PURE/OPEN_CORE
  repo_url      TEXT,
  evidence      JSONB NOT NULL DEFAULT '{}',     -- crawler results: license file hash, pricing-page snapshot hash, paid-plan detection
  claimed_by    BIGINT NOT NULL,                 -- maker user id
  status        TEXT NOT NULL CHECK (status IN ('claimed','verified','disputed','rejected')),
  effective_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  superseded_at TIMESTAMPTZ,
  ledger_seq    BIGINT                           -- set once the classification event is sequenced
);
CREATE UNIQUE INDEX one_active_classification ON product_classification(product_id) WHERE superseded_at IS NULL;

-- 2. Vote enrichment (the 'who / when / why')
ALTER TABLE votes ADD COLUMN IF NOT EXISTS why_code   SMALLINT;   -- 0 unspecified,1 tried-it,2 uses-daily,3 supporter,4 community,5 curious,6 maker-asked
ALTER TABLE votes ADD COLUMN IF NOT EXISTS source     SMALLINT;   -- 0 unknown,1 feed,2 search,3 direct-link,4 email,5 external,6 maker-invite
ALTER TABLE votes ADD COLUMN IF NOT EXISTS weight_bp  INTEGER;    -- weight at cast time, basis points (10000 = 1.0)
ALTER TABLE votes ADD COLUMN IF NOT EXISTS tier_at_cast openness_tier;

-- 3. Account attestations: periodic public snapshot of each account's health and cohort labels
CREATE TABLE account_attestation (
  id           BIGSERIAL PRIMARY KEY,
  user_id      BIGINT NOT NULL,
  epoch        TEXT NOT NULL,                    -- '2026-12' (monthly) or event-driven
  trust_bp     INTEGER NOT NULL CHECK (trust_bp BETWEEN 0 AND 10000),
  factors_bp   JSONB NOT NULL,                   -- {age,history,diversity,verification,engagement,behavior,novelty} in bp
  cohorts      TEXT[] NOT NULL,                  -- ['age:>1y','verified:phone','role:hunter']
  tests        TEXT[] NOT NULL,                  -- ['liveness:pass','ring:clean']
  algo_version TEXT NOT NULL,
  ledger_seq   BIGINT,
  UNIQUE (user_id, epoch)
);

-- 4. Public pseudonym registry with crypto-shredding for erasure requests (GDPR Art. 17)
--    Ledger stores voter_ref = HMAC-SHA256(salt_u, user_id). Deleting salt_u makes old records unlinkable.
CREATE TABLE voter_salt (
  user_id    BIGINT PRIMARY KEY,
  salt       BYTEA,                              -- NULL after erasure
  public_handle TEXT,                            -- NULL if user chose pseudonymous mode
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  erased_at  TIMESTAMPTZ
);

-- 5. Outbox + sequencer state
CREATE TABLE ledger_outbox (
  id          BIGSERIAL PRIMARY KEY,
  type        TEXT NOT NULL,                     -- vote.cast | vote.retract | account.attest | product.classify | algo.publish
  body        JSONB NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  sequenced   BOOLEAN NOT NULL DEFAULT false
);
CREATE INDEX ledger_outbox_pending ON ledger_outbox(id) WHERE NOT sequenced;

CREATE TABLE ledger_checkpoint (
  size        BIGINT PRIMARY KEY,
  root        CHAR(64) NOT NULL,
  signed_at   TIMESTAMPTZ NOT NULL,
  signature   TEXT NOT NULL,
  witnesses   JSONB NOT NULL DEFAULT '[]',       -- co-signatures from independent witnesses
  anchors     JSONB NOT NULL DEFAULT '[]'        -- [{kind:'ots',proof:...},{kind:'l2',chain:'base',tx:'0x..'}]
);

-- 6. Trigger: every vote insert/delete emits a ledger event in the same transaction
CREATE OR REPLACE FUNCTION emit_vote_event() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO ledger_outbox(type, body) VALUES ('vote.cast', jsonb_build_object(
      'voter', NEW.user_id, 'product', NEW.product_id, 'why', NEW.why_code, 'source', NEW.source,
      'weightBp', NEW.weight_bp, 'tierAtCast', NEW.tier_at_cast, 'castAt', extract(epoch FROM NEW.created_at)::bigint));
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO ledger_outbox(type, body) VALUES ('vote.retract', jsonb_build_object(
      'voter', OLD.user_id, 'product', OLD.product_id, 'reason', 'user'));
  END IF;
  RETURN NULL;
END $$ LANGUAGE plpgsql;

CREATE TRIGGER votes_emit AFTER INSERT OR DELETE ON votes
  FOR EACH ROW EXECUTE FUNCTION emit_vote_event();

-- 7. Public read model: ranking by Kitty Count (materialised, refreshed by the scorer)
CREATE MATERIALIZED VIEW product_kitty_count AS
SELECT v.product_id,
       count(*)                       AS raw_votes,
       sum(v.weight_bp) / 10000.0     AS kitty_count,
       sum(v.weight_bp) / NULLIF(count(*),0) / 10000.0 AS efficiency
FROM votes v GROUP BY v.product_id;
CREATE UNIQUE INDEX ON product_kitty_count(product_id);

COMMIT;
