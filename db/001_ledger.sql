-- ph-blockchain v1.1: PostgreSQL migration sketch (additive only; host tables are only extended, never rewritten).
-- Two planes (docs/PRIVACY.md):
--   PRIVATE plane  = rows below that carry user_id, keys and identity. Never leaves Product Hunt's database.
--   PUBLIC plane   = ledger_event rows: random vote refs, per-product nullifiers, banded inputs. No handle, no user_id.
-- Pattern: transactional outbox. The vote write and its ledger event commit atomically; a sequencer drains the outbox
-- in COMMIT ORDER (logical decoding or a snapshot-xmin guard, see docs/ARCHITECTURE.md) into the public tile log.

BEGIN;

CREATE TYPE openness_tier AS ENUM ('FOSS_PURE','FREE_CLOSED','OPEN_CORE','FREEMIUM','COMMERCIAL');

-- 1. Product openness classification: verified, versioned, disputable, re-checked (docs/CLASSIFICATION.md)
CREATE TABLE product_classification (
  id             BIGSERIAL PRIMARY KEY,
  product_id     BIGINT NOT NULL,                       -- FK to products(id) in the host schema
  tier           openness_tier NOT NULL,
  predicates     TEXT[] NOT NULL DEFAULT '{}',           -- {'P_OSIC','P_ZEF','P_NO_FUNNEL','P_FREE_ENTRY'}
  spdx_license   TEXT,                                   -- OSI-approved for FOSS_PURE / OPEN_CORE
  repo_url       TEXT,
  evidence_sha   CHAR(64),                               -- sha256 of the evidence bundle (license file, pricing snapshot, repo tree)
  claimed_by     BIGINT NOT NULL,
  status         TEXT NOT NULL CHECK (status IN ('claimed','verified','disputed','rejected','revoked')),
  covenant_until TIMESTAMPTZ,                            -- maker covenant + monitoring window (about 180 days), not a 7-day challenge
  bond_cents     INTEGER NOT NULL DEFAULT 0,             -- optional reputational bond
  effective_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  superseded_at  TIMESTAMPTZ,
  event_id       UUID                                    -- ledger event id once published
);
CREATE UNIQUE INDEX one_active_classification ON product_classification(product_id) WHERE superseded_at IS NULL;

-- 2. Vote enrichment. NOTE: no weight column. A weight depends on later votes, so it is DERIVED by the open scorer from inputs
--    and published as score.checkpoint events, never stored at cast time.
ALTER TABLE votes ADD COLUMN IF NOT EXISTS vote_ref   BYTEA CHECK (octet_length(vote_ref) = 16);  -- random 128-bit public handle
ALTER TABLE votes ADD COLUMN IF NOT EXISTS nullifier  BYTEA CHECK (octet_length(nullifier) = 32); -- HMAC(k_user, 'nf' || product)
ALTER TABLE votes ADD COLUMN IF NOT EXISTS cluster_id BIGINT;                                     -- PRIVATE; public form is an HMAC tag per product
ALTER TABLE votes ADD COLUMN IF NOT EXISTS why_code   SMALLINT;   -- OPTIONAL, voter-chosen enum: 0 unspecified,1 tried-it,2 uses-daily,3 supporter,4 community,5 curious,6 maker-asked
ALTER TABLE votes ADD COLUMN IF NOT EXISTS source     SMALLINT;   -- 0 unknown,1 feed,2 search,3 direct-link,4 email,5 external,6 maker-invite
CREATE UNIQUE INDEX IF NOT EXISTS one_live_vote_per_account_product ON votes(product_id, nullifier);

