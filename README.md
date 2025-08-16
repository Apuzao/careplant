# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Development build (to avoid Expo Go limitations)

Android:

1. Set your app IDs in `app.json` (replace placeholders):
   - `android.package`: e.g. `com.yourcompany.careplant`
   - `ios.bundleIdentifier`: e.g. `com.yourcompany.careplant`
2. Login to Expo EAS (one-time):
   ```powershell
   npm run eas:login
   ```
3. Build a development client APK:
   ```powershell
   npm run build:dev:android
   ```
   When it finishes, download the APK from the EAS build page and install it on your device or emulator.
4. Start Metro for the dev client:
   ```powershell
   npm run start:dev
   ```
   Then open the installed app and scan the QR or connect to the bundler.

iOS (requires macOS + Xcode or an Apple device account):

1. Ensure `ios.bundleIdentifier` is set in `app.json`.
2. Build a development client for iOS:
   ```powershell
   npm run build:dev:ios
   ```
   Follow EAS prompts to configure credentials. Install the dev client via TestFlight or direct install.

Once using a development build, local notifications and other native modules will work without the Expo Go push warning.

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
