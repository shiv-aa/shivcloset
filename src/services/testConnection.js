
import { supabase } from "./supabase";

export async function testConnection() {
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("sort_order");

  if (error) {
    console.error("Supabase connection failed:", error.message);
    return;
  }

  console.log("Supabase connected successfully!");
  console.log("Categories:", data);
}
