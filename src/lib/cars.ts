import { ApiError } from "./account.ts";
import type { Car, LocationItem } from "./rental";

export const carCategories = ["SUV", "SEDAN", "MPV", "EV", "ECO", "LUXURY", "WAGON"] as const;
export type CarCategory = typeof carCategories[number];
export const featureOptions = {
  GPS_EN: "ระบบนำทาง GPS รองรับภาษาอังกฤษ",
  CARPLAY_ANDROID_AUTO: "Apple CarPlay / Android Auto",
  CAMERA_360: "กล้องมองรอบทิศทาง 360°",
  ETC_CARD: "บัตรทางด่วน ETC ฟรี",
  ETC_READER: "เครื่องอ่านบัตรทางด่วน ETC",
  BASIC_INSURANCE: "รวมประกันภัยพื้นฐาน",
  ZERO_EXCESS_INSURANCE: "ประกันชั้น 1 ไม่มีค่าเสียหายส่วนแรก",
  CHILD_SEAT: "เบาะเด็กฟรี",
};
export type AdminCar = Car & {
  brand: string; rawModel: string; year: number; categories: CarCategory[];
  transmissionType: "AUTOMATIC" | "MANUAL";
  featureCodes: string[];
  options: { code: string; label: string; included: boolean }[] | null;
  rentalStatus: "IDLE" | "IN_USE" | "RESERVED";
};
export type CarInput = {
  brand: string; model: string; year: number; licensePlate: string; country: string;
  hourlyRate: number; dailyRate: number; seats: number; luggageCapacity: number;
  transmission: string; transmissionType: "AUTOMATIC" | "MANUAL";
  fuelType: string; steeringSide: "RHD" | "LHD"; locationId: string | null;
  categories: string[]; categoryLabel: string; providerName: string; isAvailable: boolean;
  featureCodes: string[]; options: { code: string; label: string; included: boolean }[];
};

export type CarModel = {
  id: string;
  brand: string;
  model: string;
  year: number;
  seats: number;
  luggageCapacity: number;
  transmission: string;
  transmissionType: "AUTOMATIC" | "MANUAL";
  fuelType: string;
  steeringSide: "RHD" | "LHD";
  categories: CarCategory[];
  categoryLabel: string;
  featureCodes: string[];
  options: { code: string; label: string; included: boolean }[] | null;
  description?: string;
  imageUrl?: string | null;
  rating?: number | string;
  reviewCount?: number;
  isFeatured?: boolean;
  totalCars?: number;
  locationCount?: number;
};
export type CarOffer = {
  id: string;
  carModelId: string;
  locationId: string;
  providerName: string;
  hourlyRate: string | number;
  dailyRate: string | number;
  isActive: boolean;
  turnaroundMinutes: number;
  carModel: CarModel;
  location: LocationItem & { countryCode: string };
  _count: { cars: number };
  inventoryCount?: number;
};
export type VehicleStatus =
  | "AVAILABLE"
  | "CLEANING"
  | "MAINTENANCE"
  | "INACTIVE";
export type InventoryStatus =
  | VehicleStatus
  | "IN_USE"
  | "RESERVED"
  | "OVERDUE"
  | "UNASSIGNED";
export type CarUnit = AdminCar & {
  operationalStatus: VehicleStatus;
  inventoryStatus: InventoryStatus;
  hasBookings: boolean;
  overdue: boolean;
  homeLocationId: string | null;
  exteriorColor: string | null;
  odometerKm: number | null;
  vin: string | null;
  availableFrom: string | null;
};
export type CarsSummary = {
  models: number;
  locations: number;
  countries: number;
  total: number;
  available: number;
  inUse: number;
  maintenance: number;
};
export type CarsCatalogData = {
  models: CarModel[];
  offers: CarOffer[];
  units: CarUnit[];
  summary: CarsSummary;
  generatedAt: string;
  locationInventory: {
    locationId: string;
    totalCars: number;
    activeCars: number;
  }[];
};
type InventoryDetails = {
  carModelLocationId: string;
  year: number;
  isAvailable: boolean;
  operationalStatus?: VehicleStatus;
  exteriorColor?: string | null;
  odometerKm?: number | null;
};
export type InventoryInput = InventoryDetails & {
  licensePlate: string;
  vin?: string | null;
  transfer?: boolean;
  transferNote?: string;
};
export type BulkInventoryInput = InventoryDetails & { licensePlates: string[] };
export type InventoryMutation = InventoryInput | BulkInventoryInput;

