// The live/test switch beside the language picker. Test reads and writes a separate database; the account stays real.
export const ENV_COOKIE = "aiaetar_env";
export const ENV_HEADER = "X-Aiaetar-Environment";
export type DataEnvironment = "live" | "test";
