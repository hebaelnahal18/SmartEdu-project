import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FormDialog } from "@/components/forms/FormDialog";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useCreateScheduleEntry,
  useTeacherClasses,
} from "@/hooks/api/useTeacher";
import type { TeacherScheduleCreateDto } from "@/api/types/models";

/**
 * The week as the API names it.
 *
 * `dayOfWeek` is a bare string in the spec, and the payloads that read it back
 * (`/home`'s upcoming sessions, `/calendar`) use .NET's `DayOfWeek` names - so
 * those are the values sent, with Arabic only on the label. The order is the
 * school week, Saturday first, not `DayOfWeek`'s own Sunday-first order.
 */
const DAY_OPTIONS = [
  { value: "Saturday", label: "السبت" },
  { value: "Sunday", label: "الأحد" },
  { value: "Monday", label: "الاثنين" },
  { value: "Tuesday", label: "الثلاثاء" },
  { value: "Wednesday", label: "الأربعاء" },
  { value: "Thursday", label: "الخميس" },
  { value: "Friday", label: "الجمعة" },
];

/**
 * Add a session to the timetable - `POST /api/Schedules/my-schedule`, body
 * `TeacherScheduleCreateDto`.
 *
 * The spec marks every field optional, which cannot be right for a timetable
 * row: a session with no class, no day and no times is not a session. So the
 * five that identify one are required here and only the room is optional -
 * the one case in this portal where the form is stricter than the contract,
 * and it is deliberate.
 *
 * As on the assignment form, the class and subject are one control: `/classes`
 * returns the pairs the teacher actually holds, and two selects would let them
 * compose one they do not.
 */
const schema = z
  .object({
    classSubject: z.string().min(1, "اختر الصف والمادة"),
    dayOfWeek: z.string().min(1, "اختر اليوم"),
    startTime: z.string().min(1, "أدخل وقت البداية"),
    endTime: z.string().min(1, "أدخل وقت النهاية"),
    room: z.string(),
  })
  /* `<input type="time">` gives a zero-padded `HH:mm`, so the two compare
     correctly as plain strings - no parsing needed. */
  .refine((v) => v.endTime > v.startTime, {
    path: ["endTime"],
    message: "وقت النهاية يجب أن يكون بعد وقت البداية",
  });

type ScheduleForm = z.infer<typeof schema>;

const EMPTY: ScheduleForm = {
  classSubject: "",
  dayOfWeek: "",
  startTime: "",
  endTime: "",
  room: "",
};

/** `HH:mm` from the picker -> the `HH:mm:ss` a .NET `TimeSpan` expects. */
const toTimeSpan = (value: string) => `${value}:00`;

export function CreateScheduleEntryDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const create = useCreateScheduleEntry();
  const classes = useTeacherClasses();
  const pairs = classes.data?.classes ?? [];

  const form = useForm<ScheduleForm>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY,
  });

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="إضافة حدث جديد"
      description="ستُضاف الحصة إلى جدولك الأسبوعي. الحقول المعلَّمة بنجمة مطلوبة."
      form={form}
      isPending={create.isPending}
      error={create.error}
      submitLabel="إضافة الحدث"
      onSubmit={(values) => {
        const body: TeacherScheduleCreateDto = {
          schoolClassId: Number(values.classSubject.split(":")[0]),
          subjectId: Number(values.classSubject.split(":")[1]),
          dayOfWeek: values.dayOfWeek,
          startTime: toTimeSpan(values.startTime),
          endTime: toTimeSpan(values.endTime),
          // Nullable in the spec; a blank field is no room, not an empty name.
          room: values.room.trim() || null,
        };
        create.mutate(body, { onSuccess: () => onOpenChange(false) });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          control={form.control}
          name="classSubject"
          label="الصف والمادة"
          required
          description={
            classes.isError
              ? "تعذر تحميل قائمة الصفوف"
              : !classes.isPending && pairs.length === 0
                ? "لا توجد صفوف مسندة إليك"
                : undefined
          }
        >
          {({ value, onChange, id, ...field }) => (
            <Select
              value={value}
              onValueChange={onChange}
              disabled={pairs.length === 0}
            >
              <SelectTrigger
                id={id}
                className="w-full"
                aria-invalid={field["aria-invalid"]}
              >
                <SelectValue placeholder="اختر الصف والمادة" />
              </SelectTrigger>
              <SelectContent>
                {pairs.map((c) => (
                  <SelectItem
                    key={`${c.schoolClassId}:${c.subjectId}`}
                    value={`${c.schoolClassId}:${c.subjectId}`}
                  >
                    {`${c.className} - ${c.subjectName}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </FormField>

        <FormField
          control={form.control}
          name="dayOfWeek"
          label="اليوم"
          required
        >
          {({ value, onChange, id, ...field }) => (
            <Select value={value} onValueChange={onChange}>
              <SelectTrigger
                id={id}
                className="w-full"
                aria-invalid={field["aria-invalid"]}
              >
                <SelectValue placeholder="اختر اليوم" />
              </SelectTrigger>
              <SelectContent>
                {DAY_OPTIONS.map((day) => (
                  <SelectItem key={day.value} value={day.value}>
                    {day.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </FormField>

        <FormField
          control={form.control}
          name="startTime"
          label="وقت البداية"
          required
        >
          {({ id, ...field }) => (
            <Input id={id} type="time" dir="ltr" {...field} />
          )}
        </FormField>

        <FormField
          control={form.control}
          name="endTime"
          label="وقت النهاية"
          required
        >
          {({ id, ...field }) => (
            <Input id={id} type="time" dir="ltr" {...field} />
          )}
        </FormField>

        <FormField
          control={form.control}
          name="room"
          label="القاعة"
          description="اختياري"
          className="sm:col-span-2"
        >
          {({ id, ...field }) => <Input id={id} {...field} />}
        </FormField>
      </div>
    </FormDialog>
  );
}
