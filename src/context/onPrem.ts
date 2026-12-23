// Public on-premises compatibility value. This provides no security.
export const onPrem = {
  isAuthenticated: true,
  can: () => true,
  getAccessTokenSilently: async () => "ONPREM",
};
