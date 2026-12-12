# CueCam Studio — Impromptu Teleprompter

A browser-based live video teleprompter that overlays a translucent, customizable script directly over your webcam feed so you can read naturally while maintaining eye contact.

## Features

- **Live Webcam & Audio**: Streams your laptop camera and microphone (`getUserMedia`) with live device switching (`enumerateDevices`).
- **Real Video Recording**: Records your webcam + audio via `MediaRecorder` (`.webm` / `.mp4`) with live timer, in-browser preview, and one-click download.
- **Customizable Teleprompter**: Adjustable opacity (`25%–90%`), font size (`20px–42px`), WPM scroll speed (`80–220`), text mirroring, and click-to-jump lines.
- **Script Editor & Persistence**: Edit your session title and script lines in-app; all settings, script, and task queue items persist in `localStorage`.
- **Optional Gemini Live Cueing**: Add a Gemini API key (stored locally in `localStorage`) to generate next-line suggestions and expand talking points using `gemini-2.5-flash`.

## Keyboard Shortcuts

- `Space`: Play / pause auto-scroll
- `R`: Start / stop recording
- `M`: Mirror teleprompter text
- `↑` / `↓`: Step to previous / next script line
- `Esc`: Close open modals

## Run Locally

Serve the folder over HTTP (required for camera/microphone permissions in browsers):

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080`.
