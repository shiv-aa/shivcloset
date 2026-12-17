import { useRef, useState } from "react";
import {
  AlertCircle,
  FolderTree,
  Layers3,
  Pencil,
  Plus,
  Tags,
  Trash2,
} from "lucide-react";
import Modal from "../components/common/Modal";
import {
  createCategory,
  createSubcategory,
  deleteCategory,
  deleteSubcategory,
  updateCategory,
  updateSubcategory,
} from "../services/categoryService";
import "../styles/settings.css";

const DELETE_PASSWORD = "Codercolt@2324";

function errorText(error, fallback) {
  return error instanceof Error ? error.message : fallback;
}

export default function Settings({
  categories,
  categoriesLoading,
  categoriesError,
  onRetry,
  onRefresh,
}) {
  const [recordModal, setRecordModal] = useState(null);
  const [recordName, setRecordName] = useState("");
  const [recordError, setRecordError] = useState("");
  const [recordSubmitting, setRecordSubmitting] = useState(false);
  const recordSubmissionLock = useRef(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [password, setPassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);
  const deleteSubmissionLock = useRef(false);
  const [statusMessage, setStatusMessage] = useState("");

  function openRecordModal(type, mode, category = null, subcategory = null) {
    setRecordModal({ type, mode, category, subcategory });
    setRecordName(
      mode === "edit"
        ? type === "category"
          ? category?.name ?? ""
          : subcategory?.name ?? ""
        : ""
    );
    setRecordError("");
  }

  function closeRecordModal() {
    if (recordSubmissionLock.current) return;
    setRecordModal(null);
    setRecordName("");
    setRecordError("");
  }

  async function handleRecordSubmit(event) {
    event.preventDefault();
    if (recordSubmissionLock.current) return;

    const name = recordName.trim();
    if (!name) {
      setRecordError("Enter a name.");
      return;
    }

    recordSubmissionLock.current = true;
    setRecordSubmitting(true);
    setRecordError("");

    try {
      if (recordModal.type === "category") {
        if (recordModal.mode === "add") {
          await createCategory(name);
        } else {
          await updateCategory(recordModal.category.id, name);
        }
      } else if (recordModal.mode === "add") {
        await createSubcategory(recordModal.category.id, name);
      } else {
        await updateSubcategory(recordModal.subcategory.id, name);
      }

      const refreshed = await onRefresh();
      setStatusMessage(
        refreshed
          ? `${recordModal.type === "category" ? "Category" : "Subcategory"} ${
              recordModal.mode === "add" ? "added" : "updated"
            } successfully.`
          : "Change saved, but the latest data could not refresh. Please retry."
      );
      setRecordModal(null);
      setRecordName("");
    } catch (error) {
      setRecordError(
        errorText(error, "Unable to save the category information.")
      );
    } finally {
      recordSubmissionLock.current = false;
      setRecordSubmitting(false);
    }
  }

  function openDeleteModal(type, category, subcategory = null) {
    setDeleteTarget({ type, category, subcategory });
    setPassword("");
    setDeleteError("");
  }

  function closeDeleteModal() {
    if (deleteSubmissionLock.current) return;
    setDeleteTarget(null);
    setPassword("");
    setDeleteError("");
  }

  async function handleDelete(event) {
    event.preventDefault();
    if (deleteSubmissionLock.current) return;

    if (password !== DELETE_PASSWORD) {
      setDeleteError("Incorrect password. Please try again.");
      return;
    }

    deleteSubmissionLock.current = true;
    setDeleteSubmitting(true);
    setDeleteError("");

    try {
      if (deleteTarget.type === "category") {
        await deleteCategory(deleteTarget.category.id);
      } else {
        await deleteSubcategory(deleteTarget.subcategory.id);
      }

      const refreshed = await onRefresh();
      setStatusMessage(
        refreshed
          ? `${deleteTarget.type === "category" ? "Category" : "Subcategory"} deleted successfully.`
          : "Delete completed, but the latest data could not refresh. Please retry."
      );
      setDeleteTarget(null);
      setPassword("");
    } catch (error) {
      setDeleteError(errorText(error, "Unable to delete this record."));
    } finally {
      deleteSubmissionLock.current = false;
      setDeleteSubmitting(false);
    }
  }

  const recordTitle = recordModal
    ? `${recordModal.mode === "add" ? "Add" : "Edit"} ${
        recordModal.type === "category" ? "Category" : "Subcategory"
      }`
    : "";

  return (
    <div className="settings-page">
      <header className="settings-header">
        <div>
          <span className="eyebrow">ACCOUNT PREFERENCES</span>
          <h1>Settings</h1>
          <p>Keep your wardrobe categories organized and up to date.</p>
        </div>
      </header>

      <section className="settings-section">
        <div className="settings-section-header">
          <div>
            <div className="settings-section-title">
              <FolderTree size={20} />
              <h2>Manage Categories</h2>
            </div>
            <p>Create categories and subcategories for your wardrobe.</p>
          </div>
          <button
            type="button"
            className="settings-primary-button"
            onClick={() => openRecordModal("category", "add")}
            disabled={categoriesLoading}
          >
            <Plus size={17} />
            Add Category
          </button>
        </div>

        {statusMessage && (
          <p className="settings-status" role="status" aria-live="polite">
            {statusMessage}
          </p>
        )}

        {categoriesLoading && (
          <div className="settings-loading" role="status">
            Loading categories...
          </div>
        )}

        {categoriesError && (
          <div className="settings-error" role="alert">
            <AlertCircle size={18} />
            <span>{categoriesError}</span>
            <button type="button" onClick={onRetry}>
              Retry
            </button>
          </div>
        )}

        {!categoriesLoading && !categoriesError && categories.length === 0 && (
          <div className="settings-empty">
            <Layers3 size={30} />
            <h3>No categories yet</h3>
            <p>Add your first category to start organizing your wardrobe.</p>
          </div>
        )}

        <div className="category-management-list">
          {categories.map((category) => (
            <article className="category-management-card" key={category.id}>
              <div className="category-management-header">
                <div className="category-management-name">
                  <span className="category-management-icon">
                    <Tags size={18} />
                  </span>
                  <div>
                    <h3>{category.name}</h3>
                    <p>
                      {category.subcategories.length}{" "}
                      {category.subcategories.length === 1
                        ? "subcategory"
                        : "subcategories"}
                    </p>
                  </div>
                </div>

                <div className="category-management-actions">
                  <button
                    type="button"
                    className="settings-icon-button"
                    onClick={() =>
                      openRecordModal("category", "edit", category)
                    }
                    aria-label={`Edit ${category.name}`}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    type="button"
                    className="settings-icon-button settings-danger-icon"
                    onClick={() => openDeleteModal("category", category)}
                    aria-label={`Delete ${category.name}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              <div className="subcategory-list">
                {category.subcategories.map((subcategory) => (
                  <div className="subcategory-row" key={subcategory.id}>
                    <span>{subcategory.name}</span>
                    <div className="category-management-actions">
                      <button
                        type="button"
                        className="settings-icon-button"
                        onClick={() =>
                          openRecordModal(
                            "subcategory",
                            "edit",
                            category,
                            subcategory
                          )
                        }
                        aria-label={`Edit ${subcategory.name}`}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="settings-icon-button settings-danger-icon"
                        onClick={() =>
                          openDeleteModal("subcategory", category, subcategory)
                        }
                        aria-label={`Delete ${subcategory.name}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  className="settings-add-subcategory"
                  onClick={() =>
                    openRecordModal("subcategory", "add", category)
                  }
                >
                  <Plus size={15} />
                  Add Subcategory
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {recordModal && (
        <Modal title={recordTitle} onClose={closeRecordModal}>
          <form className="settings-modal-form" onSubmit={handleRecordSubmit}>
            <label>
              Name
              <input
                value={recordName}
                onChange={(event) => setRecordName(event.target.value)}
                placeholder={
                  recordModal.type === "category"
                    ? "e.g. Tops"
                    : "e.g. T-Shirts"
                }
                disabled={recordSubmitting}
                autoFocus
              />
            </label>

            {recordError && (
              <p className="settings-modal-error" role="alert">
                {recordError}
              </p>
            )}

            <div className="settings-modal-actions">
              <button
                type="button"
                className="settings-secondary-button"
                onClick={closeRecordModal}
                disabled={recordSubmitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="settings-primary-button"
                disabled={recordSubmitting}
              >
                {recordSubmitting ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {deleteTarget && (
        <Modal title="Confirm Delete" onClose={closeDeleteModal}>
          <form className="settings-modal-form" onSubmit={handleDelete}>
            <div className="settings-delete-warning">
              <AlertCircle size={20} />
              <p>
                Enter your password to delete{" "}
                <strong>
                  {deleteTarget.type === "category"
                    ? deleteTarget.category.name
                    : deleteTarget.subcategory.name}
                </strong>
                . This action cannot be undone.
              </p>
            </div>

            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={deleteSubmitting}
                autoComplete="new-password"
                autoFocus
              />
            </label>

            {deleteError && (
              <p className="settings-modal-error" role="alert">
                {deleteError}
              </p>
            )}

            <div className="settings-modal-actions">
              <button
                type="button"
                className="settings-secondary-button"
                onClick={closeDeleteModal}
                disabled={deleteSubmitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="settings-delete-button"
                disabled={deleteSubmitting || !password}
              >
                {deleteSubmitting ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
