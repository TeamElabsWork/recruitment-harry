import { z } from "zod";
import { HOUSES, HOUSE_IDS, type HouseId } from "@/config/houses";
import { YEARS_OF_STUDY } from "@/config/site";

/**
 * The single definition of a recruitment application, shared by the diary
 * form (client-side validation) and the API route (server-side validation).
 * Only what the recruitment team needs is collected.
 */

const trimmed = (min: number, max: number, msg: string) =>
  z
    .string({ error: msg })
    .trim()
    .min(min, { error: msg })
    .max(max, { error: `Please keep this to ${max} characters or fewer.` });

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { error: `Please keep this to ${max} characters or fewer.` })
    .optional()
    .or(z.literal(""));

const subdomainIds = new Set(HOUSES.flatMap((h) => h.domains.map((d) => d.id)));

export const identitySchema = z.object({
  fullName: trimmed(2, 100, "The diary needs your full name."),
  rollNumber: z
    .string({ error: "Your roll number is required." })
    .trim()
    .min(3, { error: "Your roll number is required." })
    .max(30, { error: "That roll number looks too long." })
    .regex(/^[A-Za-z0-9/_-]+$/, { error: "Use letters, numbers, / - or _ only." }),
  email: z.email({ error: "Enter an email address the team can reach." }).trim().max(160),
  phone: z
    .string({ error: "A phone number is required." })
    .trim()
    .regex(/^\+?[0-9\s-]{8,18}$/, { error: "Enter a valid phone number (digits, spaces, + or -)." }),
  year: z.enum(YEARS_OF_STUDY, { error: "Choose your year of study." }),
  branch: trimmed(2, 80, "Tell us your branch or programme."),
});

export const houseSchema = z.object({
  house: z.enum(HOUSE_IDS, { error: "Choose the house you wish to join." }),
  subdomains: z
    .array(z.string())
    .min(1, { error: "Pick at least one discipline within your house." })
    .max(4, { error: "Choose up to four disciplines." })
    .refine((ids) => ids.every((id) => subdomainIds.has(id)), { error: "Unknown discipline selected." }),
});

export const abilitiesSchema = z.object({
  skills: trimmed(2, 600, "Share a few skills, even ones you are still learning."),
  experience: optionalText(1200),
  projects: optionalText(1200),
  portfolio: z
    .url({ error: "Enter a full link, starting with https://" })
    .trim()
    .max(300)
    .optional()
    .or(z.literal("")),
  interests: optionalText(600),
});

export const motivationSchema = z.object({
  whyJoin: trimmed(20, 1500, "Tell us why, in at least a sentence or two (20+ characters)."),
  learn: trimmed(10, 1200, "What would you like to learn? (10+ characters)"),
  contribute: trimmed(10, 1200, "How would you contribute? (10+ characters)"),
});

export const consentSchema = z.object({
  consent: z.literal(true, { error: "Please confirm you agree to how your details are used." }),
});

export const applicationSchema = identitySchema
  .extend(houseSchema.shape)
  .extend(abilitiesSchema.shape)
  .extend(motivationSchema.shape)
  .extend(consentSchema.shape)
  .superRefine((v, ctx) => {
    const house = HOUSES.find((h) => h.id === v.house);
    if (house && !v.subdomains.every((id) => house.domains.some((d) => d.id === id))) {
      ctx.addIssue({ code: "custom", path: ["subdomains"], message: "Choose disciplines from your selected house." });
    }
  });

export type ApplicationInput = z.input<typeof applicationSchema>;
export type Application = z.output<typeof applicationSchema>;

/** Field groups per diary step, used for step-by-step validation. */
export const STEP_FIELDS = [
  ["fullName", "rollNumber", "email", "phone", "year", "branch"],
  ["house", "subdomains"],
  ["skills", "experience", "projects", "portfolio", "interests"],
  ["whyJoin", "learn", "contribute"],
  ["consent"],
] as const satisfies readonly (readonly (keyof ApplicationInput)[])[];

export function houseName(id: HouseId) {
  return HOUSES.find((h) => h.id === id)?.title ?? id;
}
