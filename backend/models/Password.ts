import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
const CryptoLib = { randomBytes, scrypt, timingSafeEqual };
import { promisify } from "node:util";

const scryptAsync = promisify(CryptoLib.scrypt) as (
  password: string,
  salt: Buffer,
  keyLength: number,
) => Promise<Buffer>;

const SALT_LENGTH = 16;
const KEY_LENGTH = 64;

// stored as "scrypt$<salt hex>$<key hex>"
const Password = {
  hash: async (password: string): Promise<string> => {
    const salt = CryptoLib.randomBytes(SALT_LENGTH);
    const key = await scryptAsync(password, salt, KEY_LENGTH);
    return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
  },

  verify: async (password: string, storedHash: string): Promise<boolean> => {
    const [algorithm, saltHex, keyHex] = storedHash.split("$");
    if (algorithm !== "scrypt" || !saltHex || !keyHex) return false;

    const expectedKey = Buffer.from(keyHex, "hex");
    const key = await scryptAsync(
      password,
      Buffer.from(saltHex, "hex"),
      expectedKey.length,
    );
    return CryptoLib.timingSafeEqual(key, expectedKey);
  },
};

export default Password;
