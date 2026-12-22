# OncoSync

An open look at whether APOC1 predicts pancreatic cancer survival, using real public patient data. Research prototype, not for clinical use.

Four screens: Start here (practice tasks on made-up records), Dashboard, Survival (Kaplan-Meier, log-rank, Cox) and Methods & sources.

Expression and survival analyses use the public NCBI GEO series GSE62452. See [GEO.md](GEO.md) for the source, ingestion and checks.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://oncosync.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/d1653a37-7627-466c-ab5d-18efbb54de3e).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
