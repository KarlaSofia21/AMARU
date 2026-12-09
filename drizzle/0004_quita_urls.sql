ALTER TABLE "gallery_images" ALTER COLUMN "public_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "gallery_images" DROP COLUMN "src";--> statement-breakpoint
ALTER TABLE "menu_items" DROP COLUMN "image_url";--> statement-breakpoint
ALTER TABLE "gallery_images" ADD CONSTRAINT "gallery_images_public_id_unique" UNIQUE("public_id");