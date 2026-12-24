import "server-only";

type ServerEnvName = "HOST_PASSWORD" | "ROOM_ADMIN_SECRET" | "BLOB_READ_WRITE_TOKEN";

export function readServerEnv(name: ServerEnvName) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}
