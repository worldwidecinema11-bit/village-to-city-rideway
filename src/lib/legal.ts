// Draft wording written for the first version of the app. Have a lawyer review it before launch.
export const DRIVER_AGREEMENT_VERSION = "2026-12";

export const DRIVER_AGREEMENT: string[] = [
  "All details and documents I have given are true, belong to me and are valid today. False details mean permanent removal.",
  "I hold a valid driving licence, registration and insurance for my vehicle and will keep them valid.",
  "Bike taxi: I will wear a helmet and give a second helmet to my passenger on every ride. Cab: I and every passenger will wear seatbelts.",
  "I will start a ride only after entering the customer's 4-digit OTP, and I will never ask for it before the customer is with me.",
  "I will never drive under the influence of alcohol or drugs, never overspeed and always follow traffic law.",
  "I will treat every customer with respect. Harassment, discrimination or violence means permanent removal and may be reported to the police.",
  "I will charge only the fare shown in the app and will not ask customers to book or pay outside the app.",
  "The company keeps its commission (15% unless the company tells me a new rate) on every completed ride; the rest of the fare is mine.",
  "I allow the company to store and check my details and documents, including automated checks, to verify my identity and prevent fraud.",
  "I am an independent driver, not an employee, and I am responsible for my vehicle, fuel, taxes and fines.",
];

export const REQUIRED_DOCS = [
  "aadhaar_front",
  "aadhaar_back",
  "driving_license_front",
  "driving_license_back",
  "vehicle_rc",
  "insurance",
  "vehicle_photo",
  "selfie",
] as const;
export const EXTRA_ID_DOCS = ["pan_card", "ration_card", "passport"] as const;

/** A driver can submit only with every required document and at least one extra government ID. */
export function missingDocs(uploaded: readonly string[]): { required: string[]; needsExtraId: boolean } {
  return {
    required: REQUIRED_DOCS.filter((doc) => !uploaded.includes(doc)),
    needsExtraId: !EXTRA_ID_DOCS.some((doc) => uploaded.includes(doc)),
  };
}
