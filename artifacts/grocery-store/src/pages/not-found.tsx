import { Link } from "wouter";
import { AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background text-foreground">
      <div className="bg-card/50 backdrop-blur-xl border border-white/10 p-8 rounded-3xl max-w-md w-full text-center shadow-2xl">
        <div className="w-20 h-20 bg-rose-500/10 text-rose-500 flex items-center justify-center rounded-full mx-auto mb-6 border border-rose-500/20">
          <AlertCircle className="w-10 h-10" />
        </div>
        <h1 className="text-3xl font-bold mb-3">الصفحة غير موجودة</h1>
        <p className="text-muted-foreground mb-8">عذراً، الصفحة التي تحاول الوصول إليها غير موجودة أو تم نقلها.</p>
        <Link href="/">
          <span className="block w-full py-4 bg-primary hover:bg-primary/90 text-white rounded-xl font-bold transition-all shadow-lg shadow-primary/20">
            العودة للرئيسية
          </span>
        </Link>
      </div>
    </div>
  );
}
