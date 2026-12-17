
import { useEffect, useRef, useState } from "react";
import { validateImageFile } from "../../services/imageService";

export default function ItemForm({
  initialItem,
  categories,
  onSave,
  onCancel,
}) {
  const [form, setForm] = useState(() => ({
    name: "",
    category: "",
    categoryId: "",
    subcategory: "",
    subcategoryId: "",
    description: "",
    status: "active",
    image: "",
    wearingImage: "",
    ...initialItem,
  }));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [photoFiles, setPhotoFiles] = useState({
    product: null,
    wearing: null,
  });
  const [previews, setPreviews] = useState(() => ({
    product: initialItem?.image ?? "",
    wearing: initialItem?.wearingImage ?? "",
  }));
  const [uploadProgress, setUploadProgress] = useState(null);
  const previewUrls = useRef({});
  const submissionLock = useRef(false);

  useEffect(
    () => () => {
      Object.values(previewUrls.current).forEach((url) => URL.revokeObjectURL(url));
    },
    []
  );

  const selectedCategory = categories.find(
    (category) =>
      category.id === form.categoryId || category.name === form.category
  );

  function updateField(e) {
    const { name, value } = e.target;

    if (name === "categoryId") {
      const selected = categories.find((category) => category.id === value);
      setForm((previous) => ({
        ...previous,
        categoryId: value,
        category: selected?.name ?? "",
        subcategoryId: "",
        subcategory: "",
      }));
      return;
    }

    if (name === "subcategoryId") {
      const selected = selectedCategory?.subcategories.find(
        (subcategory) => subcategory.id === value
      );
      setForm((previous) => ({
        ...previous,
        subcategoryId: value,
        subcategory: selected?.name ?? "",
      }));
      return;
    }

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function handleImage(e, photoType) {
    const file = e.target.files?.[0];
    if (!file) return;

    const validationError = validateImageFile(file);
    if (validationError) {
      setSubmitError(validationError);
      e.target.value = "";
      return;
    }

    setSubmitError("");
    const previewUrl = URL.createObjectURL(file);
    const previousUrl = previewUrls.current[photoType];
    if (previousUrl) URL.revokeObjectURL(previousUrl);
    previewUrls.current[photoType] = previewUrl;
    const formField = photoType === "product" ? "image" : "wearingImage";

    setPreviews((previous) => ({ ...previous, [photoType]: previewUrl }));
    setPhotoFiles((previous) => ({ ...previous, [photoType]: file }));
    setForm((previous) => ({ ...previous, [formField]: previewUrl }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submissionLock.current) return;
    setSubmitError("");

    const name = form.name.trim();
    if (!name || !form.categoryId) {
      setSubmitError("Enter an item name and select a category.");
      return;
    }

    submissionLock.current = true;
    setIsSubmitting(true);
    setUploadProgress({ message: "Preparing to save item...", completed: 0, total: 0 });
    try {
      await onSave({
        ...form,
        name,
      }, photoFiles, setUploadProgress);
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "Unable to save the item."
      );
      submissionLock.current = false;
      setIsSubmitting(false);
      setUploadProgress(null);
    }
  }

  return (
    <form className="item-form" onSubmit={handleSubmit}>
      <label>
        Item Name *
        <input
          name="name"
          value={form.name}
          onChange={updateField}
          placeholder="e.g. Black Oversized T-Shirt"
          required
        />
      </label>

      <div className="form-row">
        <label>
          Category *
          <select
            name="categoryId"
            value={selectedCategory?.id ?? ""}
            onChange={updateField}
            required
          >
            <option value="">Select category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Subcategory
          <select
            name="subcategoryId"
            value={
              form.subcategoryId ||
              selectedCategory?.subcategories.find(
                (subcategory) => subcategory.name === form.subcategory
              )?.id ||
              ""
            }
            onChange={updateField}
            disabled={!selectedCategory?.subcategories.length}
          >
            <option value="">Select subcategory</option>
            {selectedCategory?.subcategories.map((subcategory) => (
              <option key={subcategory.id} value={subcategory.id}>
                {subcategory.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label>
        Description
        <textarea
          name="description"
          value={form.description}
          onChange={updateField}
          rows="3"
        />
      </label>

      <label>
        Item Status
        <select name="status" value={form.status} onChange={updateField}>
          <option value="active">Active</option>
          <option value="retired">Retired</option>
          <option value="donated">Donated</option>
          <option value="lost">Lost</option>
        </select>
      </label>

      <div className="form-row">
        <label>
          Product Photo
          <input
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            onChange={(e) => handleImage(e, "product")}
            disabled={isSubmitting}
          />
          {previews.product && (
            <img className="form-preview" src={previews.product} alt="Product preview" />
          )}
        </label>

        <label>
          Wearing Photo
          <input
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            onChange={(e) => handleImage(e, "wearing")}
            disabled={isSubmitting}
          />
          {previews.wearing && (
            <img className="form-preview" src={previews.wearing} alt="Wearing preview" />
          )}
        </label>
      </div>

      {isSubmitting && uploadProgress && (
        <div className="image-upload-progress" role="status" aria-live="polite">
          <span>{uploadProgress.message}</span>
          {uploadProgress.total > 0 && (
            <progress
              value={uploadProgress.completed}
              max={uploadProgress.total}
            />
          )}
        </div>
      )}

      <div className="form-actions">
        <button
          type="button"
          className="cancel-button"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancel
        </button>
        <button type="submit" className="save-button" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : "Save Item"}
        </button>
      </div>
      {submitError && (
        <p className="form-error" role="alert">
          {submitError}
        </p>
      )}
    </form>
  );
}
