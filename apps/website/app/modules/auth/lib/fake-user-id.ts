export const fakeIdPrefix = "user_fake_";

export function fakeUserId(email: string) {
  return `${fakeIdPrefix}${email}`;
}
