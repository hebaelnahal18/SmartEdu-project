import { ErrorPage } from "@/pages/errors/ErrorPage";

/**
 * 500. Not routed yet: the app has no backend to fail. It is ready for the
 * API integration - render it from a top-level error boundary or a failed
 * loader once one exists.
 */
export default function ServerErrorPage() {
  return (
    <ErrorPage
      code="500"
      title="حدث خطأ غير متوقع"
      description="واجه الخادم مشكلة أثناء معالجة طلبك."
      hint="حاول تحديث الصفحة بعد قليل؛ إذا استمرت المشكلة تواصل مع إدارة المدرسة."
    />
  );
}
