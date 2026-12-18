# MyApp

Hungarian and English fitness and cycle tracking app with workout logging,
daily check-ins, recommendations, statistics and challenges.

- `mobile/` – React Native app
- `backend/` – Node.js API
- `shared/` – shared rules and utilities

## Run locally

```sh
cd backend && npm install && npm start
cd mobile && npm install && bundle install
cd mobile/ios && bundle exec pod install
cd ../.. && npx react-native run-ios
```

The backend runs at `http://localhost:8000` and requires Node.js 22.9 or newer.

## Tests

```sh
cd backend && npm test
cd mobile && npm test && npx tsc --noEmit && npm run lint
```
