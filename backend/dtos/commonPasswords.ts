import { readFileSync } from "node:fs";
import { join } from "node:path";

const COMMON_PASSWORDS: Set<string> = new Set(
  readFileSync(
    join(import.meta.dirname, "../data/most-common-passwords.txt"),
    "utf-8",
  )
    .split("\n")
    .map((line) => line.trim().toLowerCase())
    .filter((line) => line.length > 0),
);

export function isCommonPassword(password: string): boolean {
  return COMMON_PASSWORDS.has(password.toLowerCase());
}
