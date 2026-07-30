"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";

import { archiveCategory, saveCategory } from "@/actions/packages";
import { ConfirmDialog } from "@/components/admin/shared/confirm-dialog";
import { useToast } from "@/components/admin/shared/toast";
import {
  AdminEmptyState,
  Badge,
  Card,
  CardHeader,
} from "@/components/admin/shared/ui";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { slugify } from "@/lib/utils";

interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  sortOrder: number;
  isActive: boolean;
  isArchived: boolean;
}

const BLANK = {
  name: "",
  slug: "",
  description: "",
  icon: "",
  sortOrder: "0",
  isActive: true,
};

export function CategoryManager({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const { success, error } = useToast();
  const [pending, startTransition] = useTransition();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [archiving, setArchiving] = useState<Category | null>(null);
  const [draft, setDraft] = useState(BLANK);

  function openAdd() {
    setDraft(BLANK);
    setEditingId(null);
    setAdding(true);
  }

  function openEdit(category: Category) {
    setDraft({
      name: category.name,
      slug: category.slug,
      description: category.description,
      icon: category.icon,
      sortOrder: String(category.sortOrder),
      isActive: category.isActive,
    });
    setAdding(false);
    setEditingId(category.id);
  }

  function save() {
    startTransition(async () => {
      const result = await saveCategory(editingId, draft);

      if (result.success) {
        success(result.message ?? "Saved.");
        setAdding(false);
        setEditingId(null);
        router.refresh();
      } else {
        error(result.error);
      }
    });
  }

  const showForm = adding || editingId !== null;

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title={`${categories.length} categor${categories.length === 1 ? "y" : "ies"}`}
          action={
            !showForm ? (
              <Button variant="primary" size="sm" onClick={openAdd}>
                <Plus className="size-3.5" aria-hidden="true" />
                New category
              </Button>
            ) : undefined
          }
        />

        {categories.length === 0 ? (
          <div className="p-5">
            <AdminEmptyState
              title="No categories yet"
              description="Categories let visitors filter tours by the kind of trip they want."
            />
          </div>
        ) : (
          <ul className="divide-y divide-border-subtle">
            {categories.map((category) => (
              <li
                key={category.id}
                className="flex flex-wrap items-center gap-3 px-5 py-3.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-sm font-medium text-charcoal">
                    {category.name}
                    {category.isArchived ? (
                      <Badge tone="muted">Archived</Badge>
                    ) : !category.isActive ? (
                      <Badge tone="warning">Hidden</Badge>
                    ) : null}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    /{category.slug}
                    {category.description ? ` · ${category.description}` : ""}
                  </p>
                </div>

                <span className="text-xs text-muted-foreground tabular-nums">
                  Order {category.sortOrder}
                </span>

                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(category)}
                    className="rounded-full px-3 py-1.5 text-xs font-medium text-emerald transition-colors hover:bg-ivory"
                  >
                    Edit
                  </button>
                  {!category.isArchived ? (
                    <button
                      type="button"
                      onClick={() => setArchiving(category)}
                      aria-label={`Archive ${category.name}`}
                      className="grid size-8 place-items-center rounded-full text-coral-600 transition-colors hover:bg-ivory"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {showForm ? (
        <Card>
          <CardHeader title={editingId ? "Edit category" : "New category"} />
          <div className="grid gap-5 p-5 sm:grid-cols-2">
            <Field label="Name" htmlFor="cat-name" required>
              <Input
                id="cat-name"
                value={draft.name}
                onChange={(event) => {
                  const name = event.target.value;
                  setDraft((d) => ({
                    ...d,
                    name,
                    // Only auto-fill the slug for a new category — changing an
                    // existing slug would break its filter links.
                    slug: editingId ? d.slug : slugify(name),
                  }));
                }}
              />
            </Field>

            <Field label="Web address" htmlFor="cat-slug" required>
              <Input
                id="cat-slug"
                value={draft.slug}
                onChange={(event) =>
                  setDraft((d) => ({ ...d, slug: event.target.value }))
                }
              />
            </Field>

            <Field label="Description" htmlFor="cat-description" className="sm:col-span-2">
              <Textarea
                id="cat-description"
                rows={2}
                value={draft.description}
                onChange={(event) =>
                  setDraft((d) => ({ ...d, description: event.target.value }))
                }
              />
            </Field>

            <Field label="Icon" htmlFor="cat-icon" hint="A Lucide icon name, e.g. mountain.">
              <Input
                id="cat-icon"
                value={draft.icon}
                onChange={(event) =>
                  setDraft((d) => ({ ...d, icon: event.target.value }))
                }
              />
            </Field>

            <Field label="Sort order" htmlFor="cat-order" hint="Lower numbers appear first.">
              <Input
                id="cat-order"
                type="number"
                min="0"
                value={draft.sortOrder}
                onChange={(event) =>
                  setDraft((d) => ({ ...d, sortOrder: event.target.value }))
                }
              />
            </Field>

            <label className="flex items-center gap-2.5 sm:col-span-2">
              <input
                type="checkbox"
                checked={draft.isActive}
                onChange={(event) =>
                  setDraft((d) => ({ ...d, isActive: event.target.checked }))
                }
                className="size-4 accent-emerald"
              />
              <span className="text-sm text-charcoal">
                Show in the public category filter
              </span>
            </label>
          </div>

          <div className="flex gap-2 border-t border-border-subtle px-5 py-4">
            <Button variant="primary" size="sm" onClick={save} disabled={pending}>
              {pending ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : null}
              Save category
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setAdding(false);
                setEditingId(null);
              }}
            >
              Cancel
            </Button>
          </div>
        </Card>
      ) : null}

      <ConfirmDialog
        open={archiving !== null}
        onClose={() => setArchiving(null)}
        title={`Archive "${archiving?.name}"?`}
        description="It will be hidden from the public filter. Packages already using it keep their link."
        confirmLabel="Archive category"
        destructive
        onConfirm={() => archiveCategory(archiving!.id)}
        onSuccess={() => {
          setArchiving(null);
          router.refresh();
        }}
      />
    </div>
  );
}
