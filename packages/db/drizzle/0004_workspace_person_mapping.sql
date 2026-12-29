ALTER TABLE "users" ADD COLUMN "workspace_person_id" text;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_workspace_person_id_unique" UNIQUE("workspace_person_id");