CREATE TYPE "public"."table_shape" AS ENUM('round', 'square', 'rectangular', 'high_top', 'booth', 'bar');--> statement-breakpoint
CREATE TYPE "public"."table_zone" AS ENUM('salon', 'terraza', 'barra', 'privado');--> statement-breakpoint
CREATE TABLE "restaurant_tables" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(40) NOT NULL,
	"shape" "table_shape" DEFAULT 'round' NOT NULL,
	"zone" "table_zone" DEFAULT 'salon' NOT NULL,
	"seats" smallint NOT NULL,
	"min_seats" smallint DEFAULT 1 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"sort_order" smallint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "restaurant_tables_name_unique" UNIQUE("name")
);
--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "table_id" integer;--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_table_id_restaurant_tables_id_fk" FOREIGN KEY ("table_id") REFERENCES "public"."restaurant_tables"("id") ON DELETE set null ON UPDATE no action;