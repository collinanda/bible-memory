# iPhone testing preview

Cloudflare Pages serves the `preview` branch. Set the build command to
`node phone-preview/build.mjs` and the output directory to `phone-preview/dist`,
using the repository root as the build root. Set `main` as the production
branch with automatic production deployments disabled. Limit automatic
preview deployments to `preview` and enable the Pages preview access policy
before sharing the branch URL.

Open the protected branch URL on the iPhone in Safari. Use Share, Add to Home
Screen, then Open as Web App. The test screen indicates whether it opened in
standalone mode. Return to the Home Screen and reopen the app to pick up a
new deployment.

To check the page locally, run `node phone-preview/build.mjs` and serve
`phone-preview/dist` with a static web server.
