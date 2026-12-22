CREATE TABLE "setup_claim" (
	"slot" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"google_id" text NOT NULL,
	CONSTRAINT "setup_claim_google_id_unique" UNIQUE("google_id"),
	CONSTRAINT "setup_claim_single_slot" CHECK ("setup_claim"."slot" = 1)
);
--> statement-breakpoint
CREATE FUNCTION create_owner_with_google_account() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.provider_id <> 'google' THEN
    RAISE EXCEPTION 'Only Google accounts are allowed';
  END IF;
  IF EXISTS (SELECT 1 FROM owner WHERE google_id = NEW.account_id) THEN
    RETURN NEW;
  END IF;
  IF EXISTS (SELECT 1 FROM owner) OR NOT EXISTS
    (SELECT 1 FROM setup_claim WHERE slot = 1 AND google_id = NEW.account_id) THEN
    RAISE EXCEPTION 'Google account is not authorized for setup';
  END IF;
  INSERT INTO owner (slot, google_id) VALUES (1, NEW.account_id);
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER account_creates_owner AFTER INSERT ON account
FOR EACH ROW EXECUTE FUNCTION create_owner_with_google_account();
