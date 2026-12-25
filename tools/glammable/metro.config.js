const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");
const config = getDefaultConfig(__dirname);
const file = (p) => ({ type: "sourceFile", filePath: path.join(__dirname, p) });
config.resolver.resolveRequest = (ctx, name, platform) => {
  if (name === "@expo/vector-icons") return file("demo/icons.js");
  if (name === "expo-location") return file("demo/location.js");
  if (name === "@react-native-async-storage/async-storage") return file("demo/storage.js");
  if (name === "./supabase" && ctx.originModulePath.includes("/src/api/")) return file("demo/no-backend.js");
  // The app keeps its own history, so the browser's Back button still leaves the portfolio page.
  if (name.endsWith("/browserHistoryAdapter")) return file("node_modules/expo-router/build/global-state/browserHistoryAdapter.native.js");
  return ctx.resolveRequest(ctx, name, platform);
};
module.exports = config;
