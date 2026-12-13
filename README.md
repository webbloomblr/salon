# Hills Boy Cut

A mobile-first website for a travelling unisex hairstylist in Bangalore. The React site handles enquiries and appointment requests. The Express API stores them in SQLite and gives the owner a password-protected dashboard at `/admin`.

## Local setup

Requires Node.js 24 LTS and npm.

1. From the repository root, run `npm ci`.
2. Copy `.env.example` to `.env` (`Copy-Item .env.example .env` in PowerShell or `cp .env.example .env` on macOS/Linux).
3. Set `ADMIN_PASSWORD` to a unique password of at least 12 characters. Leave `VITE_API_URL` blank for local development.
4. Run `npm run dev`. Open [the public site](http://localhost:5173) or [the owner dashboard](http://localhost:5173/admin). The API runs on port 4000 by default.

`npm run build` builds the static frontend into `frontend/dist`. To check the production build locally, run `npm start` and `npm run preview -w frontend` in separate terminals. The default preview URL is [localhost:4173](http://localhost:4173).

`npm test` starts an isolated in-memory API and checks simultaneous slot requests, owner authentication, rescheduling, cancellation and enquiries.

## Edit the website

The public site and API use [shared/site.js](shared/site.js). Rebuild the frontend and restart the API after editing it.

| Setting | What to change |
| --- | --- |
| Prices | Add rupee amounts to `services[].price` and `visitPrices`. Use `null` for an unset price and `0` for free. |
| Services | Edit names, descriptions and images in `services`. Keep existing IDs stable so saved bookings keep their service labels. |
| Locations and areas | Edit `locations` and `areas`. The listed neighbourhoods are initial examples. |
| Reels | Add three public Instagram Reel URLs under `reels[].url`. When a URL is blank, the card links to the Instagram profile. When set, the official embed loads near the viewport and a direct link stays visible. |
| Reviews | Replace the sample quotes and labels under `reviews` with approved customer reviews and set `reviewsAreExamples` to `false`. |
| Contact | Update `phone`, `whatsapp`, `instagram` and `instagramHandle`. The optional backend `WHATSAPP_NUMBER` variable overrides the number only for API-generated customer follow-up links. |
| Hours | Edit `slots` as local start times in 24-hour format. These initial times recur daily in Bangalore time and each slot accepts one party. Account for travel and larger parties when setting the schedule. |

The hero and hairstyle photos are AI-generated editorial illustrations. Replace them in `frontend/public/images` with approved client photography if available. The built-in image generator used a warm, low-light Bangalore barber scene for the hero and a three-panel editorial prompt showing a men’s taper, long women’s layers and a shaped beard for the service images.

<details>
<summary>Image generation prompts</summary>

**Hero and mobile crop**

Create a photorealistic premium editorial landscape hero photograph for a modern Bangalore home-visit barber website. Wide 3:2. On the center-right, close detail of a young adult South Asian man in black barber cape seated in profile facing left, clean textured dark crop and skin fade, while a second adult barber's hand uses black and brushed brass electric clippers at the temple, naturally posed and anatomically correct. Warm amber directional light on skin and faint dusty highlights, muted dark olive and black, elegant quiet dark residential background, slight 35mm film grain, real hair and skin texture. The left third fades into deep charcoal shadow, with most detail on right; dramatic but legible haircut. No text, no watermark, no logo, no collage.

**Service portraits**

A single seamless horizontal triptych image made from three different cinematic editorial photos, equal-width vertical panels side by side, no gutters and no text. Each panel a separate high-end hairstyling editorial portrait with a muted warm charcoal/brown palette and film grain, Indian subjects, dramatically lit against dark interiors. Left third: adult South Asian man in side profile showing textured dark crop and fresh taper fade. Middle third: woman seen from behind with long black softly waved layers falling over black cape. Right third: adult bearded South Asian man in three-quarter profile showing a crisp short beard and neatly combed textured hair. Each portrait independently centered in its own third, subject's head in top-middle, sufficient dark environment, stylish and natural. Three separate equal photos that will be cropped at one-third boundaries, no overlap, no decorative marks, no typography or logo. Landscape 3:2.

</details>

## Booking and messaging

- `POST /api/bookings` creates a pending booking and reserves its slot. Customers receive a booking reference and a WhatsApp link to follow up with the owner.
- `GET /api/availability?date=YYYY-MM-DD` lists available start times. The API checks Bangalore time even when the customer’s device uses another time zone.
- `POST /api/contact` saves an enquiry for the owner to read.
- `POST /api/admin/login` issues an eight-hour bearer session. `GET /api/admin/bookings`, `GET /api/admin/messages`, `PATCH /api/admin/bookings/:id` and `DELETE /api/admin/session` require that token. The dashboard signs out on refresh because it holds the token in memory.
- The owner can confirm, reschedule or cancel. Rescheduling moves the reservation and puts it back in pending status. Cancellation releases the old slot. The WhatsApp button opens a pre-filled customer message for the owner to review and send.
- Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` and `OWNER_EMAIL` for booking emails. Use port 587 with STARTTLS or 465 with `SMTP_SECURE=true`, as specified by your SMTP provider. Notification email includes a WhatsApp confirmation link. Unsent alerts remain in SQLite and retry on startup and every minute when SMTP is configured.
- The SQLite database holds private contact and address details. Keep it outside the frontend's public directory and back it up through SQLite's backup tooling.

## Deploy

### API on Render

1. Create a Node web service using the repository root. Set the build command to `npm ci --omit=dev` and the start command to `npm start`. Select Node.js 24.
2. Attach a persistent disk to the web service at `/var/data` and set `DATABASE_URL=/var/data/hills-boy-cut.sqlite`. Run one API instance with this SQLite database and the in-process email worker.
3. Set `NODE_ENV=production`, `ADMIN_PASSWORD`, the SMTP variables, and `CORS_ORIGINS` to the final frontend HTTPS origin. List any additional allowed origins comma-separated, without trailing slashes. Set `TRUST_PROXY_HOPS=1` when a single trusted Render proxy sits in front of Express. Use `/api/health` for the health check.
4. Deploy and copy the API’s HTTPS URL. Verify persistent disk and SMTP configuration in the hosting dashboard. [Render web services](https://render.com/docs/web-services) · [Render persistent disks](https://render.com/docs/disks)

### Frontend on Vercel

1. Import the repository. Keep the project root at the repository root so the npm lockfile and shared config are included. Set the framework preset to **Other**, install command to `npm ci`, build command to `npm run build` and output directory to `frontend/dist`.
2. Add `VITE_API_URL` with the Render API origin and `VITE_SITE_URL` with the public website origin. Set Node.js 24. The repository-root `vercel.json` routes `/admin` to the React app and sets its indexing header.
3. After deployment, test a booking, a duplicate request, a contact message and owner sign-in. Verify delivery of a booking alert in the owner’s inbox and open the customer confirmation link in WhatsApp without sending a test message to a real customer. [Vercel monorepo documentation](https://vercel.com/docs/monorepos)
