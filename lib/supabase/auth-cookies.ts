export const authCookieName = "studytrack-auth";

export const authCookieOptions = {
  name: authCookieName,
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
};
