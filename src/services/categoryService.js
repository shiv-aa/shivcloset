
import { supabase } from "./supabase";

function normalizedName(name) {
  const normalized = name?.trim();
  if (!normalized) {
    throw new Error("A name is required.");
  }
  return normalized;
}

function categoryError(error, fallback) {
  console.error(fallback, {
    code: error?.code,
    message: error?.message,
    details: error?.details,
    hint: error?.hint,
  });
  return new Error(error?.message?.trim() || fallback);
}

async function nextSortOrder(table, categoryId) {
  let query = supabase
    .from(table)
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1);

  if (categoryId) {
    query = query.eq("category_id", categoryId);
  }

  const { data, error } = await query.maybeSingle();
  if (error) {
    throw categoryError(error, "Unable to determine the next category position.");
  }

  return (data?.sort_order ?? 0) + 1;
}

export async function getCategories() {
  const { data, error } = await supabase
    .from("categories")
    .select(`
      id,
      name,
      sort_order,
      subcategories (
        id,
        name,
        sort_order
      )
    `)
    .order("sort_order", { ascending: true })
    .order("sort_order", {
      referencedTable: "subcategories",
      ascending: true,
    });

  if (error) {
    console.error("Error fetching categories:", error);
    throw error;
  }

  return data.map((category) => ({
    ...category,
    id: String(category.id),
    subcategories: (category.subcategories ?? []).map((subcategory) => ({
      ...subcategory,
      id: String(subcategory.id),
    })),
  }));
}

export async function createCategory(name) {
  const normalized = normalizedName(name);
  const sortOrder = await nextSortOrder("categories");
  const { data, error } = await supabase
    .from("categories")
    .insert({ name: normalized, sort_order: sortOrder })
    .select("id, name, sort_order")
    .single();

  if (error) {
    throw categoryError(error, "Unable to create the category.");
  }

  return {
    ...data,
    id: String(data.id),
    subcategories: [],
  };
}

export async function updateCategory(categoryId, name) {
  const normalized = normalizedName(name);
  const { data, error } = await supabase
    .from("categories")
    .update({ name: normalized })
    .eq("id", categoryId)
    .select("id, name, sort_order")
    .single();

  if (error) {
    throw categoryError(error, "Unable to update the category.");
  }

  return {
    ...data,
    id: String(data.id),
  };
}

export async function createSubcategory(categoryId, name) {
  const normalized = normalizedName(name);
  const sortOrder = await nextSortOrder("subcategories", categoryId);
  const { data, error } = await supabase
    .from("subcategories")
    .insert({
      category_id: categoryId,
      name: normalized,
      sort_order: sortOrder,
    })
    .select("id, name, sort_order")
    .single();

  if (error) {
    throw categoryError(error, "Unable to create the subcategory.");
  }

  return {
    ...data,
    id: String(data.id),
  };
}

export async function updateSubcategory(subcategoryId, name) {
  const normalized = normalizedName(name);
  const { data, error } = await supabase
    .from("subcategories")
    .update({ name: normalized })
    .eq("id", subcategoryId)
    .select("id, name, sort_order")
    .single();

  if (error) {
    throw categoryError(error, "Unable to update the subcategory.");
  }

  return {
    ...data,
    id: String(data.id),
  };
}

async function countItems(query) {
  const { count, error } = await query;
  if (error) {
    throw categoryError(error, "Unable to check category item assignments.");
  }
  return count ?? 0;
}

export async function deleteCategory(categoryId) {
  const { data: subcategories, error: subcategoryError } = await supabase
    .from("subcategories")
    .select("id")
    .eq("category_id", categoryId);

  if (subcategoryError) {
    throw categoryError(
      subcategoryError,
      "Unable to check category subcategories."
    );
  }

  const subcategoryIds = (subcategories ?? []).map(({ id }) => String(id));
  const directItemCount = await countItems(
    supabase
      .from("items")
      .select("id", { count: "exact", head: true })
      .eq("category_id", categoryId)
  );
  const subcategoryItemCount = subcategoryIds.length
    ? await countItems(
        supabase
          .from("items")
          .select("id", { count: "exact", head: true })
          .in("subcategory_id", subcategoryIds)
      )
    : 0;

  if (directItemCount + subcategoryItemCount > 0) {
    throw new Error(
      "Cannot delete this category because it still contains wardrobe items."
    );
  }

  const { error } = await supabase
    .from("categories")
    .delete()
    .eq("id", categoryId);

  if (error) {
    if (error.code === "23503") {
      throw new Error(
        "Cannot delete this category because it is still linked to existing records."
      );
    }
    throw categoryError(error, "Unable to delete the category.");
  }
}

export async function deleteSubcategory(subcategoryId) {
  const itemCount = await countItems(
    supabase
      .from("items")
      .select("id", { count: "exact", head: true })
      .eq("subcategory_id", subcategoryId)
  );

  if (itemCount > 0) {
    throw new Error(
      "Cannot delete this subcategory because it is assigned to wardrobe items."
    );
  }

  const { error } = await supabase
    .from("subcategories")
    .delete()
    .eq("id", subcategoryId);

  if (error) {
    if (error.code === "23503") {
      throw new Error(
        "Cannot delete this subcategory because it is assigned to existing records."
      );
    }
    throw categoryError(error, "Unable to delete the subcategory.");
  }
}
