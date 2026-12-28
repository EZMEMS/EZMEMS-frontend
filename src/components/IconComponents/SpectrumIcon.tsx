const SpectrumIcon = ({ name }: { name: string }) => {
  switch (name) {
    case "ABS":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="100%"
          height="100%"
          viewBox="0 0 214 107"
          preserveAspectRatio="xMidYMid meet"
        >
          <g>
            <rect
              x="18"
              y="30"
              width="20"
              height="46"
              rx="1.5"
              fill="#c4cce6"
              stroke="#496f8d"
              strokeWidth="3"
            />
            <rect x="22" y="33" width="12" height="40" fill="#97a8cf" opacity="0.38" />
            <path d="M22 34V72" stroke="#f4f6ff" strokeWidth="1.5" opacity="0.65" />
          </g>
          <g>
            <rect
              x="178"
              y="30"
              width="20"
              height="46"
              rx="1.5"
              fill="#c4cce6"
              stroke="#496f8d"
              strokeWidth="3"
            />
            <rect x="182" y="33" width="12" height="40" fill="#97a8cf" opacity="0.38" />
            <path d="M182 34V72" stroke="#f4f6ff" strokeWidth="1.5" opacity="0.65" />
          </g>
          <g fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round">
            <path d="M49 53H56" opacity=".12" />
            <path d="M56 53H63" opacity=".22" />
            <path d="M63 53H70" opacity=".32" />
            <path d="M70 53H77" opacity=".42" />
            <path d="M77 53H84" opacity=".54" />
            <path d="M84 53H91" opacity=".68" />
            <path d="M91 53H98" opacity=".84" />
            <path d="M98 53H160" />
            <path d="M149 42L160 53L149 64" strokeLinecap="round" />
          </g>
        </svg>
      );
    case "T90":
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="100%"
          height="100%"
          viewBox="0 0 214 166"
          preserveAspectRatio="xMidYMid meet"
        >
          <g>
            <rect
              x="18"
              y="18"
              width="20"
              height="46"
              rx="1.5"
              fill="#c4cce6"
              stroke="#496f8d"
              strokeWidth="3"
            />
            <rect x="22" y="21" width="12" height="40" fill="#97a8cf" opacity="0.38" />
            <path d="M22 22V60" stroke="#f4f6ff" strokeWidth="1.5" opacity="0.65" />
          </g>
          <g transform="translate(0 -13) rotate(90 175 126)">
            <rect
              x="165"
              y="103"
              width="20"
              height="46"
              rx="1.5"
              fill="#c4cce6"
              stroke="#496f8d"
              strokeWidth="3"
            />
            <rect x="169" y="106" width="12" height="40" fill="#97a8cf" opacity="0.38" />
            <path d="M169 107V145" stroke="#f4f6ff" strokeWidth="1.5" opacity="0.65" />
          </g>
          <g fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round">
            <path d="M49 41H56" opacity=".12" />
            <path d="M56 41H63" opacity=".22" />
            <path d="M63 41H70" opacity=".32" />
            <path d="M70 41H77" opacity=".42" />
            <path d="M77 41H84" opacity=".54" />
            <path d="M84 41H91" opacity=".68" />
            <path d="M91 41H98" opacity=".84" />
            <path d="M98 41H175V92" />
            <path d="M164 81L175 92L186 81" strokeLinecap="round" />
          </g>
        </svg>
      );

    default:
      return null;
  }
};

export default SpectrumIcon;
