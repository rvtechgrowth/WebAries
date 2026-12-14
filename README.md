# WebAries website

The website for WebAries, a creative digital growth agency in Chandigarh: video production and editing, digital marketing, web development and creative design.

It is a small Node.js site with a built-in admin panel for changing the videos, work samples, text and SEO settings.

## Run it locally

You need Node.js 20 or newer, and ffmpeg for processing uploaded videos.

```
npm install
npm start
```

Then open http://localhost:5173. The admin panel is at http://localhost:5173/admin.

On the first run the server creates a `.env` file with an admin password (`ADMIN_PASSWORD`) and a session secret. This file stays on your computer and is never committed. You can change the password inside the admin panel.

## Where things are

- `server.js`: the web server and admin API
- `src/`: page rendering, content storage, login, media processing
- `public/`: styles, scripts, fonts, images, the admin panel and uploaded media
- `data/content.json`: everything the admin panel edits
