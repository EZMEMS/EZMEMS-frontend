const Turb90 = () => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
        d="M6.104 12.187h.005m4.189 1.68h.006m-5.612 0h.006m2.8 0h.006m1.388-1.68h.006m-2.8 3.08h.006m2.794 0h.006m-5.326-3.08h.006m7.834 0h.006"
      />
      <path
        stroke="currentColor"
        strokeWidth="1.5"
        d="M7.5 17.417a5.79 5.79 0 1 0 0-11.58 5.79 5.79 0 0 0 0 11.58Z"
      />
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.028"
        d="m17.023 10.143 2.143 2.142-2.143 2.142"
      />
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.028"
        d="M15.574 5.573v4.242c0 .643.088 1.26.244 1.714.157.455.368.71.59.71h2.5"
      />
    </svg>
  );
};

const TurbDirect = () => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
        d="M8.604 12.187h.005m4.189 1.68h.006m-5.612 0h.006m2.8 0h.006m1.388-1.68h.006m-2.8 3.08h.006m2.794 0h.006m-5.326-3.08h.006m7.834 0h.006"
      />
      <path
        stroke="currentColor"
        strokeWidth="1.5"
        d="M10 17.417a5.79 5.79 0 1 0 0-11.58 5.79 5.79 0 0 0 0 11.58Z"
      />
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M13.61.833 15.275 2.5l-1.667 1.667M6.945 2.5h8.334"
      />
    </svg>
  );
};

const TurbBackscattered = () => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
        d="M8.604 12.187h.005m4.189 1.68h.006m-5.612 0h.006m2.8 0h.006m1.388-1.68h.006m-2.8 3.08h.006m2.794 0h.006m-5.326-3.08h.006m7.834 0h.006"
      />
      <path
        stroke="currentColor"
        strokeWidth="1.5"
        d="M10 17.417a5.79 5.79 0 1 0 0-11.58 5.79 5.79 0 0 0 0 11.58Z"
      />
      <path
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M5.835.833 4.168 2.5l1.667 1.667M4.168 2.5h8.333"
      />
    </svg>
  );
};

