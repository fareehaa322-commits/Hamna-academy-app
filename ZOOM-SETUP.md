# Zoom live classes — setup (one-time, academy owner)

Code is wired end-to-end. The only missing piece is the academy Zoom
credentials on the server. Until they are added, Start/Join honestly
shows "Zoom setup required" and no fake link is created.

## 1. Create the Zoom app (5 minutes)
1. Go to https://marketplace.zoom.us/ and sign in with the academy
   Zoom account.
2. Develop > Build App > **Server-to-Server OAuth** > Create.
   Name it e.g. "HAMNA Academy".
3. Add scope: `meeting:write:meeting:admin`
   (if shown as granular scopes, also allow creating meetings for
   the account owner).
4. Activate the app.
5. On the app page you will see: **Account ID**, **Client ID**,
   **Client Secret**. Do NOT send these in chat/WhatsApp or screenshot
   them.

## 2. Add them to Supabase (securely, yourself)
1. Open https://supabase.com/dashboard/project/ibwmivrnruzjcarxyhop/settings/functions
   (Edge Functions > Secrets).
2. Add three secrets, exactly these names:
   - `ZOOM_ACCOUNT_ID`
   - `ZOOM_CLIENT_ID`
   - `ZOOM_CLIENT_SECRET`
3. Save. No redeploy needed.

## 3. Test
Open the app > Zoom Integration: it should show "Zoom connected".
Then My Classes > Start Class (teacher) creates the meeting on the
academy Zoom account and opens Zoom as host; the student taps Join
and enters the same meeting (waiting room on). One meeting per class,
no duplicates.

Note: a free Zoom Basic account limits group meetings to 40 minutes.
For longer classes, the academy Zoom account needs a paid plan.

## Per-teacher Zoom (in-app)
Each teacher can connect their OWN Zoom account inside the app:
Zoom screen > "Connect your own Zoom" > paste Account ID, Client ID,
Client Secret from their own Server-to-Server OAuth app. The backend
verifies the keys with Zoom, stores them encrypted in Supabase Vault,
and never shows them back. That teacher's classes are then created on
their own Zoom; teachers who have not connected one fall back to the
academy Zoom account above. Teachers can update or disconnect their
keys any time from the same screen.
