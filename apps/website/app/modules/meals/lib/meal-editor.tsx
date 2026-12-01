import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@workspace/ui/components/field";
import { Input } from "@workspace/ui/components/input";
import { RadioGroup, RadioGroupItem } from "@workspace/ui/components/radio-group";
import { Textarea } from "@workspace/ui/components/textarea";
import { ArrowDownIcon, ArrowUpIcon, GlobeIcon, LockIcon, PlusIcon, XIcon } from "lucide-react";
import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { Form, Link } from "react-router";
import { type MealFormErrors, type MealFormValues, mealLimits } from "./meal-form";
import { MealsLayout } from "./meals-layout";

/** The page around the Meal form, shared by New Meal and Edit Meal. */
export function MealEditor({
  title,
  breadcrumb,
  initial,
  errors = {},
  submitLabel,
  cancelTo,
  visibilityFor,
  children,
}: {
  title: string;
  breadcrumb?: string;
  initial: MealFormValues;
  errors?: MealFormErrors;
  submitLabel: string;
  cancelTo: string;
  /** The Username public Meals are shown with; leave out to hide the visibility choice. */
  visibilityFor?: string;
  /** Shown under the title, such as a note for an Admin. */
  children?: ReactNode;
}) {
  return (
    <MealsLayout mealName={breadcrumb ?? title}>
      <Form method="post" className="mx-auto flex max-w-2xl flex-col gap-6">
        <h1 className="font-heading text-3xl font-semibold">{title}</h1>
        {children}
        <FieldGroup>
          <Field data-invalid={errors.name ? true : undefined}>
            <FieldLabel htmlFor="meal-name">Name</FieldLabel>
            <Input
              id="meal-name"
              name="name"
              defaultValue={initial.name}
              placeholder="e.g. Red lentil soup"
              maxLength={mealLimits.name}
              autoFocus
              aria-invalid={errors.name ? true : undefined}
            />
            <FieldError>{errors.name}</FieldError>
          </Field>
          <Field data-invalid={errors.description ? true : undefined}>
            <FieldLabel htmlFor="meal-description">
              Description <span className="font-normal text-muted-foreground">(optional)</span>
            </FieldLabel>
            <Input
              id="meal-description"
              name="description"
              defaultValue={initial.description}
              maxLength={mealLimits.description}
              aria-invalid={errors.description ? true : undefined}
            />
            <FieldError>{errors.description}</FieldError>
          </Field>

          <RowList
            legend="Ingredients"
            hint="Press Enter to add the next one."
            name="ingredient"
            noun="Ingredient"
            initial={initial.ingredients}
            error={errors.ingredients}
            placeholder="e.g. 200 g spaghetti"
            maxLength={mealLimits.ingredient}
          />
          <RowList
            legend="Recipe"
            hint="Optional. Press Enter for the next Step, Shift+Enter for a new line within one. A Meal without Steps has no Recipe."
            name="step"
            noun="Step"
            initial={initial.steps}
            error={errors.steps}
            placeholder="e.g. Boil the pasta in salted water."
            maxLength={mealLimits.step}
            numbered
          />

          {visibilityFor !== undefined && (
            <VisibilityChoice username={visibilityFor} initial={initial.visibility} />
          )}
        </FieldGroup>

        <div className="flex gap-2">
          <Button type="submit">{submitLabel}</Button>
          <Button variant="ghost" render={<Link to={cancelTo} />} nativeButton={false}>
            Cancel
          </Button>
        </div>
      </Form>
    </MealsLayout>
  );
}

function VisibilityChoice({
  username,
  initial,
}: {
  username: string;
  initial: MealFormValues["visibility"];
}) {
  const options = [
    { value: "private", Icon: LockIcon, title: "Private", help: "Only you." },
    {
      value: "public",
      Icon: GlobeIcon,
      title: "Public",
      help: `Everyone, shown as “by ${username}”.`,
    },
  ] as const;

  return (
    <FieldSet>
      <FieldLegend variant="label">Who can see it?</FieldLegend>
      <RadioGroup name="visibility" defaultValue={initial}>
        {options.map(({ value, Icon, title, help }) => (
          <FieldLabel key={value} htmlFor={`visibility-${value}`}>
            <Field orientation="horizontal">
              <RadioGroupItem id={`visibility-${value}`} value={value} />
              <FieldContent>
                <FieldTitle>
                  <Icon className="size-4" />
                  {title}
                </FieldTitle>
                <FieldDescription>{help}</FieldDescription>
              </FieldContent>
            </Field>
          </FieldLabel>
        ))}
      </RadioGroup>
    </FieldSet>
  );
}

