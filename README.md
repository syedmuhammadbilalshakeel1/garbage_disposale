<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>
# Saaf Karachi
 
A centralized waste and sewerage management app for Karachi.
 
## Problem
 
Karachi faces serious garbage and sewerage problems. Updates about garbage work are often shared as photos on WhatsApp, which makes it hard to keep records, assign responsibility, confirm that work was done and follow a complaint until it is resolved.
 
## Solution
 
Saaf Karachi brings citizens, volunteers, collectors and the administrator into one system.
 
| Role | What they do |
|---|---|
| Admin | Monitors the system, creates collector accounts and assigns collection places and days |
| Collector | Views assigned work and uploads photo updates |
| Citizen | Reports garbage or sewerage problems, receives truck alerts and views heat-safety information |
| Volunteer | Claims garbage cleanup tasks and uploads a photo after cleaning |
 
Sewerage problems are reported by citizens and tracked until resolved. Volunteers do not handle sewerage work.
 
## Technology
 
Android (Kotlin, Jetpack Compose), Firebase Authentication, Cloud Firestore, Firebase Storage, Cloud Messaging and Cloud Functions.
 
## Demo Login
 
| Role | Email | Password |
|---|---|---|
| Citizen | saim@gmail.com | saim123 |
| Collector | yousuf@gmail.com | yousuf123 |
 
You can also register your own citizen or volunteer account in the app.
 
## Admin Login
 
The admin signs in with **Sign in with Google**, using one authorized Gmail account. No other account can open the admin screens. The admin password is never stored in the app or shared here.
 
The admin can monitor reports, create collector accounts, assign collection places and days, and manage areas, trucks and water/shade points.
 
These are demo accounts for testing only. Please do not enter real personal information.


 
# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/a8a9c092-d157-47f8-aede-bf000c9a3660

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`
