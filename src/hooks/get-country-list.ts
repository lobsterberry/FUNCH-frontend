import { useEffect, useState } from "react";
import type { Country } from "@/lib/rental";

function useCountryList() {
  const [countries, setCountries] = useState<Country[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function loadCountries() {
      try {
        const response = await fetch("/api/countries", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error();
        const result = await response.json();
        if (!result.success || !Array.isArray(result.data)) throw new Error();
        if (!controller.signal.aborted) setCountries(result.data);
      } catch {
        if (!controller.signal.aborted) {
          setError("โหลดข้อมูลสาขาไม่สำเร็จ กรุณารีเฟรชหน้าเว็บ");
        }
      }
    }
    void loadCountries();
    return () => controller.abort();
  }, []);

  return { countries, error };
}

export { useCountryList as getCountryList };