/** สร้างข้อความแสดงข้อเสนอจากยี่ห้อ รุ่น ปี สาขา และผู้ให้บริการ โดยใช้ชื่อสาขาภาษาไทยก่อน */
export const offerLabel = (offer: CarOffer) =>
  `${offer.carModel.brand} ${offer.carModel.model} ${offer.carModel.year} · ${offer.location.nameTh || offer.location.name} · ${offer.providerName}`;

/**
 * ครอบค่าในช่อง CSV ด้วยอัญประกาศคู่ และเขียนอัญประกาศคู่ที่อยู่ในค่าซ้ำสองตัว
 * เติมอัญประกาศเดี่ยวนำหน้าค่าที่โปรแกรมตารางคำนวณอาจอ่านเป็นสูตร
 */
const csvCell = (value: unknown) => {
  const text = String(value ?? "");
  return `"${(/^[\s]*[=+@-]/.test(text) ? "'" + text : text).replaceAll('"', '""')}"`;
};

/** สร้าง CSV จากรายการรถของผู้ดูแล โดยมีข้อมูลรุ่น จุดรับรถ พวงมาลัย ราคา การเปิดให้บริการ และสถานะการจอง */
export function adminCarsCsv(cars: AdminCar[]) {
  return "\uFEFF" + [
    ["ยี่ห้อ", "รุ่น", "ปี", "ทะเบียน", "ประเทศ", "จุดรับรถ", "ประเภท", "พวงมาลัย", "รายชั่วโมง (THB)", "รายวัน (THB)", "เปิดให้บริการ", "การจอง"],
    ...cars.map((car) => [car.brand, car.rawModel, car.year, car.licensePlate, car.country, car.location?.nameTh, car.categories.join(" / "), car.steering === "right" ? "RHD" : "LHD", car.hour, car.day, car.isAvailable ? "พร้อมบริการ" : "ซ่อมบำรุง", car.rentalStatus]),
  ].map((row) => row.map(csvCell).join(",")).join("\r\n");
}

/**
 * ส่งคำขอไปยัง API ฝั่งผู้ดูแลด้วยเซสชันของเว็บและแนบข้อมูลเป็น JSON เมื่อมี body
 * คืนข้อมูลที่ API ตอบกลับเมื่อสำเร็จ หรือโยน ApiError พร้อมข้อความภาษาไทยเมื่อเกิดข้อผิดพลาด
 */
export async function adminRequest<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, { method, cache: "no-store", credentials: "same-origin",
      headers: body ? { "Content-Type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined,
    });
  } catch { throw new ApiError("เชื่อมต่อระบบไม่สำเร็จ กรุณาลองอีกครั้ง", 0); }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    const specific: Record<string, string> = {
      "HAS_ACTIVE_BOOKINGS": "รถมีรายการจองค้าง กรุณาจัดการตารางรถก่อนเปลี่ยนรุ่น ย้ายสาขา ปิดบริการ หรือส่งซ่อม",
      "INVALID_TRANSFER": "ปลายทางต้องเปิดบริการสำหรับรุ่นและผู้ให้บริการเดียวกัน ภายในประเทศเดียวกัน",
      "OFFER_IDENTITY": "กรุณาสร้างข้อเสนอใหม่เมื่อต้องการเปลี่ยนรุ่น สาขา หรือผู้ให้บริการ",
      "SCHEDULE_CONFLICT": "การเปลี่ยนแปลงกระทบตารางรถหรือสถานที่รับรถของรายการจองอื่น",
      "INVALID_TRANSITION": "ไม่สามารถเปลี่ยนสถานะการจองตามที่เลือกได้",
      "A record with these details already exists": "ทะเบียนรถนี้มีอยู่ในประเทศที่เลือกแล้ว",
      "Country and pickup location must match": "กรุณาเลือกจุดรับรถให้ตรงกับประเทศ",
      "Car has upcoming bookings; location cannot change": "รถมีรายการจองอยู่ จึงยังเปลี่ยนประเทศหรือจุดรับรถไม่ได้",
    };
    const messages: Record<number, string> = { 400: "ข้อมูลไม่ถูกต้อง กรุณาตรวจสอบแบบฟอร์ม", 401: "เซสชันหมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง", 403: "บัญชีนี้ไม่มีสิทธิ์ผู้ดูแลระบบ", 404: "ไม่พบข้อมูลรถยนต์ กรุณาโหลดข้อมูลใหม่", 409: "ข้อมูลซ้ำ กรุณาตรวจสอบทะเบียนรถ", 429: "ทำรายการบ่อยเกินไป กรุณารอสักครู่" };
    throw new ApiError(specific[data?.message] || messages[response.status] || "ไม่สามารถเชื่อมต่อระบบได้ กรุณาลองอีกครั้ง", response.status);
  }
  return data as T;
}