interface Row {
  key: number;
  text: string;
}

function RowList({
  legend,
  hint,
  name,
  noun,
  initial,
  error,
  placeholder,
  maxLength,
  numbered = false,
}: {
  legend: string;
  hint: string;
  /** The form field each row submits as, once per row in order. */
  name: string;
  noun: string;
  initial: string[];
  error?: string;
  placeholder: string;
  maxLength: number;
  numbered?: boolean;
}) {
  const nextKey = useRef(0);
  const newRow = (text = ""): Row => ({ key: nextKey.current++, text });
  // There's always a row to type into; empty rows are dropped when the form is saved.
  const [rows, setRows] = useState<Row[]>(() =>
    initial.length > 0 ? initial.map((text) => newRow(text)) : [newRow()],
  );
  const fields = useRef(new Map<number, HTMLInputElement | HTMLTextAreaElement>());
  const [focusKey, setFocusKey] = useState<number | null>(null);

  // Focus once React has rendered the row that was just added or moved.
  useEffect(() => {
    if (focusKey === null) return;
    fields.current.get(focusKey)?.focus();
    setFocusKey(null);
  }, [focusKey]);

  function update(index: number, text: string) {
    setRows((current) => current.map((row, i) => (i === index ? { ...row, text } : row)));
  }

  function insertAfter(index: number) {
    const row = newRow();
    setRows((current) => [...current.slice(0, index + 1), row, ...current.slice(index + 1)]);
    setFocusKey(row.key);
  }

  function remove(index: number) {
    const neighbour = rows[index - 1] ?? rows[index + 1];
    if (rows.length === 1) {
      update(index, "");
      setFocusKey(rows[0]?.key ?? null);
      return;
    }
    setRows((current) => current.filter((_, i) => i !== index));
    setFocusKey(neighbour?.key ?? null);
  }

  function move(index: number, by: -1 | 1) {
    const target = index + by;
    if (target < 0 || target >= rows.length) return;
    setRows((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target]!, next[index]!];
      return next;
    });
    setFocusKey(rows[index]?.key ?? null);
  }

  function onKeyDown(event: KeyboardEvent, index: number) {
    const row = rows[index];
    if (!row) return;
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (row.text.trim() === "") return;
      const next = rows[index + 1];
      if (next && next.text.trim() === "") setFocusKey(next.key);
      else insertAfter(index);
    } else if (event.key === "Backspace" && row.text === "" && rows.length > 1) {
      event.preventDefault();
      remove(index);
    }
  }

  return (
    <FieldSet data-invalid={error ? true : undefined}>
      <FieldLegend variant="label">{legend}</FieldLegend>
      <FieldDescription>{hint}</FieldDescription>
      <ol className="flex flex-col gap-2">
        {rows.map((row, index) => {
          const label = `${noun} ${index + 1}`;
          const fieldProps = {
            name,
            value: row.text,
            placeholder: index === 0 ? placeholder : undefined,
            maxLength,
            "aria-label": label,
            "aria-invalid": error ? true : undefined,
            onKeyDown: (event: KeyboardEvent) => onKeyDown(event, index),
          };
          return (
            <li key={row.key} className="flex items-start gap-2">
              {numbered && (
                <Badge variant="secondary" className="mt-1.5 size-7 shrink-0 tabular-nums">
                  {index + 1}
                </Badge>
              )}
              {numbered ? (
                <Textarea
                  {...fieldProps}
                  ref={(element) => register(fields.current, row.key, element)}
                  onChange={(event) => update(index, event.target.value)}
                  rows={1}
                  className="min-h-10"
                />
              ) : (
                <Input
                  {...fieldProps}
                  ref={(element) => register(fields.current, row.key, element)}
                  onChange={(event) => update(index, event.target.value)}
                />
              )}
              <div className="mt-1 flex shrink-0">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Move ${label} up`}
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                >
                  <ArrowUpIcon />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Move ${label} down`}
                  disabled={index === rows.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <ArrowDownIcon />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remove ${label}`}
                  onClick={() => remove(index)}
                >
                  <XIcon />
                </Button>
              </div>
            </li>
          );
        })}
      </ol>
      <FieldError>{error}</FieldError>
      <div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => insertAfter(rows.length - 1)}
        >
          <PlusIcon data-icon="inline-start" />
          Add {noun}
        </Button>
      </div>
    </FieldSet>
  );
}

function register<T>(map: Map<number, T>, key: number, element: T | null) {
  if (element) map.set(key, element);
  else map.delete(key);
}
