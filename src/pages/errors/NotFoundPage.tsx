import { ErrorPage } from "@/pages/errors/ErrorPage";

/** Every unknown URL, at the top level and inside each portal, lands here. */
export default function NotFoundPage() {
  return (
    <ErrorPage
      code="404"
      title="الصفحة غير موجودة"
      description="الصفحة التي تحاول الوصول إليها غير موجودة، أو ربما تم نقلها أو حذفها."
      hint="تأكد من صحة الرابط، أو استخدم أحد الأزرار أدناه للمتابعة."
    />
  );
}
