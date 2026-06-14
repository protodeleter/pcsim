# PcSim

Interactive switch-level digital circuit simulator and visual learning workspace.

## Deploy to GitHub Pages

1. Push the project to GitHub.
2. Go to repository **Settings -> Pages**.
3. Set **Source** to **GitHub Actions**.
4. Push to the `main` branch, or run the **Deploy to GitHub Pages** workflow manually.
5. Open the URL shown in the deployment summary.

The workflow builds the Vite app with:

```bash
BASE_PATH=/${{ github.event.repository.name }}/ npm run build
```

For a normal project repository, the Pages URL is usually:

```text
https://USERNAME.github.io/REPOSITORY_NAME/
```

That means Vite needs `BASE_PATH=/REPOSITORY_NAME/` so generated asset URLs resolve correctly.

For a user or organization site repository named `USERNAME.github.io`, use `BASE_PATH=/` instead of `BASE_PATH=/REPOSITORY_NAME/`.

Local development still uses the default `/` base:

```bash
npm run dev
```
