export function TelemetryIcon({ name }: { name: string }) {
  const size = "2";
  switch (name) {
    case "alert":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
        >
          <path
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
            d="M4.008 20.918h15.977a1.5 1.5 0 0 0 1.32-2.21L13.318 3.87c-.566-1.052-2.075-1.052-2.642 0L2.687 18.707a1.5 1.5 0 0 0 1.32 2.211Z"
          />
          <path
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
            d="m11.735 9.16.269 5.719.268-5.717a.267.267 0 0 0-.165-.26.269.269 0 0 0-.372.258Z"
          />
          <path
            stroke="currentColor"
            d="M12 18.621a.937.937 0 1 1 0-1.873.937.937 0 0 1 0 1.873Z"
          />
          <circle cx="17.5" cy="8.5" r="4.5" fill="#F84141" />
        </svg>
      );
    case "lock":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="9.2rem"
          height="9.2rem"
          viewBox="0 0 92 92"
          fill="none"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="0.4rem"
            d="M58.5 41v-5c0-6.904-5.596-12.5-12.5-12.5S33.5 29.096 33.5 36v5M46 52.25v5M38 68.5h16c4.2 0 6.3 0 7.905-.817a7.5 7.5 0 0 0 3.278-3.278C66 62.8 66 60.7 66 56.5V53c0-4.2 0-6.3-.817-7.905a7.5 7.5 0 0 0-3.278-3.277C60.3 41 58.2 41 54 41H38c-4.2 0-6.3 0-7.905.818a7.5 7.5 0 0 0-3.277 3.277C26 46.7 26 48.8 26 53v3.5c0 4.2 0 6.3.817 7.905a7.5 7.5 0 0 0 3.278 3.278C31.7 68.5 33.8 68.5 38 68.5Z"
          />
        </svg>
      );
    case "dl":
      return (
        <svg
          width="2.4rem"
          height="2.4rem"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            stroke="currentColor"
            d="M21 21H3M18 11L12 17M12 17L6 11M12 17V3"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "calendar":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="2rem"
          height="2rem"
          viewBox="0 0 20 20"
          fill="none"
        >
          <path
            stroke="currentColor" // stroke="#2B66FF"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M17.5 8.333h-15m10.833-6.667v3.333M6.667 1.666v3.333M6.5 18.333h7c1.4 0 2.1 0 2.635-.273a2.5 2.5 0 0 0 1.092-1.092c.273-.535.273-1.235.273-2.635v-7c0-1.4 0-2.1-.273-2.635a2.5 2.5 0 0 0-1.092-1.093c-.535-.272-1.235-.272-2.635-.272h-7c-1.4 0-2.1 0-2.635.272a2.5 2.5 0 0 0-1.093 1.093C2.5 5.232 2.5 5.933 2.5 7.333v7c0 1.4 0 2.1.272 2.635a2.5 2.5 0 0 0 1.093 1.092c.535.273 1.235.273 2.635.273Z"
          />
        </svg>
      );
    case "list":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="2.4rem"
          height="2.4rem"
          viewBox="0 0 24 24"
          fill="none"
        >
          <path
            stroke="currentColor" //"#2B66FF"
            strokeWidth="1.3"
            d="m3.003 6.528.002.001.001.002a.63.63 0 0 0 .623.627H20.37a.63.63 0 0 0 .628-.629L21 6.528v-2.9A.63.63 0 0 0 20.37 3H3.63a.63.63 0 0 0-.63.63c0 .01.003.02.003.031v2.867ZM20.37 9.92H3.63a.63.63 0 0 0-.63.63c0 .01.003.02.003.031v2.866l.002.002s.002 0 .002.002a.629.629 0 0 0 .623.627h16.74A.63.63 0 0 0 21 13.45L21 13.45v-2.9a.63.63 0 0 0-.63-.628Zm0 6.92H3.63a.63.63 0 0 0-.63.63c0 .01.003.02.003.032v2.382c0 .321-.04.7.186.928a.629.629 0 0 0 .44.186L20.372 21a.63.63 0 0 0 .628-.63L21 20.37v-2.9a.63.63 0 0 0-.63-.628Z"
          />
        </svg>
      );
    case "offset-changer":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="24"
          height="24"
          fill="none"
          viewBox="0 0 24 24"
        >
          <path
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
            d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"
          />
          <path
            stroke="currentColor"
            strokeDasharray="4 4"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
            d="M1.5 2c.6.5 1.7 2 3 2C7 4 7 2 9.5 2c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 2.9 1.5 3.5 2"
          />
          <path
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
            d="m4.2 9.2 3-2 3 2M7.2 7.2v8M13.2 14.2l3 2 3-2M16.2 7.2v8"
          />
        </svg>
      );
    case "eye":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="2.4rem"
          height="2.4rem"
          viewBox="0 0 24 24"
          fill="none"
        >
          <path
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity=".87"
            strokeWidth="2"
            d="M2.42 12.713c-.136-.215-.204-.323-.242-.49a1.173 1.173 0 0 1 0-.446c.038-.167.106-.274.242-.49C3.546 9.505 6.895 5 12 5s8.455 4.505 9.58 6.287c.137.215.205.323.243.49.029.125.029.322 0 .446-.038.167-.106.274-.242.49C20.455 14.495 17.105 19 12 19c-5.106 0-8.455-4.505-9.58-6.287Z"
          />
          <path
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity=".87"
            strokeWidth="2"
            d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"
          />
        </svg>
      );
    case "check":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width={size + "rem"}
          height={size + "rem"}
          viewBox="0 0 20 20"
          fill="none"
        >
          <path
            // stroke="#008125"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
            d="M16.667 5 7.5 14.167 3.333 10"
          />
        </svg>
      );
    case "error":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="2rem"
          height="2rem"
          viewBox="0 0 20 20"
          fill="none"
        >
          <path
            // stroke="#E92C2C"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
            d="m12.5 7.5-5 5m0-5 5 5m5.834-2.5a8.333 8.333 0 1 1-16.667 0 8.333 8.333 0 0 1 16.667 0Z"
          />
        </svg>
      );
    case "warning":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="2rem"
          height="2rem"
          viewBox="0 0 20 20"
          fill="none"
        >
          <path
            // stroke={warningColor}
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
            d="M3.343 17.432h13.314a1.25 1.25 0 0 0 1.1-1.843L11.102 3.226a1.25 1.25 0 0 0-2.202 0L2.242 15.589a1.25 1.25 0 0 0 1.1 1.843Z"
          />
          <path
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
            d="M9.776 7.632 10 12.398l.224-4.764a.225.225 0 0 0-.227-.234.224.224 0 0 0-.221.232Z"
          />
          <path fill="currentColor" d="M10 15.518a.78.78 0 1 1 0-1.562.78.78 0 0 1 0 1.562Z" />
        </svg>
      );
    case "recording":
      return (
        <svg fill="none" width="20" height="20" viewBox="0 0 20 20">
          <path
            stroke="currentColor"
            strokeWidth="1.5"
            d="M10.001 18.333a8.333 8.333 0 1 0 0-16.666 8.333 8.333 0 0 0 0 16.666Z"
          />
          <path
            stroke="currentColor"
            strokeWidth="1.5"
            d="M9.999 11.667a1.667 1.667 0 1 0 0-3.334 1.667 1.667 0 0 0 0 3.334Z"
          />
        </svg>
      );
    default:
      return null;
  }
}
