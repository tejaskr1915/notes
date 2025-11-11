
Running locally:
1. npm install
2. npm start
- The app uses IndexedDB (idb-keyval) to save notes locally. No backend required for this starter.
- To add server sync later, create APIs to GET/POST notes and implement sync logic.

Files of interest:
- src/App.js             -> main UI + logic
- src/registerServiceWorker.js and src/sw.js -> PWA offline cache skeleton
- public/index.html

Notes on production:
- When building, ensure service worker path is served from root (copy sw.js to build root).
- For server-side search and sync, connect to a backend (Spring Boot + ElasticSearch) and replace idb-keyval usage.
