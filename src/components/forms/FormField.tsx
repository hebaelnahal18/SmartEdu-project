import { useId } from "react";
import { useEntered } from "@/components/motion/useEntered";
import {
  FormProvider,
  useController,
  type Control,
  type ControllerRenderProps,
  type FieldValues,
  type Path,
  type UseFormReturn,
} from "react-hook-form";
import { cn } from "@/lib/utils";

/**
 * Field layout for every form in the product.
 *
 * One wrapper owns the label / required marker / control / error arrangement so
 * RTL alignment is solved once instead of per screen. Labels sit above the
 * control and align to the text start, which is the right edge in Arabic.
 *
 * Accessibility is wired here too: the label points at the control, the error
 * is announced, and `aria-invalid` is set from the form state - so a screen
 * cannot forget to do it.
 */

/** Thin pass-through so screens import Form and FormField from one place. */
export function Form<TFieldValues extends FieldValues>({
  form,
  onSubmit,
  className,
  children,
}: {
  form: UseFormReturn<TFieldValues>;
  onSubmit: (values: TFieldValues) => void | Promise<void>;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit(onSubmit)}
        className={className}
      >
        {children}
      </form>
    </FormProvider>
  );
}

/**
 * `control` is passed explicitly rather than pulled from context so both
 * generics infer: the form's shape from `control`, and the exact field from the
 * `name` literal. Without it the render prop sees `value` as a union of every
 * field's type and each control needs a cast.
 */
export function FormField<
  TFieldValues extends FieldValues,
  TName extends Path<TFieldValues>,
>({
  control,
  name,
  label,
  required,
  description,
  className,
  children,
}: {
  control: Control<TFieldValues>;
  name: TName;
  label: string;
  required?: boolean;
  description?: string;
  className?: string;
  children: (
    field: ControllerRenderProps<TFieldValues, TName> & {
      id: string;
      "aria-invalid": boolean;
      "aria-describedby": string | undefined;
    },
  ) => React.ReactElement;
}) {
  const id = useId();
  const { field, fieldState } = useController({ control, name });

  const message = fieldState.error?.message;
  const hasError = Boolean(message);
  const errorId = `${id}-error`;
  const descriptionId = `${id}-description`;
  const describedBy =
    [hasError ? errorId : null, description ? descriptionId : null]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label
        htmlFor={id}
        className="text-foreground flex items-center gap-1 text-base font-medium"
      >
        {/* The file puts the asterisk before the Arabic label, which in RTL
            places it at the right edge, leading the line. */}
        {required ? (
          <span className="text-destructive" aria-hidden>
            *
          </span>
        ) : null}
        {label}
      </label>

      {children({
        ...field,
        id,
        "aria-invalid": hasError,
        "aria-describedby": describedBy,
      })}

      {description && !hasError ? (
        <p id={descriptionId} className="text-muted-foreground text-sm">
          {description}
        </p>
      ) : null}

      {hasError ? <FieldError id={errorId} message={message} /> : null}
    </div>
  );
}

/**
 * A validation message arriving under a field.
 *
 * Its own component so `useEntered` mounts *with* the message - the parent
 * renders whether the field is valid or not, and a hook cannot be called
 * conditionally. Fade and a short rise: an error that simply blinks into
 * existence under an input reads as a layout glitch rather than an answer to
 * what was just typed.
 *
 * No shake. The message appearing where the eye already is does the work, and
 * a field that jumps is harder to read, not more urgent.
 */
function FieldError({ id, message }: { id: string; message: React.ReactNode }) {
  const entered = useEntered();

  return (
    <p
      id={id}
      role="alert"
      data-entered={entered ? "true" : "false"}
      className="se-enter text-destructive text-sm"
    >
      {message}
    </p>
  );
}
