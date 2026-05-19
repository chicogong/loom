CREATE TABLE IF NOT EXISTS "ImageArtifact" (
	"id" uuid DEFAULT gen_random_uuid() NOT NULL,
	"chatId" uuid NOT NULL,
	"userId" uuid NOT NULL,
	"sourceDocumentId" uuid,
	"pngBase64" text,
	"width" integer,
	"height" integer,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "ImageArtifact_id_pk" PRIMARY KEY("id")
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "ImageArtifact" ADD CONSTRAINT "ImageArtifact_chatId_Chat_id_fk" FOREIGN KEY ("chatId") REFERENCES "public"."Chat"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "ImageArtifact" ADD CONSTRAINT "ImageArtifact_userId_User_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
