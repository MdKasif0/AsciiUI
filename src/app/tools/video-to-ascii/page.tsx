import type { Metadata } from "next";
import { TextLink } from "@/components/page/Page";
import { ToolPage } from "@/components/tools/ToolPage";
import { VideoTool, type Clip } from "@/components/tools/VideoTool";
import { pageMeta } from "@/lib/site";
import { toolBySlug } from "@/lib/tools";
import { DOWNLOAD_MB } from "@/tools/video/python";

export const metadata: Metadata = pageMeta({ title: "Video to ASCII art converter, free and private", description: toolBySlug("video-to-ascii").description, path: "/tools/video-to-ascii/" });

/** Painted for AsciiUI, by scripts/video-samples.ts. */
const CLIPS: Clip[] = [
  { name: "pup", label: "Pup", src: "/video/pup.mp4", picture: "/video/pup.webp", alt: "A grumpy puppy in a red jumper" },
  { name: "koi", label: "Koi", src: "/video/koi.mp4", picture: "/video/koi.webp", alt: "Koi swimming between lily pads and lotus flowers" },
  { name: "ramen", label: "Ramen", src: "/video/ramen.mp4", picture: "/video/ramen.webp", alt: "Steam rising from a bowl of ramen" },
];

const STEPS = [
  ["Drop a video", "An MP4, MOV or WebM of up to a minute. It opens in this tab and starts playing as characters at once."],
  ["Pick a look", "Six looks, each drawn from your own frame. Then set how many characters, the contrast, the texture and the colours."],
  ["Take it", "Save a video, a web page that plays by itself, a picture or plain text. Or run the same Python file in your terminal."],
] as const;

const FAQ = [
  ["Is my video uploaded anywhere?", "No. Your browser reads the file and Python converts it, both in this tab. Nothing is sent to a server, and it is gone when you close the tab."],
  ["Is it really Python?", <>Yes. The page runs CPython, built for browsers by the Pyodide project, with NumPy. It loads <TextLink href="/python/ascii_video.py">ascii_video.py</TextLink>, a file you can read, download and use in your own projects.</>, "Yes. The page runs CPython, built for browsers by the Pyodide project, with NumPy. It loads ascii_video.py, a file you can read, download and use in your own projects."],
  ["Why does it take a moment to start?", `Python and NumPy are about ${DOWNLOAD_MB} MB, and your browser fetches them the first time you open this page. After that it keeps them, so the tool starts much faster.`],
  ["How does it choose the characters?", "Sharp compares every part of the picture with the shape of each character on your keyboard and takes the closest one, so edges and curves survive. Outline follows the edges, Braille draws eight dots in each character, and Blocks fills quarters."],
  ["Does the saved video keep its sound?", "In Chrome and Edge, yes. Some browsers, Safari among them, do not hand a video's sound over, so there the file is silent."],
  ["Which videos can I use?", "MP4, MOV and WebM, up to 60 seconds and up to 1080p. If a MOV does not open, export it as MP4 (H.264): some hold a codec that only Safari can play."],
] as const;

export default function VideoToAsciiPage() {
  return (
    <ToolPage slug="video-to-ascii" title={<>Video to <span className="text-accent">ASCII</span></>} lede="Drop in a clip and watch it play in characters. Python does the work, in your own browser." steps={STEPS} faq={FAQ}>
      <VideoTool clips={CLIPS} />
    </ToolPage>
  );
}
