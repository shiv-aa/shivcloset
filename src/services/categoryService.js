
import { supabase } from "./supabase";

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
