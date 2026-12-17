import { supabase } from "./supabase";

const BUCKET_NAME = "wardrobe-images";
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const FILE_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function errorText(error) {
  return error instanceof Error ? error.message : String(error?.message ?? error);
}

function supabaseErrorText(error) {
  if (!error || typeof error !== "object") return errorText(error);

  const code = error.code ? ` code=${error.code}` : "";
  const message = error.message ? ` message=${error.message}` : "";
  const details = error.details ? ` details=${error.details}` : "";
  const hint = error.hint ? ` hint=${error.hint}` : "";
  return `${code}${message}${details}${hint}`.trim();
}

export function validateImageFile(file) {
  if (!file) return null;

  if (!Object.prototype.hasOwnProperty.call(FILE_TYPES, file.type)) {
    return "Choose a JPG, JPEG, PNG, or WEBP image.";
  }

  if (file.size > MAX_IMAGE_SIZE) {
    return "Each image must be 5 MB or smaller.";
  }

  return null;
}

export function validatePhotoFiles(photos = {}) {
  for (const [photoType, file] of Object.entries(photos)) {
    if (!file) continue;

    const validationError = validateImageFile(file);
    if (validationError) {
      const label = photoType === "wearing" ? "Wearing photo" : "Product photo";
      throw new Error(`${label}: ${validationError}`);
    }
  }
}

export function getPublicImageUrl(imagePath) {
  if (!imagePath) return "";

  const { data } = supabase.storage
    .from(BUCKET_NAME)
    .getPublicUrl(imagePath);
  return data.publicUrl;
}

export async function uploadItemPhotos(itemId, photos, onProgress) {
  validatePhotoFiles(photos);
  const entries = Object.entries(photos).filter(([, file]) => file);
  const uploadedPaths = [];
  const photoRecords = [];

  try {
    for (let index = 0; index < entries.length; index += 1) {
      const [photoType, file] = entries[index];
      const extension = FILE_TYPES[file.type];
      const path = `items/${itemId}/${photoType}/${crypto.randomUUID()}.${extension}`;
      const label = photoType === "wearing" ? "wearing photo" : "product photo";

      onProgress?.({
        message: `Uploading ${label} (${index + 1}/${entries.length})...`,
        completed: index,
        total: entries.length,
      });

      const { error } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(path, file, {
          cacheControl: "3600",
          contentType: file.type,
          upsert: false,
        });

      if (error) throw error;

      uploadedPaths.push(path);
      photoRecords.push({
        item_id: itemId,
        image_path: path,
        photo_type: photoType,
        caption: null,
        is_primary: true,
      });

      onProgress?.({
        message: `Uploaded ${label} (${index + 1}/${entries.length}).`,
        completed: index + 1,
        total: entries.length,
      });
    }

    onProgress?.({
      message: "Saving photo details...",
      completed: entries.length,
      total: entries.length,
    });

    const { error } = await supabase
      .from("item_photos")
      .insert(photoRecords);

    if (error) {
      console.error("Supabase item_photos insert failed:", {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
        payload: photoRecords,
      });
      throw error;
    }

    return photoRecords.map((photo) => ({
      ...photo,
      publicUrl: getPublicImageUrl(photo.image_path),
    }));
  } catch (error) {
    const cleanupErrors = [];

    if (uploadedPaths.length) {
      try {
        const { error: recordsError } = await supabase
          .from("item_photos")
          .delete()
          .eq("item_id", itemId)
          .in("image_path", uploadedPaths);
        if (recordsError) cleanupErrors.push(recordsError.message);
      } catch (cleanupError) {
        cleanupErrors.push(errorText(cleanupError));
      }

      try {
        const { error: storageError } = await supabase.storage
          .from(BUCKET_NAME)
          .remove(uploadedPaths);
        if (storageError) cleanupErrors.push(storageError.message);
      } catch (cleanupError) {
        cleanupErrors.push(errorText(cleanupError));
      }
    }

    const cleanupNotice = cleanupErrors.length
      ? ` Cleanup also failed: ${cleanupErrors.join("; ")}`
      : "";
    console.error(
      `Supabase photo save failed [${error?.code ?? "UNKNOWN"}]: ${
        error?.message ?? errorText(error)
      }`,
      { error, itemId, payload: photoRecords }
    );
    throw new Error(
      `Image upload failed:${supabaseErrorText(error)}.${cleanupNotice}`,
      { cause: error }
    );
  }
}