export type CarsFilters = {
  search: string;
  country: string;
  location: string;
  category: string;
  status: string;
  model: string;
};
export const emptyCarsFilters: CarsFilters = {
  search: "",
  country: "all",
  location: "all",
  category: "all",
  status: "all",
  model: "all",
};
export const inventoryStatusLabels: Record<InventoryStatus, string> = {
  AVAILABLE: "พร้อมบริการ",
  IN_USE: "กำลังเช่า",
  RESERVED: "จองแล้ว",
  OVERDUE: "เกินกำหนดคืน",
  CLEANING: "เตรียมรถ / ทำความสะอาด",
  MAINTENANCE: "ซ่อมบำรุง",
  INACTIVE: "ปิดบริการ",
  UNASSIGNED: "ยังไม่จัดสาขา",
};

/** ค้นคำในข้อความที่รวมจากหลายช่องและแปลงเป็นตัวพิมพ์เล็กแล้ว หากคำค้นว่างให้ถือว่าตรงเสมอ */
const matches = (term: string, values: unknown[]) =>
  !term || values.join(" ").toLocaleLowerCase().includes(term);

/**
 * กรองข้อมูลแค็ตตาล็อกเป็นรายการรถจริง ข้อเสนอ และรุ่นรถ
 * ผลลัพธ์ใช้ร่วมกันในมุมมองตามรุ่น ตามสาขา ทะเบียนรถ และการส่งออก CSV
 */
export function carsResults(data: CarsCatalogData, filters: CarsFilters) {
  const term = filters.search.trim().toLocaleLowerCase();
  const offersById = new Map(data.offers.map((offer) => [offer.id, offer]));
  // ใช้เงื่อนไขประเภทและรุ่นเดียวกันกับทั้งรายการรุ่นและข้อเสนอ
  const modelMatches = (model: CarModel) =>
    (filters.category === "all" ||
      model.categories.includes(
        filters.category as CarModel["categories"][number],
      )) &&
    (filters.model === "all" || model.id === filters.model);
  const units = data.units.filter((unit) => {
    const home = offersById.get(unit.carModelLocationId || "");
    return (
      (filters.country === "all" || unit.country === filters.country) &&
      (filters.location === "all" || unit.locationId === filters.location) &&
      (filters.category === "all" ||
        unit.categories.includes(
          filters.category as CarModel["categories"][number],
        )) &&
      (filters.model === "all" || unit.carModelId === filters.model) &&
      (filters.status === "all" || unit.inventoryStatus === filters.status) &&
      matches(term, [
        unit.name,
        unit.licensePlate,
        unit.provider,
        unit.location?.nameTh,
        unit.location?.name,
        unit.city,
        home?.carModel.brand,
      ])
    );
  });
  const unitIds = new Set(units.map((unit) => unit.carModelId));
  const offers = data.offers.filter(
    (offer) =>
      modelMatches(offer.carModel) &&
      (filters.country === "all" ||
        offer.location.countryCode === filters.country) &&
      (filters.location === "all" || offer.locationId === filters.location) &&
      // เมื่อกรองตามสถานะ ข้อเสนอต้องมีรถที่ผ่านตัวกรองในรุ่น สาขา และผู้ให้บริการเดียวกัน
      (units.some(
        (unit) =>
          unit.carModelId === offer.carModelId &&
          unit.locationId === offer.locationId &&
          unit.provider === offer.providerName,
      ) ||
        (filters.status === "all" &&
          matches(term, [
            offer.carModel.brand,
            offer.carModel.model,
            offer.location.nameTh,
            offer.location.name,
            offer.location.cityTh,
            offer.providerName,
          ]))),
  );
  const modelIds = new Set(offers.map((offer) => offer.carModelId));
  const models = data.models.filter(
    (model) =>
      modelMatches(model) &&
      (unitIds.has(model.id) ||
        modelIds.has(model.id) ||
        (filters.country === "all" &&
          filters.location === "all" &&
          filters.status === "all" &&
          matches(term, [model.brand, model.model]))),
  );
  return { units, offers, models };
}

