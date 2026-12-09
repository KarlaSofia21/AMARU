ALTER TABLE "gallery_images" ADD COLUMN "public_id" varchar(255);--> statement-breakpoint
ALTER TABLE "gallery_images" ADD COLUMN "width" integer;--> statement-breakpoint
ALTER TABLE "gallery_images" ADD COLUMN "height" integer;--> statement-breakpoint
ALTER TABLE "menu_items" ADD COLUMN "image_public_id" varchar(255);--> statement-breakpoint
ALTER TABLE "restaurant_info" ADD COLUMN "hero_image_id" varchar(255);