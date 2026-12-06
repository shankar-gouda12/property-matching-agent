# Property Matching Agent — Frontend

The frontend is a Next.js application in this directory. From `frontend/`, install dependencies with `npm install`, start the local development server with `npm run dev`, and open <http://localhost:3000>. Run `npm run lint` and `npm run build` to validate changes.

## Deploying on Vercel

This repository keeps the Next.js app in `frontend/`. Configure the Vercel project as follows:

1. Connect the GitHub repository `shankar-gouda12/property-matching-agent`.
2. Set the **Production Branch** to `main`.
3. Set **Root Directory** to `frontend` (not the repository root).
4. Use the Next.js framework preset, `npm install` for install, and `npm run build` for build. The output directory should be managed by Next.js.
5. Add `NEXT_PUBLIC_API_BASE_URL` to the Vercel environment variables for Production and Preview. Set it to the deployed backend API base URL, including `/api` (for example, `https://api.example.com/api`). Do not use `localhost` for a deployed frontend.
6. Deploy a commit on `main`. In **Deployments**, confirm the Production deployment was built from that commit and is marked **Ready**. Confirm the production domain is assigned to that deployment.

If GitHub has the commit but Vercel has not created a deployment, check the project's Git connection, Production Branch, and any Ignored Build Step configuration. If the deployment is Ready but the site is unchanged, verify its source commit and project domain; redeploy the intended commit with the build cache cleared if needed.

The backend must also allow requests from the deployed frontend origin in its CORS configuration.
