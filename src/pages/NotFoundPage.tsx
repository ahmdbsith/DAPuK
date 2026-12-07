import { useNavigate } from "react-router-dom";
import { FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";

export function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
        <FileQuestion className="h-8 w-8 text-muted-foreground" />
      </div>
      <h1 className="mt-5 text-2xl font-extrabold text-foreground">Halaman tidak ditemukan</h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">Alamat yang Anda buka tidak tersedia di aplikasi DAPuK.</p>
      <Button className="mt-5 bg-[#0f2a4a] text-white hover:bg-[#163a63]" onClick={() => navigate("/dashboard")}>
        Kembali ke Dashboard
      </Button>
    </div>
  );
}
