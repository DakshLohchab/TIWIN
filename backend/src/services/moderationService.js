const blockedTerms = new Set([
  "violence",
  "minor nude",
  "underage hookup",
  "hate speech"
]);

function collectTextValues(value, output = []) {
  if (typeof value === "string") output.push(value);
  if (Array.isArray(value)) value.forEach((item) => collectTextValues(item, output));
  if (value && typeof value === "object") {
    Object.values(value).forEach((item) => collectTextValues(item, output));
  }
  return output;
}

export function scanText(value) {
  const text = collectTextValues(value).join(" ").toLowerCase();
  const flags = [...blockedTerms].filter((term) => text.includes(term));
  return {
    allowed: flags.length === 0,
    flags
  };
}

export function filterUserText(value) {
  const { allowed, flags } = scanText(value);
  if (!allowed) {
    return { safe: false, flags };
  }
  return { safe: true, flags: [] };
}

export async function mockImageModeration(imageUrl) {
  if (!imageUrl) return { status: "pending", flags: ["missing_image"] };
  const unsafeHint = imageUrl.toLowerCase().includes("unsafe");
  return {
    status: unsafeHint ? "rejected" : "approved",
    flags: unsafeHint ? ["mock_image_policy"] : []
  };
}

export async function mockSelfieVerification(selfieUrl) {
  const rejected = selfieUrl?.toLowerCase().includes("fail");
  return {
    status: rejected ? "rejected" : "verified",
    score: rejected ? 0.24 : 0.92
  };
}
