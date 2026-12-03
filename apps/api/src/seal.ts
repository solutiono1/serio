/**
 * AES-256-GCM sealing for preimages. The key never leaves the API process, and the sealed value
 * is all that is stored, so a database dump does not reveal a preimage that can move funds.
 */
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { config } from "./config";

export type Sealed = {
  ct: string;
  iv: string;
  tag: string;
};

export function sealSecret(plain: string): Sealed {
  const key = Buffer.from(config.preimageSealKey, "hex");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ct = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return {
    ct: ct.toString("hex"),
    iv: iv.toString("hex"),
    tag: cipher.getAuthTag().toString("hex"),
  };
}

export function unsealSecret(sealed: Sealed): string {
  const key = Buffer.from(config.preimageSealKey, "hex");
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(sealed.iv, "hex"));
  decipher.setAuthTag(Buffer.from(sealed.tag, "hex"));
  return Buffer.concat([
    decipher.update(Buffer.from(sealed.ct, "hex")),
    decipher.final(),
  ]).toString("utf8");
}
