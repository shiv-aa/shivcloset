import { supabase } from "./supabase";
import {
  getPublicImageUrl,
  uploadItemPhotos,
  validatePhotoFiles,
} from "./imageService";

function mapItem(row) {
  const category = Array.isArray(row.categories)
    ? row.categories[0]
    : row.categories;
  const subcategory = Array.isArray(row.subcategories)
    ? row.subcategories[0]
    : row.subcategories;
  const photos = (row.item_photos ?? []).map((photo) => ({
    ...photo,
    publicUrl: getPublicImageUrl(photo.image_path),
  }));
  const primaryPhoto = (photoType) =>
    photos.find((photo) => photo.photo_type === photoType && photo.is_primary) ??
    photos.find((photo) => photo.photo_type === photoType);
  const productPhoto = primaryPhoto("product");
  const wearingPhoto = primaryPhoto("wearing");

  return {
    ...row,
    id: String(row.id),
    categoryId: row.category_id == null ? "" : String(row.category_id),
    subcategoryId:
      row.subcategory_id == null ? "" : String(row.subcategory_id),
    category: category?.name ?? row.category ?? "",
    subcategory: subcategory?.name ?? row.subcategory ?? "",
    image: productPhoto?.publicUrl ?? "",
    wearingImage: wearingPhoto?.publicUrl ?? "",
    photos,
  };
}

function nullableText(value) {
  return value?.trim() || null;
}

export async function getItems() {
  const { data, error } = await supabase
    .from("items")
    .select(`
      id,
      name,
      category_id,
      subcategory_id,
      description,
      status,
      categories (name),
      subcategories (name),
      item_photos (image_path, photo_type, is_primary)
    `);

  if (error) {
    throw error;
  }

  return data.map(mapItem);
}

export async function createItem(item) {
  const name = item.name?.trim();

  if (!name || !item.categoryId) {
    throw new Error("Item name and category are required.");
  }

  const { data, error } = await supabase
    .from("items")
    .insert({
      name,
      category_id: item.categoryId,
      subcategory_id: item.subcategoryId || null,
      description: nullableText(item.description),
      status: item.status,
    })
    .select(`
      id,
      name,
      category_id,
      subcategory_id,
      description,
      status
    `)
    .single();

  if (error) {
    console.error("Supabase items insert failed:", {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    });
    throw error;
  }

  return mapItem({
    ...data,
    category: item.category,
    subcategory: item.subcategory,
  });
}

export async function deleteItem(itemId) {
  const { error } = await supabase
    .from("items")
    .delete()
    .eq("id", itemId);

  if (error) {
    console.error("Supabase item delete failed:", {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
      itemId,
    });
    throw error;
  }
}

export async function updateItem(item) {
  const name = item.name?.trim();

  if (!item.id || !name || !item.categoryId) {
    throw new Error("Item id, name and category are required.");
  }

  const { data, error } = await supabase
    .from("items")
    .update({
      name,
      category_id: item.categoryId,
      subcategory_id: item.subcategoryId || null,
      description: nullableText(item.description),
      status: item.status,
    })
    .eq("id", item.id)
    .select(`
      id,
      name,
      category_id,
      subcategory_id,
      description,
      status
    `)
    .single();

  if (error) {
    console.error("Supabase item update failed:", {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
      itemId: item.id,
    });
    throw error;
  }

  return mapItem({
    ...data,
    category: item.category,
    subcategory: item.subcategory,
  });
}

export async function updateItemWithPhotos(item, photos, onProgress) {
  validatePhotoFiles(photos);
  const selectedTypes = Object.entries(photos ?? {})
    .filter(([, file]) => file)
    .map(([photoType]) => photoType);

  const updatedItem = await updateItem(item);
  if (!selectedTypes.length) return updatedItem;

  const { data: oldPhotos, error: oldPhotosError } = await supabase
    .from("item_photos")
    .select("image_path, photo_type")
    .eq("item_id", updatedItem.id)
    .in("photo_type", selectedTypes);

  if (oldPhotosError) {
    console.error("Supabase old item_photos lookup failed:", {
      code: oldPhotosError.code,
      message: oldPhotosError.message,
      details: oldPhotosError.details,
      hint: oldPhotosError.hint,
      itemId: updatedItem.id,
      selectedTypes,
    });
    throw oldPhotosError;
  }

  const { error: deleteRecordsError } = await supabase
    .from("item_photos")
    .delete()
    .eq("item_id", updatedItem.id)
    .in("photo_type", selectedTypes);

  if (deleteRecordsError) {
    console.error("Supabase old item_photos delete failed:", {
      code: deleteRecordsError.code,
      message: deleteRecordsError.message,
      details: deleteRecordsError.details,
      hint: deleteRecordsError.hint,
      itemId: updatedItem.id,
      selectedTypes,
    });
    throw deleteRecordsError;
  }

  const oldPaths = (oldPhotos ?? []).map((photo) => photo.image_path);
  if (oldPaths.length) {
    const { error: removeError } = await supabase.storage
      .from("wardrobe-images")
      .remove(oldPaths);
    if (removeError) {
      console.error("Supabase old image removal failed:", {
        code: removeError.code,
        message: removeError.message,
        details: removeError.details,
        hint: removeError.hint,
        paths: oldPaths,
      });
      throw removeError;
    }
  }

  const uploadedPhotos = await uploadItemPhotos(
    updatedItem.id,
    photos,
    onProgress
  );
  return {
    ...updatedItem,
    image:
      uploadedPhotos.find((photo) => photo.photo_type === "product")?.publicUrl ??
      updatedItem.image,
    wearingImage:
      uploadedPhotos.find((photo) => photo.photo_type === "wearing")?.publicUrl ??
      updatedItem.wearingImage,
    photos: uploadedPhotos,
  };
}

export async function createItemWithPhotos(item, photos, onProgress) {
  validatePhotoFiles(photos);
  const selectedPhotos = Object.values(photos ?? {}).some(Boolean);

  onProgress?.({
    message: "Saving item...",
    completed: 0,
    total: selectedPhotos ? Object.values(photos).filter(Boolean).length : 0,
  });

  const createdItem = await createItem(item);
  if (!selectedPhotos) return createdItem;

  try {
    const uploadedPhotos = await uploadItemPhotos(
      createdItem.id,
      photos,
      onProgress
    );
    const productPhoto = uploadedPhotos.find(
      (photo) => photo.photo_type === "product"
    );
    const wearingPhoto = uploadedPhotos.find(
      (photo) => photo.photo_type === "wearing"
    );

    return {
      ...createdItem,
      image: productPhoto?.publicUrl ?? "",
      wearingImage: wearingPhoto?.publicUrl ?? "",
      photos: uploadedPhotos,
    };
  } catch (uploadError) {
    const uploadMessage =
      uploadError instanceof Error
        ? uploadError.message
        : String(uploadError?.message ?? uploadError);

    try {
      await deleteItem(createdItem.id);
    } catch (rollbackError) {
      const rollbackMessage =
        rollbackError instanceof Error
          ? rollbackError.message
          : String(rollbackError?.message ?? rollbackError);
      throw new Error(
        `${uploadMessage} The new item could not be rolled back: ${rollbackMessage}`,
        { cause: rollbackError }
      );
    }

    throw new Error(`${uploadMessage} The new item record was removed.`, {
      cause: uploadError,
    });
  }
}
