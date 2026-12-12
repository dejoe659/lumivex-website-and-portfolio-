import { z } from "zod";

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Please keep this under ${max} characters.`)
    .optional()
    .transform((v) => (v ? v : undefined));

const phone = z
  .string()
  .trim()
  .max(30)
  .optional()
  .transform((v) => (v ? v : undefined))
  .refine((v) => !v || /^[+()\d\s-]{7,30}$/.test(v), "Enter a valid phone number.");

const guards = {
  // Honeypot: real visitors never see or fill this.
  website: z.string().max(0).optional(),
  startedAt: z.coerce.number().optional(),
};

export const contactSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your full name.").max(120),
  email: z.email("Enter a valid email address.").max(200),
  phone,
  organisation: optional(150),
  service: optional(120),
  budget: optional(120),
  timeline: optional(120),
  message: z.string().trim().min(20, "Please describe your project in at least 20 characters.").max(5000),
  ...guards,
});

export const quoteSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your full name.").max(120),
  email: z.email("Enter a valid email address.").max(200),
  phone,
  organisation: optional(150),
  serviceCategory: z.string().trim().min(1, "Select a service category.").max(120),
  description: z.string().trim().min(30, "Please describe the project in at least 30 characters.").max(5000),
  budget: optional(120),
  timeline: optional(120),
  ...guards,
});

export const newsletterSchema = z.object({
  email: z.email("Enter a valid email address.").max(200),
  consent: z.literal("on", { error: "Please tick the box to give your consent." }),
  ...guards,
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name.").max(100),
  email: z.email("Enter a valid email address.").max(200),
  password: z.string().min(12, "Use at least 12 characters.").max(128),
  confirmPassword: z.string(),
  consent: z.literal("on", { error: "Please accept the Terms and Privacy Policy to continue." }),
  ...guards,
}).refine((d) => d.password === d.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match." });
