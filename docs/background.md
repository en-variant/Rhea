# Background media

The optional video background is disabled by default. To enable it, add the licensed media files below to `public/media/` and set `NEXT_PUBLIC_BG_VIDEO=true` at build time:

- `bg-loop.webm`
- `bg-loop.mp4`

Video guidance: 1280x720, 8 to 10 seconds, a seamless loop, no audio, and 1.5 MB or less. Keep `bg-poster.svg` as the still fallback, or replace it with a project-owned/licensed poster. The example extraction command writes `bg-poster.jpg`; if using that output, update `posterPath` in `components/background/BackgroundMedia.tsx`.

Example commands:

```bash
ffmpeg -i in.mp4 -an -vf scale=1280:-2,fps=24 -c:v libx264 -crf 28 -movflags +faststart public/media/bg-loop.mp4
ffmpeg -i in.mp4 -an -vf scale=1280:-2,fps=24 -c:v libvpx-vp9 -b:v 0 -crf 38 public/media/bg-loop.webm
ffmpeg -i in.mp4 -frames:v 1 public/media/bg-poster.jpg
```

No background video source was supplied with this implementation, so no video is included. Before enabling the video flag, record its original source and license in both `README.md` and `docs/AI_USE_LOG.md`. Do not use a video without rights to distribute it.

`bg-poster.svg` is original vector artwork created for Rhea; it has no external image source. The CSS/SVG fallback is also original project artwork. Video playback is withheld for reduced-motion preferences, data-saving connections, viewports narrower than 700px, or media errors. A cream wash remains above either background.
