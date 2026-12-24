import { randomBytes } from "node:crypto";
import { stdin, stdout } from "node:process";
import bcrypt from "bcryptjs";

function readHidden(prompt) {
  return new Promise((resolve, reject) => {
    if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
      reject(new Error("Run this command in an interactive terminal."));
      return;
    }

    let value = "";
    stdout.write(prompt);
    stdin.setRawMode(true);
    stdin.resume();

    const finish = (error) => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.removeListener("data", onData);
      stdout.write("\n");
      if (error) reject(error);
      else resolve(value);
    };

    const onData = (chunk) => {
      for (const character of chunk.toString()) {
        if (character === "\u0003") {
          finish(new Error("Password setup cancelled."));
          return;
        }
        if (character === "\r" || character === "\n") {
          finish();
          return;
        }
        if (character === "\u007f" || character === "\b") {
          value = value.slice(0, -1);
          continue;
        }
        if (character >= " ") value += character;
      }
    };

    stdin.on("data", onData);
  });
}

try {
  const password = await readHidden("New admin password (minimum 12 characters): ");
  const confirmation = await readHidden("Confirm admin password: ");

  if (password.length < 12 || Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("Use a password of 12 to 72 UTF-8 bytes.");
  }
  if (password !== confirmation) {
    throw new Error("Passwords do not match.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const adminJwtSecret = randomBytes(32).toString("base64url");
  const customerJwtSecret = randomBytes(32).toString("base64url");
  stdout.write(
    `ADMIN_PASSWORD_HASH=${passwordHash}\nADMIN_JWT_SECRET=${adminJwtSecret}\nJWT_SECRET=${customerJwtSecret}\n`,
  );
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
