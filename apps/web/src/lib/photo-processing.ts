import "server-only";
import exifr from "exifr";
import heicConvert from "heic-convert";
import sharp from "sharp";
import { YEAR_MAX, YEAR_MIN, type Pin } from "@which-christmas/shared";

const MAX_EDGE_PX = 1600;
const WEBP_QUALITY = 82;

export type AnswerSuggestion = { year: number | null; pin: Pin | null };

/**
 * Turns an uploaded original into the stored game image: rotated upright, at most 1600 px on the
 * long edge, WebP at quality 82, with every bit of metadata removed. GPS and date are read first
 * and only come back as suggestions for the host.
 */
export async function processUploadedPhoto(original: Buffer) {
  const suggestion = await readAnswerSuggestion(original);
  const decodable = isHeic(original) ? await convertHeicToJpeg(original) : original;

  const webp = await sharp(decodable)
    .rotate()
    .resize({ width: MAX_EDGE_PX, height: MAX_EDGE_PX, fit: "inside", withoutEnlargement: true })
    .webp({ quality: WEBP_QUALITY })
    .toBuffer();

  return { webp, suggestion };
}

async function readAnswerSuggestion(original: Buffer): Promise<AnswerSuggestion> {
  const metadata = (await exifr
    .parse(original, { gps: true, pick: ["DateTimeOriginal", "CreateDate", "latitude", "longitude"] })
    .catch(() => null)) as {
    DateTimeOriginal?: Date;
    CreateDate?: Date;
    latitude?: number;
    longitude?: number;
  } | null;

  const takenAt = metadata?.DateTimeOriginal ?? metadata?.CreateDate;
  const takenYear = takenAt instanceof Date ? takenAt.getFullYear() : null;
  const hasGps = typeof metadata?.latitude === "number" && typeof metadata?.longitude === "number";

  return {
    year: takenYear && takenYear >= YEAR_MIN && takenYear <= YEAR_MAX ? takenYear : null,
    pin: hasGps ? { lat: metadata.latitude!, lng: metadata.longitude! } : null,
  };
}

function isHeic(file: Buffer) {
  const brand = file.subarray(8, 12).toString("ascii");
  return file.subarray(4, 8).toString("ascii") === "ftyp" && ["heic", "heix", "mif1", "msf1"].includes(brand);
}

async function convertHeicToJpeg(heic: Buffer) {
  const jpeg = await heicConvert({ buffer: heic, format: "JPEG", quality: 0.92 });
  return Buffer.from(jpeg);
}
