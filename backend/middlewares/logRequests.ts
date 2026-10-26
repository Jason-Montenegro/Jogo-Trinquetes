import { type Request, type Response, type NextFunction } from "express";
import fs from "node:fs/promises";
import { dirname, join } from "node:path";

const LOG_FILE_PATH = join(import.meta.dirname, "../logs/requests.log");

// a failed write is reported but never breaks the request or the server
const writeLog = (line: string) => {
  console.log(line);
  fs.appendFile(
    LOG_FILE_PATH,
    `${new Date().toISOString()} ${line}\n`,
    "utf8",
  ).catch((error) => console.error("Could not write request log", error));
};

export function logRequestsMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const start = performance.now();
  writeLog(`--> ${req.method} ${req.originalUrl}`);

  res.on("finish", () => {
    const ms = (performance.now() - start).toFixed(1);
    writeLog(`<-- ${req.method} ${req.originalUrl} ${res.statusCode} ${ms}ms`);
  });

  next();
}

// appendFile creates the file, but not the folder it lives in
export async function initializeLogFile() {
  await fs.mkdir(dirname(LOG_FILE_PATH), { recursive: true });
}
