# What's for Dinner

Live app: https://tid-group-jnlm.github.io/WhatsForDinner/

The live app is built from the `development` branch, which is the main branch of this repo. Every push to `development` deploys it automatically to GitHub Pages.

## Run it locally

You need Node 20, 22 or 24.

```
git clone https://github.com/TID-Group-JNLM/WhatsForDinner.git
cd WhatsForDinner
npm install
npm run dev
```

Then open the link it prints.

## Back4App

The app uses Back4App as its backend. The connection is set up in `src/services/parse.js`, and you don't need a `.env` file or any keys to run the app.

The Cloud Code is in `back4app/cloud/main.js` and is already deployed. To deploy it again, use the Back4App `b4a` CLI with an account key that has access to the app, and run `b4a deploy` from the `back4app` folder.
