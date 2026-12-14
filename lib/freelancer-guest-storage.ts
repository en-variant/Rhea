export function freelancerGuestStorageKey(userId: string): string {
  return `rhea-freelancer-guest:${userId}`;
}

export function clearFreelancerGuestStorage(userId: string): void {
  try {
    window.sessionStorage.removeItem(freelancerGuestStorageKey(userId));
  } catch (error) {
    console.error('Unable to clear the Freelancer guest session data.', error);
  }
}
