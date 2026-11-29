"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { RentalDurationBadge } from "./duration-badge";
import { RentalTimeSelect, selectableRentalTime } from "./time-select";
import {
  getCountry,
  rentalDuration,
  resolveLocation,
  locationLabel,
  type Country,
  type SearchCriteria,
} from "@/lib/rental";

export function SearchForm({
  countries,
  initial,
  onComplete,
}: {
  countries: Country[];
  initial: SearchCriteria;
  onComplete?: () => void;
}) {
  const router = useRouter();
  const [criteria, setCriteria] = useState(() => ({
    ...initial,
    pickup_time: selectableRentalTime(initial.pickup_time),
    return_time: selectableRentalTime(initial.return_time),
  }));
  const [differentReturn, setDifferentReturn] = useState(
    Boolean(initial.dropoffLocationId || initial.return_location),
  );
  const [error, setError] = useState("");
  const duration = rentalDuration(criteria);
  const country = getCountry(criteria.country, countries);
  const locations = country?.locations ?? [];
  const pickup = resolveLocation(
    locations,
    criteria.locationId,
    criteria.location,
  );
  const dropoff = resolveLocation(
    locations,
    criteria.dropoffLocationId,
    criteria.return_location,
  );
  const todayAtPickup = () =>
    new Intl.DateTimeFormat("en-CA", {
      timeZone: pickup?.timeZone || "Asia/Bangkok",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  const setPickupDateMinimum = (input: HTMLInputElement | null) => {
    if (input) input.min = todayAtPickup();
  };
  const update = (key: keyof SearchCriteria, value: string) =>
    setCriteria((current) => ({ ...current, [key]: value }));
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (criteria.pickup_date && criteria.pickup_date < todayAtPickup()) {
      setError("กรุณาเลือกวันที่รับรถตั้งแต่วันนี้เป็นต้นไป");
      return;
    }
    if (!duration) {
      setError("กรุณาเลือกวันและเวลาคืนรถให้หลังจากวันและเวลารับรถ");
      return;
    }
    if (!country || !pickup || (differentReturn && !dropoff)) {
      setError("กรุณาเลือกประเทศและสาขารับและคืนรถจากรายการ");
      return;
    }
    const params = new URLSearchParams();
    //ป้องกันไม่ให้ข้อมูลจุดคืนรถที่อาจค้างอยู่ใน state ถูกส่งไปใน URL หากผู้ใช้ไม่ได้เลือกคืนรถต่างสาขา
    Object.entries(criteria).forEach(([key, value]) => {
      if (
        value &&
        (!["return_location", "dropoffLocationId"].includes(key) ||
          differentReturn)
      )
        params.set(key, value);
    });
    params.set("locationId", pickup.id);
    params.set("location", locationLabel(pickup));
    if (differentReturn && dropoff) {
      params.set("dropoffLocationId", dropoff.id);
      params.set("return_location", locationLabel(dropoff));
    }
    router.push(`/search?${params}`);
    onComplete?.();
  };
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 text-slate-800 shadow-2xl sm:p-6">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="search-field md:col-span-4">
            <label htmlFor="search-country" className="field-label">
              🌏 ประเทศที่จะเดินทางไป (Country)
            </label>
            <select
              id="search-country"
              name="country"
              required
              value={country?.code ?? ""}
              onChange={(event) => {
                const countryCode = event.target.value;
                setCriteria((current) => ({
                  ...current,
                  country: countryCode,
                  location: "",
                  locationId: undefined,
                  dropoffLocationId: undefined,
                  return_location: undefined,
                }));
              }}
              className="w-full cursor-pointer bg-transparent pr-2 text-sm font-medium"
            >
              <option value="" disabled>
                เลือกประเทศ
              </option>
              {countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.flag} {c.name} ({c.english}) - พวงมาลัย
                  {c.steering === "right" ? "ขวา" : "ซ้าย"}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-blue-600">
              ✓ แสดงอัตราค่าบริการและกฎจราจรตามประเทศ
            </p>
          </div>
          <div className="search-field md:col-span-8">
            <label htmlFor="search-location" className="field-label">
              📍 จุดรับรถและคืนรถ (Pick-up / Drop-off City)
            </label>
            <select
              id="search-location"
              name="locationId"
              required
              value={pickup?.id || ""}
              onChange={(event) => {
                const selected = locations.find(
                  (item) => item.id === event.target.value,
                );
                setCriteria((current) => ({
                  ...current,
                  locationId: selected?.id,
                  location: selected ? locationLabel(selected) : "",
                }));
              }}
              className="w-full bg-transparent py-2 text-sm font-medium"
            >
              <option value="">เลือกสาขารับรถ</option>
              {locations.map((location) => (
                <option key={location.id} value={location.id}>
                  {locationLabel(location)}
                </option>
              ))}
            </select>
            <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              {country && (
                <span>
                  {locations.length
                    ? `ยอดนิยม: ${country.cities.join(", ")}`
                    : "ไม่มีสาขาในประเทศนี้"}
                </span>
              )}
              <label className="flex cursor-pointer items-center gap-1">
                <input
                  type="checkbox"
                  checked={differentReturn}
                  onChange={(event) => setDifferentReturn(event.target.checked)}
                />
                คืนต่างสถานที่
              </label>
            </div>
            {differentReturn && (
              <div className="mt-3 text-xs text-slate-600">
                <label htmlFor="return-location">สถานที่คืนรถ</label>
                <select
                  id="return-location"
                  name="dropoffLocationId"
                  required
                  value={dropoff?.id || ""}
                  onChange={(event) => {
                    const selected = locations.find(
                      (item) => item.id === event.target.value,
                    );
                    setCriteria((current) => ({
                      ...current,
                      dropoffLocationId: selected?.id,
                      return_location: selected ? locationLabel(selected) : "",
                    }));
                  }}
                  className="form-input mt-1"
                >
                  <option value="">เลือกสาขาคืนรถ</option>
                  {locations.map((location) => (
                    <option key={location.id} value={location.id}>
                      {locationLabel(location)}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <div className="search-field md:col-span-6">
            <label htmlFor="pickup-date" className="field-label">
              📅 วันที่และเวลารับรถ (Pick-up)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                id="pickup-date"
                name="pickup_date"
                aria-label="วันที่รับรถ"
                type="date"
                required
                ref={setPickupDateMinimum}
                onFocus={(event) => setPickupDateMinimum(event.currentTarget)}
                value={criteria.pickup_date}
                onChange={(event) => update("pickup_date", event.target.value)}
                className="form-input"
              />
              <RentalTimeSelect
                label="เวลารับรถ"
                name="pickup_time"
                value={criteria.pickup_time}
                onChange={(time) => update("pickup_time", time)}
              />
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              เวลาท้องถิ่นของประเทศปลายทาง
            </p>
          </div>
          <div className="search-field md:col-span-6">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-1">
              <label htmlFor="return-date" className="field-label mb-0">
                📅 วันที่และเวลาคืนรถ (Return)
              </label>
              <span className="text-[11px] text-amber-600">
                *ส่งคืนหลัง 14:00 น. คิดเต็มวัน
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                id="return-date"
                name="return_date"
                aria-label="วันที่คืนรถ"
                type="date"
                min={criteria.pickup_date}
                required
                value={criteria.return_date}
                onChange={(event) => update("return_date", event.target.value)}
                className="form-input"
              />
              <RentalTimeSelect
                label="เวลาคืนรถ"
                name="return_time"
                value={criteria.return_time}
                onChange={(time) => update("return_time", time)}
              />
            </div>
            <p
              className={`mt-1 text-[11px] ${criteria.return_time > "14:00" ? "text-amber-600" : "text-slate-500"}`}
            >
              {criteria.return_time > "14:00"
                ? `⚠️ คืน ${criteria.return_time} น. (เกิน 14:00 น.) ระบบจะนับวันสุดท้ายเป็น 1 วันเต็ม`
                : "ระบบคำนวณค่าเช่าตามช่วงเวลาที่เลือก"}
            </p>
          </div>
        </div>
        {(error || !countries.length) && (
          <p
            role="alert"
            className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700"
          >
            {error || "ยังไม่มีประเทศและสาขาที่เปิดให้ค้นหา"}
          </p>
        )}
        <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-3 sm:flex-row">
          <div className="grid w-full min-w-0 auto-rows-fr justify-items-start gap-2 sm:w-auto lg:grid-flow-col">
            {duration && <RentalDurationBadge duration={duration} />}
            <div className="flex w-full items-center gap-2 rounded-xl border border-blue-200/60 bg-blue-50/70 px-3 py-2 text-xs sm:w-auto">
              <span className="text-base">ℹ️</span>
              <div>
                <strong className="text-blue-900">
                  เกณฑ์คำนวณราคา:{" "}
                </strong>
                <span className="text-slate-600">
                  เกิน 8 ชม. = คิด 1 วัน | คืนหลัง 14:00 น. = คิด 1 วันเต็ม
                </span>
              </div>
            </div>
          </div>
          <button
            type="submit"
            disabled={
              !countries.length || Boolean(country && !locations.length)
            }
            className="btn-primary flex w-full shrink-0 items-center justify-center gap-2 px-8 py-3.5 text-base shadow-lg shadow-blue-600/30 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            <svg
              aria-hidden="true"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="m21 21-6-6m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0"
              />
            </svg>
            ค้นหารถว่าง (Search Cars)
          </button>
        </div>
      </form>
    </div>
  );
}
