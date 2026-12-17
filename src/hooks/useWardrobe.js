
import { useState } from "react";

export default function useWardrobe() {
  const [items, setItems] = useState([]);

  return { items, setItems };
}
