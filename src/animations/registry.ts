// Every piece loaded at once, for the lab and the poster page. The site's pages use catalog.ts, which loads
// each piece only when it is needed.
import { createElement as h, type ComponentType } from "react";
import { PREVIEWS, type Piece, type PieceMeta } from "./catalog";
import FluidHero, { defaults as fluidDefaults, meta as fluidMeta } from "./pieces/fluid-hero";
import AsciiImage, { defaults as imageDefaults, meta as imageMeta } from "./pieces/ascii-image";
import Logo3D, { defaults as logoDefaults, meta as logoMeta } from "./pieces/logo-3d";
import TextEffect, { defaults as textDefaults, meta as textMeta } from "./pieces/text-effect";
import Medusa, { defaults as medusaDefaults, meta as medusaMeta } from "./pieces/medusa";
import AsciiVideo, { defaults as videoDefaults, meta as videoMeta } from "./pieces/ascii-video";
import ScrambleReveal, { defaults as scrambleDefaults, meta as scrambleMeta } from "./pieces/scramble-reveal";
import Globe, { defaults as globeDefaults, meta as globeMeta } from "./pieces/globe";
import OrbitLoader, { defaults as loaderDefaults, meta as loaderMeta } from "./pieces/orbit-loader";
import SignalLost, { defaults as lostDefaults, meta as lostMeta } from "./pieces/signal-lost";
import Flashlight, { defaults as flashDefaults, meta as flashMeta } from "./pieces/flashlight";
import WordmarkAssemble, { defaults as wordmarkDefaults, meta as wordmarkMeta } from "./pieces/wordmark-assemble";
import MatrixRain, { defaults as rainDefaults, meta as rainMeta } from "./pieces/matrix-rain";
import Starfield, { defaults as starDefaults, meta as starMeta } from "./pieces/starfield";
import RippleField, { defaults as rippleDefaults, meta as rippleMeta } from "./pieces/ripple-field";
import DriftingDunes, { defaults as dunesDefaults, meta as dunesMeta } from "./pieces/drifting-dunes";
import TerrainWave, { defaults as terrainDefaults, meta as terrainMeta } from "./pieces/terrain-wave";
import TorusKnot, { defaults as knotDefaults, meta as knotMeta } from "./pieces/torus-knot";
import PulseWave, { defaults as pulseDefaults, meta as pulseMeta } from "./pieces/pulse-wave";
import MagneticField, { defaults as magneticDefaults, meta as magneticMeta } from "./pieces/magnetic-field";
import AuroraRibbon, { defaults as auroraDefaults, meta as auroraMeta } from "./pieces/aurora-ribbon";
import SolarEclipse, { defaults as eclipseDefaults, meta as eclipseMeta } from "./pieces/solar-eclipse";
import HorizonGrid, { defaults as horizonDefaults, meta as horizonMeta } from "./pieces/horizon-grid";
import FireflySwarm, { defaults as fireflyDefaults, meta as fireflyMeta } from "./pieces/firefly-swarm";
import PagodaDusk, { defaults as pagodaDefaults, meta as pagodaMeta } from "./pieces/pagoda-dusk";
import KoiPond, { defaults as koiDefaults, meta as koiMeta } from "./pieces/koi-pond";
import AuroraRange, { defaults as auroraRangeDefaults, meta as auroraRangeMeta } from "./pieces/aurora-range";
import LighthouseCoast, { defaults as lighthouseCoastDefaults, meta as lighthouseCoastMeta } from "./pieces/lighthouse-coast";
import NightCity, { defaults as nightCityDefaults, meta as nightCityMeta } from "./pieces/night-city";
import DesertHighway, { defaults as desertHighwayDefaults, meta as desertHighwayMeta } from "./pieces/desert-highway";
import Campfire, { defaults as campfireDefaults, meta as campfireMeta } from "./pieces/campfire";
import RainGlass, { defaults as rainGlassDefaults, meta as rainGlassMeta } from "./pieces/rain-glass";
import Cloudscape, { defaults as cloudscapeDefaults, meta as cloudscapeMeta } from "./pieces/cloudscape";
import GrowingTree, { defaults as growingTreeDefaults, meta as growingTreeMeta } from "./pieces/growing-tree";
import Murmuration, { defaults as murmurationDefaults, meta as murmurationMeta } from "./pieces/murmuration";
import DeepWhale, { defaults as deepWhaleDefaults, meta as deepWhaleMeta } from "./pieces/deep-whale";
import RingedPlanet, { defaults as ringedPlanetDefaults, meta as ringedPlanetMeta } from "./pieces/ringed-planet";
import AccretionDisk, { defaults as accretionDiskDefaults, meta as accretionDiskMeta } from "./pieces/accretion-disk";
import ReactionDiffusion, { defaults as reactionDiffusionDefaults, meta as reactionDiffusionMeta } from "./pieces/reaction-diffusion";
import IgniteTitle, { defaults as igniteTitleDefaults, meta as igniteTitleMeta } from "./pieces/ignite-title";
import ImageDissolve, { defaults as imageDissolveDefaults, meta as imageDissolveMeta } from "./pieces/image-dissolve";
import ScrollMorph, { defaults as scrollMorphDefaults, meta as scrollMorphMeta } from "./pieces/scroll-morph";
import MeadowWall, { defaults as meadowWallDefaults, meta as meadowWallMeta } from "./pieces/meadow-wall";
import PandaLake, { defaults as pandaLakeDefaults, meta as pandaLakeMeta } from "./pieces/panda-lake";
import GalleonCove, { defaults as galleonCoveDefaults, meta as galleonCoveMeta } from "./pieces/galleon-cove";
import BloomBranch, { defaults as bloomBranchDefaults, meta as bloomBranchMeta } from "./pieces/bloom-branch";
import LanternIsle, { defaults as lanternIsleDefaults, meta as lanternIsleMeta } from "./pieces/lantern-isle";
import RedwoodTrail, { defaults as redwoodTrailDefaults, meta as redwoodTrailMeta } from "./pieces/redwood-trail";
import SnackPodium, { defaults as snackPodiumDefaults, meta as snackPodiumMeta } from "./pieces/snack-podium";
import ReachingHands, { defaults as reachingHandsDefaults, meta as reachingHandsMeta } from "./pieces/reaching-hands";
import GlassTorus, { defaults as glassTorusDefaults, meta as glassTorusMeta } from "./pieces/glass-torus";
import LotusCamera, { defaults as lotusCameraDefaults, meta as lotusCameraMeta } from "./pieces/lotus-camera";
import StudioBike, { defaults as studioBikeDefaults, meta as studioBikeMeta } from "./pieces/studio-bike";
import NeonCoupe, { defaults as neonCoupeDefaults, meta as neonCoupeMeta } from "./pieces/neon-coupe";
import RocketLaunch, { defaults as rocketLaunchDefaults, meta as rocketLaunchMeta } from "./pieces/rocket-launch";
import SodaSplash, { defaults as sodaSplashDefaults, meta as sodaSplashMeta } from "./pieces/soda-splash";
import TunaWave, { defaults as tunaWaveDefaults, meta as tunaWaveMeta } from "./pieces/tuna-wave";
import BalloonCanopy, { defaults as balloonCanopyDefaults, meta as balloonCanopyMeta } from "./pieces/balloon-canopy";
import InkCloud, { defaults as inkCloudDefaults, meta as inkCloudMeta } from "./pieces/ink-cloud";
import SmashBurger, { defaults as smashBurgerDefaults, meta as smashBurgerMeta } from "./pieces/smash-burger";
import SheepHill, { defaults as sheepHillDefaults, meta as sheepHillMeta } from "./pieces/sheep-hill";
import KoiSun, { defaults as koiSunDefaults, meta as koiSunMeta } from "./pieces/koi-sun";
import LanternBridge, { defaults as lanternBridgeDefaults, meta as lanternBridgeMeta } from "./pieces/lantern-bridge";
import TentacleField, { defaults as tentacleFieldDefaults, meta as tentacleFieldMeta } from "./pieces/tentacle-field";
import CabinSunset, { defaults as cabinSunsetDefaults, meta as cabinSunsetMeta } from "./pieces/cabin-sunset";
import StormFront, { defaults as stormFrontDefaults, meta as stormFrontMeta } from "./pieces/storm-front";
import TokyoFireworks, { defaults as tokyoFireworksDefaults, meta as tokyoFireworksMeta } from "./pieces/tokyo-fireworks";
import CircuitTrace, { defaults as circuitTraceDefaults, meta as circuitTraceMeta } from "./pieces/circuit-trace";
import FirstSnow, { defaults as firstSnowDefaults, meta as firstSnowMeta } from "./pieces/first-snow";
import PendulumClock, { defaults as pendulumClockDefaults, meta as pendulumClockMeta } from "./pieces/pendulum-clock";
import Hourglass, { defaults as hourglassDefaults, meta as hourglassMeta } from "./pieces/hourglass";
import HeartbeatLine, { defaults as heartbeatLineDefaults, meta as heartbeatLineMeta } from "./pieces/heartbeat-line";
import WebWeaver, { defaults as webWeaverDefaults, meta as webWeaverMeta } from "./pieces/web-weaver";
import YarnCat, { defaults as yarnCatDefaults, meta as yarnCatMeta } from "./pieces/yarn-cat";
import JellyRaid, { defaults as jellyRaidDefaults, meta as jellyRaidMeta } from "./pieces/jelly-raid";
import AutumnLeaves, { defaults as autumnLeavesDefaults, meta as autumnLeavesMeta } from "./pieces/autumn-leaves";
import WeatherScene, { defaults as weatherSceneDefaults, meta as weatherSceneMeta } from "./pieces/weather-scene";
import SummitTrail, { defaults as summitTrailDefaults, meta as summitTrailMeta } from "./pieces/summit-trail";
import OpenSign, { defaults as openSignDefaults, meta as openSignMeta } from "./pieces/open-sign";
import ParcelRun, { defaults as parcelRunDefaults, meta as parcelRunMeta } from "./pieces/parcel-run";
import GoalFlask, { defaults as goalFlaskDefaults, meta as goalFlaskMeta } from "./pieces/goal-flask";
import VoiceOrb, { defaults as voiceOrbDefaults, meta as voiceOrbMeta } from "./pieces/voice-orb";
import StatusCoin, { defaults as statusCoinDefaults, meta as statusCoinMeta } from "./pieces/status-coin";
import VaultDoor, { defaults as vaultDoorDefaults, meta as vaultDoorMeta } from "./pieces/vault-door";
import CraneStack, { defaults as craneStackDefaults, meta as craneStackMeta } from "./pieces/crane-stack";
import NightOwl, { defaults as nightOwlDefaults, meta as nightOwlMeta } from "./pieces/night-owl";
import BankCard, { defaults as bankCardDefaults, meta as bankCardMeta } from "./pieces/bank-card";
import CastleStrength, { defaults as castleStrengthDefaults, meta as castleStrengthMeta } from "./pieces/castle-strength";
import PaperPlane, { defaults as paperPlaneDefaults, meta as paperPlaneMeta } from "./pieces/paper-plane";
import BalanceScale, { defaults as balanceScaleDefaults, meta as balanceScaleMeta } from "./pieces/balance-scale";
import RecordPlayer, { defaults as recordPlayerDefaults, meta as recordPlayerMeta } from "./pieces/record-player";
import LittleTown, { defaults as littleTownDefaults, meta as littleTownMeta } from "./pieces/little-town";
import WindowSeat, { defaults as windowSeatDefaults, meta as windowSeatMeta } from "./pieces/window-seat";
import ServiceRack, { defaults as serviceRackDefaults, meta as serviceRackMeta } from "./pieces/service-rack";
import WaitingLine, { defaults as waitingLineDefaults, meta as waitingLineMeta } from "./pieces/waiting-line";
import PrizeWheel, { defaults as prizeWheelDefaults, meta as prizeWheelMeta } from "./pieces/prize-wheel";
import DeskLamp, { defaults as deskLampDefaults, meta as deskLampMeta } from "./pieces/desk-lamp";
import PaperShredder, { defaults as paperShredderDefaults, meta as paperShredderMeta } from "./pieces/paper-shredder";
import StageCurtain, { defaults as stageCurtainDefaults, meta as stageCurtainMeta } from "./pieces/stage-curtain";
import GiftBox, { defaults as giftBoxDefaults, meta as giftBoxMeta } from "./pieces/gift-box";
import BirthdayCake, { defaults as birthdayCakeDefaults, meta as birthdayCakeMeta } from "./pieces/birthday-cake";
import DaylightMap, { defaults as daylightMapDefaults, meta as daylightMapMeta } from "./pieces/daylight-map";
import MoonTonight, { defaults as moonTonightDefaults, meta as moonTonightMeta } from "./pieces/moon-tonight";
import SpeedDial, { defaults as speedDialDefaults, meta as speedDialMeta } from "./pieces/speed-dial";
import DataSkyline, { defaults as dataSkylineDefaults, meta as dataSkylineMeta } from "./pieces/data-skyline";
import InstantPhoto, { defaults as instantPhotoDefaults, meta as instantPhotoMeta } from "./pieces/instant-photo";
import NixieCountdown, { defaults as nixieCountdownDefaults, meta as nixieCountdownMeta } from "./pieces/nixie-countdown";
import PoolRace, { defaults as poolRaceDefaults, meta as poolRaceMeta } from "./pieces/pool-race";
import MarbleRun, { defaults as marbleRunDefaults, meta as marbleRunMeta } from "./pieces/marble-run";
import PlugSocket, { defaults as plugSocketDefaults, meta as plugSocketMeta } from "./pieces/plug-socket";
import GoodDog, { defaults as goodDogDefaults, meta as goodDogMeta } from "./pieces/good-dog";
import CookieBites, { defaults as cookieBitesDefaults, meta as cookieBitesMeta } from "./pieces/cookie-bites";
import StreakGarden, { defaults as streakGardenDefaults, meta as streakGardenMeta } from "./pieces/streak-garden";
import SlideProjector, { defaults as slideProjectorDefaults, meta as slideProjectorMeta } from "./pieces/slide-projector";
import Bookshelf, { defaults as bookshelfDefaults, meta as bookshelfMeta } from "./pieces/bookshelf";
import MistyValley, { defaults as mistyValleyDefaults, meta as mistyValleyMeta } from "./pieces/misty-valley";
import MarbleArch, { defaults as marbleArchDefaults, meta as marbleArchMeta } from "./pieces/marble-arch";
import QuietCoast, { defaults as quietCoastDefaults, meta as quietCoastMeta } from "./pieces/quiet-coast";
import ShieldDome, { defaults as shieldDomeDefaults, meta as shieldDomeMeta } from "./pieces/shield-dome";
import AlpineMeadow, { defaults as alpineMeadowDefaults, meta as alpineMeadowMeta } from "./pieces/alpine-meadow";
import IslandGrove, { defaults as islandGroveDefaults, meta as islandGroveMeta } from "./pieces/island-grove";
import CityPark, { defaults as cityParkDefaults, meta as cityParkMeta } from "./pieces/city-park";
import LightFibres, { defaults as lightFibresDefaults, meta as lightFibresMeta } from "./pieces/light-fibres";
import GlassMind, { defaults as glassMindDefaults, meta as glassMindMeta } from "./pieces/glass-mind";
import LilyPond, { defaults as lilyPondDefaults, meta as lilyPondMeta } from "./pieces/lily-pond";
import TrackBike, { defaults as trackBikeDefaults, meta as trackBikeMeta } from "./pieces/track-bike";
import RiverCabin, { defaults as riverCabinDefaults, meta as riverCabinMeta } from "./pieces/river-cabin";
import GrumpyPup, { defaults as grumpyPupDefaults, meta as grumpyPupMeta } from "./pieces/grumpy-pup";
import RamenBowl, { defaults as ramenBowlDefaults, meta as ramenBowlMeta } from "./pieces/ramen-bowl";
import GlassTiles, { defaults as glassTilesDefaults, meta as glassTilesMeta } from "./pieces/glass-tiles";
import LoneTree, { defaults as loneTreeDefaults, meta as loneTreeMeta } from "./pieces/lone-tree";
import DuneEclipse, { defaults as duneEclipseDefaults, meta as duneEclipseMeta } from "./pieces/dune-eclipse";
import OrbitEarth, { defaults as orbitEarthDefaults, meta as orbitEarthMeta } from "./pieces/orbit-earth";
import PendantLamp, { defaults as pendantLampDefaults, meta as pendantLampMeta } from "./pieces/pendant-lamp";

