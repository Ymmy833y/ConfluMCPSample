import { z } from "zod";

const envSchema = z.object({
  CONFLUENCE_BASE_URL: z.string().url(),
  CONFLUENCE_EMAIL: z.string().min(3),
  CONFLUENCE_API_TOKEN: z.string().min(5),
  CONFLUENCE_BODY_MAX_CHARS: z
    .string()
    .optional()
    .transform((v) => (v ? Number(v) : 20000))
    .pipe(z.number().int().min(1000).max(200000)),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(): Env {
  // dotenvは使わず「環境変数は外から注入」派でもOK
  // ここでは .env を使いたい場合に備えて、最低限の読み込みを入れても良いですが、
  // サンプルでは process.env のみ参照します。
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const msg = parsed.error.errors.map((e) => `${e.path.join(".")}: ${e.message}`).join("\n");
    throw new Error(`Invalid environment variables:\n${msg}`);
  }
  return parsed.data;
}
