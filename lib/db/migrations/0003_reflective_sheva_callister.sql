ALTER TABLE "Chat" ADD COLUMN "totalInputTokens" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "Chat" ADD COLUMN "totalOutputTokens" integer DEFAULT 0 NOT NULL;