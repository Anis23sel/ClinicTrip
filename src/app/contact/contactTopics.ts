const GENERAL_TOPIC = {
  value: "general",
  label: "General question",
  category: "general",
  subject: "General question",
} as const;

const WEBSITE_SUPPORT_TOPIC = {
  value: "technical",
  label: "Website or account support",
  category: "technical_support",
  subject: "Website or account support",
} as const;

const OTHER_TOPIC = {
  value: "other",
  label: "Other",
  category: "other",
  subject: "",
} as const;

export const CONTACT_TOPICS_BY_ROLE = {
  patient: [
    GENERAL_TOPIC,
    {
      value: "date_change_flight_delay",
      label: "Date change / Flight delay",
      category: "booking_support",
      subject: "Date change / Flight delay",
    },
    {
      value: "logistics_issue",
      label: "Logistics issue (Hotel / VIP Transfer)",
      category: "booking_support",
      subject: "Logistics issue (Hotel / VIP Transfer)",
    },
    {
      value: "cancellation_refund",
      label: "Cancellation / Refund request",
      category: "booking_support",
      subject: "Cancellation / Refund request",
    },
    {
      value: "technical_payment",
      label: "Technical or payment issue",
      category: "technical_support",
      subject: "Technical or payment issue",
    },
    WEBSITE_SUPPORT_TOPIC,
    OTHER_TOPIC,
  ],
  guest: [GENERAL_TOPIC, WEBSITE_SUPPORT_TOPIC, OTHER_TOPIC],
  clinic: [
    GENERAL_TOPIC,
    {
      value: "clinic",
      label: "Clinic partnership",
      category: "partnership",
      subject: "Clinic partnership",
    },
    OTHER_TOPIC,
  ],
  accommodation: [
    GENERAL_TOPIC,
    {
      value: "accommodation",
      label: "Accommodation partnership",
      category: "partnership",
      subject: "Accommodation partnership",
    },
    OTHER_TOPIC,
  ],
} as const;

export function getContactTopics(role: ContactSenderRole) {
  return CONTACT_TOPICS_BY_ROLE[role];
}

export type ContactSenderRole =
  | "guest"
  | "patient"
  | "clinic"
  | "accommodation";

export type ContactTopic =
  (typeof CONTACT_TOPICS_BY_ROLE)[ContactSenderRole][number]["value"];

export function isContactSenderRole(value: unknown): value is ContactSenderRole {
  return (
    value === "guest" ||
    value === "patient" ||
    value === "clinic" ||
    value === "accommodation"
  );
}
