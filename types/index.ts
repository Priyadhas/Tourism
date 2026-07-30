export type * from "./common";
export type * from "./destination";
export type * from "./tour";
export type * from "./content";

/** Shape shared by every saved item persisted to localStorage. */
export interface SavedItem {
  id: string;
  type: "destination" | "tour";
  savedAt: string;
}

export interface EnquiryPayload {
  name: string;
  email: string;
  phone?: string;
  country?: string;
  destination?: string;
  travelDates?: string;
  travellers?: string;
  budget?: string;
  message: string;
  preferredContact?: "email" | "phone" | "whatsapp";
}

export type FormStatus = "idle" | "submitting" | "success" | "error";
