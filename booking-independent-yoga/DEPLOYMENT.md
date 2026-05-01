# Deployment

Recommended targets:

- Vercel: `npm run build`, then `vercel --prod`
- Netlify: `npm run build`, then `netlify deploy --prod --dir=dist`
- Docker: serve `dist/` behind nginx or a static file server

Local commands:

- Dev: `npm run dev`
- Build: `npm run build`