-- 3. PRIVATE plane: keys and the only mapping between a person and their public nullifiers
CREATE TABLE voter_key (
  user_id     BIGINT PRIMARY KEY,
  k_user      BYTEA,                         -- 32 random bytes. Deleting it permanently de-links this account's nullifiers (erasure of the link).
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  erased_at   TIMESTAMPTZ
);
-- OPT-IN identity sidecar (mode B "Open Hunters"): mutable, revocable, NEVER written into leaves
CREATE TABLE public_identity_optin (
  user_id     BIGINT PRIMARY KEY,
  handle      TEXT NOT NULL,
  consent_at  TIMESTAMPTZ NOT NULL,
  revoked_at  TIMESTAMPTZ
);
-- Which vote refs the person chose to claim publicly (a signed claim, revocable in the sidecar, not in the log)
CREATE TABLE public_vote_claim (
  user_id     BIGINT NOT NULL,
  vote_ref    BYTEA NOT NULL,
  claimed_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, vote_ref)
);

-- 4. Account scoring inputs (PRIVATE, retained 90 days after last use; only bands/derived bps are ever published)
CREATE TABLE account_input (
  user_id      BIGINT NOT NULL,
  epoch        TEXT NOT NULL,                -- '2026-12'
  age_days     INTEGER NOT NULL,
  votes_90d    INTEGER NOT NULL,
  makers_90d   INTEGER NOT NULL,
  cat_ent_bp   INTEGER NOT NULL, time_ent_bp INTEGER NOT NULL, novelty_bp INTEGER NOT NULL, ring_bp INTEGER NOT NULL,
  verification TEXT NOT NULL,
  comments_90d INTEGER NOT NULL, launches INTEGER NOT NULL,
  admitted     BOOLEAN NOT NULL DEFAULT true,    -- eligibility gate
  fraud_confirmed BOOLEAN NOT NULL DEFAULT false,
  PRIMARY KEY (user_id, epoch)
);

-- 5. Outbox. event_id is the idempotency key: the log rejects duplicates, so delivery can be at-least-once and the log still sees exactly-once.
CREATE TABLE ledger_outbox (
  id          BIGSERIAL PRIMARY KEY,
  event_id    UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  type        TEXT NOT NULL,                 -- vote.cast | vote.retract | product.classify | algo.publish | weight.adjust | score.checkpoint
  body        JSONB NOT NULL,                -- PUBLIC fields only, already banded
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  sequenced_at TIMESTAMPTZ
);
CREATE INDEX ledger_outbox_pending ON ledger_outbox(id) WHERE sequenced_at IS NULL;
-- WARNING: polling "WHERE id > last_seen" can skip rows that commit late (a lower id commits after a higher one).
-- Use logical decoding (wal2json / pgoutput) or only drain ids below pg_snapshot_xmin(pg_current_snapshot()) boundaries. See docs/ARCHITECTURE.md.

CREATE TABLE ledger_checkpoint (
  size        BIGINT PRIMARY KEY,
  root        CHAR(64) NOT NULL,
  note        TEXT NOT NULL,                 -- C2SP signed note (log signature)
  cosigs      JSONB NOT NULL DEFAULT '[]',   -- witness cosignatures (cosignature/v1)
  anchors     JSONB NOT NULL DEFAULT '[]',   -- [{kind:'rfc3161',tsa:'...',token:'...'},{kind:'ots',proof:'...'}]
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Trigger: vote insert/delete emits PUBLIC events in the same transaction. No user_id, no handle, no exact timestamp.
CREATE OR REPLACE FUNCTION emit_vote_event() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO ledger_outbox(type, body) VALUES ('vote.cast', jsonb_build_object(
      'ref',   encode(NEW.vote_ref, 'hex'),
      'product', NEW.product_id,
      'nul',   encode(NEW.nullifier, 'hex'),
      'why',   NEW.why_code, 'src', NEW.source,
      'ts',    (extract(epoch FROM date_trunc('minute', NEW.created_at)) * 1000)::bigint));
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO ledger_outbox(type, body) VALUES ('vote.retract', jsonb_build_object('ref', encode(OLD.vote_ref, 'hex'), 'reason', 'user'));
  END IF;
  RETURN NULL;
END $$ LANGUAGE plpgsql;
-- (The sequencer adds ageBand / trustBand / cluster tag from account_input at publish time: bands, never exact values.)

CREATE TRIGGER votes_emit AFTER INSERT OR DELETE ON votes FOR EACH ROW EXECUTE FUNCTION emit_vote_event();

COMMIT;
