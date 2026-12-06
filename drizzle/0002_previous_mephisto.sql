CREATE TYPE "public"."reservation_occasion" AS ENUM('birthday', 'anniversary', 'date', 'business', 'celebration', 'other');--> statement-breakpoint
CREATE TYPE "public"."reservation_status" AS ENUM('pending', 'confirmed', 'completed', 'cancelled', 'no_show');--> statement-breakpoint
CREATE TABLE "blocked_dates" (
	"id" serial PRIMARY KEY NOT NULL,
	"date" date NOT NULL,
	"reason" varchar(160),
	CONSTRAINT "blocked_dates_date_unique" UNIQUE("date")
);
--> statement-breakpoint
CREATE TABLE "reservation_settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"slot_minutes" smallint DEFAULT 30 NOT NULL,
	"seating_minutes" smallint DEFAULT 120 NOT NULL,
	"max_covers" smallint DEFAULT 60 NOT NULL,
	"max_party_size" smallint DEFAULT 10 NOT NULL,
	"min_advance_minutes" smallint DEFAULT 60 NOT NULL,
	"max_days_ahead" smallint DEFAULT 60 NOT NULL,
	"last_seating_before_close_minutes" smallint DEFAULT 90 NOT NULL,
	"max_active_per_user" smallint DEFAULT 3 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reservations" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" varchar(8) NOT NULL,
	"user_id" text NOT NULL,
	"date" date NOT NULL,
	"time" time NOT NULL,
	"party_size" smallint NOT NULL,
	"status" "reservation_status" DEFAULT 'confirmed' NOT NULL,
	"occasion" "reservation_occasion",
	"special_request" varchar(500),
	"contact_name" varchar(80) NOT NULL,
	"contact_phone" varchar(20),
	"cancelled_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reservations_code_unique" UNIQUE("code")
);
--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "reservations_date_idx" ON "reservations" USING btree ("date");--> statement-breakpoint
CREATE INDEX "reservations_user_idx" ON "reservations" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "restaurant_info" DROP COLUMN "reservation_url";