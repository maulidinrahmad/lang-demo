export const SUBSCRIPTION_TIERS = {
  FREE: "free",
  SUBSCRIPTION: "subscription",
};

export function createDefaultProfile({
  uid = "guest-local",
  email = "demo@tringlis.app",
  displayName = "Pelajar TRINGLIS",
  subscriptionStatus = SUBSCRIPTION_TIERS.FREE,
  subscriptionExpiresAt = null,
} = {}) {
  const today = new Date().toISOString().slice(0, 10);

  return {
    uid,
    email,
    displayName,
    subscriptionStatus,
    subscriptionExpiresAt,
    xp: 0,
    streakCount: 1,
    lastActiveDate: today,
    completedLessons: [],
    masteryByTopic: {},
  };
}

export function isSubscriptionActive(profile) {
  if (!profile || profile.subscriptionStatus !== SUBSCRIPTION_TIERS.SUBSCRIPTION) {
    return false;
  }
  if (!profile.subscriptionExpiresAt) {
    return true;
  }
  const expiryTime = Date.parse(profile.subscriptionExpiresAt);
  return Number.isNaN(expiryTime) ? true : expiryTime > Date.now();
}

export function canAccessContent(content, profile) {
  if (!content) return true;

  const requiredTier = content.tier || content.accessTier || SUBSCRIPTION_TIERS.FREE;
  if (requiredTier === SUBSCRIPTION_TIERS.FREE) {
    return true;
  }

  return isSubscriptionActive(profile);
}