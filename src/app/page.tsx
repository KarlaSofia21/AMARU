import { Experience } from "@/components/sections/experience";
import { Gallery } from "@/components/sections/gallery";
import { Hero } from "@/components/sections/hero";
import { HoursLocation } from "@/components/sections/hours-location";
import { SignatureDishes } from "@/components/sections/signature-dishes";
import {
  getGallery,
  getHeroImage,
  getHighlights,
  getOpeningHours,
  getRestaurantInfo,
  getSignatureDishes,
} from "@/lib/data";

export default async function HomePage() {
  const [info, heroImage, highlights, dishes, hours, gallery] = await Promise.all([
    getRestaurantInfo(),
    getHeroImage(),
    getHighlights(),
    getSignatureDishes(),
    getOpeningHours(),
    getGallery(),
  ]);

  return (
    <>
      <Hero info={info} image={heroImage} />
      <Experience items={highlights} />
      <SignatureDishes items={dishes} />
      <HoursLocation info={info} hours={hours} />
      <Gallery images={gallery} />
    </>
  );
}
