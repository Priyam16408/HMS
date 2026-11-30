import { randomUUID } from "node:crypto";

const signatures = [
  {
    mimeType: "application/pdf",
    extension: ".pdf",
    matches(buffer) {
      return buffer.length >= 5 && buffer.subarray(0, 5).toString("ascii") === "%PDF-";
    }
  },
  {
    mimeType: "image/png",
    extension: ".png",
    matches(buffer) {
      return buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    }
  },
  {
    mimeType: "image/jpeg",
    extension: ".jpg",
    matches(buffer) {
      return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    }
  }
];

export function inspectDocument(buffer) {
  return signatures.find((signature) => signature.matches(buffer)) || null;
}

export function createStorageName(extension) {
  return `${randomUUID()}${extension}`;
}

export function sanitizeOriginalName(value) {
  const basename = value.replace(/\\/g, "/").split("/").pop()
    .replace(/[\u0000-\u001f\u007f]/g, "").trim();
  return basename.slice(0, 200) || "patient-document";
}
