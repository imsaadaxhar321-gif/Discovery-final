# Local Server Walkthrough

This project is a static site with no build step. To run it locally with full functionality:

## 1. Start the Server

From the project root (`c:\Projects\Discovery final`), run:

```bash
npm start
```

or for development with auto-restart:

```bash
npm run dev
```

The server will start at `http://localhost:3000`.

## 2. Server Features

- Serves static files (HTML, JS, CSS, images)
- Handles clean URLs (e.g., `/about` -> `about.html`)
- Returns 404 with custom 404.html page
- Supports all asset types referenced in the site
- Zero-dependency implementation (uses only Node.js built-in modules)

## 3. Project Structure

```
Discovery final/
├── index.html          # Main entry point
├── server.js           # Local server script (auto-generated)
├── package.json        # Now includes "start" and "dev" scripts
├── server.js           # Zero-dependency static server
└── assets/             # All CSS, JS, images, etc.
```

## 4. Accessing the Site

Open your browser and navigate to:

> **http://localhost:3000**

You should see the full Discovery website functioning locally.

## 5. Troubleshooting

- If you see CORS or network errors, ensure the server is running.
- If assets are missing, verify file paths in HTML references.
- To stop the server, press `Ctrl+C` in the terminal.