export { JOBS, type Job, type Piece, type PieceMeta } from "./catalog";

const piece = <P,>(meta: PieceMeta, Component: ComponentType<P>, defaults: object, preview: Record<string, unknown> = {}): Piece =>
  ({ meta, Component: Component as unknown as Piece["Component"], defaults: { ...defaults }, preview: { ...PREVIEWS[meta.slug], ...preview } });

/** Every animated piece, in library order. */
export const PIECES: Piece[] = [
  piece(fluidMeta, FluidHero, fluidDefaults),
  piece(globeMeta, Globe, globeDefaults),
  piece(imageMeta, AsciiImage, imageDefaults),
  piece(logoMeta, Logo3D, logoDefaults),
  piece(textMeta, TextEffect, textDefaults),
  piece(medusaMeta, Medusa, medusaDefaults),
  piece(wordmarkMeta, WordmarkAssemble, wordmarkDefaults),
  piece(videoMeta, AsciiVideo, videoDefaults),
  piece(scrambleMeta, ScrambleReveal, scrambleDefaults),
  piece(loaderMeta, OrbitLoader, loaderDefaults),
  piece(lostMeta, SignalLost, lostDefaults),
  piece(flashMeta, Flashlight, flashDefaults),
  piece(rainMeta, MatrixRain, rainDefaults),
  piece(starMeta, Starfield, starDefaults),
  piece(rippleMeta, RippleField, rippleDefaults),
  piece(dunesMeta, DriftingDunes, dunesDefaults),
  piece(terrainMeta, TerrainWave, terrainDefaults, {
    children: h("div", { style: { fontFamily: "var(--font-ui, ui-sans-serif, system-ui, sans-serif)", color: "#F4F1EA" } },
      h("h2", { style: { fontSize: "clamp(28px, 4.5vw, 56px)", lineHeight: 1.04, letterSpacing: "-0.02em", fontWeight: 600, margin: 0 } }, "Built for scale."),
      h("p", { style: { fontSize: "clamp(14px, 1.3vw, 17px)", lineHeight: 1.5, color: "#B9B5AC", margin: "12px 0 0", maxWidth: "28rem" } }, "Topographic ridges in live glyphs. Move your cursor to raise a swell.")),
  }),
  piece(knotMeta, TorusKnot, knotDefaults),
  piece(pulseMeta, PulseWave, pulseDefaults),
  piece(magneticMeta, MagneticField, magneticDefaults),
  piece(auroraMeta, AuroraRibbon, auroraDefaults, {
    children: h("div", { style: { fontFamily: "var(--font-ui, ui-sans-serif, system-ui, sans-serif)", color: "#F4F1EA" } },
      h("h2", { style: { fontSize: "clamp(28px, 4.5vw, 56px)", lineHeight: 1.04, letterSpacing: "-0.02em", fontWeight: 600, margin: 0 } }, "Light in motion."),
      h("p", { style: { fontSize: "clamp(14px, 1.3vw, 17px)", lineHeight: 1.5, color: "#D6D2C9", margin: "12px 0 0", maxWidth: "28rem" } }, "Silky aurora ribbons rendered in live glyphs.")),
  }),
  piece(eclipseMeta, SolarEclipse, eclipseDefaults),
  piece(horizonMeta, HorizonGrid, horizonDefaults),
  piece(fireflyMeta, FireflySwarm, fireflyDefaults),
  piece(pagodaMeta, PagodaDusk, pagodaDefaults),
  piece(koiMeta, KoiPond, koiDefaults),
  piece(auroraRangeMeta, AuroraRange, auroraRangeDefaults),
  piece(lighthouseCoastMeta, LighthouseCoast, lighthouseCoastDefaults),
  piece(nightCityMeta, NightCity, nightCityDefaults),
  piece(desertHighwayMeta, DesertHighway, desertHighwayDefaults),
  piece(campfireMeta, Campfire, campfireDefaults),
  piece(rainGlassMeta, RainGlass, rainGlassDefaults),
  piece(cloudscapeMeta, Cloudscape, cloudscapeDefaults),
  piece(growingTreeMeta, GrowingTree, growingTreeDefaults),
  piece(murmurationMeta, Murmuration, murmurationDefaults),
  piece(deepWhaleMeta, DeepWhale, deepWhaleDefaults),
  piece(ringedPlanetMeta, RingedPlanet, ringedPlanetDefaults),
  piece(accretionDiskMeta, AccretionDisk, accretionDiskDefaults),
  piece(reactionDiffusionMeta, ReactionDiffusion, reactionDiffusionDefaults),
  piece(igniteTitleMeta, IgniteTitle, igniteTitleDefaults),
  piece(imageDissolveMeta, ImageDissolve, imageDissolveDefaults),
  piece(scrollMorphMeta, ScrollMorph, scrollMorphDefaults),
  piece(meadowWallMeta, MeadowWall, meadowWallDefaults),
  piece(pandaLakeMeta, PandaLake, pandaLakeDefaults),
  piece(galleonCoveMeta, GalleonCove, galleonCoveDefaults),
  piece(bloomBranchMeta, BloomBranch, bloomBranchDefaults),
  piece(lanternIsleMeta, LanternIsle, lanternIsleDefaults),
  piece(redwoodTrailMeta, RedwoodTrail, redwoodTrailDefaults),
  piece(snackPodiumMeta, SnackPodium, snackPodiumDefaults),
  piece(reachingHandsMeta, ReachingHands, reachingHandsDefaults),
  piece(glassTorusMeta, GlassTorus, glassTorusDefaults),
  piece(lotusCameraMeta, LotusCamera, lotusCameraDefaults),
  piece(studioBikeMeta, StudioBike, studioBikeDefaults),
  piece(neonCoupeMeta, NeonCoupe, neonCoupeDefaults),
  piece(rocketLaunchMeta, RocketLaunch, rocketLaunchDefaults),
  piece(sodaSplashMeta, SodaSplash, sodaSplashDefaults),
  piece(tunaWaveMeta, TunaWave, tunaWaveDefaults),
  piece(balloonCanopyMeta, BalloonCanopy, balloonCanopyDefaults),
  piece(inkCloudMeta, InkCloud, inkCloudDefaults),
  piece(smashBurgerMeta, SmashBurger, smashBurgerDefaults),
  piece(sheepHillMeta, SheepHill, sheepHillDefaults),
  piece(koiSunMeta, KoiSun, koiSunDefaults),
  piece(lanternBridgeMeta, LanternBridge, lanternBridgeDefaults),
  piece(tentacleFieldMeta, TentacleField, tentacleFieldDefaults),
  piece(cabinSunsetMeta, CabinSunset, cabinSunsetDefaults),
  piece(stormFrontMeta, StormFront, stormFrontDefaults),
  piece(tokyoFireworksMeta, TokyoFireworks, tokyoFireworksDefaults),
  piece(circuitTraceMeta, CircuitTrace, circuitTraceDefaults),
  piece(firstSnowMeta, FirstSnow, firstSnowDefaults),
  piece(pendulumClockMeta, PendulumClock, pendulumClockDefaults),
  piece(hourglassMeta, Hourglass, hourglassDefaults),
  piece(heartbeatLineMeta, HeartbeatLine, heartbeatLineDefaults),
  piece(webWeaverMeta, WebWeaver, webWeaverDefaults),
  piece(yarnCatMeta, YarnCat, yarnCatDefaults),
  piece(jellyRaidMeta, JellyRaid, jellyRaidDefaults),
  piece(autumnLeavesMeta, AutumnLeaves, autumnLeavesDefaults),
  piece(weatherSceneMeta, WeatherScene, weatherSceneDefaults),
  piece(summitTrailMeta, SummitTrail, summitTrailDefaults),
  piece(openSignMeta, OpenSign, openSignDefaults),
  piece(parcelRunMeta, ParcelRun, parcelRunDefaults),
  piece(goalFlaskMeta, GoalFlask, goalFlaskDefaults),
  piece(voiceOrbMeta, VoiceOrb, voiceOrbDefaults),
  piece(statusCoinMeta, StatusCoin, statusCoinDefaults),
  piece(vaultDoorMeta, VaultDoor, vaultDoorDefaults),
  piece(craneStackMeta, CraneStack, craneStackDefaults),
  piece(nightOwlMeta, NightOwl, nightOwlDefaults),
  piece(bankCardMeta, BankCard, bankCardDefaults),
  piece(castleStrengthMeta, CastleStrength, castleStrengthDefaults),
  piece(paperPlaneMeta, PaperPlane, paperPlaneDefaults),
  piece(balanceScaleMeta, BalanceScale, balanceScaleDefaults),
  piece(recordPlayerMeta, RecordPlayer, recordPlayerDefaults),
  piece(littleTownMeta, LittleTown, littleTownDefaults),
  piece(windowSeatMeta, WindowSeat, windowSeatDefaults),
  piece(serviceRackMeta, ServiceRack, serviceRackDefaults),
  piece(waitingLineMeta, WaitingLine, waitingLineDefaults),
  piece(prizeWheelMeta, PrizeWheel, prizeWheelDefaults),
  piece(deskLampMeta, DeskLamp, deskLampDefaults),
  piece(paperShredderMeta, PaperShredder, paperShredderDefaults),
  piece(stageCurtainMeta, StageCurtain, stageCurtainDefaults),
  piece(giftBoxMeta, GiftBox, giftBoxDefaults),
  piece(birthdayCakeMeta, BirthdayCake, birthdayCakeDefaults),
  piece(daylightMapMeta, DaylightMap, daylightMapDefaults),
  piece(moonTonightMeta, MoonTonight, moonTonightDefaults),
  piece(speedDialMeta, SpeedDial, speedDialDefaults),
  piece(dataSkylineMeta, DataSkyline, dataSkylineDefaults),
  piece(instantPhotoMeta, InstantPhoto, instantPhotoDefaults),
  piece(nixieCountdownMeta, NixieCountdown, nixieCountdownDefaults),
  piece(poolRaceMeta, PoolRace, poolRaceDefaults),
  piece(marbleRunMeta, MarbleRun, marbleRunDefaults),
  piece(plugSocketMeta, PlugSocket, plugSocketDefaults),
  piece(goodDogMeta, GoodDog, goodDogDefaults),
  piece(cookieBitesMeta, CookieBites, cookieBitesDefaults),
  piece(streakGardenMeta, StreakGarden, streakGardenDefaults),
  piece(slideProjectorMeta, SlideProjector, slideProjectorDefaults),
  piece(bookshelfMeta, Bookshelf, bookshelfDefaults),
  piece(mistyValleyMeta, MistyValley, mistyValleyDefaults),
  piece(marbleArchMeta, MarbleArch, marbleArchDefaults),
  piece(quietCoastMeta, QuietCoast, quietCoastDefaults),
  piece(shieldDomeMeta, ShieldDome, shieldDomeDefaults),
  piece(alpineMeadowMeta, AlpineMeadow, alpineMeadowDefaults),
  piece(islandGroveMeta, IslandGrove, islandGroveDefaults),
  piece(cityParkMeta, CityPark, cityParkDefaults),
  piece(lightFibresMeta, LightFibres, lightFibresDefaults),
  piece(glassMindMeta, GlassMind, glassMindDefaults),
  piece(lilyPondMeta, LilyPond, lilyPondDefaults),
  piece(trackBikeMeta, TrackBike, trackBikeDefaults),
  piece(riverCabinMeta, RiverCabin, riverCabinDefaults),
  piece(grumpyPupMeta, GrumpyPup, grumpyPupDefaults),
  piece(ramenBowlMeta, RamenBowl, ramenBowlDefaults),
  piece(glassTilesMeta, GlassTiles, glassTilesDefaults),
  piece(loneTreeMeta, LoneTree, loneTreeDefaults),
  piece(duneEclipseMeta, DuneEclipse, duneEclipseDefaults),
  piece(orbitEarthMeta, OrbitEarth, orbitEarthDefaults),
  piece(pendantLampMeta, PendantLamp, pendantLampDefaults),
];

export const pieceBySlug = (slug: string) => PIECES.find((p) => p.meta.slug === slug);
