// A visitor's real location is never asked for: "you" are in Covent Garden.
export const Accuracy = { Balanced: 3 };
export const requestForegroundPermissionsAsync = async () => ({ status: "granted" });
export const getCurrentPositionAsync = async () => ({ coords: { latitude: 51.5115, longitude: -0.1255 } });