/**
 * จัดกลุ่มข้อเสนอและรถจริงของรุ่นที่เลือกตามสาขาและผู้ให้บริการ
 * ใช้สาขาปัจจุบันของรถแต่ละคัน โดยมีรายการสำหรับรถที่ยังไม่ได้จัดสาขา
 */
export function modelBranches(
  modelId: string,
  offers: CarOffer[],
  units: CarUnit[],
) {
  type Branch = {
    key: string;
    locationId: string | null;
    name: string;
    country: string;
    provider: string;
    offers: CarOffer[];
    units: CarUnit[];
  };
  const branches = new Map<string, Branch>();
  // ใช้คู่สาขากับผู้ให้บริการเป็นคีย์เดียวกันสำหรับรถและข้อเสนอ โดยแทนสาขาที่ไม่มีด้วย null
  const key = (location: string | null | undefined, provider: string) =>
    JSON.stringify([location || null, provider]);
  for (const offer of offers.filter((item) => item.carModelId === modelId)) {
    const id = key(offer.locationId, offer.providerName);
    const branch = branches.get(id) || {
      key: id,
      locationId: offer.locationId,
      name: offer.location.nameTh || offer.location.name,
      country: offer.location.countryCode,
      provider: offer.providerName,
      offers: [],
      units: [],
    };
    branch.offers.push(offer);
    branches.set(id, branch);
  }
  for (const unit of units.filter((item) => item.carModelId === modelId)) {
    const id = key(unit.locationId, unit.provider);
    const branch = branches.get(id) || {
      key: id,
      locationId: unit.locationId || null,
      name: unit.location?.nameTh || "ยังไม่จัดสาขา",
      country: unit.country,
      provider: unit.provider,
      offers: [],
      units: [],
    };
    branch.units.push(unit);
    branches.set(id, branch);
  }
  return [...branches.values()];
}

/** หาข้อเสนอปลายทางสำหรับย้ายรถ โดยต้องเปิดให้บริการ ตรงรุ่น ผู้ให้บริการ และประเทศ และอยู่คนละสาขากับรถ */
export function transferOffers(unit: CarUnit, offers: CarOffer[]) {
  return offers.filter(
    (offer) =>
      offer.isActive &&
      offer.carModelId === unit.carModelId &&
      offer.providerName === unit.provider &&
      offer.location.countryCode === unit.country &&
      offer.locationId !== unit.locationId,
  );
}

/** สร้าง CSV สำหรับหน้าทะเบียนรถ โดยใส่สาขาปัจจุบัน สี เลขไมล์ VIN ราคา และสถานะรถภาษาไทย */
export function carsCsv(units: CarUnit[]) {
  return (
    "\uFEFF" +
    [
      [
        "ทะเบียน",
        "รุ่น",
        "ปี",
        "ประเทศ",
        "สาขาปัจจุบัน",
        "ผู้ให้บริการ",
        "สี",
        "เลขไมล์ (km)",
        "VIN",
        "รายชั่วโมง (THB)",
        "รายวัน (THB)",
        "สถานะ",
      ],
      ...units.map((unit) => [
        unit.licensePlate,
        unit.name,
        unit.year,
        unit.country,
        unit.location?.nameTh,
        unit.provider,
        unit.exteriorColor,
        unit.odometerKm,
        unit.vin,
        unit.hour,
        unit.day,
        inventoryStatusLabels[unit.inventoryStatus],
      ]),
    ]
      .map((row) => row.map(csvCell).join(","))
      .join("\r\n")
  );
}
