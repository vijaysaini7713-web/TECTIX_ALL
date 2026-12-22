import type { Service, Site } from "./types";

/** Shown if the database cannot be reached, and used by the demo build. Same content as the migrations. */
export const seedSite: Site = { headline: "Choose an activity" };
const s = (sort_order: number, key: string, name: string, base_url: string, live: string, phone: string, guest_path: string, screen_path: string, client_guest_path = "", client_screen_path = ""): Service => ({
  key, name, base_url, live_url: base_url && base_url + live, phone_url: phone && base_url + phone, admin_url: base_url && base_url + "/admin",
  guest_path, screen_path, admin_path: "/admin", client_guest_path, client_screen_path, show_on_home: true, sort_order,
});
export const seedServices: Service[] = [
  s(1, "photobooth", "AI Photobooth", "https://aiphotobooth4u.com", "/", "", "/", "", "/{code}"),
  s(2, "entry", "QR Registration and Entry", "https://event-rover-pass.lovable.app", "/", "", "/", "", "/event/{code}/register", "/event/{code}/scan"),
  s(3, "mosaic", "Live Mosaic Wall", "https://pixel-tribute-wall.lovable.app", "/display", "/capture", "/capture", "/display"),
  s(4, "slingshot", "Selfie Slingshot", "https://kinetic-event-joy.lovable.app", "/display", "/mobile", "/mobile", "/display"),
  s(5, "social", "Social Wall", "", "", "", "/submit", "/wall"),
];
