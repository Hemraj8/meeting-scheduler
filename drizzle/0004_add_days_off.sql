CREATE TABLE "days_off" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"host_id" uuid NOT NULL,
	"first_day" date NOT NULL,
	"last_day" date NOT NULL,
	CONSTRAINT "days_off_range" CHECK ("days_off"."first_day" <= "days_off"."last_day")
);
--> statement-breakpoint
ALTER TABLE "days_off" ADD CONSTRAINT "days_off_host_id_hosts_id_fk" FOREIGN KEY ("host_id") REFERENCES "public"."hosts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "days_off_host_id_index" ON "days_off" USING btree ("host_id");