export const TabsNavIcon = ({ name }: { name: string }) => {
  switch (name) {
    case "grid":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
        >
          <path
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
            d="M7 2.5H3.833c-.466 0-.7 0-.878.09a.833.833 0 0 0-.364.365c-.091.178-.091.412-.091.878V7c0 .467 0 .7.09.878.08.157.208.285.365.365.178.09.412.09.878.09H7c.467 0 .7 0 .878-.09a.833.833 0 0 0 .365-.365c.09-.178.09-.411.09-.878V3.833c0-.466 0-.7-.09-.878a.833.833 0 0 0-.365-.364C7.7 2.5 7.467 2.5 7 2.5ZM16.167 2.5H13c-.467 0-.7 0-.878.09a.833.833 0 0 0-.364.365c-.091.178-.091.412-.091.878V7c0 .467 0 .7.09.878.08.157.208.285.365.365.178.09.411.09.878.09h3.167c.466 0 .7 0 .878-.09a.833.833 0 0 0 .364-.365C17.5 7.7 17.5 7.467 17.5 7V3.833c0-.466 0-.7-.09-.878a.833.833 0 0 0-.365-.364c-.178-.091-.412-.091-.878-.091ZM16.167 11.667H13c-.467 0-.7 0-.878.09a.833.833 0 0 0-.364.365c-.091.178-.091.411-.091.878v3.167c0 .466 0 .7.09.878.08.157.208.284.365.364.178.091.411.091.878.091h3.167c.466 0 .7 0 .878-.09a.833.833 0 0 0 .364-.365c.091-.178.091-.412.091-.878V13c0-.467 0-.7-.09-.878a.833.833 0 0 0-.365-.364c-.178-.091-.412-.091-.878-.091ZM7 11.667H3.833c-.466 0-.7 0-.878.09a.833.833 0 0 0-.364.365C2.5 12.3 2.5 12.533 2.5 13v3.167c0 .466 0 .7.09.878.08.157.208.284.365.364.178.091.412.091.878.091H7c.467 0 .7 0 .878-.09a.833.833 0 0 0 .365-.365c.09-.178.09-.412.09-.878V13c0-.467 0-.7-.09-.878a.833.833 0 0 0-.365-.364c-.178-.091-.411-.091-.878-.091Z"
          />
        </svg>
      );
    case "list":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
        >
          <path
            stroke="currentColor"
            strokeWidth="1.25"
            d="M2.503 5.44v.001l.002.001a.524.524 0 0 0 .52.523h13.95a.525.525 0 0 0 .524-.524V3.024a.524.524 0 0 0-.524-.524H3.025a.525.525 0 0 0-.525.524c0 .01.002.018.003.027V5.44Zm14.472 2.827H3.025a.525.525 0 0 0-.525.525c0 .009.002.017.003.026v2.389l.001.001.002.002a.524.524 0 0 0 .519.522h13.95a.524.524 0 0 0 .524-.524h.001V8.79a.525.525 0 0 0-.525-.524Zm0 5.767H3.025a.525.525 0 0 0-.525.525l.003.027v1.985c0 .268-.034.583.154.773.098.098.23.154.368.155l13.95.001a.525.525 0 0 0 .524-.525h.001v-2.417a.525.525 0 0 0-.525-.524Z"
          />
        </svg>
      );
    case "compact":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
        >
          <path
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
            d="M7.5 2.5H3.333a.833.833 0 0 0-.833.833V7.5c0 .46.373.833.833.833H7.5c.46 0 .833-.373.833-.833V3.333A.833.833 0 0 0 7.5 2.5ZM7.5 11.667H3.333a.833.833 0 0 0-.833.833v4.167c0 .46.373.833.833.833H7.5c.46 0 .833-.373.833-.833V12.5a.833.833 0 0 0-.833-.833ZM11.668 3.333h5.833M11.668 7.5h5.833M11.668 12.5h5.833M11.668 16.667h5.833"
          />
        </svg>
      );
    case "PRS":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
        >
          <path
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.25"
            d="M18.335 10a8.333 8.333 0 1 1-16.667 0m16.667 0A8.333 8.333 0 0 0 10 1.667M18.335 10H16.25M1.668 10a8.333 8.333 0 0 1 8.333-8.333M1.668 10h2.083m6.25-8.333V3.75m5.899.417L11.251 8.75M15.9 15.9l-.17-.17c-.576-.577-.865-.865-1.201-1.071a3.33 3.33 0 0 0-.964-.4c-.383-.091-.79-.091-1.606-.091H8.044c-.816 0-1.223 0-1.607.092a3.33 3.33 0 0 0-.963.399c-.337.206-.625.494-1.201 1.07l-.17.17m0-11.731L5.55 5.614M11.668 10a1.667 1.667 0 1 1-3.333 0 1.667 1.667 0 0 1 3.333 0Z"
          />
        </svg>
      );
    case "FLW":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
        >
          <path
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
            d="M14.167 16.667H14c-1.4 0-2.1 0-2.635-.273a2.5 2.5 0 0 1-1.092-1.092C10 14.767 10 14.067 10 12.667V7.333c0-1.4 0-2.1.273-2.635a2.5 2.5 0 0 1 1.092-1.092C11.9 3.333 12.6 3.333 14 3.333h.167m0 13.334a1.667 1.667 0 1 0 3.333 0 1.667 1.667 0 0 0-3.333 0Zm0-13.334a1.667 1.667 0 1 0 3.333 0 1.667 1.667 0 0 0-3.333 0ZM5.833 10h8.334m-8.334 0A1.667 1.667 0 1 1 2.5 10a1.667 1.667 0 0 1 3.333 0Zm8.334 0a1.667 1.667 0 1 0 3.333 0 1.667 1.667 0 0 0-3.333 0Z"
          />
        </svg>
      );
    case "TEMP":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
        >
          <path
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
            d="M12.083 3.75a2.083 2.083 0 1 0-4.166 0v7.715a3.75 3.75 0 1 0 4.167 0V3.75Z"
          />
          <path
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
            d="M10 15.417a.833.833 0 1 0 0-1.667.833.833 0 0 0 0 1.667Z"
          />
        </svg>
      );
    case "EC":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
        >
          <path
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
            d="m15.001 8.333-2.862 2.862c-.165.165-.247.248-.342.279a.416.416 0 0 1-.258 0c-.095-.031-.177-.114-.342-.279l-2.391-2.39c-.165-.165-.247-.248-.343-.279a.417.417 0 0 0-.257 0c-.095.031-.178.114-.343.279l-2.862 2.862M18.335 10a8.333 8.333 0 1 1-16.667 0 8.333 8.333 0 0 1 16.667 0Z"
          />
        </svg>
      );
    case "pH":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
        >
          <path
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
            d="M18.335 13.333a5 5 0 1 1-10 0c0-3.594 5-11.666 5-11.666s5 8.072 5 11.666ZM6.668 7.5a2.5 2.5 0 1 1-5 0c0-1.797 2.5-5.833 2.5-5.833s2.5 4.036 2.5 5.833Z"
          />
        </svg>
      );
    case "turb90":
      return <Turb90 />;
    case "turbD":
      return <TurbDirect />;
    case "turb180":
      return <TurbBackscattered />;
    case "ABS":
      return <TurbDirect />;
    case "T90":
      return <Turb90 />;
    default:
      return <></>;
  }
};
