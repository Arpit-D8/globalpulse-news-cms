"use client";

import { CategoryForm } from "./CategoryForm";
import { useCreateCategory } from "@/lib/hooks/useCreateCategory";
import { useEditCategory } from "@/lib/hooks/useEditCategory";
import type { Category } from "@/lib/types/category";

type CategoryModalProps = {
  open: boolean;
  onClose: () => void;
  onCreated?: () => void;
  onUpdated?: () => void;
  category?: Category;
};

type CategoryFormState = ReturnType<typeof useCreateCategory>;

export function CategoryModal({
  open,
  onClose,
  onCreated,
  onUpdated,
  category,
}: CategoryModalProps) {
  if (!open) return null;

  return category ? (
    <EditCategoryModalContent
      category={category}
      onClose={onClose}
      onUpdated={onUpdated}
    />
  ) : (
    <CreateCategoryModalContent onClose={onClose} onCreated={onCreated} />
  );
}

function CreateCategoryModalContent({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated?: () => void;
}) {
  const formState = useCreateCategory(() => {
    onClose();
    onCreated?.();
  });

  return (
    <CategoryModalFrame
      formState={formState}
      onClose={onClose}
      title="New Category"
      description="Add a category to organize your content."
      isEdit={false}
    />
  );
}

function EditCategoryModalContent({
  category,
  onClose,
  onUpdated,
}: {
  category: Category;
  onClose: () => void;
  onUpdated?: () => void;
}) {
  const formState = useEditCategory(category, () => {
    onClose();
    onUpdated?.();
  });

  return (
    <CategoryModalFrame
      formState={formState}
      onClose={onClose}
      title="Edit Category"
      description={`Update the "${category.name}" category.`}
      isEdit={true}
    />
  );
}

function CategoryModalFrame({
  formState,
  onClose,
  title,
  description,
  isEdit,
}: {
  formState: CategoryFormState;
  onClose: () => void;
  title: string;
  description: string;
  isEdit: boolean;
}) {
  const {
    form,
    setForm,
    errors,
    submitting,
    submitError,
    handleSubmit,
    reset,
  } = formState;

  const handleClose = () => {
    reset();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 transition-opacity"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") handleClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-lg scale-100 transform rounded-2xl border border-neutral-200 bg-white p-8 shadow-2xl transition-all">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-black tracking-tight text-neutral-950">
              {title}
            </h2>
            <p className="mt-1 text-sm font-medium text-neutral-500">
              {description}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-2 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700"
            aria-label="Close modal"
          >
            <svg
              className="size-5"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="2.5"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {submitError && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-bold text-red-700">{submitError}</p>
          </div>
        )}

        <CategoryForm
          form={form}
          setForm={setForm}
          errors={errors}
          submitting={submitting}
          onSubmit={handleSubmit}
          isEdit={isEdit}
        />
      </div>
    </div>
  );
}
