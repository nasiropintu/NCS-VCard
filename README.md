# Visiting Card Studio

A browser, Android, and Windows app for designing two sided visiting cards. Edit contact details, add custom text, choose layouts and fonts, upload a logo, save projects locally, export/import project JSON, download a vCard, and print or save the card as a PDF.

## Run on your computer

Install Node.js 20 or newer, then run:

```sh
npm install
npm start
```

## Create a version release

Every pushed change to `package.json` builds both apps and stores them as GitHub Actions artifacts. To publish them on a GitHub Release too, update the version in `package.json`, commit and push the change, then create and push a matching version tag. For example, for version `1.0.1`:

```sh
git tag v1.0.1
git push origin v1.0.1
```

GitHub Actions builds a Windows portable `.exe` and an Android `.apk`, saves both as workflow artifacts, and attaches both files to the GitHub Release for the tag. The Android APK is debug-signed for direct installation; a Play Store release needs a separately configured release signing key.

## GitHub Pages

The existing Pages workflow publishes the browser app from the `main` branch. In repository settings, set Pages source to **GitHub Actions**.
