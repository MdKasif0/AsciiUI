// The templates' components by slug, for the preview pages. The site's lists and prompts read src/lib/templates.ts.
import type { ComponentType } from "react";
import AgencyHero from "./agency-hero";
import BranchHero from "./branch-hero";
import CinemaHero from "./cinema-hero";
import DuskHero from "./dusk-hero";
import EditorHero from "./editor-hero";
import FizzHero from "./fizz-hero";
import FlockHero from "./flock-hero";
import GalleonHero from "./galleon-hero";
import InkHero from "./ink-hero";
import KitchenHero from "./kitchen-hero";
import KoiHero from "./koi-hero";
import LakesideHero from "./lakeside-hero";
import LaunchHero from "./launch-hero";
import MarketHero from "./market-hero";
import MeadowHero from "./meadow-hero";
import MotionHero from "./motion-hero";
import PodiumHero from "./podium-hero";
import RideHero from "./ride-hero";
import SeriesHero from "./series-hero";
import StandoutHero from "./standout-hero";
import StudioHero from "./studio-hero";
import TrailHero from "./trail-hero";

/** Every template takes `scene`, the props for the piece behind it. */
export const TEMPLATE_COMPONENTS: Record<string, ComponentType<{ scene?: { paused?: boolean } }>> = {
  "meadow-hero": MeadowHero,
  "lakeside-hero": LakesideHero,
  "galleon-hero": GalleonHero,
  "branch-hero": BranchHero,
  "dusk-hero": DuskHero,
  "trail-hero": TrailHero,
  "podium-hero": PodiumHero,
  "agency-hero": AgencyHero,
  "studio-hero": StudioHero,
  "market-hero": MarketHero,
  "ride-hero": RideHero,
  "motion-hero": MotionHero,
  "launch-hero": LaunchHero,
  "fizz-hero": FizzHero,
  "series-hero": SeriesHero,
  "editor-hero": EditorHero,
  "ink-hero": InkHero,
  "kitchen-hero": KitchenHero,
  "flock-hero": FlockHero,
  "koi-hero": KoiHero,
  "cinema-hero": CinemaHero,
  "standout-hero": StandoutHero,
};
